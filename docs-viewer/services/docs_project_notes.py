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
from docs_workspace_config import ArtifactLocation, load_docs_workspace_config, location_child, select_workspace_stage  # noqa: E402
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


def _context_document(record: dict[str, Any], links_directory: ArtifactLocation) -> dict[str, Any]:
    """Combine authored Catalogue targets with this Context document's saved edges."""
    doc_id = record["doc_id"]
    catalogue = record.get("catalogue_targets", {})
    work_ids = set(catalogue.get("work_ids", []))
    concept_ids = set()
    path = location_child(links_directory, Path(f"{doc_id}.json")).path
    try:
        links = load_json_object(path, f"Context links for {doc_id}")
    except FileNotFoundError:
        # Build creates an endpoint only once the document has a relationship.
        pass
    else:
        for edge in links["outgoing"]:
            if edge["collection"] == "catalogue":
                work_ids.add(edge["doc_id"])
            elif edge["collection"] == "concepts":
                concept_ids.add(edge["doc_id"])
        concept_ids.update(edge["doc_id"] for edge in links["incoming"] if edge["collection"] == "concepts")
    return {
        "doc_id": doc_id, "title": record["title"],
        "targets": [
            *({"kind": "catalogue-gallery", "id": key} for key in catalogue.get("gallery_ids", [])),
            *({"kind": "catalogue-work", "id": key} for key in sorted(work_ids)),
        ],
        "concept_ids": sorted(concept_ids),
    }


def refresh_project_notes_metadata(repo_root: Path) -> dict[str, Any]:
    """Gather the current inputs once, then save and return the same snapshot.

    The browser owns folder matching, viewer links and presentation. This
    snapshot contains only consumed facts, without absolute source paths.
    Catalogue's reader owns its saved representation; document authoring/build
    owns manifest records. Missing inputs fail without repair or live fallbacks.
    """
    workspace = load_docs_workspace_config(repo_root)
    working = select_workspace_stage(workspace, "working")
    owners = {item.collection: item.generated.documents.location for item in working.collections}

    def manage_manifest(collection: str) -> dict[str, Any]:
        if collection not in owners:
            raise ValueError(f"Docs Viewer collection is not configured: {collection}")
        path = location_child(owners[collection], Path("manage-manifest.json")).path
        return load_json_object(path, f"{collection} Manage manifest")

    context = manage_manifest("context")
    concepts = manage_manifest("concepts")
    links = location_child(working.generated.documents.location, Path("links-by-id"))
    documents = [_context_document(record, links) for record in context["docs"]]
    linked_ids = {key for doc in documents for key in doc["concept_ids"]}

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
    metadata = {
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "folders": folders,
        "documents": documents,
        "concepts": {
            record["doc_id"]: {
                "title": record["title"],
                "glyph": concepts["hexagrams"][str(record["hexagram_number"])]["glyph"]
                if "hexagram_number" in record else None,
            }
            for record in concepts["docs"] if record["doc_id"] in linked_ids
        },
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
