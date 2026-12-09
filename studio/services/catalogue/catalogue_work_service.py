"""Catalogue work create/save service routes for Local Studio."""

from __future__ import annotations

import re
from typing import Any, Mapping

from catalogue import catalogue_source_mutation as source_mutation
from catalogue.catalogue_galleries import (
    MEMBERSHIPS_FILE,
    gallery_memberships_payload, read_gallery_memberships, replace_work_memberships,
)
from catalogue import catalogue_transactions as transactions
from catalogue.catalogue_service_context import (
    CatalogueWriteContext,
    load_works_payload,
    log_event,
    utc_now,
)
from catalogue.catalogue_source import CatalogueSourceRecords, WORK_FIELDS
from catalogue.catalogue_shared_changes import work_shared_changes
from catalogue.catalogue_work_source_folder import extract_source_folder


def work_create_payload(
    context: CatalogueWriteContext, body: Mapping[str, Any],
) -> tuple[dict[str, Any], CatalogueSourceRecords, CatalogueSourceRecords]:
    """Create from one Work read and carry before/after records into completion."""
    work_update = extract_work_update(body)
    work_id = body.get("work_id")
    if not isinstance(work_id, str) or re.fullmatch(r"[0-9]{5}", work_id) is None:
        raise ValueError("work_id must be exactly five digits")
    works_payload = load_works_payload(context.works_path)
    works = works_payload["works"]
    previous = CatalogueSourceRecords(works=works, series={})
    if work_id in works:
        raise ValueError(f"work_id already exists: {work_id}")

    mutation_plan = source_mutation.plan_work_create(
        works,
        work_id,
        work_update,
    )
    memberships, track_ids = read_gallery_memberships(context.source_dir)
    gallery_ids = sorted(body.get("gallery_ids", []))
    membership_changed = bool(gallery_ids)
    updated_memberships = replace_work_memberships(memberships, {work_id: gallery_ids}) if membership_changed else memberships
    changed_fields = mutation_plan.changed_fields + (["gallery_ids"] if membership_changed else [])
    target_path = context.works_path.resolve()
    writes = {target_path: mutation_plan.payload}
    if membership_changed:
        writes[(context.source_dir / MEMBERSHIPS_FILE).resolve()] = gallery_memberships_payload(updated_memberships, track_ids)
    if not set(writes).issubset(context.allowed_write_paths):
        raise ValueError("write target not allowlisted")
    transactions.execute_source_json_write(
        writes,
        dry_run=context.dry_run,
        repo_root=context.repo_root,
    )

    payload: dict[str, Any] = {
        "ok": True,
        "work_id": work_id,
        "created": True,
        "changed": True,
        "changed_fields": changed_fields,
        "record": mutation_plan.updated_record,
        "gallery_ids": gallery_ids,
        "affected_gallery_ids": gallery_ids,
        "_shared_changes": work_shared_changes(
            works, mutation_plan.payload["works"], memberships, updated_memberships, [work_id],
        ),
    }
    if context.dry_run:
        payload["dry_run"] = True
        payload["would_write"] = True
    else:
        payload["saved_at_utc"] = utc_now()

    log_event(
        context.repo_root,
        "catalogue_work_create",
        {
            "work_id": work_id,
            "changed_fields": payload["changed_fields"],
            "dry_run": context.dry_run,
        },
    )
    current = CatalogueSourceRecords(works=mutation_plan.payload["works"], series={})
    return payload, previous, current


def work_save_payload(
    context: CatalogueWriteContext, body: Mapping[str, Any],
) -> tuple[dict[str, Any], CatalogueSourceRecords, CatalogueSourceRecords]:
    """Save from one Work read and carry before/after records into completion."""
    work_update = extract_work_update(body)
    source_folder = extract_source_folder(body)
    if source_folder is not None:
        work_update = {**work_update, **source_folder}
    work_id = body.get("work_id")
    if not isinstance(work_id, str):
        raise ValueError("work_id must identify an existing exact Work")
    works = load_works_payload(context.works_path)["works"]
    previous = CatalogueSourceRecords(works=works, series={})
    current_record = works.get(work_id)
    if not isinstance(current_record, dict):
        raise ValueError(f"work_id not found: {work_id}")
    memberships, track_ids = read_gallery_memberships(context.source_dir)
    previous_ids = memberships.get(work_id, [])
    gallery_ids = sorted(body["gallery_ids"]) if "gallery_ids" in body else previous_ids
    membership_changed = previous_ids != gallery_ids
    updated_memberships = replace_work_memberships(memberships, {work_id: gallery_ids}) if membership_changed else memberships
    previous_positions = track_ids.get(work_id, {})
    positions = previous_positions
    if "track_ids" in body:
        positions = body["track_ids"]
        if not isinstance(positions, dict) or not positions.keys() <= set(gallery_ids):
            raise ValueError("Track IDs must address memberships of this Work")
        if any(type(value) is not int for value in positions.values()):
            raise ValueError("Track IDs must be integers")
    elif membership_changed:
        positions = {gid: pos for gid, pos in previous_positions.items() if gid in gallery_ids}
    positions_changed = positions != previous_positions
    if positions_changed:
        if positions:
            track_ids[work_id] = positions
        else:
            del track_ids[work_id]
    plan = source_mutation.plan_work_save(
        works, work_id, current_record, work_update,
    )
    changed = plan.changed or membership_changed or positions_changed
    changed_fields = plan.changed_fields + (["gallery_ids"] if membership_changed else [])
    if positions_changed:
        changed_fields.append("track_ids")
    writes = {}
    if plan.changed:
        writes[context.works_path.resolve()] = plan.payload
    if membership_changed or positions_changed:
        writes[(context.source_dir / MEMBERSHIPS_FILE).resolve()] = gallery_memberships_payload(updated_memberships, track_ids)
    if not set(writes).issubset(context.allowed_write_paths):
        raise ValueError("write target not allowlisted")
    if writes:
        transactions.execute_source_json_write(
            writes, dry_run=context.dry_run, repo_root=context.repo_root,
        )
    shared = work_shared_changes(works, plan.payload["works"], memberships, updated_memberships, [work_id])
    if positions_changed:
        reordered = {gid for gid in previous_positions.keys() | positions.keys() if previous_positions.get(gid) != positions.get(gid)}
        shared["current_galleries"] = sorted(set(shared["current_galleries"]) | reordered)
    payload: dict[str, Any] = {
        "ok": True, "work_id": work_id, "changed": changed,
        "changed_fields": changed_fields, "record": plan.updated_record,
        "gallery_ids": gallery_ids, "track_ids": positions,
        "affected_gallery_ids": sorted(set(previous_ids) | set(gallery_ids)),
        "_shared_changes": shared,
    }
    if source_folder is not None:
        payload["_source_folder_relinks"] = [work_id]
    if context.dry_run:
        payload.update(dry_run=True, would_write=changed)
    elif changed:
        payload["saved_at_utc"] = utc_now()
    log_event(context.repo_root, "catalogue_work_save", {
        "work_id": work_id, "changed": changed,
        "changed_fields": changed_fields, "dry_run": context.dry_run,
    })
    current = CatalogueSourceRecords(works=plan.payload["works"], series={})
    return payload, previous, current


def extract_work_update(body: Mapping[str, Any]) -> dict[str, Any]:
    if "work" in body or any(field in body for field in WORK_FIELDS if field != "work_id"):
        raise ValueError("Work fields must be supplied in record")
    raw_record = body.get("record")
    if not isinstance(raw_record, dict):
        raise ValueError("record must be an object")
    unknown = sorted(str(key) for key in raw_record.keys() if str(key) not in WORK_FIELDS)
    if unknown:
        raise ValueError(f"record contains unsupported fields: {', '.join(unknown)}")
    if {"video_package", "audio_copy"} & raw_record.keys():
        raise ValueError("Prepare and Remove own the hosted playback fields")
    if not raw_record:
        raise ValueError("record must include at least one work field")
    return dict(raw_record)
