"""Catalogue bulk-save service routes for Local Studio."""

from __future__ import annotations

from typing import Any, Mapping

from catalogue import catalogue_transactions as transactions
from catalogue.catalogue_galleries import (
    MEMBERSHIPS_FILE,
    gallery_memberships_payload,
    read_gallery_memberships,
    replace_work_memberships,
    retained_track_ids,
)
from catalogue.catalogue_service_context import (
    CatalogueWriteContext,
    load_works_payload,
    log_event,
    utc_now,
)
from catalogue.catalogue_source import CatalogueSourceRecords, payload_for_map
from catalogue.catalogue_shared_changes import work_shared_changes
from catalogue.catalogue_work_source_folder import extract_source_folder


BULK_WORK_EDITABLE_FIELDS = {
    "series_id",
    "title",
    "year",
    "year_display",
    "medium",
    "height_cm",
    "width_cm",
    "storage_location",
}


def bulk_save_payload(
    context: CatalogueWriteContext, body: Mapping[str, Any],
) -> tuple[dict[str, Any], CatalogueSourceRecords, CatalogueSourceRecords]:
    """Patch UI-selected metadata/memberships and carry the saved maps into completion.

    The explicit source-folder selection relinks unchanged originals without
    changing filenames or prepared media. Other untouched fields and server-owned
    staging values remain exactly as saved; bulk completion does no media work.
    """
    request = extract_bulk_save_request(body)
    kind = request["kind"]
    selected_ids: list[str] = request["ids"]
    set_fields: dict[str, Any] = request["set_fields"]
    if request["source_folder"] is not None:
        set_fields = {**set_fields, **request["source_folder"]}

    record_payloads: list[dict[str, Any]] = []
    changed_ids: list[str] = []
    changed_field_names: set[str] = set()
    affected_work_ids: list[str] = []
    affected_series_ids: set[str] = set()

    works_payload = load_works_payload(context.works_path)
    works_map = works_payload["works"]
    previous = CatalogueSourceRecords(works=works_map, series={})
    memberships, track_ids = read_gallery_memberships(context.source_dir)
    replacements = request["gallery_ids_by_work"]
    updated_memberships = replace_work_memberships(memberships, replacements) if replacements else memberships
    track_ids = retained_track_ids(track_ids, replacements) if replacements else track_ids
    updated_works = dict(works_map)
    metadata_changed = False
    memberships_changed = False
    affected_gallery_ids: set[str] = set()
    for work_id in selected_ids:
        current_record = works_map.get(work_id)
        if not isinstance(current_record, dict):
            raise ValueError(f"work_id not found: {work_id}")
        updated_record = dict(current_record)
        patches = set_fields
        if work_id in request["links_by_work"]:
            patches = {**set_fields, "links": request["links_by_work"][work_id]}
        for field, value in patches.items():
            if value is None and field in {
                "medium", "height_cm", "width_cm", "storage_location", "media_source_id", "project_subfolder",
            }:
                updated_record.pop(field, None)
            else:
                updated_record[field] = value
        fields_changed = [
            field for field in patches
            if (field in current_record) != (field in updated_record)
            or current_record.get(field) != updated_record.get(field)
        ]
        metadata_changed = metadata_changed or bool(fields_changed)
        gallery_ids = sorted(updated_memberships.get(work_id, []))
        if work_id in replacements:
            previous_ids = memberships.get(work_id, [])
            if sorted(previous_ids) != gallery_ids:
                memberships_changed = True
                fields_changed.append("gallery_ids")
                affected_gallery_ids.update(previous_ids)
                affected_gallery_ids.update(gallery_ids)
        record_payloads.append({
            "work_id": work_id, "record": updated_record,
            "gallery_ids": gallery_ids, "track_ids": track_ids.get(work_id, {}),
        })
        if not fields_changed:
            continue
        changed_ids.append(work_id)
        changed_field_names.update(fields_changed)
        affected_work_ids.append(work_id)
        affected_series_ids.update(
            record["series_id"] for record in (current_record, updated_record)
            if record.get("series_id")
        )
        updated_works[work_id] = updated_record

    changed = bool(changed_ids)
    writes = {}
    if metadata_changed:
        writes[context.works_path.resolve()] = payload_for_map("works", updated_works)
    if memberships_changed:
        writes[(context.source_dir / MEMBERSHIPS_FILE).resolve()] = gallery_memberships_payload(updated_memberships, track_ids)
    if not set(writes).issubset(context.allowed_write_paths):
        raise ValueError("write target not allowlisted")
    if writes:
        transactions.execute_source_json_write(
            writes,
            dry_run=context.dry_run,
            repo_root=context.repo_root,
        )

    payload: dict[str, Any] = {
        "ok": True,
        "kind": kind,
        "selected_ids": selected_ids,
        "selected_count": len(selected_ids),
        "changed": changed,
        "changed_ids": changed_ids,
        "changed_count": len(changed_ids),
        "changed_fields": sorted(changed_field_names),
        "records": record_payloads,
        "affected_work_ids": affected_work_ids,
        "affected_series_ids": sorted(affected_series_ids),
        "affected_gallery_ids": sorted(affected_gallery_ids),
        "_shared_changes": work_shared_changes(
            works_map, updated_works, memberships, updated_memberships, changed_ids,
        ),
    }
    _finish_bulk_payload(
        context,
        payload,
        kind=kind,
        selected_ids=selected_ids,
        changed=changed,
        changed_ids=changed_ids,
        changed_field_names=changed_field_names,
    )
    current = CatalogueSourceRecords(works=updated_works, series={})
    return payload, previous, current


def _finish_bulk_payload(
    context: CatalogueWriteContext,
    payload: dict[str, Any],
    *,
    kind: str,
    selected_ids: list[str],
    changed: bool,
    changed_ids: list[str],
    changed_field_names: set[str],
) -> None:
    if context.dry_run:
        payload["dry_run"] = True
        payload["would_write"] = changed
    elif changed:
        payload["saved_at_utc"] = utc_now()

    log_event(
        context.repo_root,
        "catalogue_bulk_save",
        {
            "kind": kind,
            "selected_count": len(selected_ids),
            "changed_count": len(changed_ids),
            "changed_fields": sorted(changed_field_names),
            "dry_run": context.dry_run,
        },
    )


def extract_bulk_save_request(body: Mapping[str, Any]) -> dict[str, Any]:
    """Validate the request envelope and allowed fields; the UI validates values."""
    unknown_request_fields = sorted(set(body) - {"kind", "ids", "set_fields", "gallery_ids", "gallery_ids_by_work", "source_folder", "links_by_work"})
    if unknown_request_fields:
        raise ValueError(f"bulk save contains unsupported request fields: {', '.join(unknown_request_fields)}")
    kind = body.get("kind")
    if kind != "works":
        raise ValueError("bulk save kind must be works")

    raw_ids = body.get("ids")
    if not isinstance(raw_ids, list) or not raw_ids:
        raise ValueError("bulk save ids must be a non-empty array")

    if any(not isinstance(work_id, str) for work_id in raw_ids):
        raise ValueError("bulk save ids must be exact Work ID strings")

    raw_set_fields = body.get("set_fields", {})
    if not isinstance(raw_set_fields, dict):
        raise ValueError("set_fields must be an object")
    allowed_fields = BULK_WORK_EDITABLE_FIELDS
    unknown_fields = sorted(str(key) for key in raw_set_fields.keys() if str(key) not in allowed_fields)
    if unknown_fields:
        raise ValueError(f"bulk save contains unsupported fields: {', '.join(unknown_fields)}")

    links_by_work = body.get("links_by_work", {})
    if not isinstance(links_by_work, dict) or not links_by_work.keys() <= set(raw_ids):
        raise ValueError("links_by_work must address selected Works")
    for entries in links_by_work.values():
        if not isinstance(entries, list) or not entries or any(not isinstance(entry, dict) for entry in entries):
            raise ValueError("Bulk link additions require per-Work link lists")

    if "gallery_ids_by_work" in body:
        if "gallery_ids" in body:
            raise ValueError("bulk save accepts one Gallery membership form")
        replacements = body["gallery_ids_by_work"]
        if not isinstance(replacements, dict) or not replacements.keys() <= set(raw_ids):
            raise ValueError("gallery_ids_by_work must map selected Work IDs to Gallery ID lists")
        if any(not isinstance(ids, list) or any(not isinstance(gid, str) for gid in ids) for ids in replacements.values()):
            raise ValueError("gallery_ids_by_work values must be lists of Gallery ID strings")
    elif "gallery_ids" in body:
        replacements = dict.fromkeys(raw_ids, body["gallery_ids"])
    else:
        replacements = {}

    return {
        "kind": kind,
        "ids": raw_ids,
        "set_fields": raw_set_fields,
        "links_by_work": links_by_work,
        "gallery_ids_by_work": replacements,
        "source_folder": extract_source_folder(body),
    }
