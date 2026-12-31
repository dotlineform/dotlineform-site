"""Complete exact Catalogue media locally after a canonical edit."""

from __future__ import annotations

from dataclasses import asdict
from pathlib import Path
import tempfile
from typing import Any, Mapping

from catalogue import catalogue_build_media as media
from catalogue.catalogue_media_version import finalize_catalogue_media_versions
from catalogue.catalogue_output_paths import catalogue_workspace_config, output_path
from catalogue.catalogue_source import CatalogueSourceRecords, work_resource_entries
from catalogue.catalogue_work_attachments import safe_download_filename
from catalogue.catalogue_staged_media import catalogue_staging_assets
from local_env import runtime_env


MEDIA_SOURCE_FIELDS = ("media_source_id", "project_folder", "project_subfolder", "project_filename")


def complete_catalogue_media(
    repo_root: Path, source_dir: Path, *, records: CatalogueSourceRecords,
    image_work_ids: set[str], thumbnail_ids: set[str], download_names_by_work: Mapping[str, set[str]],
    attachment_files: Mapping[str, bytes] | None = None,
) -> dict[str, Any]:
    """Prepare selected images/downloads and persist metadata into the supplied map.

    Pending native bytes replace exact download identities; otherwise the existing
    selected download stays in its flag-selected staging or Working location.
    Missing selected downloads fail; unchanged downloads are not inspected.
    Removed references leave bytes for manual cleanup. No network dependency.
    """
    work_ids = sorted(image_work_ids | set(download_names_by_work))
    working = catalogue_workspace_config(repo_root).assets
    staging = catalogue_staging_assets(repo_root)
    env = runtime_env(repo_root=repo_root)
    downloads_by_work = {
        wid: [item for item in work_resource_entries(records.works[wid], "downloads")
              if item["filename"] in download_names_by_work.get(wid, set())]
        for wid in work_ids
    }
    downloads = {
        safe_download_filename(item["filename"]): item for wid in work_ids
        for item in downloads_by_work[wid]
    }
    download_files = {}
    if not set(attachment_files or {}).issubset(downloads):
        raise ValueError("Attachment bytes must match the selected Work downloads")
    for filename in sorted(downloads):
        destination = output_path(staging.work_files, filename)
        if filename in (attachment_files or {}):
            data = attachment_files[filename]
            if not data:
                raise ValueError(f"Catalogue download is empty: {filename}")
            download_files[destination] = data
        else:
            selected = staging if downloads[filename]["staged"] else working
            existing = output_path(selected.work_files, filename)
            if not existing.is_file() or not existing.stat().st_size:
                raise ValueError(f"Required local Catalogue download is unavailable: {filename}")

    tasks = []
    for item_id in sorted(image_work_ids):
        record = records.works.get(item_id)
        if not record or not record.get("project_filename"):
            continue
        source, reason, base, error = media.resolve_work_media_source(records, item_id, env=env)
        if error or reason or source is None or base is None or not source.is_file():
            raise ValueError(f"{item_id}: {error or reason or 'source media file is missing'}")
        current = staging if record["image_staged"] else working
        tasks.append(media.build_local_media_task(
            item_id=item_id, source_path=source, assets=staging, comparison=current,
            thumbs=staging if record.get("thumbnail_staged") else current,
            thumbnail_crop=record.get("thumbnail_crop"), thumbnail_only=item_id in thumbnail_ids,
        ))
    changed_images = set()
    dimensions_changed = any(
        records.works[task["id"]].get("width_px") != task["source_width_px"]
        or records.works[task["id"]].get("height_px") != task["source_height_px"]
        for task in tasks if not task["thumbnail_only"]
    )
    prepared = dict(download_files)
    with tempfile.TemporaryDirectory(prefix="catalogue-media-") as temporary:
        for task in tasks:
            files, changed = media.prepare_local_media_task(task, Path(temporary))
            prepared.update(files)
            if changed:
                changed_images.add(task["id"])
        finalized = finalize_catalogue_media_versions(
            source_dir, tasks, records=records, changed_images=changed_images, media_files=prepared,
            staged_downloads_by_work={
                wid: {item["filename"] for item in downloads_by_work[wid]} & set(attachment_files or {})
                for wid in work_ids
            },
        )
    return {"status": "completed", "targets": work_ids, "prepared_images": [task["id"] for task in tasks],
            "changed": bool(download_files or changed_images or dimensions_changed),
            "downloads": sorted(path.name for path in download_files),
            "media_versions": [asdict(item) for item in finalized]}
