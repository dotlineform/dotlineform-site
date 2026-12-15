#!/usr/bin/env python3
"""Read and refresh the private Project Notes folder index inputs."""

from __future__ import annotations

import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

_REPO_ROOT = Path(__file__).resolve().parents[2]
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from studio.shared.python.studio_python_paths import ensure_studio_python_paths  # noqa: E402

ensure_studio_python_paths(__file__)

from catalogue.catalogue_report_inputs import read_work_sources  # noqa: E402
from catalogue.catalogue_shared_changes import RELATIONSHIP_REPORT  # noqa: E402
from docs_json_files import load_json_object, render_json  # noqa: E402
from docs_local_links import encode_relative_target  # noqa: E402
from docs_workspace_config import load_docs_workspace_config, location_child, select_workspace_stage  # noqa: E402
from studio.shared.python.projects_directories import list_projects_directory  # noqa: E402


def read_project_notes_metadata(repo_root: Path) -> dict[str, Any]:
    """Read only the saved snapshot; a first use requires explicit Refresh."""
    path = load_docs_workspace_config(repo_root).project_notes_metadata.path
    try:
        metadata = load_json_object(path, "Project Notes metadata")
    except FileNotFoundError:
        return {"ok": True, "metadata": None}
    except (OSError, UnicodeError, ValueError) as error:
        raise ValueError("Project Notes metadata is unreadable or invalid. Use Refresh projects to regenerate it.") from error
    return {"ok": True, "metadata": metadata}


def refresh_project_notes_metadata(repo_root: Path) -> dict[str, Any]:
    """Gather the current inputs once, then save and return the same snapshot.

    The browser owns folder matching, viewer links and presentation. This
    snapshot contains only consumed facts, without absolute source paths.
    Catalogue's reader owns its saved representation; document authoring/build
    owns manifest records. Missing inputs fail without repair or live fallbacks.
    """
    workspace = load_docs_workspace_config(repo_root)
    working = select_workspace_stage(workspace, "working")
    collection = next((item for item in working.collections if item.collection == "context"), None)
    if collection is None:
        raise ValueError("Docs Viewer collection is not configured: context")
    context_documents = collection.generated.documents.location
    manifest = load_json_object(
        location_child(context_documents, Path("manage-manifest.json")).path, "Context Manage manifest"
    )

    listing = list_projects_directory("projects")
    folders = []
    for record in listing["directories"]:
        if not record["label"].startswith((".", "_")):
            folders.append({"label": record["label"], "local_target": encode_relative_target(record["source_directory"])})
    works = read_work_sources(workspace.catalogue.working)
    relationship_path = location_child(workspace.catalogue.working, Path(RELATIONSHIP_REPORT)).path
    try:
        relationships = load_json_object(relationship_path, "Series–Gallery relationships")
    except (OSError, UnicodeError, ValueError) as error:
        raise ValueError("Series–Gallery data is unavailable or invalid. Run Catalogue relationship maintenance.") from error
    documents = []
    for record in manifest["docs"]:
        payload = load_json_object(
            location_child(context_documents, Path("by-id") / f"{record['doc_id']}.json").path, "Context document"
        )
        targets = set()
        for reference in payload.get("catalogue", {}).get("references", []):
            target = reference["target"]
            if target["kind"] != "document":
                targets.add((target["kind"], target["id"]))
            elif target["collection"] == "catalogue":
                targets.add(("catalogue-work", target["id"]))
            if "work_id" in reference:
                targets.add(("catalogue-work", reference["work_id"]))
        documents.append({
            "doc_id": record["doc_id"], "title": record["title"],
            "targets": [{"kind": kind, "id": identity} for kind, identity in sorted(targets)],
        })
    metadata = {
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "folders": folders,
        "documents": documents,
        "works": [
            {"work_id": work_id, **{
                key: record[key] for key in ("project_folder", "series_id") if key in record
            }}
            for work_id, record in works.items()
        ],
        "series_galleries": relationships["rows"],
    }
    path = workspace.project_notes_metadata.path
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(render_json(metadata), encoding="utf-8")
    except OSError as error:
        raise ValueError("Project Notes metadata could not be saved. Use Refresh projects to retry.") from error
    return {"ok": True, "metadata": metadata}
