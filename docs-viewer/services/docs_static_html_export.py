#!/usr/bin/env python3
"""Export selected generated collection documents as standalone static HTML."""

from __future__ import annotations

import hashlib
import hmac
import html
from html.parser import HTMLParser
import json
import os
import re
import stat as stat_module
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from typing import Any, Mapping
from urllib.parse import parse_qs, quote as quote_url_path, urlencode, urlsplit

from docs_static_html_export_media import SnapshotMediaPlan, plan_snapshot_media
from docs_catalogue_static import CatalogueStaticInputs, prepare_catalogue_document
from docs_workspace_config import (
    load_docs_workspace_config,
    normalize_collection_id,
    resolve_location_path,
    select_workspace_stage,
)
from studio.shared.python.external_workspace_paths import (
    ExternalWorkspaceRoot,
    PROJECTS_BASE_DIR_ENV,
    SITE_WORKSPACE_SUBDIR,
    resolve_external_workspace_root,
)


SNAPSHOT_SCHEMA_VERSION = "docs_static_html_snapshot_v3"
SNAPSHOT_PREVIEW_SCHEMA_VERSION = "docs_static_html_snapshot_preview_v2"
SNAPSHOT_APPLY_SCHEMA_VERSION = "docs_static_html_snapshot_apply_v2"
SNAPSHOT_PROVENANCE_FILENAME = "snapshot.json"
SAFE_DOC_ID_PATTERN = re.compile(r"\A[a-z0-9][a-z0-9_-]*\Z")
REVISION_PATTERN = re.compile(r"\A[0-9a-f]{64}\Z")
ISO_DATE_PATTERN = re.compile(r"\A[0-9]{4}-[0-9]{2}-[0-9]{2}\Z")
HREF_PATTERN = re.compile(r"""(?P<prefix>\bhref\s*=\s*)(?P<quote>["'])(?P<url>.*?)(?P=quote)""", re.IGNORECASE)
UNSAFE_FOLDER_CHARACTER_PATTERN = re.compile(r'[<>:"/\\|?*\x00-\x1f]')
WINDOWS_RESERVED_FOLDER_NAMES = frozenset(
    {"CON", "PRN", "AUX", "NUL", *(f"COM{index}" for index in range(1, 10)), *(f"LPT{index}" for index in range(1, 10))}
)
MAX_SNAPSHOT_LABEL_BYTES = 180
DOCS_EXPORT_WORKSPACE_SUBDIR = SITE_WORKSPACE_SUBDIR / "docs-export"
IGNORED_HOST_METADATA_FILENAMES = frozenset({".DS_Store"})


@dataclass(frozen=True)
class StaticHtmlSnapshotPlan:
    collection: str
    title: str
    viewer_base_url: str
    doc_ids: tuple[str, ...]
    selection_kind: str
    default_doc_id: str
    export_date: str
    folder_name: str
    export_root: Path
    destination_root: Path
    destination_label: str
    documents: list[dict[str, Any]]
    doc_payloads: dict[str, dict[str, Any]]
    document_paths: dict[str, Path]
    media_plan: SnapshotMediaPlan
    plan_revision: str
    target_state: str
    target_revision: str


class StaticHtmlSnapshotApplyConflict(ValueError):
    """A stale or unsafe snapshot apply that requires a fresh preview."""

    def __init__(self, message: str, *, plan: StaticHtmlSnapshotPlan | None = None) -> None:
        super().__init__(message)
        self.payload = {
            "ok": False,
            "schema_version": SNAPSHOT_APPLY_SCHEMA_VERSION,
            "operation": "apply",
            "conflict": True,
            "requires_preview": True,
            "error": message,
        }
        if plan is not None:
            self.payload.update(
                {
                    "collection": plan.collection,
                    "doc_ids": list(plan.doc_ids),
                    "destination_label": plan.destination_label,
                    "target_state": plan.target_state,
                }
            )


def resolve_docs_export_workspace() -> ExternalWorkspaceRoot:
    try:
        return resolve_external_workspace_root(DOCS_EXPORT_WORKSPACE_SUBDIR, require_exists=False)
    except ValueError as exc:
        if f"{PROJECTS_BASE_DIR_ENV} is required" in str(exc):
            raise ValueError(f"{PROJECTS_BASE_DIR_ENV} is required for static HTML export") from exc
        raise


def validate_destination_path(path: Path, *, export_root: Path) -> None:
    resolved_parent = path.parent.resolve()
    if resolved_parent != export_root:
        raise ValueError(f"export destination must be under {export_root}")
    if path.name in {"", ".", ".."}:
        raise ValueError("export destination must include a snapshot folder")


def load_snapshot_metadata(path: Path) -> dict[str, Any]:
    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, dict):
        raise ValueError(f"{path.name} must contain a JSON object")
    if not isinstance(payload.get("docs"), list):
        raise ValueError(f"{path.name} must contain docs array")
    return payload


def validate_doc_id_for_html_filename(doc_id: str) -> str:
    value = str(doc_id or "").strip()
    if not SAFE_DOC_ID_PATTERN.fullmatch(value):
        raise ValueError(f"doc_id is not a safe HTML filename: {value!r}")
    return value


def load_doc_payload(payload_root: Path, doc_id: str) -> dict[str, Any]:
    """Read a generated payload for an ID already accepted at the request boundary."""
    return json.loads((payload_root / f"{doc_id}.json").read_text(encoding="utf-8"))


def normalize_snapshot_doc_ids(value: Any, available_doc_ids: list[str]) -> tuple[str, ...]:
    """Validate exact checked IDs and return them in generated manifest order."""

    if not isinstance(value, list) or not value:
        raise ValueError("doc_ids must be a non-empty array")
    requested: list[str] = []
    seen: set[str] = set()
    for item in value:
        doc_id = validate_doc_id_for_html_filename(str(item or "").strip())
        if doc_id in seen:
            raise ValueError(f"duplicate doc_id in snapshot selection: {doc_id}")
        seen.add(doc_id)
        requested.append(doc_id)
    available = set(available_doc_ids)
    unknown = sorted(set(requested) - available)
    if unknown:
        raise ValueError(f"doc_ids are not in the selected generated collection: {', '.join(unknown)}")
    requested_set = set(requested)
    return tuple(doc_id for doc_id in available_doc_ids if doc_id in requested_set)


def _truncate_utf8(value: str, byte_limit: int) -> str:
    encoded = value.encode("utf-8")
    if len(encoded) <= byte_limit:
        return value
    return encoded[:byte_limit].decode("utf-8", errors="ignore").rstrip(" .")


def normalize_snapshot_folder_label(value: Any) -> str:
    """Return a portable, deterministic snapshot folder base label."""

    label = unicodedata.normalize("NFC", str(value or ""))
    label = UNSAFE_FOLDER_CHARACTER_PATTERN.sub("-", label)
    label = re.sub(r"\s+", " ", label).strip(" .")
    if not label or label in {".", ".."}:
        label = "snapshot"
    if label.split(".", 1)[0].upper() in WINDOWS_RESERVED_FOLDER_NAMES:
        label = f"{label} snapshot"
    return _truncate_utf8(label, MAX_SNAPSHOT_LABEL_BYTES) or "snapshot"


def snapshot_folder_name(base_label: Any, export_date: date) -> str:
    return f"{normalize_snapshot_folder_label(base_label)} - {export_date.isoformat()}"


def snapshot_selection_kind(doc_ids: tuple[str, ...], available_doc_ids: list[str]) -> str:
    if len(doc_ids) == len(available_doc_ids):
        return "complete"
    if len(doc_ids) == 1:
        return "single"
    return "partial"


def snapshot_document_paths(doc_payloads: Mapping[str, Mapping[str, Any]]) -> dict[str, Path]:
    """Place a single title-named page at the root, reserving portable.html."""
    if len(doc_payloads) == 1:
        doc_id, payload = next(iter(doc_payloads.items()))
        label = normalize_snapshot_folder_label(payload["title"])
        if label.casefold() == "portable":
            label += " - document"
        return {doc_id: Path(f"{label}.html")}
    return {doc_id: Path("docs") / f"{doc_id}.html" for doc_id in doc_payloads}


def _revision(payload: Any) -> str:
    encoded = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _file_sha256(path: Path, initial_stat: os.stat_result) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    final_stat = path.lstat()
    if _stat_identity(final_stat) != _stat_identity(initial_stat):
        raise ValueError("export destination changed during preview; preview again")
    return digest.hexdigest()


def _stat_identity(path_stat: os.stat_result) -> tuple[int, int, int, int, int, int]:
    return (
        path_stat.st_mode,
        path_stat.st_size,
        path_stat.st_mtime_ns,
        path_stat.st_ctime_ns,
        path_stat.st_dev,
        path_stat.st_ino,
    )


def is_ignored_host_metadata(path: Path) -> bool:
    return (
        path.name in IGNORED_HOST_METADATA_FILENAMES
        and not path.is_symlink()
        and path.is_file()
    )


def _target_entry_state(path: Path, relative_path: Path) -> list[dict[str, Any]]:
    path_stat = path.lstat()
    common = {
        "path": relative_path.as_posix() if relative_path.parts else ".",
        "mode": path_stat.st_mode,
        "size": path_stat.st_size,
        "mtime_ns": path_stat.st_mtime_ns,
        "ctime_ns": path_stat.st_ctime_ns,
        "device": path_stat.st_dev,
        "inode": path_stat.st_ino,
    }
    if path.is_symlink():
        target = os.readlink(path)
        if _stat_identity(path.lstat()) != _stat_identity(path_stat):
            raise ValueError("export destination changed during preview; preview again")
        return [{**common, "kind": "symlink", "target": target}]
    if stat_module.S_ISDIR(path_stat.st_mode):
        entries = [{**common, "kind": "directory"}]
        for child in sorted(path.iterdir(), key=lambda item: item.name):
            if is_ignored_host_metadata(child):
                continue
            entries.extend(_target_entry_state(child, relative_path / child.name))
        if _stat_identity(path.lstat()) != _stat_identity(path_stat):
            raise ValueError("export destination changed during preview; preview again")
        return entries
    if stat_module.S_ISREG(path_stat.st_mode):
        return [{**common, "kind": "file", "sha256": _file_sha256(path, path_stat)}]
    return [{**common, "kind": "special"}]


def snapshot_target_revision(path: Path, state: str) -> str:
    if state == "absent":
        return _revision({"state": state})
    try:
        entries = _target_entry_state(path, Path())
    except OSError as exc:
        raise ValueError("could not inspect export destination; resolve filesystem permissions and preview again") from exc
    normalized_entries = [
        {
            key: value
            for key, value in entry.items()
            if key not in {"size", "mtime_ns", "ctime_ns"} or entry.get("kind") != "directory"
        }
        for entry in entries
    ]
    return _revision({"state": state, "entries": normalized_entries})


def inspect_snapshot_destination(destination_root: Path) -> tuple[str, str]:
    if not os.path.lexists(destination_root):
        state = "absent"
    elif destination_root.is_symlink() or not destination_root.is_dir():
        state = "non_directory"
    else:
        state = "directory"
    return state, snapshot_target_revision(destination_root, state)


def _snapshot_plan_revision(
    *,
    collection: str,
    title: str,
    viewer_base_url: str,
    doc_ids: tuple[str, ...],
    export_date: str,
    folder_name: str,
    default_doc_id: str,
    documents: list[dict[str, Any]],
    doc_payloads: dict[str, dict[str, Any]],
    document_paths: dict[str, Path],
    media_plan: SnapshotMediaPlan,
) -> str:
    return _revision(
        {
            "collection": collection,
            "title": title,
            "viewer_base_url": viewer_base_url,
            "doc_ids": doc_ids,
            "export_date": export_date,
            "folder_name": folder_name,
            "default_doc_id": default_doc_id,
            "documents": documents,
            "document_paths": {doc_id: path.as_posix() for doc_id, path in document_paths.items()},
            "titles": {doc_id: doc_payloads[doc_id]["title"] for doc_id in doc_ids},
            "content_sha256": {
                doc_id: hashlib.sha256(doc_payloads[doc_id]["content_html"].encode("utf-8")).hexdigest()
                for doc_id in doc_ids
            },
            "media": media_plan.manifest_records(),
            "external_dependencies": media_plan.external_dependency_records(),
        }
    )


def plan_static_html_snapshot(
    repo_root: Path,
    body: dict[str, Any],
    *,
    export_date: date | None = None,
) -> StaticHtmlSnapshotPlan:
    """Build a write-free exact-selection snapshot plan from generated payloads."""

    for unsupported_field in ("scope", "action", "mode", "include_descendants", "root_doc_id"):
        if unsupported_field in body:
            raise ValueError(f"{unsupported_field} is not supported for static HTML snapshots")
    workspace = load_docs_workspace_config(repo_root)
    config = select_workspace_stage(workspace, "working")
    collection = normalize_collection_id(body.get("collection"), field="collection")
    owner = next((candidate for candidate in config.collections if candidate.collection == collection), None)
    if owner is None:
        raise ValueError(f"unknown collection {collection!r}")
    title = owner.title
    generated_root = resolve_location_path(repo_root, owner.generated.documents.location)
    manifest = load_snapshot_metadata(generated_root / "manage-manifest.json")
    available_doc_ids = [row["doc_id"] for row in manifest["docs"]]
    doc_ids = normalize_snapshot_doc_ids(body.get("doc_ids"), available_doc_ids)
    try:
        doc_payloads = {doc_id: load_doc_payload(generated_root / "by-id", doc_id) for doc_id in doc_ids}
    except FileNotFoundError as exc:
        raise FileNotFoundError(f"selected document payload not found for {collection}") from exc
    inputs = CatalogueStaticInputs(repo_root, workspace)
    if collection == "catalogue":
        inputs.projection.documents.update(doc_payloads)
    work_media = {}
    work_links = {}
    for doc_id, payload in doc_payloads.items():
        prepared = prepare_catalogue_document(payload, inputs, export=True)
        doc_payloads[doc_id] = prepared.payload
        work_media[doc_id] = prepared.media
        work_links[doc_id] = prepared.work_links
    included_doc_ids = set(doc_ids)
    document_paths = snapshot_document_paths(doc_payloads)
    media_plan = plan_snapshot_media(repo_root, owner.media.types if owner.media is not None else {}, doc_payloads,
                                    document_paths=document_paths, work_media=work_media, work_links=work_links,
                                    work_assets=workspace.assets)
    documents = [{"doc_id": row["doc_id"], "title": row["title"]} for row in manifest["docs"] if row["doc_id"] in included_doc_ids]
    selection_kind = snapshot_selection_kind(doc_ids, available_doc_ids)
    selected_date = export_date or datetime.now().astimezone().date()
    if type(selected_date) is not date:
        raise ValueError("export_date must be a date")
    if len(doc_ids) == 1:
        base_label = doc_payloads[doc_ids[0]]["title"]
    elif selection_kind == "complete":
        base_label = title
    else:
        base_label = f"{title} selection"
    folder_name = snapshot_folder_name(base_label, selected_date)
    export_root = resolve_docs_export_workspace().root
    destination_root = export_root / folder_name
    validate_destination_path(destination_root, export_root=export_root)
    default_doc_id = doc_ids[0]
    destination_label_value = f"/{DOCS_EXPORT_WORKSPACE_SUBDIR.as_posix()}/{folder_name}/"
    target_state, target_revision = inspect_snapshot_destination(destination_root)
    plan_revision = _snapshot_plan_revision(
        collection=collection,
        title=title,
        viewer_base_url=workspace.public_viewer_base_url,
        doc_ids=doc_ids,
        export_date=selected_date.isoformat(),
        folder_name=folder_name,
        default_doc_id=default_doc_id,
        documents=documents,
        doc_payloads=doc_payloads,
        document_paths=document_paths,
        media_plan=media_plan,
    )
    return StaticHtmlSnapshotPlan(
        collection=collection,
        title=title,
        viewer_base_url=workspace.public_viewer_base_url,
        doc_ids=doc_ids,
        selection_kind=selection_kind,
        default_doc_id=default_doc_id,
        export_date=selected_date.isoformat(),
        folder_name=folder_name,
        export_root=export_root,
        destination_root=destination_root,
        destination_label=destination_label_value,
        documents=documents,
        doc_payloads=doc_payloads,
        document_paths=document_paths,
        media_plan=media_plan,
        plan_revision=plan_revision,
        target_state=target_state,
        target_revision=target_revision,
    )


def preview_static_html_export(
    repo_root: Path,
    body: dict[str, Any],
    *,
    export_date: date | None = None,
) -> dict[str, Any]:
    plan = plan_static_html_snapshot(repo_root, body, export_date=export_date)
    return {
        "ok": True,
        "schema_version": SNAPSHOT_PREVIEW_SCHEMA_VERSION,
        "operation": "preview",
        "dry_run": True,
        "collection": plan.collection,
        "doc_ids": list(plan.doc_ids),
        "document_count": len(plan.doc_ids),
        "media_count": len(plan.media_plan.items),
        "external_dependency_count": len(plan.media_plan.external_dependencies),
        "selection_kind": plan.selection_kind,
        "default_doc_id": plan.default_doc_id,
        "export_date": plan.export_date,
        "destination_label": plan.destination_label,
        "target_state": plan.target_state,
        "replacement_required": plan.target_state == "directory",
        "replace_allowed": plan.target_state != "non_directory",
        "plan_revision": plan.plan_revision,
        "target_revision": plan.target_revision,
        "summary_text": f"Prepared a {len(plan.doc_ids)}-document snapshot preview for {plan.destination_label}.",
    }


def rewrite_internal_docs_viewer_links(
    html_text: str,
    *,
    collection: str,
    viewer_base_url: str,
    document_links: Mapping[str, str],
    preserve_fragment: bool = True,
) -> str:
    """Resolve selected document links to supplied page or fragment URLs."""
    def replacement(match: re.Match[str]) -> str:
        raw_url = html.unescape(match.group("url"))
        split = urlsplit(raw_url)
        if split.scheme or split.netloc or split.path not in {"", viewer_base_url}:
            return match.group(0)
        params = parse_qs(split.query, keep_blank_values=True)
        if {"scope", "subdoc"} & params.keys():
            return match.group(0)
        if "stage" in params:
            return match.group(0)
        if len(params.get("doc", [])) != 1:
            return match.group(0)
        doc_id = (params.get("doc") or [""])[0]
        if not doc_id:
            return match.group(0)
        target_collection = (params.get("collection") or [""])[0]
        if target_collection != collection or doc_id not in document_links:
            if split.path:
                return match.group(0)
            rewritten = f"{viewer_base_url}{raw_url}"
            quote = match.group("quote")
            return f"{match.group('prefix')}{quote}{html.escape(rewritten, quote=True)}{quote}"
        rewritten = document_links[doc_id]
        if split.fragment and preserve_fragment:
            rewritten += f"#{split.fragment}"
        quote = match.group("quote")
        return f"{match.group('prefix')}{quote}{html.escape(rewritten, quote=True)}{quote}"

    return HREF_PATTERN.sub(replacement, html_text)


class _PortableHtmlImageRewriter(HTMLParser):
    """Replace images while preserving every other rendered HTML event."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.parts: list[str] = []

    def image_placeholder(self, attrs: list[tuple[str, str | None]]) -> str:
        attrs_by_name = {name.lower(): str(value or "") for name, value in attrs}
        alt = " ".join(html.unescape(attrs_by_name.get("alt", "")).split())
        label = f"[image: {alt}]" if alt else "[image]"
        return f'<span class="docsExport__mediaPlaceholder">{html.escape(label)}</span>'

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() == "img":
            self.parts.append(self.image_placeholder(attrs))
            return
        self.parts.append(self.get_starttag_text())

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() == "img":
            self.parts.append(self.image_placeholder(attrs))
            return
        self.parts.append(self.get_starttag_text())

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() != "img":
            self.parts.append(f"</{tag}>")

    def handle_data(self, data: str) -> None:
        self.parts.append(data)

    def handle_entityref(self, name: str) -> None:
        self.parts.append(f"&{name};")

    def handle_charref(self, name: str) -> None:
        self.parts.append(f"&#{name};")

    def handle_comment(self, data: str) -> None:
        self.parts.append(f"<!--{data}-->")

    def handle_decl(self, decl: str) -> None:
        self.parts.append(f"<!{decl}>")

    def handle_pi(self, data: str) -> None:
        self.parts.append(f"<?{data}>")

    def unknown_decl(self, data: str) -> None:
        self.parts.append(f"<![{data}]>")


def replace_images_with_placeholders(html_text: str) -> str:
    parser = _PortableHtmlImageRewriter()
    parser.feed(html_text)
    parser.close()
    return "".join(parser.parts)


def markdown_document_link(payload: dict[str, Any], *, collection: str, viewer_base_url: str) -> str:
    doc_id = payload["doc_id"]
    title = payload["title"]
    escaped_title = title.replace("\\", "\\\\").replace("[", "\\[").replace("]", "\\]")
    query = urlencode({"collection": collection, "doc": doc_id})
    return f"[{escaped_title}]({viewer_base_url}?{query})"


def render_styles_css() -> str:
    panel_css = Path(__file__).resolve().parents[1] / "static/css/docs-viewer-panels.css"
    return """\
:root {
  color-scheme: light;
  --page-bg: #f8f8f5;
  --text: #222;
  --muted: #64635e;
  --border: #d9d6cf;
  --docs-viewer-border-strong: var(--border);
  --link: #1f5f8f;
  --code-bg: #ece9e1;
}

body {
  margin: 0;
  background: var(--page-bg);
  color: var(--text);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  line-height: 1.55;
}

nav,
main {
  width: min(920px, calc(100% - 32px));
  margin: 0 auto;
}

nav {
  padding: 18px 0 0;
}

main {
  padding: 28px 0 56px;
}

a {
  color: var(--link);
}

:is([data-docs-inline-link], .docsViewer__mediaTextLink) > .docsViewer__inlineIcon {
  color: var(--text);
}

a.docsViewer__conceptTileText {
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
  max-inline-size: 100%;
  vertical-align: middle;
}

a.docsViewer__titleSymbol,
a.docsViewer__conceptTileText > .docsViewer__titleSymbol {
  box-sizing: border-box;
  display: inline-grid;
  place-items: center;
  vertical-align: middle;
  min-width: 2.2em;
  min-height: 2.2em;
  padding: 0.15em 0.3em;
  border: 1px solid var(--border);
  border-radius: 0.4em;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.1;
  color: var(--text);
  text-decoration: none;
}

main img {
  max-width: 100%;
  height: auto;
}

.docsViewerFigure {
  display: flow-root;
  clear: both;
  margin-block: 1em;
  overflow-wrap: anywhere;
}

.docsViewerFigure__picture {
  margin: 0;
  max-width: 100%;
}

.docsViewerFigure__picture img,
.docsViewerFigure__imageLink,
.docsViewerFigure__summary,
.docsViewerFigure__title {
  display: block;
}

.docsViewerFigure__picture img {
  width: 100%;
}

.docsViewerFigure--natural-width .docsViewerFigure__picture {
  width: fit-content;
}

.docsViewerFigure__caption {
  contain: inline-size;
  margin-top: 0.4em;
  font-size: 0.875em;
  font-weight: 400;
  font-style: italic;
  text-align: left;
}

.docsViewerFigure__title {
  font-weight: 600;
}

.docsViewerFigure__summary {
  font-size: 0.875em;
  white-space: pre-line;
}

.docsViewerFigure__summary code {
  font-family: ui-monospace, Menlo, Consolas, monospace;
}

.docsViewerFigure--thumbnail .docsViewerFigure__picture {
  width: min(100%, var(--docs-viewer-thumbnail-width, 96px));
}

.docsViewerPanel:has(.docsViewerFigure--thumbnail) {
  container-type: inline-size;
}

@container (min-width: 18rem) {
  .docsViewerPanel .docsViewerFigure--thumbnail:is(.docsViewerFigure--wrap-left, .docsViewerFigure--wrap-right) {
    display: block;
    margin: 0;
  }

  .docsViewerPanel .docsViewerFigure--thumbnail.docsViewerFigure--wrap-left .docsViewerFigure__picture {
    float: left;
    margin: 0.4em 1em 0.5em 0;
  }

  .docsViewerPanel .docsViewerFigure--thumbnail.docsViewerFigure--wrap-right .docsViewerFigure__picture {
    float: right;
    margin: 0.4em 0 0.5em 1em;
  }
}

@media (min-width: 36rem) {
  .docsViewerFigure:not(.docsViewerFigure--full-column, .docsViewerFigure--image-centre) .docsViewerFigure__picture {
    float: left;
    max-width: calc((100% - 1em) / 2);
    margin-right: 1em;
  }

  .docsViewerFigure:is(.docsViewerFigure--image-right, .docsViewerFigure--column-right, .docsViewerFigure--wrap-right) .docsViewerFigure__picture {
    float: right;
    margin-inline: 1em 0;
  }

  .docsViewerFigure:is(.docsViewerFigure--image-right, .docsViewerFigure--column-right, .docsViewerFigure--wrap-right) .docsViewerFigure__summary {
    text-align: right;
  }

  .docsViewerFigure.docsViewerFigure--third .docsViewerFigure__picture {
    max-width: calc((100% - 1em) / 3);
  }
}

h1,
h2,
h3 {
  line-height: 1.2;
}

pre {
  overflow-x: auto;
  padding: 14px;
  border: 1px solid var(--border);
  background: var(--code-bg);
}

code {
  background: var(--code-bg);
  padding: 0.1em 0.25em;
}

pre code {
  padding: 0;
}

.docsExport__tree {
  padding-left: 1.25rem;
}

.docsExport__tree li {
  margin: 0.3rem 0;
}

.docsExport__meta {
  color: var(--muted);
}

.docsExport__referenceToken {
  margin-top: 0.35rem;
  color: var(--muted);
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}

.docsExport__documentFooterRule {
  margin-top: 1.5rem;
  border: 0;
  border-top: 1px solid var(--border);
}

body[data-docs-collection="moments"] :is(nav, main) {
  width: min(50ch, calc(100% - 32px));
}

.docsExport__document:has(> pre.moment-text) {
  --moment-axis: 47%;
}

.docsExport__document:has(> pre.moment-text) > h1:first-child {
  margin: 0 0 0.375rem;
  font-size: 1.25rem;
  line-height: 1.25;
}

.docsExport__document .momentDate {
  margin: 0 0 1.5rem;
  color: var(--muted);
  font-size: 0.875rem;
  line-height: 1.25;
}

.docsExport__document pre.moment-text {
  margin-block-end: 1.5rem;
  padding: 0;
  overflow-x: visible;
  border: 0;
  border-radius: 0;
  background: transparent;
  font-family: inherit;
  white-space: pre-wrap;
}

.docsExport__document pre.moment-text--axis {
  white-space: normal;
}

.docsExport__document .moment-text--axis .axis-group {
  display: block;
  margin-block-end: 1.65rem;
}

.docsExport__document .moment-text--axis .axis-group:last-child {
  margin-block-end: 0;
}

.docsExport__document :is(.moment-axis-line, .moment-text--axis .axis-line) {
  display: grid;
  grid-template-columns: minmax(0, var(--moment-axis)) minmax(0, calc(100% - var(--moment-axis)));
  white-space: nowrap;
}

.docsExport__document :is(.moment-axis-line, .moment-text--axis .axis-line) > :is(.axis-before, .axis-after) {
  min-width: 0;
}

.docsExport__document :is(.moment-axis-line, .moment-text--axis .axis-line) > .axis-before {
  justify-self: end;
  width: max-content;
  padding-right: 0.28em;
  text-align: right;
}

.docsExport__document :is(.moment-axis-line, .moment-text--axis .axis-line) > .axis-after {
  text-align: left;
}

@media (max-width: 40rem) {
  .docsExport__document :is(.moment-axis-line, .moment-text--axis .axis-line) {
    display: inline;
    white-space: normal;
  }

  .docsExport__document :is(.moment-axis-line, .moment-text--axis .axis-line) > :is(.axis-before, .axis-after) {
    display: inline;
    padding: 0;
    text-align: left;
  }

  .docsExport__document :is(.moment-axis-line, .moment-text--axis .axis-line) > .axis-before::after,
  .docsExport__document .moment-text--axis .axis-line:not(:last-child)::after {
    content: " ";
  }
}
""" + panel_css.read_text(encoding="utf-8")


def render_portable_styles_css(styles: str) -> str:
    return styles + """\

.docsExport__portableIndex {
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--border);
}

.docsExport__portableDocument {
  padding-top: 1.5rem;
  scroll-margin-top: 1rem;
}

.docsExport__portableDocument + .docsExport__portableDocument {
  margin-top: 2rem;
  border-top: 1px solid var(--border);
}

.docsExport__mediaPlaceholder {
  color: var(--muted);
  font-style: italic;
}

"""


def render_document_rows(
    rows: list[dict[str, Any]],
    *,
    link_prefix: str = "docs/",
    link_suffix: str = ".html",
) -> str:
    parts = ['<ul class="docsExport__tree">']
    for row in rows:
        doc_id = row["doc_id"]
        title = row["title"]
        target = f"{link_prefix}{doc_id}{link_suffix}"
        parts.append(
            f'<li><a href="{html.escape(target, quote=True)}">{html.escape(title)}</a></li>'
        )
    parts.append("</ul>")
    return "".join(parts)


def render_index_html(documents: list[dict[str, Any]], *, document_count: int, title: str, collection: str) -> str:
    """Render the ordered index with its collection identity for snapshot styling."""
    document_label = "document" if document_count == 1 else "documents"
    return "\n".join(
        [
            "<!doctype html>",
            '<html lang="en">',
            "<head>",
            '  <meta charset="utf-8">',
            '  <meta name="viewport" content="width=device-width, initial-scale=1">',
            f"  <title>{html.escape(title)}</title>",
            '  <link rel="stylesheet" href="styles.css">',
            "</head>",
            f'<body data-docs-collection="{html.escape(collection, quote=True)}">',
            "  <main>",
            f"    <h1>{html.escape(title)}</h1>",
            f'    <p class="docsExport__meta">{document_count} {document_label} exported from generated Docs Viewer payloads.</p>',
            f"    {render_document_rows(documents)}",
            "  </main>",
            "</body>",
            "</html>",
            "",
        ]
    )


def render_doc_html(
    payload: dict[str, Any],
    *,
    collection: str,
    viewer_base_url: str,
    document_path: Path,
    document_links: Mapping[str, str],
    content_html: str,
) -> str:
    """Render a planned page with snapshot-relative assets and sibling links."""
    title = payload["title"]
    has_index = len(document_links) > 1
    root_prefix = "../" * len(document_path.parent.parts)
    content_html = rewrite_internal_docs_viewer_links(
        content_html,
        collection=collection,
        viewer_base_url=viewer_base_url,
        document_links=document_links,
    )
    return "\n".join(
        [
            "<!doctype html>",
            '<html lang="en">',
            "<head>",
            '  <meta charset="utf-8">',
            '  <meta name="viewport" content="width=device-width, initial-scale=1">',
            f"  <title>{html.escape(title)}</title>",
            f'  <link rel="stylesheet" href="{root_prefix}styles.css">',
            "</head>",
            f'<body data-docs-collection="{html.escape(collection, quote=True)}">',
            *([f'  <nav><a href="{root_prefix}index.html">Index</a></nav>'] if has_index else []),
            '  <main class="docsExport__document">',
            f"    {content_html}",
            *([f'    <p class="docsExport__meta"><a href="{root_prefix}index.html">Back to index</a></p>'] if has_index else []),
            f'    <p class="docsExport__referenceToken"><code>{html.escape(markdown_document_link(payload, collection=collection, viewer_base_url=viewer_base_url))}</code></p>',
            '    <hr class="docsExport__documentFooterRule">',
            "  </main>",
            "</body>",
            "</html>",
            "",
        ]
    )


def render_portable_html(plan: StaticHtmlSnapshotPlan, styles: str) -> str:
    has_index = len(plan.doc_ids) > 1
    document_links = {doc_id: f"#doc-{doc_id}" for doc_id in plan.doc_ids}
    index_section = []
    if has_index:
        index_section = [
            '    <section class="docsExport__portableIndex">',
            f"      <h1>{html.escape(plan.title)}</h1>",
            f'      <p class="docsExport__meta">{len(plan.doc_ids)} documents exported from generated Docs Viewer payloads.</p>',
            f'      {render_document_rows(plan.documents, link_prefix="#doc-", link_suffix="")}',
            "    </section>",
        ]
    document_html: list[str] = []
    for doc_id in plan.doc_ids:
        payload = plan.doc_payloads[doc_id]
        content_html = rewrite_internal_docs_viewer_links(
            payload["content_html"],
            collection=plan.collection,
            viewer_base_url=plan.viewer_base_url,
            document_links=document_links,
            preserve_fragment=False,
        )
        document_html.extend(
            [
                f'    <article class="docsExport__portableDocument docsExport__document" id="doc-{html.escape(doc_id, quote=True)}">',
                f"      {replace_images_with_placeholders(content_html)}",
                *(['      <p class="docsExport__meta"><a href="#index">Back to index</a></p>'] if has_index else []),
                f'      <p class="docsExport__referenceToken"><code>{html.escape(markdown_document_link(payload, collection=plan.collection, viewer_base_url=plan.viewer_base_url))}</code></p>',
                "    </article>",
            ]
        )
    return "\n".join(
        [
            "<!doctype html>",
            '<html lang="en">',
            "<head>",
            '  <meta charset="utf-8">',
            '  <meta name="viewport" content="width=device-width, initial-scale=1">',
            f"  <title>{html.escape(plan.title)}</title>",
            "  <style>",
            render_portable_styles_css(styles),
            "  </style>",
            "</head>",
            f'<body data-docs-collection="{html.escape(plan.collection, quote=True)}">',
            '  <main id="index">' if has_index else "  <main>",
            *index_section,
            *document_html,
            "  </main>",
            "</body>",
            "</html>",
            "",
        ]
    )


def snapshot_provenance(plan: StaticHtmlSnapshotPlan, *, generated_at: str) -> dict[str, Any]:
    return {
        "schema_version": SNAPSHOT_SCHEMA_VERSION,
        "collection": plan.collection,
        "doc_ids": list(plan.doc_ids),
        "selection_kind": plan.selection_kind,
        "document_count": len(plan.doc_ids),
        "media_count": len(plan.media_plan.items),
        "media": plan.media_plan.manifest_records(),
        "external_dependency_count": len(plan.media_plan.external_dependencies),
        "external_dependencies": plan.media_plan.external_dependency_records(),
        "default_doc_id": plan.default_doc_id,
        "export_date": plan.export_date,
        "generated_at": generated_at,
        "plan_revision": plan.plan_revision,
    }


def compute_snapshot_files(plan: StaticHtmlSnapshotPlan, *, generated_at: str) -> dict[Path, bytes]:
    """Render planned pages and shared snapshot files without filesystem writes."""
    document_links = {doc_id: quote_url_path(path.name, safe="-._~") for doc_id, path in plan.document_paths.items()}
    styles = render_styles_css()
    files: dict[Path, bytes] = {
        Path("styles.css"): styles.encode("utf-8"),
        Path("portable.html"): render_portable_html(plan, styles).encode("utf-8"),
        Path(SNAPSHOT_PROVENANCE_FILENAME): (
            json.dumps(snapshot_provenance(plan, generated_at=generated_at), ensure_ascii=False, indent=2) + "\n"
        ).encode("utf-8"),
    }
    if len(plan.doc_ids) > 1:
        files[Path("index.html")] = render_index_html(
            plan.documents,
            document_count=len(plan.doc_ids),
            title=plan.title,
            collection=plan.collection,
        ).encode("utf-8")
    for doc_id in plan.doc_ids:
        files[plan.document_paths[doc_id]] = render_doc_html(
            plan.doc_payloads[doc_id],
            collection=plan.collection,
            viewer_base_url=plan.viewer_base_url,
            document_path=plan.document_paths[doc_id],
            document_links=document_links,
            content_html=plan.media_plan.rewritten_html_by_doc[doc_id],
        ).encode("utf-8")
    for item in plan.media_plan.items:
        files[item.packaged_path] = item.data
    return files


def snapshot_output_directories(files: dict[Path, bytes]) -> set[Path]:
    return {
        parent
        for relative_path in files
        for parent in relative_path.parents
        if parent.parts
    }


def clear_snapshot_output_files(
    destination_root: Path,
    retained_directories: set[Path],
) -> None:
    paths = sorted(
        destination_root.rglob("*"),
        key=lambda path: (len(path.relative_to(destination_root).parts), path.as_posix()),
        reverse=True,
    )
    for path in paths:
        relative_path = path.relative_to(destination_root)
        if is_ignored_host_metadata(path):
            continue
        if path.is_symlink() or not path.is_dir():
            path.unlink(missing_ok=True)
        elif relative_path not in retained_directories:
            path.rmdir()


def write_snapshot_files(destination_root: Path, files: dict[Path, bytes]) -> None:
    completion_path = Path(SNAPSHOT_PROVENANCE_FILENAME)
    if completion_path not in files:
        raise ValueError("snapshot output is missing its completion manifest")
    ordered_paths = sorted(
        (relative_path for relative_path in files if relative_path != completion_path),
        key=lambda path: path.as_posix(),
    )
    ordered_paths.append(completion_path)
    for relative_path in ordered_paths:
        content = files[relative_path]
        if relative_path.is_absolute() or ".." in relative_path.parts:
            raise ValueError(f"unsafe snapshot output path: {relative_path}")
        target_path = destination_root / relative_path
        target_path.write_bytes(content)


def validate_snapshot_files(
    destination_root: Path,
    expected_files: dict[Path, bytes],
    expected_directories: set[Path],
) -> None:
    expected_paths = set(expected_files)
    actual_files: set[Path] = set()
    actual_dirs: set[Path] = set()
    for path in destination_root.rglob("*"):
        relative_path = path.relative_to(destination_root)
        if is_ignored_host_metadata(path):
            continue
        if path.is_symlink():
            raise ValueError(f"snapshot contains a symlink: {relative_path.as_posix()}")
        if path.is_dir():
            actual_dirs.add(relative_path)
        elif path.is_file():
            actual_files.add(relative_path)
        else:
            raise ValueError(f"snapshot contains a special entry: {relative_path.as_posix()}")
    if actual_files != expected_paths or actual_dirs != expected_directories:
        differences: list[str] = []
        for label, paths in (
            ("missing files", expected_paths - actual_files),
            ("unexpected files", actual_files - expected_paths),
            ("missing directories", expected_directories - actual_dirs),
            ("unexpected directories", actual_dirs - expected_directories),
        ):
            ordered = sorted(path.as_posix() for path in paths)
            if ordered:
                shown = ", ".join(ordered[:5])
                suffix = f" (+{len(ordered) - 5} more)" if len(ordered) > 5 else ""
                differences.append(f"{label}: {shown}{suffix}")
        raise ValueError(
            "snapshot file set does not match the planned artifact: "
            + "; ".join(differences)
        )
    for relative_path, expected_content in expected_files.items():
        if (destination_root / relative_path).read_bytes() != expected_content:
            raise ValueError(f"snapshot content validation failed: {relative_path.as_posix()}")


def normalize_snapshot_apply_revision(value: Any, *, field: str) -> str:
    revision = str(value or "").strip().lower()
    if not REVISION_PATTERN.fullmatch(revision):
        raise ValueError(f"{field} must be a snapshot preview revision")
    return revision


def normalize_snapshot_export_date(value: Any) -> date:
    date_text = str(value or "").strip()
    if not ISO_DATE_PATTERN.fullmatch(date_text):
        raise ValueError("export_date must be an ISO local date from snapshot preview")
    try:
        parsed = date.fromisoformat(date_text)
    except ValueError as exc:
        raise ValueError("export_date must be an ISO local date from snapshot preview") from exc
    if parsed.isoformat() != date_text:
        raise ValueError("export_date must be an ISO local date from snapshot preview")
    return parsed


def install_snapshot_in_place(plan: StaticHtmlSnapshotPlan, files: dict[Path, bytes]) -> bool:
    replaced = plan.target_state != "absent"
    if plan.target_state == "absent":
        try:
            plan.destination_root.mkdir()
        except OSError as exc:
            raise StaticHtmlSnapshotApplyConflict(
                "Snapshot destination changed during apply; preview and confirm again.",
                plan=plan,
            ) from exc

    expected_directories = snapshot_output_directories(files)
    completion_path = plan.destination_root / SNAPSHOT_PROVENANCE_FILENAME
    try:
        if plan.destination_root.is_symlink() or not plan.destination_root.is_dir():
            raise StaticHtmlSnapshotApplyConflict(
                "Snapshot destination changed during apply; preview and confirm again.",
                plan=plan,
            )
        if completion_path.is_symlink() or completion_path.is_file():
            completion_path.unlink(missing_ok=True)
        clear_snapshot_output_files(plan.destination_root, expected_directories)
        for relative_path in sorted(
            expected_directories,
            key=lambda path: (len(path.parts), path.as_posix()),
        ):
            (plan.destination_root / relative_path).mkdir(exist_ok=True)
        write_snapshot_files(plan.destination_root, files)
        validate_snapshot_files(plan.destination_root, files, expected_directories)
    except Exception:
        if completion_path.is_symlink() or completion_path.is_file():
            completion_path.unlink(missing_ok=True)
        raise
    return replaced


def apply_static_html_snapshot(repo_root: Path, body: dict[str, Any]) -> dict[str, Any]:
    if body.get("confirm") is not True:
        raise ValueError("confirm must be true to apply a static HTML snapshot")
    export_date = normalize_snapshot_export_date(body.get("export_date"))
    requested_plan_revision = normalize_snapshot_apply_revision(body.get("plan_revision"), field="plan_revision")
    requested_target_revision = normalize_snapshot_apply_revision(body.get("target_revision"), field="target_revision")
    plan = plan_static_html_snapshot(repo_root, body, export_date=export_date)
    if not hmac.compare_digest(plan.plan_revision, requested_plan_revision):
        raise StaticHtmlSnapshotApplyConflict(
            "Snapshot plan changed after preview; preview and confirm again.",
            plan=plan,
        )
    if not hmac.compare_digest(plan.target_revision, requested_target_revision):
        raise StaticHtmlSnapshotApplyConflict(
            "Snapshot destination changed after preview; preview and confirm again.",
            plan=plan,
        )
    if plan.target_state == "non_directory":
        raise StaticHtmlSnapshotApplyConflict(
            "Snapshot destination is not a replaceable directory.",
            plan=plan,
        )
    replace_existing = body.get("replace_existing") is True
    if plan.target_state == "directory" and not replace_existing:
        raise ValueError("replace_existing must be true to replace the confirmed snapshot destination")
    if plan.target_state == "absent" and replace_existing:
        raise ValueError("replace_existing must be false when the confirmed snapshot destination is absent")

    generated_at = datetime.now().astimezone().isoformat(timespec="seconds")
    files = compute_snapshot_files(plan, generated_at=generated_at)
    plan.export_root.mkdir(exist_ok=True)
    replaced = install_snapshot_in_place(plan, files)

    document_label = "document" if len(plan.doc_ids) == 1 else "documents"
    return {
        "ok": True,
        "schema_version": SNAPSHOT_APPLY_SCHEMA_VERSION,
        "operation": "apply",
        "collection": plan.collection,
        "doc_ids": list(plan.doc_ids),
        "document_count": len(plan.doc_ids),
        "media_count": len(plan.media_plan.items),
        "external_dependency_count": len(plan.media_plan.external_dependencies),
        "file_count": len(files),
        "selection_kind": plan.selection_kind,
        "default_doc_id": plan.default_doc_id,
        "export_date": plan.export_date,
        "generated_at": generated_at,
        "destination_label": plan.destination_label,
        "replaced": replaced,
        "plan_revision": plan.plan_revision,
        "summary_text": f"Exported {len(plan.doc_ids)} {document_label} to {plan.destination_label}.",
    }
