"""Completed Catalogue selections, removed only after distribution."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Iterable

from studio.services.catalogue.catalogue_pending_state import load_pending_queue, merge_image_selection, pending_path, persist_pending_queue
from studio.services.catalogue.catalogue_playback_selections import merge_playback_changes, prior_current_selection
from studio.services.catalogue.catalogue_shared_changes import SHARED_FIELDS, merge_shared_changes, public_shared_outputs
from docs_workspace_config import DocsWorkspaceConfig


FILENAME = "catalogue-publish-pending.json"


def merge_completed_shared(
    repo_root: Path, completed: dict[str, list[str]], *, workspace: DocsWorkspaceConfig | None = None,
) -> None:
    """Forward completed shared output, excluding private reports and preserving Works."""
    public = public_shared_outputs(repo_root)
    selection = {field: completed[field] for field in SHARED_FIELDS}
    selection["shared_outputs"] = [name for name in completed["shared_outputs"] if name in public]
    if not any(selection.values()):
        return
    path = pending_path(repo_root, FILENAME, workspace=workspace)
    pending = load_pending_queue(path)
    merge_shared_changes(pending, selection, publishing=True)
    persist_pending_queue(path, pending, progress="published")


def merge_document_selections(pending: dict[str, Any], work_ids: Iterable[str]) -> None:
    """Merge completed Catalogue documents into one carried publication queue."""
    for work_id in work_ids:
        current = prior_current_selection(pending, work_id)
        pending["current_works"][work_id] = {"image": False, "file_names": [], **current, "metadata": True}


def merge_completed_work_selections(
    pending: dict[str, Any], completed: Iterable[tuple[str, str, dict[str, Any], set[str]]],
) -> None:
    """Merge known completed effects into carried state without rereads or audits."""
    for family, work_id, selection, download_names in completed:
        record = {key: value for key, value in selection.items() if key not in {"refreshed", "thumbnail_only"}}
        if family == "current_works":
            prior = prior_current_selection(pending, work_id)
            record.update(
                metadata=record["metadata"] or prior.get("metadata", False),
                **merge_image_selection(prior, selection),
                file_names=sorted((set(record["file_names"]) | set(prior.get("file_names", []))) & download_names),
            )
            merge_playback_changes(prior, record)
        else:
            prior = pending["current_works"].pop(work_id, pending[family].get(work_id, {}))
            merge_playback_changes(prior, record, deleting=True)
        pending[family][work_id] = record
