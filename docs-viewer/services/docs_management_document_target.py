#!/usr/bin/env python3
"""Confined source targets and inventories for managed Docs documents."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping

import docs_source_model as source_model
from docs_concept_symbols import concept_symbol_fields
from docs_document_images import has_document_thumbnail
from docs_subtitles import subtitle_fields
from docs_document_identity import doc_updated_date, is_document_id
from docs_index_order import index_order_path, read_index_order, tree_parent_ids
from docs_workspace_config import (
    DocsStageConfig,
    DocsCollectionConfig,
    DocsWorkspaceConfig,
    COLLECTION_ID_PATTERN,
    document_source_path,
    is_curated_book,
    load_docs_workspace_config,
    select_workspace_stage,
    resolve_workspace_path,
)
from docs_report_source import ReportSourceContract


PARENT_TARGET_KEYS = frozenset({"doc_id"})
NAMED_DOCUMENT_TARGET_KEYS = frozenset({"collection", "doc_id"})
PARENT_COLLECTION_TARGET_KEYS = frozenset()
NAMED_COLLECTION_TARGET_KEYS = frozenset({"collection"})


@dataclass(frozen=True)
class ManagedDocumentTarget:
    collection: str
    doc_id: str
    parent_config: DocsStageConfig
    document_config: DocsStageConfig | DocsCollectionConfig
    source_root: Path
    document: source_model.SourceDoc
    workspace: DocsWorkspaceConfig | None = None
    parent_ids: dict[str, str] | None = None

    def request_target(self) -> dict[str, str]:
        target = {"doc_id": self.doc_id}
        if self.collection:
            target["collection"] = self.collection
        return target


@dataclass(frozen=True)
class ManagedDocumentCollection:
    collection: str
    parent_config: DocsStageConfig
    document_config: DocsStageConfig | DocsCollectionConfig
    source_root: Path
    workspace: DocsWorkspaceConfig | None = None

    def request_target(self) -> dict[str, str]:
        target = {}
        if self.collection:
            target["collection"] = self.collection
        return target


@dataclass(frozen=True)
class ManagedDocumentPath:
    target: dict[str, str]
    owner: ManagedDocumentCollection
    path: Path
    parent_ids: dict[str, str] | None


def required_target_text(value: Any, *, field: str, lowercase: bool = False) -> str:
    if not isinstance(value, str):
        raise ValueError(f"{field} must be a non-blank string")
    normalized = value.strip()
    if not normalized:
        raise ValueError(f"{field} is required")
    return normalized.lower() if lowercase else normalized


def normalize_managed_document_target(target: Mapping[str, Any]) -> dict[str, str]:
    if not isinstance(target, Mapping):
        raise ValueError("managed document target must be an object")
    keys = frozenset(target)
    if keys not in {PARENT_TARGET_KEYS, NAMED_DOCUMENT_TARGET_KEYS}:
        raise ValueError(
            "managed document target must contain doc_id, "
            "with collection only for a collection document"
        )
    normalized = {
        "doc_id": required_target_text(target.get("doc_id"), field="doc_id"),
    }
    if "collection" in target:
        normalized["collection"] = required_target_text(
            target.get("collection"),
            field="collection",
            lowercase=True,
        )
    if not is_document_id(normalized["doc_id"], collection=normalized.get("collection", "")):
        raise ValueError("doc_id must use the exact identity for its collection")
    return normalized


def normalize_managed_document_collection_target(
    target: Mapping[str, Any],
) -> dict[str, str]:
    if not isinstance(target, Mapping):
        raise ValueError("managed document collection target must be an object")
    keys = frozenset(target)
    if keys not in {
        PARENT_COLLECTION_TARGET_KEYS,
        NAMED_COLLECTION_TARGET_KEYS,
    }:
        raise ValueError(
            "managed document collection target must be empty or contain only collection"
        )
    normalized = {}
    if "collection" in target:
        normalized["collection"] = required_target_text(
            target.get("collection"),
            field="collection",
            lowercase=True,
        )
    return normalized


def managed_document_target_request(request: Mapping[str, Any]) -> dict[str, Any]:
    if "stage" in request:
        raise ValueError("stage is retired from document requests")
    if "scope" in request:
        raise ValueError("scope is retired; document requests require doc_id and optional collection")
    if "sub_scope" in request:
        raise ValueError("sub_scope is retired; use collection")
    target = {
        "doc_id": request.get("doc_id"),
    }
    if "collection" in request:
        target["collection"] = request.get("collection")
    return target


def resolve_managed_document_collection(
    repo_root: Path,
    *,
    collection: Any | None = None,
    require_existing_source_root: bool = True,
    config: DocsStageConfig | None = None,
) -> ManagedDocumentCollection:
    """Resolve the configured destination; creation skips directory preflight."""
    workspace = load_docs_workspace_config(repo_root) if config is None else None
    parent_config = select_workspace_stage(workspace, "working") if workspace is not None else config

    normalized_collection = ""
    document_config: DocsStageConfig | DocsCollectionConfig = parent_config
    if collection is not None:
        normalized_collection = required_target_text(
            collection,
            field="collection",
            lowercase=True,
        )
        if not COLLECTION_ID_PATTERN.fullmatch(normalized_collection):
            raise ValueError("collection must identify one configured collection")
        matching = [
            candidate
            for candidate in parent_config.collections
            if candidate.collection == normalized_collection
        ]
        if not matching:
            raise ValueError(
                f"unknown collection {normalized_collection!r}"
            )
        document_config = matching[0]

    source_root = resolve_workspace_path(repo_root, document_source_path(document_config)).resolve()
    if not source_root.is_relative_to(parent_config.workspace_root.path):
        raise ValueError("source root escapes the configured Docs workspace")
    if require_existing_source_root and not source_root.is_dir():
        target_label = normalized_collection or 'ordinary documents'
        raise FileNotFoundError(f"source root not found for managed document target {target_label}")
    return ManagedDocumentCollection(
        collection=normalized_collection,
        parent_config=parent_config,
        document_config=document_config,
        source_root=source_root,
        workspace=workspace,
    )


def resolve_managed_document_collection_target(
    repo_root: Path,
    target: Mapping[str, Any],
) -> ManagedDocumentCollection:
    normalized = normalize_managed_document_collection_target(target)
    return resolve_managed_document_collection(
        repo_root,
        collection=normalized.get("collection"),
    )


def confined_source_path(source_root: Path, candidate: Path) -> Path:
    if candidate.is_symlink():
        raise ValueError("Document source must not be a symlink")
    resolved = candidate.resolve()
    try:
        resolved.relative_to(source_root)
    except ValueError as exc:
        raise ValueError("source path escapes configured document root") from exc
    if not resolved.is_file():
        raise FileNotFoundError(
            f"managed source document {candidate.stem!r} was not found"
        )
    return resolved


def confined_document_path(source_root: Path, doc_id: str) -> Path:
    if doc_id in {".", ".."} or "/" in doc_id or "\\" in doc_id or "\0" in doc_id:
        raise ValueError("doc_id must identify one direct-child source document")
    return confined_source_path(source_root, source_root / f"{doc_id}.md")


def source_doc_from_path(
    *,
    path: Path,
    requested_doc_id: str | None = None,
    collection: str = "",
    report_contract: ReportSourceContract | None = None,
) -> source_model.SourceDoc:
    source_text = path.read_bytes().decode("utf-8")
    parts = source_model.parse_source_parts(source_text, source_name=path.name, strict=True)
    front_matter, body = parts.metadata, parts.body
    existing_doc_id = front_matter.get("doc_id")
    if not isinstance(existing_doc_id, str):
        raise ValueError("managed source doc_id must be a string")
    if not existing_doc_id:
        label = requested_doc_id or path.name
        raise ValueError(f"managed source document {label!r} is missing front-matter doc_id")
    if requested_doc_id is not None and existing_doc_id != requested_doc_id:
        raise ValueError(
            f"managed source front-matter doc_id {existing_doc_id!r} "
            f"does not match requested doc_id {requested_doc_id!r}"
        )
    if front_matter.get("collection") == "catalogue":
        title = front_matter["title"]
    elif source_model.has_empty_concept_title(front_matter, collection):
        title = ""
    else:
        title = str(front_matter.get("title") or source_model.humanize(existing_doc_id)).strip() or existing_doc_id
    report = (
        source_model.parse_document_report(
            source_text,
            front_matter,
            body,
            source_name=path.as_posix(),
            contract=report_contract,
        )
        if report_contract is not None
        else None
    )
    return source_model.SourceDoc(
        path=path,
        source_text=source_text,
        front_matter=dict(front_matter),
        body=body,
        doc_id=existing_doc_id,
        title=title,
        ui_status=source_model.normalize_ui_status(front_matter.get("ui_status")),
        parent_id="",
        report=report,
        parts=parts,
    )


def resolve_managed_document_path(
    repo_root: Path,
    target: Mapping[str, Any],
) -> ManagedDocumentPath:
    """Resolve one existing, confined source path using its configured identity."""
    normalized = normalize_managed_document_target(target)
    collection = resolve_managed_document_collection(
        repo_root,
        collection=normalized.get("collection"),
    )
    parent_ids = None
    if not collection.collection:
        parent_ids = tree_parent_ids(read_index_order(index_order_path(collection.parent_config)))
        if normalized["doc_id"] not in parent_ids:
            raise FileNotFoundError(
                f"managed source document {normalized['doc_id']!r} was not found"
            )
    path = confined_document_path(collection.source_root, normalized["doc_id"])
    return ManagedDocumentPath(normalized, collection, path, parent_ids)


def resolve_managed_document_target(
    repo_root: Path,
    target: Mapping[str, Any],
) -> ManagedDocumentTarget:
    source = resolve_managed_document_path(repo_root, target)
    collection = source.owner
    document = source_doc_from_path(
        path=source.path, requested_doc_id=source.target["doc_id"], collection=collection.collection,
    )
    parent_ids = source.parent_ids
    if parent_ids is not None:
        document.parent_id = parent_ids[document.doc_id]
    return ManagedDocumentTarget(
        collection=collection.collection,
        doc_id=document.doc_id,
        parent_config=collection.parent_config,
        document_config=collection.document_config,
        source_root=collection.source_root,
        document=document,
        workspace=collection.workspace,
        parent_ids=parent_ids,
    )


def committed_document_record(
    front_matter: Mapping[str, Any], doc_id: str,
    document_config: DocsStageConfig | DocsCollectionConfig,
    *, collection: str = "", parent_id: str = "", thumbnail: bool | None = None,
) -> dict[str, object]:
    """Project a complete committed summary from validated in-memory source metadata."""
    record: dict[str, object] = {
        "doc_id": doc_id,
        "title": front_matter["title"],
        "summary": " ".join(str(front_matter.get("summary") or "").split()),
        "date": str(front_matter.get("date") or "").strip(),
        "date_display": str(front_matter.get("date_display") or "").strip(),
        "added_date": doc_updated_date(front_matter.get("added_date")),
        "last_updated": doc_updated_date(front_matter.get("last_updated")),
        **subtitle_fields(front_matter, collection),
        **concept_symbol_fields(front_matter, collection),
    }
    if collection and collection != "catalogue":
        record["has_thumbnail"] = has_document_thumbnail(document_config, doc_id) if thumbnail is None else thumbnail
    if source_model.collection_supports_draft(document_config):
        record["draft"] = front_matter["draft"]
    if is_curated_book(document_config):
        for field in ("copied_from_library", "library_sources", "book_edition"):
            if field in front_matter:
                record[field] = front_matter[field]
    if not collection:
        record.update(ui_status=str(front_matter.get("ui_status") or ""), parent_id=parent_id)
    return record


def managed_document_metadata(
    repo_root: Path,
    target: Mapping[str, Any],
) -> dict[str, object]:
    resolved = resolve_managed_document_target(repo_root, target)
    document = resolved.document
    front_matter = document.front_matter
    record = committed_document_record(front_matter, document.doc_id, resolved.document_config, collection=resolved.collection, parent_id=document.parent_id)
    if source_model.collection_supports_draft(resolved.document_config):
        record["draft"] = front_matter["draft"]
    if not resolved.collection:
        record["ui_status"] = document.ui_status
        record["parent_id"] = document.parent_id

    payload: dict[str, object] = {
        "ok": True,
        **resolved.request_target(),
        "record": record,
    }
    from docs_document_placement import document_location_parent_id

    payload["location_parent_id"] = document_location_parent_id(repo_root, resolved)
    if resolved.collection:
        payload["collection"] = resolved.collection
    return payload
