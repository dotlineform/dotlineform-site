"""Canonical Gallery identities and Work-owned membership references."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path
from typing import Any, Mapping

GALLERIES_FILE = "galleries.json"
MEMBERSHIPS_FILE = "galleries-by-work.json"
GALLERIES_SCHEMA = "catalogue_source_galleries_v1"
MEMBERSHIPS_SCHEMA = "catalogue_source_galleries_by_work_v1"
GALLERY_PRESENTATION_FIELDS = ("description", "marker")
GALLERY_MARKERS = frozenset({"brush", "video", "square-library", "music"})


def gallery_identity(record: Mapping[str, str]) -> dict[str, str]:
    """Project the ID/title consumed by Gallery links and by-ID records."""
    return {"gallery_id": record["gallery_id"], "title": record["title"]}


def gallery_presentation(record: Mapping[str, str]) -> dict[str, str]:
    """Copy optional authored report presentation without validation or coercion."""
    return {field: record[field] for field in GALLERY_PRESENTATION_FIELDS if field in record}


@dataclass(frozen=True)
class CatalogueGalleries:
    galleries: dict[str, dict[str, str]]
    works: dict[str, list[str]]
    track_ids: dict[str, dict[str, int]] = field(default_factory=dict)

    def definitions_payload(self) -> dict[str, Any]:
        return {
            "header": {"schema": GALLERIES_SCHEMA},
            "galleries": dict(sorted(self.galleries.items())),
        }

    def memberships_payload(self) -> dict[str, Any]:
        return gallery_memberships_payload(self.works, self.track_ids)


def gallery_memberships_payload(works: Mapping[str, list[str]], track_ids: Mapping[str, dict[str, int]]) -> dict[str, Any]:
    """Serialize Work-owned memberships independently of Gallery definitions."""
    return {
        "header": {"schema": MEMBERSHIPS_SCHEMA},
        "works": {wid: sorted(ids) for wid, ids in sorted(works.items())},
        **({"track_ids": track_ids} if track_ids else {}),
    }


def validate_gallery_id(gallery_id: str) -> None:
    """Require the canonical exact ID without padding or other aliases."""
    if not isinstance(gallery_id, str) or not re.fullmatch(r"[0-9]{3,}", gallery_id) or f"{int(gallery_id):03d}" != gallery_id:
        raise ValueError(f"Invalid exact Gallery ID: {gallery_id!r}")


def validate_galleries(data: CatalogueGalleries, works: Mapping[str, Any]) -> None:
    """Require exact identities/metadata and valid membership; titles may repeat."""
    for gid, gallery in data.galleries.items():
        validate_gallery_id(gid)
        if (not isinstance(gallery, dict) or not {"gallery_id", "title"} <= gallery.keys()
                or gallery.keys() - {"gallery_id", "title", "added_date", *GALLERY_PRESENTATION_FIELDS}):
            raise ValueError(f"Gallery {gid} requires gallery_id/title with optional date and presentation")
        if gallery["gallery_id"] != gid:
            raise ValueError(f"Gallery {gid} has a different gallery_id")
        title = gallery["title"]
        if not isinstance(title, str) or not title.strip() or title != title.strip():
            raise ValueError(f"Gallery {gid} needs a non-empty trimmed title")
        if "added_date" in gallery:
            added_date = gallery["added_date"]
            try:
                valid_date = date.fromisoformat(added_date).isoformat() == added_date
            except (TypeError, ValueError):
                valid_date = False
            if not valid_date:
                raise ValueError(f"Gallery {gid} added_date must be a YYYY-MM-DD calendar date")
        if "description" in gallery:
            description = gallery["description"]
            if (not isinstance(description, str) or not description or description != description.strip()
                    or "\n" in description or "\r" in description):
                raise ValueError(f"Gallery {gid} description must be a non-empty trimmed single line")
        if "marker" in gallery and (not isinstance(gallery["marker"], str) or gallery["marker"] not in GALLERY_MARKERS):
            raise ValueError(f"Gallery {gid} marker must name a supported icon")
    for wid, ids in data.works.items():
        if not isinstance(wid, str) or not re.fullmatch(r"[0-9]{5}", wid) or wid not in works:
            raise ValueError(f"Gallery membership references unknown exact Work ID: {wid!r}")
        if not isinstance(ids, list) or any(not isinstance(gid, str) for gid in ids):
            raise ValueError(f"Gallery membership for {wid} must be an array of Gallery IDs")
        if len(ids) != len(set(ids)):
            raise ValueError(f"Gallery membership for {wid} contains duplicates")
        for gid in ids:
            if gid not in data.galleries:
                raise ValueError(f"Work {wid} references unknown Gallery {gid!r}")

    for wid, positions in data.track_ids.items():
        if not isinstance(positions, dict) or not positions.keys() <= set(data.works.get(wid, [])):
            raise ValueError(f"Track IDs must belong to direct memberships for {wid}")
        if any(type(position) is not int or position < 1 for position in positions.values()):
            raise ValueError(f"Track IDs must be positive integers for {wid}")


def _read_map(source_dir: Path, name: str, schema: str, key: str) -> dict[str, Any]:
    payload = json.loads((source_dir / name).read_text(encoding="utf-8"))
    if not isinstance(payload, dict) or set(payload) != {"header", key}:
        raise ValueError(f"Invalid canonical Gallery payload: {name}")
    header, records = payload["header"], payload[key]
    if not isinstance(records, dict) or not isinstance(header, dict):
        raise ValueError(f"Invalid canonical Gallery objects: {name}")
    if header != {"schema": schema}:
        raise ValueError(f"Invalid canonical Gallery header: {name}")
    return records


def read_gallery_definitions(source_dir: Path) -> dict[str, dict[str, str]]:
    """Read the saved definition map with header/envelope validation."""
    return _read_map(source_dir, GALLERIES_FILE, GALLERIES_SCHEMA, "galleries")


def read_gallery_memberships(source_dir: Path) -> tuple[dict[str, list[str]], dict[str, dict[str, int]]]:
    """Read membership IDs and their optional positions from the same canonical file."""
    payload = json.loads((source_dir / MEMBERSHIPS_FILE).read_text(encoding="utf-8"))
    if (not isinstance(payload, dict) or set(payload) - {"header", "works", "track_ids"}
            or payload.get("header") != {"schema": MEMBERSHIPS_SCHEMA}
            or not isinstance(payload.get("works"), dict) or not isinstance(payload.get("track_ids", {}), dict)):
        raise ValueError("Invalid Gallery membership envelope")
    return payload["works"], payload.get("track_ids", {})


def read_galleries(source_dir: Path) -> CatalogueGalleries:
    """Load both envelopes; explicit validation and maintenance own corpus audits."""
    return CatalogueGalleries(read_gallery_definitions(source_dir), *read_gallery_memberships(source_dir))


def retained_track_ids(
    saved: dict[str, dict[str, int]], replacements: Mapping[str, list[str]],
) -> dict[str, dict[str, int]]:
    """Drop positions only for memberships removed by this operation."""
    result = saved.copy()
    for wid, ids in replacements.items():
        if wid in saved:
            retained = {gid: position for gid, position in saved[wid].items() if gid in ids}
            if retained:
                result[wid] = retained
            else:
                del result[wid]
    return result


def replace_work_memberships(
    saved: Mapping[str, list[str]], replacements: Mapping[str, list[str]],
) -> dict[str, list[str]]:
    """Apply supplied Gallery sets to a copy of the saved membership map.

    The UI supplies lists of distinct existing Gallery ID strings. Empty lists
    remove Work membership entries; explicit audits own canonical validation.
    """
    memberships = dict(saved)
    for work_id, gallery_ids in replacements.items():
        if gallery_ids:
            memberships[work_id] = sorted(gallery_ids)
        else:
            memberships.pop(work_id, None)
    return memberships
