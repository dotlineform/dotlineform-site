"""Local Studio app adapter for narrow Catalogue-owned routes."""

from __future__ import annotations

from http import HTTPStatus
from pathlib import Path
import stat
import sys
from typing import Any, Mapping, Sequence

_BOOTSTRAP_START = Path(__file__).resolve()
for _candidate in (_BOOTSTRAP_START.parent, *_BOOTSTRAP_START.parents):
    if (_candidate / "site-tools" / "config" / "site-tools.json").exists():
        if str(_candidate) not in sys.path:
            sys.path.insert(0, str(_candidate))
        break

from studio.shared.python.studio_python_paths import ensure_studio_python_paths


REPO_ROOT = ensure_studio_python_paths(__file__)
STUDIO_DIR = Path(__file__).resolve().parent
if str(STUDIO_DIR) not in sys.path:
    sys.path.insert(0, str(STUDIO_DIR))

from catalogue import catalogue_write_service  # noqa: E402
from catalogue.catalogue_galleries import read_gallery_definitions, read_gallery_memberships  # noqa: E402
from catalogue.catalogue_series_galleries import read_series_galleries  # noqa: E402
from catalogue.catalogue_build_media import PIPELINE_CONFIG  # noqa: E402
from catalogue.catalogue_lookup import (  # noqa: E402
    build_series_search_payload,
    build_work_lookup_payload,
    build_work_search_payload,
)
from catalogue.catalogue_media_files import AUDIO_EXTENSIONS, IMAGE_EXTENSIONS  # noqa: E402
from catalogue.catalogue_source import (  # noqa: E402
    DEFAULT_SOURCE_DIR,
    SOURCE_FILES,
    load_json_file,
    read_source_map,
    slug_id,
)
from catalogue_work_media_sources import (  # noqa: E402
    WorkMediaSourceRoot,
    resolve_work_media_path,
    resolve_work_media_source_id,
    resolve_work_media_source_root,
)
from pipeline_config import default_work_media_source_id, work_media_source_ids  # noqa: E402
from catalogue.catalogue_gallery_service import gallery_record_payload  # noqa: E402
from catalogue.catalogue_refresh_service import catalogue_refresh_status, refresh_catalogue  # noqa: E402
from local_env import runtime_env  # noqa: E402
from catalogue.catalogue_work_attachments import MAX_WORK_ATTACHMENT_BYTES, MAX_WORK_METADATA_BYTES, WorkAttachment  # noqa: E402
from catalogue.catalogue_work_source_actions import open_work_source_target  # noqa: E402
from catalogue.catalogue_work_playback import change_hosted_playback  # noqa: E402
from catalogue.catalogue_work_video import VIDEO_SOURCE_EXTENSIONS  # noqa: E402
from docs_management_document_target import confined_document_path, resolve_managed_document_collection  # noqa: E402
from docs_selected_documents import read_selected, set_selected  # noqa: E402


CATALOGUE_READ_KEYS = {
    "catalogue_works",
    "catalogue_series",
    "catalogue_galleries",
    "catalogue_gallery_record",
    "catalogue_lookup_work_search",
    "catalogue_lookup_series_search",
    "catalogue_work_record",
}

def catalogue_get_payload(repo_root: Path, api_path: str, query: Mapping[str, list[str]] | None = None) -> dict[str, Any]:
    if api_path == "/health":
        return {
            "ok": True,
            "service": "studio_catalogue",
            "routes": [
                "read",
                "bulk-save",
                "delete-apply",
                "work/lookup",
                "work/set-selected",
                "work/create",
                "work/create-batch",
                "work/save",
                "work/prepare-video",
                "work/prepare-audio",
                "work/remove-hosted-video",
                "work/remove-hosted-audio",
                "series/create",
                "series/save",
                "gallery/create",
                "gallery/save",
                "gallery/delete",
                "project-media",
                "project-media/open",
                "project-media/preview",
                "refresh",
                "refresh-status",
            ],
        }
    if api_path == "/project-media":
        return project_media_payload(repo_root, query or {})
    if api_path == "/read":
        return catalogue_read_payload(repo_root, query or {})
    if api_path == "/refresh-status":
        return catalogue_refresh_status(repo_root)
    raise FileNotFoundError(f"Unknown catalogue API route: {api_path}")


def catalogue_post_response(
    repo_root: Path,
    api_path: str,
    body: dict[str, Any],
    *,
    dry_run: bool = False,
    attachments: Sequence[WorkAttachment] = (),
) -> tuple[HTTPStatus, dict[str, Any]]:
    if attachments and api_path not in {"/work/create", "/work/save"}:
        raise ValueError("Attachments belong to single Work create/Save")
    if api_path == "/work/lookup":
        return HTTPStatus.OK, selected_work_records_payload(repo_root, body)
    if api_path == "/work/set-selected":
        if set(body) != {"work_id", "selected"}:
            raise ValueError("Work star requires work_id and selected")
        return HTTPStatus.OK, set_selected(repo_root, {
            "collection": "catalogue", "doc_id": body["work_id"], "selected": body["selected"],
        }, dry_run=dry_run)
    if api_path == "/project-media/open":
        return HTTPStatus.OK, open_work_source_target(repo_root, body, dry_run=dry_run)
    if api_path in {"/work/prepare-video", "/work/prepare-audio", "/work/remove-hosted-video", "/work/remove-hosted-audio"}:
        if dry_run:
            raise ValueError("Hosted playback changes cannot run as a dry run")
        return HTTPStatus.OK, change_hosted_playback(
            repo_root, body, kind=api_path.rsplit("-", 1)[1], remove=api_path.startswith("/work/remove-"),
        )
    if api_path == "/refresh":
        if body:
            raise ValueError("Refresh Catalogue takes an empty request")
        if dry_run:
            raise ValueError("Refresh Catalogue cannot run as a dry run")
        return HTTPStatus.OK, refresh_catalogue(repo_root)
    if api_path in catalogue_write_service.SERVICE_POST_PATHS:
        return catalogue_write_service.handle_catalogue_post(
            repo_root, api_path, body, dry_run=dry_run, attachments=attachments,
        )
    raise FileNotFoundError(f"Unknown catalogue API route: {api_path}")


def selected_work_records_payload(repo_root: Path, body: Mapping[str, Any]) -> dict[str, Any]:
    """Read Work metadata for an exact editor selection in one pass."""
    ids = body.get("ids")
    if set(body) != {"ids"} or not isinstance(ids, list) or not ids or any(not isinstance(wid, str) for wid in ids):
        raise ValueError("Work lookup requires an array of exact Work IDs")
    works = read_source_map(catalogue_paths(repo_root)["source_dir"], "works")
    selected = {}
    for work_id in ids:
        record = works.get(work_id)
        if record is None:
            raise ValueError(f"Work not found: {work_id}")
        selected[work_id] = record
    return {"ok": True, "works": selected}


def work_star(repo_root: Path, work_id: str) -> dict[str, Any] | None:
    """Return None until Regenerate creates this Work's Catalogue document."""
    try:
        owner = resolve_managed_document_collection(repo_root, collection="catalogue")
        try:
            confined_document_path(owner.source_root, work_id)
        except FileNotFoundError:
            return None
        rows = read_selected(owner.parent_config)["docs"]
        return {"selected": any(row.get("collection") == "catalogue" and row["doc_id"] == work_id for row in rows)}
    except (OSError, ValueError) as error:
        # The Work editor remains usable when the separate Docs workspace is unavailable.
        return {"unavailable": f"Could not read the Work star. {error}"}


def catalogue_read_payload(repo_root: Path, query: Mapping[str, list[str]]) -> dict[str, Any]:
    key = str((query.get("key") or [""])[0] or "").strip()
    record_id = str((query.get("record_id") or [""])[0] or "").strip()
    if key not in CATALOGUE_READ_KEYS:
        raise ValueError(f"unsupported catalogue read key: {key}")

    paths = catalogue_paths(repo_root)
    if key == "catalogue_works":
        return load_source_payload(paths["works_path"], "works")
    if key == "catalogue_series":
        return load_source_payload(paths["series_path"], "series")

    if key == "catalogue_galleries":
        return {"galleries": read_gallery_definitions(paths["source_dir"])}
    if key == "catalogue_gallery_record":
        definitions = read_gallery_definitions(paths["source_dir"])
        pairs = read_series_galleries(paths["source_dir"])
        return gallery_record_payload(definitions, pairs, record_id)
    if key == "catalogue_work_record":
        work_id = slug_id(record_id)
        if not work_id:
            raise ValueError("record_id is required for work lookup reads")
        payload = build_work_lookup_payload(read_source_map(paths["source_dir"], "works"), work_id)
        memberships, track_ids = read_gallery_memberships(paths["source_dir"])
        payload["track_ids"] = track_ids.get(work_id, {})
        payload["gallery_ids"] = sorted(memberships.get(work_id, []))
        payload["star"] = work_star(repo_root, work_id)
        return payload
    if key == "catalogue_lookup_work_search":
        payload = build_work_search_payload(read_source_map(paths["source_dir"], "works"))
        memberships, track_ids = read_gallery_memberships(paths["source_dir"])
        for item in payload["items"]:
            work_id = item["work_id"]
            if work_id in track_ids:
                item["track_ids"] = track_ids[work_id]
            item["gallery_ids"] = sorted(memberships.get(work_id, []))
        return payload
    if key == "catalogue_lookup_series_search":
        return build_series_search_payload(read_source_map(paths["source_dir"], "series"))
    raise ValueError(f"unsupported catalogue read key: {key}")


def project_media_payload(repo_root: Path, query: Mapping[str, list[str]]) -> dict[str, Any]:
    mode = str((query.get("mode") or ["folders"])[0] or "folders").strip().lower()
    if mode == "sources":
        return {
            "ok": True,
            "mode": mode,
            "default_media_source_id": default_work_media_source_id(PIPELINE_CONFIG),
            "media_source_ids": list(work_media_source_ids(PIPELINE_CONFIG)),
            "attachment_limits": {"total_bytes": MAX_WORK_ATTACHMENT_BYTES, "metadata_bytes": MAX_WORK_METADATA_BYTES},
        }
    media_source_id = resolve_work_media_source_id(
        PIPELINE_CONFIG,
        str((query.get("media_source_id") or [""])[0] or ""),
    )
    source_root = resolve_work_media_source_root(
        PIPELINE_CONFIG,
        media_source_id,
        environ=runtime_env(repo_root=repo_root),
        require_exists=True,
    )
    if mode == "folders":
        return {
            "ok": True,
            "mode": mode,
            "media_source_id": media_source_id,
            "project_folders": project_media_folder_records(source_root.root, query_text(query)),
        }
    if mode == "files":
        kind = (query.get("kind") or ["image"])[0]
        extensions = {
            "image": IMAGE_EXTENSIONS, "video": VIDEO_SOURCE_EXTENSIONS,
            "audio": AUDIO_EXTENSIONS,
        }.get(kind)
        if extensions is None:
            raise ValueError("Project media kind must be image, video or audio")
        project_folder = normalize_project_media_segment(
            str((query.get("project_folder") or [""])[0] or ""),
            field="project_folder",
            required=True,
        )
        project_subfolder = normalize_project_media_segment(
            str((query.get("project_subfolder") or [""])[0] or ""),
            field="project_subfolder",
            required=False,
        )
        folder_path = resolve_project_media_folder(source_root, project_folder, project_subfolder)
        return {
            "ok": True,
            "mode": mode,
            "media_source_id": media_source_id,
            "project_folder": project_folder,
            "project_subfolder": project_subfolder,
            "subfolders": project_media_subfolder_records(
                resolve_project_media_folder(source_root, project_folder)
            ),
            "files": project_media_file_records(folder_path, query_text(query), extensions=extensions),
        }
    raise ValueError("project-media mode must be sources, folders or files")


def query_text(query: Mapping[str, list[str]]) -> str:
    return str((query.get("q") or [""])[0] or "").strip().lower()


def normalize_project_media_segment(value: str, *, field: str, required: bool) -> str:
    text = value
    if not text:
        if required:
            raise ValueError(f"{field} is required")
        return ""
    path = Path(text)
    if path.is_absolute() or len(path.parts) != 1 or "\\" in text:
        raise ValueError(f"{field} must be a single path segment")
    part = path.parts[0]
    if part in {"", ".", ".."} or part.startswith("."):
        raise ValueError(f"{field} must be a visible folder name")
    return part


def resolve_project_media_folder(
    source_root: WorkMediaSourceRoot,
    project_folder: str,
    project_subfolder: str = "",
) -> Path:
    folder = resolve_work_media_path(
        source_root,
        project_folder,
        project_subfolder,
        require_exists=True,
    )
    if not folder.is_dir():
        raise ValueError("project media folder does not exist")
    return folder


def visible_dir(path: Path) -> bool:
    try:
        return stat.S_ISDIR(path.lstat().st_mode) and not path.name.startswith(".")
    except OSError:
        return False


def visible_media_file(path: Path, extensions: set[str] | frozenset[str]) -> bool:
    try:
        is_file = stat.S_ISREG(path.lstat().st_mode)
    except OSError:
        return False
    return is_file and not path.name.startswith(".") and path.suffix.lower() in extensions


def project_media_folder_records(source_root: Path, query: str) -> list[dict[str, Any]]:
    records = []
    for child in sorted(source_root.iterdir(), key=lambda item: item.name.lower()):
        if not visible_dir(child):
            continue
        if query and not child.name.lower().startswith(query):
            continue
        records.append({"project_folder": child.name})
    return records


def project_media_subfolder_records(project_folder_path: Path) -> list[dict[str, Any]]:
    if not project_folder_path.is_dir():
        raise ValueError("project_folder does not exist")
    return [
        {"project_subfolder": child.name}
        for child in sorted(project_folder_path.iterdir(), key=lambda item: item.name.lower())
        if visible_dir(child)
    ]


def project_media_file_records(folder_path: Path, query: str, *, extensions: set[str] | frozenset[str]) -> list[dict[str, Any]]:
    records = []
    for child in sorted(folder_path.iterdir(), key=lambda item: item.name.lower()):
        if not visible_media_file(child, extensions):
            continue
        if query and query not in child.name.lower():
            continue
        records.append({"filename": child.name})
    return records


def catalogue_paths(repo_root: Path) -> dict[str, Any]:
    source_dir = (repo_root / DEFAULT_SOURCE_DIR).resolve()
    works_path = (source_dir / SOURCE_FILES["works"]).resolve()
    series_path = (source_dir / SOURCE_FILES["series"]).resolve()
    return {
        "source_dir": source_dir,
        "works_path": works_path,
        "series_path": series_path,
    }


def load_source_payload(path: Path, object_key: str) -> dict[str, Any]:
    payload = load_json_file(path)
    if not isinstance(payload.get(object_key), dict):
        raise ValueError(f"{object_key} source file must include a {object_key} object")
    return payload
