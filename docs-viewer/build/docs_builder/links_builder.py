"""Synchronous current-document and direct-neighbour Links maintenance.

Existing Links JSON is the only relationship prior state. Targeted refreshes
read selected documents and directly affected neighbours.
Records hold document relationships, passage contributions and display dependencies.
"""

from __future__ import annotations

from collections.abc import Collection, Mapping
import fcntl
import json
from pathlib import Path
from typing import Any, TYPE_CHECKING
from urllib.parse import unquote, urlsplit

from .common import json_text
from .links_model import Assignment, Contributions, DocumentLinks, DocumentSummary, DocumentTarget
from .links_schema import read_relationship_payload, relationship_payload
from .passages import references_in
from .source import DocRecord, DocumentIdentity
from docs_document_identity import is_document_id
from docs_document_location import canonical_document_viewer_url
from docs_rendered_links import parse_docs_target, resolve_href
from docs_workspace_config import document_source_path, generated_documents_path, resolve_workspace_path
from docs_source_model import parse_source, write_text_atomic

if TYPE_CHECKING:
    from .pipeline import DocsDataBuilder


def _safe_path(root: Path, name: str) -> Path:
    path = root / name
    if root.is_symlink() or path.is_symlink() or path.resolve().parent != root.resolve():
        raise ValueError("Links path must stay inside its configured directory")
    return path


def prepare_document_links(
    builder: DocsDataBuilder, docs: list[DocRecord], built_doc_ids: Collection[str],
    stale_doc_ids: Collection[str],
    *, document_identities: Mapping[str, DocumentIdentity],
) -> dict[str, Any] | None:
    """Maintain Working Links with exact changed/deleted document identities."""
    if builder.config.stage != "working":
        return None
    selected = builder.links_doc_ids if builder.links_doc_ids is not None else builder.only_doc_ids
    doc_ids = set(selected if selected is not None else set(built_doc_ids) | set(stale_doc_ids))
    return {"documents": docs, "doc_ids": doc_ids, "document_identities": document_identities}


class _DocumentRefresh:
    """Hold only this operation's selected records and affected neighbours."""

    def __init__(self, builder: DocsDataBuilder, plan: dict[str, Any]):
        self.builder = builder
        self.config = builder.config
        self.collection = getattr(builder, "collection_id", "")
        self.owners = {"": self.config, **{owner.collection: owner for owner in self.config.collections}}
        catalogue = self.owners.get("catalogue")
        self.catalogue_host_id = catalogue.report_host_doc_id if catalogue else None
        self.sources = {name: resolve_workspace_path(builder.repo_root, document_source_path(owner)) for name, owner in self.owners.items()}
        self.outputs = {name: resolve_workspace_path(builder.repo_root, generated_documents_path(owner)) / "by-id" for name, owner in self.owners.items()}
        if builder.source_dir != self.sources[self.collection] or builder.items_dir != self.outputs[self.collection]:
            raise ValueError("Links builder requires the configured source and output locations")
        self.output = self.outputs[""].parent / "links-by-id"
        self.routes = ("/docs/", builder.workspace.public_viewer_base_url)
        self.docs = {self.key(doc.doc_id): doc for doc in plan["documents"]}
        self.identities = plan["document_identities"]
        self.metadata = {target: doc.front_matter for target, doc in self.docs.items()}
        self.records: dict[DocumentTarget, DocumentLinks | None] = {}
        self.original: dict[DocumentTarget, str | None] = {}
        self.previous_inputs: dict[DocumentTarget, tuple] = {}
        self.removals: set[DocumentTarget] = set()

    def key(self, doc_id: str) -> DocumentTarget:
        return DocumentTarget(self.collection, doc_id)

    def viewer_target(self, resolved: dict[str, str]) -> DocumentTarget | None:
        if resolved.get("kind") != "viewer":
            return None
        doc_id, collection = resolved["doc_id"], resolved.get("collection", "")
        if not collection and doc_id == self.catalogue_host_id and ("catalogue_search" in resolved or "catalogue_view" in resolved):
            return None
        if collection not in self.owners or not is_document_id(doc_id, collection=collection):
            return None
        return DocumentTarget(collection, doc_id)

    def summary(self, target: DocumentTarget, doc: DocRecord | None = None, label: str = "") -> DocumentSummary | None:
        """Resolve new endpoints from supplied records or their exact source.

        Current documents and saved Links records supply titles without target
        reads. A deleted destination stays in authored text for Broken Links.
        It cannot supply a relationship or be selected for dependent rendering.
        """
        if doc is not None:
            symbol = doc.front_matter.get("concept_symbol") if target.collection == "concepts" else None
            return DocumentSummary(target, doc.title, concept_symbol=symbol)
        if target.collection == self.collection and (known := self.identities.get(target.doc_id)) is not None:
            symbol = known.concept_symbol if target.collection == "concepts" else None
            return DocumentSummary(target, known.title, concept_symbol=symbol)
        if target not in self.metadata:
            source = _safe_path(self.sources[target.collection], f"{target.doc_id}.md")
            try:
                self.metadata[target] = parse_source(source)[0]
            except FileNotFoundError:
                self.metadata[target] = None
        metadata = self.metadata[target]
        if metadata is None:
            return None
        title = metadata.get("title")
        if target.collection == "catalogue" and metadata:
            return DocumentSummary(target, title)
        title = title.strip() if isinstance(title, str) and title.strip() else label or target.doc_id
        symbol = metadata.get("concept_symbol") if target.collection == "concepts" else None
        return DocumentSummary(target, title, concept_symbol=symbol)

    def location(self, target: DocumentTarget) -> str:
        """Derive navigation from exact identity and configured report placement."""
        return canonical_document_viewer_url(target.doc_id, collection=target.collection)

    def read(self, target: DocumentTarget, *, deleted: bool = False) -> DocumentLinks | None:
        if target in self.records:
            return self.records[target]
        path = _safe_path(self.output, f"{target.doc_id}.json")
        text = path.read_text() if path.is_file() else None
        record = None
        if text is not None:
            payload = json.loads(text)
            owner = DocumentTarget(payload["self"]["collection"], payload["self"]["doc_id"])
            record = read_relationship_payload(payload)
            if owner != target:
                if owner.doc_id != target.doc_id:
                    raise ValueError("Links record identity does not match its exact document")
                # A completed collection move already transferred this shared
                # filename. The old collection cannot remove the new owner.
                if deleted:
                    return None
                if target not in self.docs:
                    raise ValueError("Links record belongs to another collection")
            self.previous_inputs[target] = record.render_inputs()
        self.original[target] = text
        self.records[target] = record
        return record

    def initialise_endpoint(self, target: DocumentTarget, summary: DocumentSummary | None = None, *, label: str = "") -> DocumentLinks | None:
        """Create an endpoint only when an authored relationship needs it."""
        record = self.read(target)
        if record is not None:
            return record
        summary = summary or self.summary(target, self.docs.get(target), label)
        if summary is None:
            return None
        record = DocumentLinks(summary)
        # A first display reader alone changes no input on the destination page.
        self.previous_inputs[target] = record.render_inputs()
        self.records[target] = record
        return record

    def anchor_target(self, target: DocumentTarget, authored: str) -> DocumentTarget | None:
        href = self.location(target)
        resolved = parse_docs_target(resolve_href(authored, href), viewer_routes=self.routes)
        neighbour = None
        if resolved and resolved["kind"] == "viewer":
            neighbour = self.viewer_target(resolved)
        elif resolved and resolved["kind"] == "source_markdown":
            raw = urlsplit(authored)
            if not raw.scheme and not raw.netloc:
                source = self.sources[target.collection] / unquote(raw.path)
                for collection, root in self.sources.items():
                    if source.resolve().parent == root.resolve():
                        source = _safe_path(root, source.name)
                        doc_id = source.stem
                        if not is_document_id(doc_id, collection=collection):
                            # Readable source filenames require metadata to
                            # identify the document, never to permit a link.
                            try:
                                doc_id = parse_source(source)[0].get("doc_id")
                            except (OSError, ValueError):
                                doc_id = None
                        if isinstance(doc_id, str) and is_document_id(doc_id, collection=collection):
                            neighbour = DocumentTarget(collection, doc_id)
                        break
        return neighbour

    def replace_assignments(
        self, origin: DocumentTarget, before: set[Assignment], after: set[Assignment], shared: bool,
    ) -> set[Assignment]:
        """Replace a single author's contributions, retaining other sources at each end."""
        if before == after:
            return after
        previous = {key for pair in before for key in pair.endpoints() if key.collection != "gallery"}
        for key in previous:
            self.read(key).contributions.pop(origin, None)
        accepted = set()
        for pair in sorted(after):
            concept, destination = pair.endpoints()
            # Visible Works were already resolved as outgoing document links.
            work = self.read(destination) if destination.collection == "catalogue" else None
            if destination.collection == "catalogue" and work is None:
                continue
            idea = self.initialise_endpoint(concept)
            if idea is None:
                continue
            accepted.add(pair)
            peers = idea.contributions.setdefault(origin, Contributions(shared)).peers
            if work is None:
                peers.setdefault(destination, DocumentSummary(destination, pair.label))
            else:
                peers[destination] = work.document
                work.contributions.setdefault(origin, Contributions(shared)).peers[concept] = idea.document
        return accepted

    def update_visibility(self, origin: DocumentTarget, shared: bool) -> None:
        source = self.read(origin)
        if source is None:
            return
        keys = {key for pair in source.assignments for key in pair.endpoints() if key.collection != "gallery"}
        for key in keys:
            self.read(key).contributions[origin].shared = shared

    def update_peer(self, record: DocumentLinks, summary: DocumentSummary | None) -> None:
        """A changed endpoint affects its opposite numbers, without rereading the essays."""
        key = record.document.target
        for origin, group in record.contributions.items():
            if summary is None:
                author = self.read(origin)
                author.assignments = {pair for pair in author.assignments if key not in pair.endpoints()}
            for peer in group.peers:
                if peer.collection == "gallery":
                    continue
                other = self.read(peer)
                inverse = other.contributions[origin]
                if summary is None:
                    inverse.peers.pop(key)
                    if not inverse.peers:
                        del other.contributions[origin]
                else:
                    inverse.peers[key] = summary

    def refresh(self, target: DocumentTarget, doc: DocRecord | None, shared: bool) -> tuple[int, int]:
        record = self.read(target, deleted=doc is None)
        if doc is None:
            if record is None:
                return 0, 0
            self.replace_assignments(target, record.assignments, set(), False)
            self.update_peer(record, None)
            for key in set(record.outgoing) | set(record.incoming) | set(record.displays) | record.readers:
                other = self.read(key)
                if other is not None:
                    other.incoming.pop(target, None)
                    other.outgoing.pop(target, None)
                    other.displays.pop(target, None)
                    other.readers.discard(target)
            self.removals.add(target)
            return 0, len(record.outgoing)

        summary = self.summary(target, doc)
        refs = references_in(target, doc.body_markdown, lambda href: self.anchor_target(target, href))
        if record is None:
            if not (refs.documents or refs.galleries or refs.displays or refs.assignments):
                return 0, 0
            record = self.initialise_endpoint(target, summary)
        previous = record.document
        before = set(record.outgoing)
        if summary != previous:
            self.update_peer(record, summary)
            for key in record.readers:
                self.read(key).displays[target] = summary
            for key in list(record.incoming):
                other = self.read(key)
                if other and previous.target in other.outgoing:
                    if previous.target != target:
                        del other.outgoing[previous.target]
                    other.outgoing[target] = summary
        record.document = summary
        outgoing = {}
        for key, label in refs.documents.items():
            if key.collection not in self.owners:
                continue
            other = self.initialise_endpoint(key, label=label)
            if other is None:
                continue
            if previous.target != target:
                other.incoming.pop(previous.target, None)
            other.incoming[target] = summary
            outgoing[key] = other.document
        for key in before - outgoing.keys():
            if other := self.read(key):
                other.incoming.pop(previous.target, None)
        record.outgoing = outgoing
        record.galleries = refs.galleries

        for key in record.displays.keys() - refs.displays:
            self.read(key).readers.discard(previous.target)
        record.displays = {}
        for key in refs.displays:
            other = self.initialise_endpoint(key)
            if other is None:
                continue
            other.readers.discard(previous.target)
            other.readers.add(target)
            record.displays[key] = other.document
        if previous.target != target:
            self.replace_assignments(previous.target, record.assignments, set(), False)
            record.assignments.clear()
        if record.assignments and record.assignments == refs.assignments:
            self.update_visibility(target, shared)
        else:
            record.assignments = self.replace_assignments(target, record.assignments, refs.assignments, shared)
        return len(outgoing.keys() - before), len(before - outgoing.keys())


def _write_refresh(refresh: _DocumentRefresh, *, write: bool, added: int, deleted: int) -> dict[str, Any]:
    """Persist completed relationship updates once, retaining their live records."""
    writes = {}
    affected = []
    for key, record in sorted(refresh.records.items()):
        if record is None or key in refresh.removals:
            continue
        content = json_text(relationship_payload(record))
        if content != refresh.original[key]:
            if refresh.previous_inputs.get(key) != record.render_inputs():
                affected.append(key.doc_id)
            writes[_safe_path(refresh.output, f"{key.doc_id}.json")] = content
    removals = [_safe_path(refresh.output, f"{key.doc_id}.json") for key in sorted(refresh.removals)]
    if write:
        refresh.output.mkdir(parents=True, exist_ok=True)
        for path, content in writes.items():
            write_text_atomic(path, content)
        for path in removals:
            path.unlink()
    for key in refresh.removals:
        refresh.records[key] = None
    return {
        "affected": affected, "written": [path.name for path in writes], "removed": [path.name for path in removals],
        "relationships_added": added, "relationships_removed": deleted,
    }


def build_workspace_document_links(
    builder: DocsDataBuilder,
    documents: dict[DocumentTarget, DocRecord],
    deleted_targets: Collection[DocumentTarget], eligible: Mapping[str, set[str]],
) -> tuple[dict[str, Any], dict[DocumentTarget, DocumentLinks | None]]:
    """Complete all Working relationships before any collection renders them.

    One updater shares known cross-collection metadata and saved neighbour reads.
    Rendering consumes its final records without reopening them. The separate
    Links report reads the saved records only on its own Refresh.
    """
    refresh = _DocumentRefresh(builder, {"documents": [], "document_identities": {}})
    refresh.docs = documents
    refresh.metadata = {target: doc.front_matter for target, doc in documents.items()}
    current_targets = {target.doc_id: target for target in documents}
    private = builder.repo_root / "var/docs-viewer/links-builder" / builder.config.stage
    private.mkdir(parents=True, exist_ok=True)
    with _safe_path(private, "build.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        added = deleted = 0
        targets = [*sorted(documents), *(target for target in sorted(deleted_targets) if target.doc_id not in current_targets)]
        for target in targets:
            new, removed = refresh.refresh(target, documents.get(target), target.doc_id in eligible.get(target.collection, ()))
            added += new
            deleted += removed
        # A collection move transfers the shared filename to its current owner.
        # Cached old-owner endpoints cannot overwrite or remove that record.
        for target in list(refresh.records):
            if target.doc_id in current_targets and target != current_targets[target.doc_id]:
                del refresh.records[target]
        result = _write_refresh(refresh, write=True, added=added, deleted=deleted)
    for target in documents:
        refresh.records.setdefault(target, None)
    return result, refresh.records


def build_document_links(
    builder: DocsDataBuilder, plan: dict[str, Any] | None, *, write: bool, eligibility: Any,
    related_records: dict[DocumentTarget, DocumentLinks | None] | None = None,
) -> dict[str, Any] | None:
    """Refresh selected Links before rendering; share the resulting records."""
    if plan is None:
        return None

    def run() -> dict[str, Any]:
        refresh = _DocumentRefresh(builder, plan)
        added = deleted = 0
        for doc_id in sorted(plan["doc_ids"]):
            key = refresh.key(doc_id)
            doc = refresh.docs.get(key)
            new, removed = refresh.refresh(key, doc, key.doc_id in eligibility.eligible.get(key.collection, ()))
            added += new
            deleted += removed
        for doc_id, collection in eligibility.membership_changes.items():
            origin = DocumentTarget(collection, doc_id)
            if doc_id not in plan["doc_ids"]:
                refresh.update_visibility(origin, doc_id in eligibility.eligible[collection])
        eligibility.membership_changes.clear()
        result = _write_refresh(refresh, write=write, added=added, deleted=deleted)
        if related_records is not None:
            related_records.update(refresh.records)
            for key in refresh.removals:
                related_records[key] = None
            for doc_id in plan["doc_ids"]:
                related_records.setdefault(refresh.key(doc_id), None)
        return result

    if write:
        private = builder.repo_root / "var/docs-viewer/links-builder" / builder.config.stage
        private.mkdir(parents=True, exist_ok=True)
        with _safe_path(private, "build.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            result = run()
    else:
        result = run()
    print(f"  links: {len(result['written'])} written; {len(result['removed'])} removed; {result['relationships_added']} relationships added; {result['relationships_removed']} removed")
    return result
