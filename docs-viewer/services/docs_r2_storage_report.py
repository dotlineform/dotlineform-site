"""Summarize the configured R2 bucket from one object-size listing."""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
from xml.etree.ElementTree import ParseError

from docs_artifact_locations import R2_PROVIDER, authenticated_remote_client_for_locations
from docs_publication_media import catalogue_r2_media_destinations
from docs_source_model import write_text_atomic
from docs_workspace_config import (
    DocsCollectionConfig,
    DocsWorkspaceConfig,
    load_docs_workspace_config,
    public_media_bindings,
    select_workspace_stage,
)
from media_files import content_type_for

CATEGORIES = ("images", "video", "audio", "other")
SCHEMA = "docs_r2_storage_report_v2"


def _category_for_key(key: str) -> str:
    content_type = content_type_for(Path(key))
    if content_type.startswith("image/"):
        return "images"
    if content_type.startswith("video/") or content_type == "application/vnd.apple.mpegurl":
        return "video"
    if content_type.startswith("audio/"):
        return "audio"
    return "other"


def _build_report(repo_root: Path, workspace: DocsWorkspaceConfig) -> dict[str, object]:
    """Return one aggregate in bytes, with no object keys in the snapshot."""
    preview = select_workspace_stage(workspace, "preview")
    catalogue = catalogue_r2_media_destinations(repo_root)
    titles: dict[str | None, str] = {"catalogue": "Catalogue", None: "Unassigned"}
    bindings = {
        media.location.path.as_posix(): ("catalogue", {"primary": "images", "video": "video", "audio": "audio"}.get(family))
        for family, media in catalogue.items()
    }
    for owner, media in public_media_bindings(preview).values():
        if media.location.provider != R2_PROVIDER:
            continue
        collection, title = (owner.collection, owner.title) if isinstance(owner, DocsCollectionConfig) else ("", "Ordinary Docs")
        titles[collection] = title
        category = "images" if media.media_type in {"img", "thumbs", "svg"} else None
        bindings[media.location.path.as_posix()] = (collection, category)

    client = authenticated_remote_client_for_locations(repo_root, (media.location for media in catalogue.values()))
    try:
        objects = client.list_objects("")
    except (OSError, ParseError, RuntimeError, ValueError) as error:
        raise RuntimeError(f"Could not list R2 bucket objects: {error}") from error

    usage = {collection: Counter() for collection in titles}
    for item in objects:
        prefix = item.key.rpartition("/")[0]
        while prefix and prefix not in bindings:
            prefix = prefix.rpartition("/")[0]
        collection, category = bindings.get(prefix, (None, None))
        usage[collection][category or _category_for_key(item.key)] += item.size

    order = sorted((collection for collection in titles if collection is not None), key=lambda key: titles[key].casefold())
    return {
        "schema_version": SCHEMA,
        "refreshed_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "rows": [
            {"title": titles[collection], "bytes": {category: usage[collection][category] for category in CATEGORIES}}
            for collection in (*order, None)
        ],
    }


def read_report(repo_root: Path) -> dict[str, object]:
    path = load_docs_workspace_config(repo_root).r2_storage_report.path
    try:
        report = json.loads(path.read_bytes())
    except FileNotFoundError:
        return {"ok": True, "report": None}
    except (OSError, ValueError) as error:
        raise ValueError("Saved R2 storage report could not be read. Use Refresh to replace it.") from error
    if not isinstance(report, dict) or report.get("schema_version") != SCHEMA:
        raise ValueError("Use Refresh to replace the saved R2 storage report with the current format.")
    return {"ok": True, "report": report}


def refresh_report(repo_root: Path) -> dict[str, object]:
    workspace = load_docs_workspace_config(repo_root)
    report = _build_report(repo_root, workspace)
    try:
        write_text_atomic(workspace.r2_storage_report.path, json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    except OSError as error:
        raise RuntimeError("The completed R2 storage report could not be saved.") from error
    return {"ok": True, "report": report}
