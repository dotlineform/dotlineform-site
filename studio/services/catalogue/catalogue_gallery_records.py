"""Validate saved Galleries and merge selected member rows without full projection."""

from __future__ import annotations

import json
from pathlib import Path
import re
from typing import Any, Iterable, Mapping, Sequence

from studio.services.catalogue.catalogue_galleries import validate_gallery_id
from studio.services.catalogue.catalogue_generation_indexes import build_member_work_records
from studio.services.catalogue.catalogue_generation_records import GALLERY_RECORD_SCHEMA_VERSION, build_gallery_json_payload, gallery_media_definition


def _validated_members(payload: Any, gallery_id: str) -> dict[str, dict[str, str]]:
    validate_gallery_id(gallery_id)
    if not isinstance(payload, dict) or set(payload) != {"header", "gallery", "member_works"}:
        raise ValueError("Generated Gallery requires its header, definition and members")
    header, gallery, members = payload["header"], payload["gallery"], payload["member_works"]
    if (not isinstance(header, dict) or set(header) != {"schema", "generated_at_utc", "gallery_id"}
            or header["schema"] != GALLERY_RECORD_SCHEMA_VERSION or header["gallery_id"] != gallery_id
            or not isinstance(header["generated_at_utc"], str) or not header["generated_at_utc"].strip()):
        raise ValueError("Generated Gallery header does not match the selected Gallery")
    music = isinstance(gallery, dict) and gallery.get("marker") == "music"
    fields = {"gallery_id", "title", "marker", "track_ids"} if music else {"gallery_id", "title"}
    if (not isinstance(gallery, dict) or set(gallery) != fields
            or gallery["gallery_id"] != gallery_id
            or not isinstance(gallery["title"], str) or not gallery["title"].strip()):
        raise ValueError("Generated Gallery definition is invalid")
    if not isinstance(members, list):
        raise ValueError("Generated Gallery membership must be a list")
    rows, previous = {}, ""
    for row in members:
        if (not isinstance(row, dict) or set(row) != {"work_id", "title"}
                or not isinstance(row["work_id"], str) or not re.fullmatch(r"[0-9]{5}", row["work_id"])
                or not isinstance(row["title"], str)):
            raise ValueError("Generated Gallery member requires an exact Work ID and title")
        identity = row["work_id"]
        if identity <= previous:
            raise ValueError("Generated Gallery Works must be distinct and in ascending ID order")
        rows[identity], previous = row, identity
    if music:
        positions = gallery["track_ids"]
        if (not isinstance(positions, dict) or not positions.keys() <= rows.keys()
                or any(type(number) is not int or number < 1 for number in positions.values())):
            raise ValueError("Music Gallery track positions must number direct members with positive integers")
    return rows


def validate_gallery_record(payload: Any, *, gallery_id: str) -> dict[str, Any]:
    """Validate a saved v3 record without canonical or member by-ID reads."""
    _validated_members(payload, gallery_id)
    return payload


def merge_gallery_record(
    path: Path, *, gallery_id: str, gallery_record: Mapping[str, Any],
    work_records: Mapping[str, Mapping[str, Any]], memberships: Mapping[str, list[str]],
    track_ids: Mapping[str, dict[str, int]],
    current_work_ids: Iterable[str], deleted_work_ids: Iterable[str], timestamp: str,
    initial_member_ids: Sequence[str] | None = None,
) -> dict[str, Any] | None:
    """Read once and merge only queued member candidates using final membership.

    Initial members are supplied only for explicit queued Gallery creation; a
    missing existing record fails and requires deliberate Gallery maintenance.
    Creation replaces any former incarnation's members. Saved contents and queue
    identities are not revalidated. None preserves saved bytes/time; unselected
    rows never join canonical Work data.
    """
    current, deleted = set(current_work_ids), set(deleted_work_ids)
    try:
        previous = json.loads(path.read_text(encoding="utf-8"))
        rows = {row["work_id"]: row for row in previous["member_works"]}
    except FileNotFoundError as error:
        if initial_member_ids is None:
            raise ValueError(f"Gallery {gallery_id} is unavailable; run explicit Gallery-record maintenance") from error
        previous, rows = None, {}
    except (OSError, ValueError) as error:
        raise ValueError(f"Gallery {gallery_id} is invalid; run explicit Gallery-record maintenance: {error}") from error
    if initial_member_ids is not None:
        definition = gallery_media_definition(gallery_record, initial_member_ids, track_ids)
        members = build_member_work_records(work_records=work_records, work_ids=initial_member_ids)
        if previous is not None and previous["gallery"] == definition and previous["member_works"] == members:
            return None
    else:
        changed = False
        retained = {wid for wid in current if gallery_id in memberships.get(wid, [])}
        for row in build_member_work_records(work_records=work_records, work_ids=sorted(retained)):
            if rows.get(row["work_id"]) != row:
                rows[row["work_id"]] = row
                changed = True
        for wid in deleted | (current - retained):
            if wid in rows:
                del rows[wid]
                changed = True
        definition = gallery_media_definition(gallery_record, rows, track_ids)
        if not changed and previous["gallery"] == definition:
            return None
        members = [rows[wid] for wid in sorted(rows)]
    return build_gallery_json_payload(
        gallery_id=gallery_id, gallery_record=definition, member_works=members, generated_at_utc=timestamp,
    )
