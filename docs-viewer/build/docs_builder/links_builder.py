"""Synchronous current-document and direct-neighbour Links maintenance.

Existing Links JSON is the only relationship prior state. Targeted refreshes
read selected documents and directly affected neighbours.
Records are created only when a document relationship needs either endpoint.
"""

from __future__ import annotations

from collections.abc import Collection, Mapping
from dataclasses import replace
import fcntl
import json
from pathlib import Path
from typing import Any, TYPE_CHECKING
from urllib.parse import unquote, urlsplit

from .common import json_text
from .links_model import DocumentLinks, DocumentSummary, DocumentTarget, OutgoingLink
from .links_schema import read_relationship_payload, relationship_payload
from .related_links_directive import render_for_link_collection
from .source import DocRecord, DocumentIdentity
from .source_tokens import SourceTokenOccurrence, replace_source_tokens
from docs_document_identity import is_document_id
from docs_document_location import canonical_document_viewer_url
from docs_rendered_links import collect_anchors, parse_docs_target, resolve_href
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
        self.removals: set[DocumentTarget] = set()

    def key(self, doc_id: str) -> DocumentTarget:
        return DocumentTarget(self.collection, doc_id)

    def viewer_target(self, resolved: dict[str, str]) -> DocumentTarget | None:
        if resolved.get("kind") != "viewer":
            return None
        doc_id, collection = resolved["doc_id"], resolved.get("collection", "")
        if not collection and doc_id == self.catalogue_host_id and "catalogue_search" in resolved:
            return None
        if collection not in self.owners or not is_document_id(doc_id, collection=collection):
            return None
        return DocumentTarget(collection, doc_id)

    def summary(self, target: DocumentTarget, doc: DocRecord | None = None, label: str = "") -> DocumentSummary:
        """Enrich a new endpoint's label without requiring its destination to exist.

        Current documents and saved Links records supply titles without target
        reads. A new neighbour may supply source metadata; unavailable metadata
        leaves the authored label or exact ID. No generated destination is read.
        """
        if doc is not None:
            symbol = doc.front_matter.get("concept_symbol") if target.collection == "concepts" else None
            return DocumentSummary(target, doc.title, concept_symbol=symbol)
        if target.collection == self.collection and (known := self.identities.get(target.doc_id)) is not None:
            symbol = known.concept_symbol if target.collection == "concepts" else None
            return DocumentSummary(target, known.title, concept_symbol=symbol)
        metadata = self.metadata.get(target)
        if metadata is None:
            source = _safe_path(self.sources[target.collection], f"{target.doc_id}.md")
            try:
                metadata = parse_source(source)[0]
            except (OSError, ValueError):
                metadata = {}
            self.metadata[target] = metadata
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
        self.original[target] = text
        self.records[target] = record
        return record

    def initialise_endpoint(self, target: DocumentTarget, summary: DocumentSummary | None = None, *, label: str = "") -> DocumentLinks:
        """Create an endpoint only when an authored relationship needs it."""
        record = self.read(target)
        if record is not None:
            return record
        record = DocumentLinks(summary or self.summary(target, self.docs.get(target), label))
        self.records[target] = record
        return record

    def references(self, target: DocumentTarget, doc: DocRecord, href: str) -> dict[DocumentTarget, OutgoingLink]:
        """Extract unique document relationships without destination-validity reads.

        Related-only document references are explicit links. Work tokens name
        Catalogue documents. Gallery tokens and generated rows add no edge.
        """
        references = {}

        def add_reference(neighbour: DocumentTarget, label: str, *, explicit: bool) -> None:
            existing = references.get(neighbour)
            if existing is not None:
                if explicit and not existing.explicit_doc_link:
                    references[neighbour] = replace(existing, explicit_doc_link=True)
                return
            endpoint = self.initialise_endpoint(neighbour, label=label)
            summary = (endpoint.document if endpoint.document.target == neighbour
                       else self.summary(neighbour, self.docs.get(neighbour), label))
            references[neighbour] = summary.outgoing(explicit)

        def token_reference(token: SourceTokenOccurrence) -> str:
            document = token.document_target
            # The pictured Work's own entry retains its established association.
            if document and document.collection in self.owners and not (token.image and token.image.opens == "entry"):
                add_reference(document, "", explicit=True)
            for kind, identity, label in token.catalogue_targets():
                if kind == "work":
                    neighbour = DocumentTarget("catalogue", identity)
                    if neighbour != target and neighbour not in references:
                        add_reference(neighbour, label, explicit=False)
            return ""

        markdown = replace_source_tokens(doc.body_markdown, replacer=token_reference)
        rendered = render_for_link_collection(markdown)
        for anchor in collect_anchors(rendered):
            authored = anchor["href"]
            if not authored or authored.startswith("#"):
                continue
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
            if neighbour is None:
                continue
            add_reference(neighbour, anchor["text"], explicit=True)
        return references

    def refresh(self, target: DocumentTarget, doc: DocRecord | None) -> tuple[int, int]:
        record = self.read(target, deleted=doc is None)
        if doc is None:
            if record is None:
                return 0, 0
            before = set(record.outgoing)
            for neighbour in set(record.outgoing) | set(record.incoming):
                other = self.read(neighbour)
                if other is not None:
                    other.incoming.pop(target, None)
                    other.outgoing.pop(target, None)
            self.removals.add(target)
            return 0, len(before)
        summary = self.summary(target, doc)
        previous = record.document if record is not None else summary
        before = set(record.outgoing) if record is not None else set()
        if record is not None and previous.target != target:
            # Self-links are rebuilt from current Markdown under the new owner.
            record.incoming.pop(previous.target, None)
            record.outgoing.pop(previous.target, None)
        if record is not None:
            record.document = summary
        references = self.references(target, doc, self.location(target))
        if record is None:
            if not references:
                return 0, 0
            record = self.initialise_endpoint(target, summary)
        for neighbour in set(record.outgoing) | set(references):
            other = self.read(neighbour)
            if other is not None:
                if previous.target != target:
                    other.incoming.pop(previous.target, None)
                if neighbour in references:
                    other.incoming[target] = summary
                else:
                    other.incoming.pop(target, None)
        if summary != previous:
            for neighbour in list(record.incoming):
                if neighbour == target:
                    continue
                other = self.read(neighbour)
                if other is not None and previous.target in other.outgoing:
                    edge = other.outgoing.pop(previous.target)
                    if previous.target != summary.target:
                        record.incoming[neighbour] = other.document
                    other.outgoing[target] = summary.outgoing(edge.explicit_doc_link)
        record.outgoing = references
        after = set(record.outgoing)
        return len(after - before), len(before - after)


def _write_refresh(refresh: _DocumentRefresh, *, write: bool, added: int, deleted: int) -> dict[str, Any]:
    """Persist completed relationship updates once, retaining their live records."""
    writes = {}
    for key, record in sorted(refresh.records.items()):
        if record is None or key in refresh.removals:
            continue
        content = json_text(relationship_payload(record))
        if content != refresh.original[key]:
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
        "written": [path.name for path in writes], "removed": [path.name for path in removals],
        "relationships_added": added, "relationships_removed": deleted,
    }


def build_workspace_document_links(
    builder: DocsDataBuilder,
    documents: dict[DocumentTarget, DocRecord],
    deleted_targets: Collection[DocumentTarget],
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
            new, removed = refresh.refresh(target, documents.get(target))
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
    builder: DocsDataBuilder, plan: dict[str, Any] | None, *, write: bool,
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
            new, removed = refresh.refresh(key, doc)
            added += new
            deleted += removed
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
