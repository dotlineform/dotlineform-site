"""Rebuild one exact Working document without modifying its source."""

from dataclasses import replace
from pathlib import Path
from typing import Any

from docs_book_tree import book_order_path, read_book_order
from docs_concept_symbols import validate_concept_symbols
from docs_management_document_target import ManagedDocumentCollection, ManagedDocumentTarget, committed_document_record, resolve_managed_document_target
from docs_source_model import SourceDoc, parse_collection_document_report, validate_document_status_front_matter
from docs_workspace_config import is_curated_book, require_document_authoring
from docs_write_rebuild import rebuild_prepared_document_outputs
from docs_document_media_ownership import DocumentMediaChange


def rebuild_document(repo_root: Path, body: dict[str, Any]) -> dict[str, Any]:
    """Read one saved source and await its exact document/Links completion."""
    resolved = resolve_managed_document_target(repo_root, body)
    require_document_authoring(resolved.parent_config)
    document = resolved.document
    title = document.front_matter.get("title")
    if not isinstance(title, str):
        raise ValueError(f"Document {document.doc_id} title must be a string")
    validate_document_status_front_matter(
        document.front_matter, collection_config=resolved.document_config,
        source_name=document.path.name,
    )
    validate_concept_symbols(document.front_matter, resolved.collection, document.path.name)
    report = parse_collection_document_report(
        repo_root, resolved.parent_config, resolved.document_config, document.source_text,
        front_matter=document.front_matter, body=document.body, source_name=document.path.name,
    )
    prepared = replace(document, title=title, report=report)
    record = committed_document_record(
        document.front_matter, document.doc_id, resolved.document_config,
        collection=resolved.collection, parent_id=document.parent_id,
    )
    if not resolved.collection:
        record["report_id"] = report.id if report is not None else ""
    prepared.has_thumbnail = record.get("has_thumbnail", False)
    book_order = read_book_order(book_order_path(resolved.document_config)) if is_curated_book(resolved.document_config) else None
    payload = rebuild_prepared_document(repo_root, resolved, prepared, committed_record=record, book_order=book_order)
    if "image_use_changes" in payload["rebuild"]:
        payload["image_use_changes"] = payload["rebuild"].pop("image_use_changes")
    payload["record"] = record
    return payload


def rebuild_prepared_document(
    repo_root: Path, owner: ManagedDocumentCollection | ManagedDocumentTarget, document: SourceDoc,
    *, committed_record: dict[str, Any], parent_ids: dict[str, str] | None = None,
    media_change: DocumentMediaChange | None = None,
    image_uses: dict | None = None,
    media_writes: dict[str, list[str]] | None = None,
    book_order: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Generate a prepared document and add its completed Theme references to the retained list record."""
    if parent_ids is None and isinstance(owner, ManagedDocumentTarget):
        parent_ids = owner.parent_ids
    rebuild = rebuild_prepared_document_outputs(repo_root, owner, document, committed_record=committed_record, parent_ids=parent_ids,
                                               media_change=media_change, media_writes=media_writes,
                                               image_uses=image_uses, book_order=book_order)
    target = {**owner.request_target(), "doc_id": document.doc_id}
    return {"ok": True, "target": target, "rebuild": rebuild, "summary_text": "Document rebuilt."}
