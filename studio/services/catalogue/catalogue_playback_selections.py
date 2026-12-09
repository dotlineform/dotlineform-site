"""Compose exact hosted playback effects across Prepare, Remove, Delete and Regenerate."""

from typing import Any


def merge_playback_changes(previous: dict[str, Any], selected: dict[str, Any], *, deleting: bool = False) -> None:
    """Keep the latest prepared copy and outstanding withdrawals for this Work."""
    for kind in ("audio", "video"):
        files = f"{kind}_files"
        removed = f"removed_{files}"
        removals = set(previous.get(removed, ())) | set(selected.get(removed, ()))
        if deleting:
            names = sorted(removals | set(previous.get(files, ())) | set(selected.get(files, ())))
            if names:
                selected[files] = names
            selected.pop(removed, None)
            continue
        if files in selected:
            writes = selected[files]
            removals.difference_update(writes)
        elif removed in selected:
            # A withdrawal supersedes the entire pending upload for this family,
            # including an earlier package with more segments than the saved one.
            writes = []
        else:
            writes = previous.get(files, [])
        if writes:
            selected[files] = writes
        if removals:
            selected[removed] = sorted(removals)
        else:
            selected.pop(removed, None)


def prior_current_selection(pending: dict[str, Any], work_id: str) -> dict[str, Any]:
    """Reusing a deleted Work ID still owes its selected playback withdrawals."""
    deleted = pending["deleted_works"].pop(work_id, None)
    if deleted is None:
        return pending["current_works"].get(work_id, {})
    return {f"removed_{key}": deleted[key] for key in ("audio_files", "video_files") if key in deleted}


def playback_identities(work_id: str, entry: dict[str, Any], *, removed: bool = False):
    """Yield family and confined-relative object identity for a queued Work effect."""
    prefix = "removed_" if removed else ""
    for name in entry.get(prefix + "audio_files", ()):
        yield "audio", name
    for name in entry.get(prefix + "video_files", ()):
        yield "video", f"{work_id}/{name}"
