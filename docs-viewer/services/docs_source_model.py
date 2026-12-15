#!/usr/bin/env python3
"""Source-model helpers for Docs Viewer source Markdown files."""

from __future__ import annotations

import datetime as dt
import json
import os
import re
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Mapping, Optional

from docs_index_order import index_order_path, read_index_order, tree_parent_ids

from docs_document_identity import (
    DOC_TIMESTAMP_FORMAT,
    IMMUTABLE_DOC_ID_PATTERN,
    allocate_doc_id,
    current_doc_timestamp,
    doc_id_matches_added_date,
    is_doc_timestamp,
    is_immutable_doc_id,
    is_document_id,
)

from docs_workspace_config import (
    DocsStageConfig,
    DocsCollectionConfig,
    document_source_path,
    is_curated_book,
    path_label,
    resolve_workspace_path,
)
from docs_front_matter import (
    FRONT_MATTER_PATTERN,
    STRICT_FRONT_MATTER_PATTERN,
    FrontMatterField,
    format_front_matter_field,
    normalize_summary,
    read_front_matter_fields,
    rewrite_front_matter_fields,
)
from docs_report_source import (
    ReportDescriptor,
    ReportSourceContractRequired,
    ReportSourceContract,
    build_report_source_contract,
    parse_report_source,
)


SLUG_SEP_PATTERN = re.compile(r"[^a-z0-9]+")
RECENT_EDIT_FRONT_MATTER_FIELDS = ("title", "summary")
BOOK_EDITIONS = ("both", "web", "export")


@dataclass
class SourceDoc:
    path: Path
    source_text: str
    front_matter: Dict[str, Any]
    body: str
    doc_id: str
    title: str
    ui_status: str
    parent_id: str
    report: ReportDescriptor | None = None
    parts: SourceParts | None = None
    # Authoring may supply completed artwork discovery to exact generation.
    has_thumbnail: bool | None = None


@dataclass
class SourceParts:
    prefix: str
    fields: list[FrontMatterField]
    metadata: Dict[str, Any]
    body: str


def humanize(value: str) -> str:
    return " ".join(part.capitalize() for part in re.split(r"[_\-\s]+", value.strip()) if part)


def has_empty_concept_title(front_matter: Mapping[str, Any], collection: str) -> bool:
    return collection == "concepts" and front_matter.get("title") == ""


def slugify(value: str) -> str:
    normalized = SLUG_SEP_PATTERN.sub("-", str(value or "").strip().lower()).strip("-")
    return normalized or "new-doc"


def parse_source_text(raw: str, *, source_name: str = "source", strict: bool = False) -> tuple[Dict[str, Any], str]:
    match = (STRICT_FRONT_MATTER_PATTERN if strict else FRONT_MATTER_PATTERN).match(raw)
    if not match:
        if strict or raw.startswith("---"):
            raise ValueError(f"front matter could not be parsed in {source_name}")
        return {}, raw

    parts = parse_source_parts(raw, source_name=source_name, strict=strict)
    return parts.metadata, parts.body


def parse_source_parts(raw: str, *, source_name: str = "source", strict: bool = False) -> SourceParts:
    """Parse one header and retain its exact field spans for later rewriting."""
    match = (STRICT_FRONT_MATTER_PATTERN if strict else FRONT_MATTER_PATTERN).match(raw)
    if match is None:
        raise ValueError(f"front matter could not be parsed in {source_name}")
    fields = read_front_matter_fields(match.group(1), source_name=source_name, strict=strict)
    front_matter = {field.key: field.value for field in fields}
    return SourceParts(raw[:match.end()], fields, front_matter, raw[match.end():])


def parse_source(path: Path) -> tuple[Dict[str, Any], str]:
    return parse_source_text(path.read_text(encoding="utf-8"), source_name=path.name)


def report_source_contract_for_collection(
    repo_root: Path,
    parent_config: DocsStageConfig,
    document_config: DocsStageConfig | DocsCollectionConfig,
) -> ReportSourceContract:
    """Load the one report registry with exact configured host context."""

    registry_path = repo_root / "docs-viewer/config/reports/reports.json"
    registry_payload = json.loads(registry_path.read_text(encoding="utf-8"))
    return build_report_source_contract(
        registry_payload,
        configured_collection_ids=(item.collection for item in parent_config.collections),
        source_collection_id=str(getattr(document_config, "collection", "") or ""),
    )


def parse_document_report(
    source_text: str,
    front_matter: Mapping[str, Any],
    body: str,
    *,
    source_name: str,
    contract: ReportSourceContract | None,
) -> ReportDescriptor | None:
    """Parse one document report with full-source line diagnostics."""

    body_offset = len(source_text) - len(body)
    line_offset = source_text[:body_offset].count("\n")
    return parse_report_source(
        body,
        front_matter=front_matter,
        source_name=source_name,
        contract=contract,
        line_offset=line_offset,
    )


def parse_collection_document_report(
    repo_root: Path,
    parent_config: DocsStageConfig,
    document_config: DocsStageConfig | DocsCollectionConfig,
    source_text: str,
    *,
    front_matter: Mapping[str, Any],
    body: str,
    source_name: str,
) -> ReportDescriptor | None:
    """Parse one complete candidate through its exact collection contract."""

    try:
        return parse_document_report(source_text, front_matter, body, source_name=source_name, contract=None)
    except ReportSourceContractRequired:
        contract = report_source_contract_for_collection(repo_root, parent_config, document_config)
        return parse_document_report(source_text, front_matter, body, source_name=source_name, contract=contract)


def split_source_text(
    raw: str,
    *,
    source_name: str = "source",
    strict: bool = False,
) -> tuple[str, Dict[str, Any], str]:
    """Return exact front-matter source, parsed metadata, and body."""

    parts = parse_source_parts(raw, source_name=source_name, strict=strict)
    return parts.prefix, parts.metadata, parts.body


def document_collection_front_matter(front_matter: Mapping[str, Any], collection: str) -> Dict[str, Any]:
    """Apply resolved membership and omit ordinary-only status in named collections."""
    updated = dict(front_matter)
    if collection:
        updated["collection"] = collection
        updated.pop("ui_status", None)
    else:
        updated.pop("collection", None)
    return updated


def private_collection_fields(
    front_matter: Mapping[str, Any], config: DocsStageConfig | DocsCollectionConfig,
) -> dict[str, Any]:
    """Keep Working list rows and committed changes aligned without exposing private fields to public readers."""
    if getattr(config, "collection", "") == "project-notes":
        keys = ("project_folder",)
    elif is_curated_book(config):
        keys = ("copied_from_library", "library_sources", "book_edition")
    else:
        return {}
    return {key: front_matter[key] for key in keys if key in front_matter}


def rewrite_source_collection(source_text: str, collection: str) -> str:
    """Apply collection-owned fields while preserving the body and timestamps."""
    prefix, front_matter, body = split_source_text(source_text)
    updated = document_collection_front_matter(front_matter, collection)
    if updated == front_matter:
        return source_text
    return rewrite_front_matter_fields(
        prefix, {"collection": collection} if collection else {},
        remove_fields=("ui_status",) if collection else ("collection",),
    ) + body


def new_document_source(
    path: Path, doc_id: str, title: str, body: str, *,
    config: DocsStageConfig | DocsCollectionConfig, timestamp: str, project_folder: str | None = None,
) -> SourceDoc:
    """Construct source from resolved identity and fields, without planning a request."""
    metadata = {"doc_id": doc_id, "title": title, "added_date": timestamp}
    collection = getattr(config, "collection", "")
    if project_folder is not None:
        metadata["project_folder"] = project_folder
    if collection_supports_draft(config):
        metadata["draft"] = True
    if is_curated_book(config):
        heading = f"# {title}"
        body = body.lstrip("\r\n")
        first_line, newline, remaining = body.partition("\n")
        if first_line.rstrip() == heading:
            body = heading + newline + remaining
        else:
            body = heading + ("\n\n" + body if body else "\n")
    metadata = advance_doc_front_matter(metadata, timestamp=timestamp)
    metadata = document_collection_front_matter(metadata, collection)
    body = body if body.startswith("\n") else "\n" + body
    return SourceDoc(
        path=path, source_text=format_source(metadata, body), front_matter=metadata,
        body=body, doc_id=doc_id, title=title, ui_status="", parent_id="",
    )


def format_source(front_matter: Dict[str, Any], body: str, *, collection: str | None = None) -> str:
    if collection is not None:
        front_matter = document_collection_front_matter(front_matter, collection)
    preferred_order = [
        "doc_id",
        "title",
        "subtitle",
        "collection",
        "project_folder",
        "date",
        "date_display",
        "added_date",
        "last_updated",
        "summary",
        "ui_status",
        "folder_path",
        "work_id",
        "parent_id",
        "draft",
    ]
    ordered_keys = [key for key in preferred_order if key in front_matter]
    ordered_keys.extend(sorted(key for key in front_matter.keys() if key not in ordered_keys))
    lines = ["---"]
    for key in ordered_keys:
        lines.append(format_front_matter_field(key, front_matter[key]))
    lines.append("---")
    normalized_body = body if body.startswith("\n") else "\n" + body
    return "\n".join(lines) + normalized_body


def write_text_atomic(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=f"{path.name}.", suffix=".tmp", dir=str(path.parent))
    temp_path = Path(temp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(text)
        os.replace(temp_path, path)
    finally:
        if temp_path.exists():
            try:
                temp_path.unlink()
            except OSError:
                pass


def write_bytes_atomic(path: Path, content: bytes) -> None:
    """Atomically replace one source file with exact bytes."""

    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=f"{path.name}.", suffix=".tmp", dir=str(path.parent))
    temp_path = Path(temp_name)
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(content)
        os.replace(temp_path, path)
    finally:
        if temp_path.exists():
            try:
                temp_path.unlink()
            except OSError:
                pass


def write_text_atomic_new(path: Path, text: str) -> None:
    """Atomically create one text file while refusing an existing destination."""

    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=f"{path.name}.", suffix=".tmp", dir=str(path.parent))
    temp_path = Path(temp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(text)
        try:
            os.link(temp_path, path)
        except FileExistsError as exc:
            raise FileExistsError(f"source path already exists: {path.name}") from exc
    finally:
        if temp_path.exists():
            try:
                temp_path.unlink()
            except OSError:
                pass


def advance_doc_front_matter(
    front_matter: Dict[str, Any],
    *,
    timestamp: Optional[str] = None,
) -> Dict[str, Any]:
    """Return copied front matter with one canonical document write timestamp."""

    next_timestamp = str(timestamp or current_doc_timestamp()).strip()
    if not is_doc_timestamp(next_timestamp):
        raise ValueError("document write timestamp must use YYYY-MM-DD HH:MM:SS")
    updated_front_matter = dict(front_matter)
    updated_front_matter["added_date"] = str(
        updated_front_matter.get("added_date")
        or updated_front_matter.get("last_updated")
        or next_timestamp
    ).strip()
    updated_front_matter["last_updated"] = next_timestamp
    return updated_front_matter


def recent_edit_content(front_matter: Dict[str, Any], body: str) -> tuple[str, str, str]:
    """Return only the canonical source values that make a document recently edited."""

    return (
        str(body),
        str(front_matter.get(RECENT_EDIT_FRONT_MATTER_FIELDS[0]) or "").strip(),
        normalize_summary(front_matter.get(RECENT_EDIT_FRONT_MATTER_FIELDS[1])),
    )


def strictly_later_doc_timestamp(
    previous_timestamp: Any,
    candidate_timestamp: Any,
) -> str:
    """Return a full candidate timestamp strictly after a comparable previous value."""

    candidate_text = str(candidate_timestamp or "").strip()
    if not is_doc_timestamp(candidate_text):
        raise ValueError("candidate document timestamp must use YYYY-MM-DD HH:MM:SS")
    previous_text = str(previous_timestamp or "").strip()
    if not is_doc_timestamp(previous_text):
        return candidate_text

    previous_value = dt.datetime.strptime(previous_text, DOC_TIMESTAMP_FORMAT)
    candidate_value = dt.datetime.strptime(candidate_text, DOC_TIMESTAMP_FORMAT)
    if candidate_value > previous_value:
        return candidate_text
    return (previous_value + dt.timedelta(seconds=1)).strftime(DOC_TIMESTAMP_FORMAT)


def advance_front_matter_for_recent_edit(
    previous_front_matter: Dict[str, Any],
    previous_body: str,
    updated_front_matter: Dict[str, Any],
    updated_body: str,
    *,
    timestamp: Optional[str] = None,
) -> Dict[str, Any]:
    """Advance last_updated only when body, title, or summary changed."""

    if recent_edit_content(previous_front_matter, previous_body) == recent_edit_content(
        updated_front_matter,
        updated_body,
    ):
        return dict(updated_front_matter)
    return advance_doc_front_matter(updated_front_matter, timestamp=timestamp)


def rewrite_front_matter_source_timestamp(
    front_matter_source: str,
    front_matter: Dict[str, Any],
    *,
    timestamp: Optional[str] = None,
) -> str:
    """Advance timestamp fields while preserving other raw front-matter lines."""

    updated_front_matter = advance_doc_front_matter(front_matter, timestamp=timestamp)
    return rewrite_front_matter_fields(front_matter_source, {
        key: updated_front_matter[key] for key in ("added_date", "last_updated")
    })


def front_matter_boolean(front_matter: Dict[str, Any], key: str, default: bool) -> bool:
    if key not in front_matter:
        return default
    value = front_matter[key]
    if isinstance(value, bool):
        return value
    return str(value or "").strip().lower() not in {"false", "0", "no", "off"}


def normalize_ui_status(value: Any) -> str:
    """Keep ordinary-document status as free text, independent of draft readiness."""
    return str(value or "").strip()


def collection_supports_draft(config: DocsStageConfig | DocsCollectionConfig) -> bool:
    """Working documents support draft authoring except Catalogue Works."""
    return config.stage == "working" and getattr(config, "collection", "") != "catalogue"


def validate_document_status_front_matter(
    front_matter: Dict[str, Any],
    *,
    collection_config: DocsStageConfig | DocsCollectionConfig,
    source_name: str,
) -> None:
    """Require explicit source readiness independently of free-text visual status."""

    if is_curated_book(collection_config) and front_matter.get("book_edition", "both") not in BOOK_EDITIONS:
        raise ValueError(f"book_edition must be both, web or export in {source_name}")

    if "sub-scope" in front_matter or "sub_scope" in front_matter:
        raise ValueError(f"sub-scope front matter is retired; use collection: {source_name}")
    if collection_config.stage not in {"working", "preview"}:
        raise ValueError(f"draft front matter requires a workflow stage: {source_name}")
    if getattr(collection_config, "collection", "") == "catalogue":
        if "draft" in front_matter:
            raise ValueError(f"Catalogue documents must omit draft in {source_name}")
        if "work_id" in front_matter:
            raise ValueError(f"Catalogue Work identity must use doc_id in {source_name}")
    elif "draft" not in front_matter or not isinstance(front_matter["draft"], bool):
        raise ValueError(f"draft front matter must be an explicit boolean in {source_name}")
    if "viewable" in front_matter:
        raise ValueError(
            f"legacy viewable front matter is not supported in {source_name}; "
            "use Working draft status and the publication ignore list"
        )
    if "publishable" in front_matter:
        raise ValueError(f"publishable front matter is retired; use the Working publication ignore list: {source_name}")


def document_markdown_paths(root: Path) -> list[Path]:
    paths = sorted(root.glob("**/*.md"))
    nested_paths = [path for path in paths if path.parent != root]
    if nested_paths:
        nested = ", ".join(path.relative_to(root).as_posix() for path in nested_paths)
        raise ValueError(f"Nested markdown docs are not supported under {root}; move these files to the collection root: {nested}")
    return paths


def load_document_collection_docs_for_config(
    repo_root: Path,
    parent_config: DocsStageConfig,
    document_config: DocsStageConfig | DocsCollectionConfig,
    *,
    filenames: list[str] | None = None,
) -> list[SourceDoc]:
    """Load a configured collection or selected filenames through its source owner.

    A selected read omits deleted paths and leaves whole-collection parent
    validation to the builder, which has the saved membership metadata.
    """

    root = resolve_workspace_path(repo_root, document_source_path(document_config))
    collection = str(getattr(document_config, "collection", "") or "").strip()
    if not root.is_dir():
        resolved_collection = collection or "ordinary documents"
        raise ValueError(f"missing source root for {document_config.stage}/{resolved_collection}: {root}")

    parent_ids = tree_parent_ids(read_index_order(index_order_path(parent_config))) if not collection else {}
    report_contract: ReportSourceContract | None = None
    docs: list[SourceDoc] = []
    if not collection:
        paths = []
        for doc_id in parent_ids:
            if not is_immutable_doc_id(doc_id):
                raise ValueError(f"Invalid document ID in index-order.json: {doc_id}")
            path = root / f"{doc_id}.md"
            if path.is_symlink():
                raise ValueError(f"Document source must not be a symlink: {path.name}")
            if filenames is None or path.name in filenames:
                paths.append(path)
    elif filenames is None:
        paths = document_markdown_paths(root)
    else:
        paths = []
        for filename in sorted(set(filenames)):
            path = root / filename
            if path.parent != root or path.suffix != ".md" or path.is_symlink():
                raise ValueError(f"Selected document must be a Markdown file inside its collection: {filename}")
            if path.is_file():
                paths.append(path)
    for path in paths:
        source_text = path.read_bytes().decode("utf-8")
        front_matter, body = parse_source_text(
            source_text,
            source_name=path.name,
        )
        doc_id = str(front_matter.get("doc_id") or "").strip()
        if not doc_id:
            raise ValueError(f"missing required doc_id in {path.relative_to(root).as_posix()}")
        if doc_id != path.stem:
            raise ValueError(f"Selected source identity does not match its filename: {path.name}")
        if not is_document_id(doc_id, collection=collection):
            raise ValueError(f"Invalid document ID in {path.name}")
        if collection == "catalogue":
            title = front_matter["title"]
            if not isinstance(title, str):
                raise ValueError(f"Catalogue document {doc_id} title must be a string")
        elif has_empty_concept_title(front_matter, collection):
            title = ""
        else:
            title = str(front_matter.get("title") or humanize(doc_id or path.stem)).strip() or doc_id
        ui_status = normalize_ui_status(front_matter.get("ui_status"))
        parent_id = parent_ids[doc_id] if not collection else ""
        validate_document_status_front_matter(
            front_matter,
            collection_config=document_config,
            source_name=path.name,
        )
        try:
            report = parse_document_report(
                source_text,
                front_matter,
                body,
                source_name=path_label(repo_root, path),
                contract=report_contract,
            )
        except ReportSourceContractRequired:
            report_contract = report_source_contract_for_collection(
                repo_root,
                parent_config,
                document_config,
            )
            report = parse_document_report(
                source_text,
                front_matter,
                body,
                source_name=path_label(repo_root, path),
                contract=report_contract,
            )
        docs.append(
            SourceDoc(
                path=path,
                source_text=source_text,
                front_matter=dict(front_matter),
                body=body,
                doc_id=doc_id,
                title=title,
                ui_status=ui_status,
                parent_id=parent_id,
                report=report,
            )
        )
    validate_collection_docs(
        docs,
        allow_unknown_parent_ids=parent_config.allow_unresolved_parent_ids or filenames is not None,
    )
    return docs


def load_stage_docs_for_config(repo_root: Path, config: DocsStageConfig) -> list[SourceDoc]:
    return load_document_collection_docs_for_config(repo_root, config, config)


def validate_collection_docs(docs: list[SourceDoc], *, allow_unknown_parent_ids: bool = False) -> None:
    id_seen: dict[str, SourceDoc] = {}
    for doc in docs:
        if doc.doc_id in id_seen:
            raise ValueError(f"Duplicate doc_id {doc.doc_id!r} in the document collection")
        id_seen[doc.doc_id] = doc

    for doc in docs:
        if doc.parent_id and doc.parent_id not in id_seen:
            if allow_unknown_parent_ids:
                continue
            raise ValueError(f"Unknown parent_id {doc.parent_id!r} for doc {doc.doc_id!r}")


def subtree_docs_in_tree_order(docs: list[SourceDoc], root_doc_id: str) -> list[SourceDoc]:
    docs_by_id = {doc.doc_id: doc for doc in docs}
    root = docs_by_id.get(root_doc_id)
    if root is None:
        raise FileNotFoundError(f"doc {root_doc_id!r} not found")

    children_by_parent: dict[str, list[SourceDoc]] = {}
    for doc in docs:
        children_by_parent.setdefault(doc.parent_id, []).append(doc)
    ordered: list[SourceDoc] = []
    seen: set[str] = set()

    def append_subtree(doc: SourceDoc) -> None:
        if doc.doc_id in seen:
            return
        seen.add(doc.doc_id)
        ordered.append(doc)
        for child in children_by_parent.get(doc.doc_id, []):
            append_subtree(child)

    append_subtree(root)
    return ordered


def descendant_doc_ids(docs: list[SourceDoc], doc_id: str) -> set[str]:
    children_by_parent: dict[str, list[SourceDoc]] = {}
    for doc in docs:
        children_by_parent.setdefault(doc.parent_id, []).append(doc)

    seen: set[str] = set()
    stack = [doc_id]
    while stack:
        current = stack.pop()
        for child in children_by_parent.get(current, []):
            if child.doc_id in seen:
                continue
            seen.add(child.doc_id)
            stack.append(child.doc_id)
    return seen


def rewrite_doc_source(doc: SourceDoc, front_matter_updates: Dict[str, Any]) -> str:
    updated_front_matter = dict(doc.front_matter)
    for key, value in front_matter_updates.items():
        if value is None:
            updated_front_matter.pop(key, None)
        else:
            updated_front_matter[key] = value
    updated_front_matter.pop("sort_order", None)
    updated_front_matter = advance_front_matter_for_recent_edit(
        doc.front_matter,
        doc.body,
        updated_front_matter,
        doc.body,
    )
    return format_source(updated_front_matter, doc.body)
