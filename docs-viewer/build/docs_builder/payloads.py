from __future__ import annotations

from collections.abc import Callable, Mapping
from functools import partial
from pathlib import Path
from typing import Any
from .common import (
    DOCS_INDEX_TREE_SCHEMA_VERSION,
    read_json,
    utc_timestamp,
)
from .rendering import add_missing_image_titles
from .concept_readings import render_pair_marker
from .marginalia import project_marginalia
from .page_break_directive import PAGE_BREAK_COLLECTIONS
from .source import DocRecord, DocumentIdentity
from .ordinary_metadata import OrdinaryDocumentSummary
from .related_links import render_related_links
from .summary_formatting import render_summary_paragraphs
from .title_directive import render_title
from docs_discovery_selection import read_discovery_catalogue, select_collection_documents, select_ordinary_documents
from docs_recent_exclusions import read_recent_exclusions
from docs_recent_payload import RECENT_COLLECTIONS, build_recent_payload
from docs_report_source import project_report_markdown
from docs_subtitles import TITLE_DIRECTIVE_COLLECTIONS


class PayloadBuilderMixin:
    def item_entry(
        self,
        doc: DocRecord,
        docs_by_id: Mapping[str, DocumentIdentity],
        *, toc_html: Callable[[], str] | None = None,
        concept_hexagrams: Mapping[str, dict[str, str]] | None = None,
    ) -> dict[str, Any]:
        summary_html = render_summary_paragraphs(doc.summary)
        entry = self.by_id_metadata_entry(doc, docs_by_id)
        if summary_html:
            entry["summary_html"] = summary_html
        entry["content_html"] = self.document_content_html(
            doc, docs_by_id, toc_html=toc_html, concept_hexagrams=concept_hexagrams, reader_symbols=True,
        )
        if self.catalogue_references:
            entry["catalogue"] = self.catalogue_reference_envelope()
        return entry

    def catalogue_reference_envelope(self) -> dict[str, Any]:
        return {"schema": "docs_catalogue_presentation_v2", "references": self.catalogue_references}

    def document_content_html(
        self, doc: DocRecord, docs_by_id: Mapping[str, DocumentIdentity],
        *, toc_html: Callable[[], str] | None = None,
        concept_hexagrams: Mapping[str, dict[str, str]] | None = None, reader_symbols: bool = False,
    ) -> str:
        """Render the body through its report, token, Links and URL owners.

        Package content consumes HTML without constructing unused by-ID metadata.
        Normal document generation projects that metadata through item_entry.
        """
        collection = getattr(self, "collection_id", "")
        try:
            projected_markdown = project_report_markdown(
                doc.body_markdown,
                doc.report,
                include_host=True,
            )
            resolved = self.resolve_content_tokens(
                project_marginalia(projected_markdown),
                document_id=doc.doc_id,
                reader_symbols=reader_symbols,
            )
            rendered = self.inline_icons.render_markdown(
                resolved,
                related_links=lambda heading: render_related_links(
                    self, doc, heading, self.related_galleries, self.related_catalogue_entries,
                ),
                date_text=doc.date_display or doc.date,
                toc_html=toc_html,
                page_breaks=collection in PAGE_BREAK_COLLECTIONS,
                title_html=partial(render_title, doc.title, doc.front_matter)
                if collection in TITLE_DIRECTIVE_COLLECTIONS else None,
                concept_pair_html=partial(render_pair_marker, title=doc.title, fields=doc.front_matter,
                                          hexagrams=concept_hexagrams, reader_symbols=reader_symbols)
                if concept_hexagrams is not None else None,
            )
        except ValueError as exc:
            owner = f"collection {collection}" if collection else "ordinary documents"
            raise ValueError(
                f"Document {doc.doc_id} ({doc.title!r}; {owner}; source {doc.source_path}): {exc}"
            ) from exc
        content_html = add_missing_image_titles(
            self.rewrite_doc_links(
                self.restore_source_token_html(rendered),
                current_doc=doc, docs_by_id=docs_by_id,
            )
        )
        return content_html

    def doc_sort_key(self, doc: DocRecord) -> tuple[str, str]:
        return (doc.title.lower(), doc.doc_id)

    def ordered_docs_for_index(self, docs: list[DocRecord]) -> list[DocRecord]:
        """Preserve authored ordinary order and the separate flat collection sort."""
        if getattr(self, "collection_config", None) is not None:
            return sorted(docs, key=self.doc_sort_key)
        return docs

    def effective_generated_at_for_payload(
        self, comparable_payload: dict[str, Any], existing_payload: Any,
    ) -> str:
        if not isinstance(existing_payload, dict):
            return utc_timestamp()
        generated_at = str(existing_payload.get("generated_at") or "").strip()
        comparable_existing = {key: value for key, value in existing_payload.items() if key != "generated_at"}
        if comparable_existing == comparable_payload and generated_at:
            return generated_at
        return utc_timestamp()

    def tree_entry(self, doc: DocRecord | OrdinaryDocumentSummary) -> dict[str, Any]:
        if isinstance(doc, OrdinaryDocumentSummary):
            return dict(doc.navigation_entry)
        entry: dict[str, Any] = {
            "doc_id": doc.doc_id,
            "title": doc.title,
        }
        if self.config.stage == "working":
            entry["draft"] = doc.front_matter["draft"]
        if doc.ui_status:
            entry["ui_status"] = doc.ui_status
        if doc.report is not None:
            entry["report_id"] = doc.report.id
        return entry

    def index_tree_payload(
        self, docs_by_id: Mapping[str, DocRecord | OrdinaryDocumentSummary],
        *, previous_payload: dict[str, Any] | None,
    ) -> dict[str, Any]:
        """Project the supplied records using the already loaded comparison, if present."""
        included_docs = list(docs_by_id.values())
        included_by_parent: dict[str, list[DocRecord | OrdinaryDocumentSummary]] = {}
        for doc in included_docs:
            parent_id = self.effective_parent_id(doc.parent_id, docs_by_id)
            if parent_id not in docs_by_id:
                parent_id = ""
            included_by_parent.setdefault(parent_id, []).append(doc)

        emitted_ids: set[str] = set()

        def node_for(doc: DocRecord | OrdinaryDocumentSummary, active_ids: set[str] | None = None) -> dict[str, Any]:
            active = active_ids or set()
            active.add(doc.doc_id)
            emitted_ids.add(doc.doc_id)
            node = self.tree_entry(doc)
            children = [
                node_for(child, set(active))
                for child in included_by_parent.get(doc.doc_id, [])
                if child.doc_id not in active and child.doc_id not in emitted_ids
            ]
            if children:
                node["children"] = children
            return node

        tree = [node_for(doc) for doc in included_by_parent.get("", [])]
        for doc in included_docs:
            if doc.doc_id not in emitted_ids:
                tree.append(node_for(doc))
        comparable = {
            "schema": DOCS_INDEX_TREE_SCHEMA_VERSION,
            "docs": tree,
        }
        return {
            "generated_at": self.effective_generated_at_for_payload(comparable, previous_payload),
            **comparable,
        }

    def recent_payload(
        self, tree: list[dict[str, Any]], *, output_path: Path,
    ) -> dict[str, Any]:
        """Build Recent from saved portfolio metadata during a standalone ordinary build."""
        ordinary = select_ordinary_documents(tree, self.config.manage_only_root_ids)
        collections = select_collection_documents(self.repo_root, self.config, ordinary, RECENT_COLLECTIONS)
        catalogue = read_discovery_catalogue(self.repo_root, self.workspace, self.config, ordinary)
        payload = build_recent_payload(
            collections, catalogue, limit=self.workspace.recent_limit, generated_at=utc_timestamp(),
            exclusions=read_recent_exclusions(self.config),
        )
        comparable = {key: value for key, value in payload.items() if key != "generated_at"}
        payload["generated_at"] = self.effective_generated_at_for_payload(comparable, read_json(output_path))
        return payload
