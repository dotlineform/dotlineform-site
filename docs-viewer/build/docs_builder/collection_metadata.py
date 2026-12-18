"""Merge selected document metadata into the current collection manifest."""

from __future__ import annotations

from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any

from .links_model import DocumentLinks


@dataclass(frozen=True)
class CollectionDocumentSummary:
    """Saved collection metadata for rendering document links."""

    doc_id: str
    title: str
    concept_symbol: str | None


def read_collection_manifest(path: Path) -> dict[str, Any]:
    """Parse saved metadata; never audit rows or recover by scanning sources."""
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise RuntimeError(f"Targeted collection build requires readable {path.name}; run a complete Build first") from exc


def merge_collection_manifest(
    previous: dict[str, Any],
    replacement: dict[str, Any],
    selected_doc_ids: list[str],
) -> dict[str, Any]:
    """Replace selected rows in title order, carrying the new row objects forward."""
    selected = set(selected_doc_ids)
    rows = [dict(row) for row in previous["docs"] if row["doc_id"] not in selected]
    rows.extend(replacement["docs"])
    return {
        **previous,
        "docs": sorted(rows, key=lambda row: (row["title"].lower(), row["doc_id"])),
    }


def project_catalogue_targets(row: dict[str, Any], record: DocumentLinks) -> None:
    """Keep full Manage coverage. Public selection can only use shared contributions."""
    if record.document.target.collection == "themes":
        work_ids = [target.doc_id for target in record.outgoing if target.collection == "catalogue"]
        if work_ids or record.galleries:
            row["catalogue_targets"] = {"work_ids": work_ids, "gallery_ids": sorted(record.galleries)}
        return
    works, galleries = record.catalogue_targets(shared=False)
    if works or galleries:
        row["catalogue_targets"] = {"work_ids": sorted(works), "gallery_ids": sorted(galleries)}
        if record.document.target.collection == "concepts":
            public_works, public_galleries = record.catalogue_targets(shared=True)
            if (works, galleries) != (public_works, public_galleries):
                row["public_catalogue_targets"] = {
                    "work_ids": sorted(public_works), "gallery_ids": sorted(public_galleries),
                }
