"""Catalogue queue persistence and explicit validation under the Working owner."""

from __future__ import annotations

import json
import datetime as dt
import os
from pathlib import Path
import re
import tempfile
from typing import Any
from docs_workspace_config import DocsWorkspaceConfig
from docs_artifact_locations import normalize_artifact_identity

from studio.services.catalogue.catalogue_output_paths import catalogue_workspace_config
from studio.services.catalogue.catalogue_work_attachments import safe_download_filename
from studio.services.catalogue.catalogue_shared_changes import SHARED_FIELDS, REFRESH_FIELDS, shared_changes, validate_shared_changes


WORK_ID = re.compile(r"[0-9]{5}\Z")


def pending_path(repo_root: Path, filename: str, *, workspace: DocsWorkspaceConfig | None = None) -> Path:
    """Resolve existing Working storage without creating missing queues."""
    workspace = catalogue_workspace_config(repo_root) if workspace is None else workspace
    return working_queue_path(workspace.workspace_root.path, filename)


def working_queue_path(workspace_root: Path, filename: str) -> Path:
    """Resolve a queue in an already selected Docs workspace."""
    root = workspace_root / "working"
    if root.is_symlink() or not root.is_dir():
        raise FileNotFoundError("Working Catalogue queue directory is unavailable")
    path = root / filename
    if path.is_symlink():
        raise ValueError("Catalogue queue must not be a symlink")
    return path


def merge_image_selection(prior: dict, selected: dict) -> dict:
    """A pending complete image set always includes and takes precedence over a crop."""
    images = [item for item in (prior, selected) if item.get("image")]
    if images and all(item.get("thumbnail_only") for item in images):
        return {"image": True, "thumbnail_only": True}
    return {"image": bool(images)}


def validate_pending_state(repo_root: Path, value: Any, *, schema: str, progress: str) -> dict[str, Any]:
    """Validate headers, exact Work records and shared family/output selections."""
    publishing = progress == "published"
    selection_fields = SHARED_FIELDS if publishing else REFRESH_FIELDS
    if not isinstance(value, dict) or set(value) != {"header", "current_works", "deleted_works", *selection_fields}:
        raise ValueError(f"Catalogue queue requires {schema}")
    header = value["header"]
    timestamp_field = "last_refreshed_at_utc" if progress == "refreshed" else "last_published_at_utc"
    header_fields = {"schema", timestamp_field}
    if not isinstance(header, dict) or set(header) != header_fields or header["schema"] != schema:
        raise ValueError(f"Catalogue queue header requires {schema}")
    timestamp = header[timestamp_field]
    if timestamp is not None:
        if not isinstance(timestamp, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z", timestamp):
            raise ValueError(f"Catalogue {timestamp_field} must be null or a UTC timestamp")
        dt.datetime.strptime(timestamp, "%Y-%m-%dT%H:%M:%SZ")
    for family in ("current_works", "deleted_works"):
        entries = value[family]
        if not isinstance(entries, dict):
            raise ValueError(f"Catalogue queue {family} must be an object")
        fields = {"image", "file_names"} | (set() if publishing else {progress}) | ({"metadata"} if family == "current_works" else set())
        for work_id, entry in entries.items():
            if not isinstance(work_id, str) or not WORK_ID.fullmatch(work_id):
                raise ValueError("Catalogue queue requires exact five-digit Work IDs")
            playback_fields = {"audio_files", "video_files"}
            if family == "current_works":
                playback_fields.update(("removed_audio_files", "removed_video_files"))
            optional = playback_fields | ({"thumbnail_only"} if family == "current_works" else set())
            if not isinstance(entry, dict) or set(entry) - optional != fields:
                raise ValueError(f"Work {work_id}: invalid Catalogue queue fields")
            if "thumbnail_only" in entry and (entry["thumbnail_only"] is not True or not entry["image"]):
                raise ValueError(f"Work {work_id}: invalid thumbnail selection")
            if any(type(entry[field]) is not bool for field in fields - {"file_names"}):
                raise ValueError(f"Work {work_id}: Catalogue queue flags must be booleans")
            names = entry["file_names"]
            if not isinstance(names, list):
                raise ValueError(f"Work {work_id}: file_names must be an array")
            for name in names:
                safe_download_filename(name)
            if names != sorted(set(names)):
                raise ValueError(f"Work {work_id}: file_names must be sorted and distinct")
            for key in playback_fields & entry.keys():
                names = entry[key]
                if key.endswith("audio_files"):
                    if names != [f"{work_id}.m4a"]:
                        raise ValueError(f"Work {work_id}: invalid audio selection")
                elif (not isinstance(names, list)
                      or any(not isinstance(name, str) or normalize_artifact_identity(name) != name for name in names)
                      or names != sorted(set(names))
                      or (family == "current_works" and key == "video_files" and "master.m3u8" not in names)):
                    raise ValueError(f"Work {work_id}: invalid video selection")
    if value["current_works"].keys() & value["deleted_works"].keys():
        raise ValueError("A queued Work cannot be both current and deleted")
    validate_shared_changes(repo_root, shared_changes(value, publishing=publishing), publishing=publishing)
    if not publishing and set(value["gallery_member_works"]) - (value["current_works"].keys() | value["deleted_works"].keys()):
        raise ValueError("Gallery member candidates require a retained queued Work")
    return value


def load_pending_queue(path: Path) -> dict[str, Any]:
    """Parse an app-generated queue without auditing its contents or adding defaults."""
    if path.is_symlink():
        raise ValueError("Catalogue queue must not be a symlink")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        raise ValueError(f"Catalogue queue {path.name} is unavailable: {error}") from error


def persist_pending_queue(path: Path, value: dict[str, Any], *, progress: str) -> None:
    """Record operation progress without revalidating the app-generated queue."""
    if path.is_symlink():
        raise ValueError("Catalogue queue must not be a symlink")
    header_keys = ("schema", "last_refreshed_at_utc") if progress == "refreshed" else ("schema", "last_published_at_utc")
    value = {
        "header": {key: value["header"][key] for key in header_keys},
        **{family: {wid: value[family][wid] for wid in sorted(value[family])}
           for family in ("current_works", "deleted_works")},
        **shared_changes(value, publishing=progress == "published"),
    }
    data = json.dumps(value, ensure_ascii=False, indent=2) + "\n"
    fd, name = tempfile.mkstemp(prefix="catalogue-pending-", suffix=".tmp", dir=path.parent)
    temporary = Path(name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(data)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def read_pending_state(repo_root: Path, filename: str, *, schema: str, progress: str) -> dict[str, Any]:
    """Read and validate a queue for owners that require the explicit audit."""
    value = load_pending_queue(pending_path(repo_root, filename))
    return validate_pending_state(repo_root, value, schema=schema, progress=progress)


def write_pending_state(repo_root: Path, filename: str, value: dict[str, Any], *, schema: str, progress: str) -> None:
    """Validate and persist a queue at its owning producer/consumer boundary."""
    validate_pending_state(repo_root, value, schema=schema, progress=progress)
    persist_pending_queue(pending_path(repo_root, filename), value, progress=progress)


def pending_counts(value: dict[str, Any]) -> dict[str, int]:
    return {"current": len(value["current_works"]), "deleted": len(value["deleted_works"]),
            **{field: len(value[field]) for field in REFRESH_FIELDS}}
