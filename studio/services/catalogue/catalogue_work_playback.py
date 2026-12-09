"""Studio's explicit Prepare and Remove actions for a saved Work's hosted playback."""

from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from typing import Any

from catalogue.catalogue_output_paths import output_path
from catalogue.catalogue_pending_state import WORK_ID, load_pending_queue, working_queue_path, persist_pending_queue
from catalogue.catalogue_pending_updates import FILENAME
from catalogue.catalogue_playback_selections import merge_playback_changes
from catalogue.catalogue_service_context import load_works_payload
from catalogue.catalogue_source import DEFAULT_SOURCE_DIR, PIPELINE_CONFIG, SOURCE_FILES
from catalogue.catalogue_staged_media import catalogue_staging_assets
from catalogue.catalogue_transactions import execute_source_json_write
from catalogue.catalogue_work_video import VIDEO_SOURCE_EXTENSIONS, encode_work_video
from catalogue_work_media_sources import resolve_work_media_path, resolve_work_media_source_root
from docs_workspace_config import DOTLINEFORM_DOCS_BASE_DIR_ENV, resolve_external_data_root
from local_env import runtime_env


def encode_work_audio(source: Path, destination: Path) -> float:
    """Return the completed encode's duration from FFmpeg's own progress output."""
    result = subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(source), "-map", "0:a:0",
        "-map_metadata", "-1", "-map_chapters", "-1", "-c:a", "aac", "-profile:a", "aac_low",
        "-b:a", "256k", "-movflags", "+faststart", "-progress", "pipe:1", str(destination),
    ], capture_output=True, text=True, check=False)
    if result.returncode:
        detail = result.stderr.strip().splitlines()
        raise RuntimeError(detail[-1] if detail else "Audio encoding failed")
    for line in reversed(result.stdout.splitlines()):
        if line.startswith("out_time_us="):
            return int(line.split("=", 1)[1]) / 1_000_000
    raise RuntimeError("FFmpeg did not report a track duration")


def queue_playback_change(env: dict[str, str], work_id: str, kind: str, files: list[str], *, remove: bool) -> None:
    workspace_root = resolve_external_data_root(env.get(DOTLINEFORM_DOCS_BASE_DIR_ENV))
    path = working_queue_path(workspace_root, FILENAME)
    pending = load_pending_queue(path)
    entry = pending["current_works"].setdefault(work_id, {"metadata": False, "image": False, "file_names": []})
    writes = f"{kind}_files"
    removals = f"removed_{writes}"
    changes = {removals if remove else writes: files}
    merge_playback_changes(entry, changes)
    entry.pop(writes, None)
    entry.pop(removals, None)
    entry.update(changes, refreshed=False)
    persist_pending_queue(path, pending, progress="refreshed")


def change_hosted_playback(repo_root: Path, body: dict[str, Any], *, kind: str, remove: bool) -> dict[str, Any]:
    """Persist the selected copy or withdrawal, returning the saved field to the open editor."""
    action = ("Remove hosted " if remove else "Prepare ") + kind
    work_id = body.get("work_id")
    if set(body) != {"work_id"} or not isinstance(work_id, str) or not WORK_ID.fullmatch(work_id):
        raise ValueError(f"{action} requires an exact Work ID")
    field = "video_package" if kind == "video" else "audio_copy"
    phase = "saved Work"
    completed = []
    try:
        works_path = repo_root / DEFAULT_SOURCE_DIR / SOURCE_FILES["works"]
        payload = load_works_payload(works_path)
        record = payload["works"].get(work_id)
        if record is None:
            raise ValueError("Work is unavailable")
        prior = record.get(field)
        env = runtime_env(repo_root=repo_root)
        duration = None
        if remove:
            if prior is None:
                raise ValueError("No prepared copy is saved")
            files = prior["files"] if kind == "video" else [f"{work_id}.m4a"]
            phase = "Refresh queue"
            queue_playback_change(env, work_id, kind, files, remove=True)
            completed.append("withdrawal queued")
            if prior["staged"]:
                phase = "staging cleanup"
                staging = catalogue_staging_assets(repo_root, config=PIPELINE_CONFIG, environ=env)
                for name in files:
                    target = output_path(staging.work_video, f"{work_id}/{name}") if kind == "video" else output_path(staging.work_audio, name)
                    target.unlink(missing_ok=True)
                completed.append("staging cleared")
            prepared = None
            del record[field]
        else:
            phase = "source"
            source_name = record.get(f"{kind}_source")
            if not source_name:
                raise ValueError(f"Save a {kind} source before preparation")
            source_root = resolve_work_media_source_root(PIPELINE_CONFIG, environ=env, require_exists=True)
            source = resolve_work_media_path(source_root, record["project_folder"], source_name, require_exists=True)
            if kind == "audio" and source.suffix.lower() not in {".wav", ".aif", ".aiff", ".aifc", ".flac"}:
                raise ValueError("Choose a WAV, AIFF or FLAC master for a hosted listening copy")
            if kind == "video" and source.suffix.lower() not in VIDEO_SOURCE_EXTENSIONS:
                raise ValueError("Select a Projects M4V, MOV or MP4 file")
            phase = "staging"
            staging = catalogue_staging_assets(repo_root, config=PIPELINE_CONFIG, environ=env)
            family = staging.work_video if kind == "video" else staging.work_audio
            family.path.mkdir(parents=True, exist_ok=True)
            with TemporaryDirectory(prefix="prepare-", dir=family.path) as directory:
                phase = "encode"
                package = Path(directory)
                if kind == "video":
                    package = package / "hls"
                    files, duration = encode_work_video(repo_root, source, package)
                    prepared = {"staged": True, "files": files}
                else:
                    files = [f"{work_id}.m4a"]
                    duration = encode_work_audio(source, package / files[0])
                    prepared = {"staged": True}
                phase = "staging"
                for name in files:
                    target = output_path(family, f"{work_id}/{name}" if kind == "video" else name)
                    target.parent.mkdir(parents=True, exist_ok=True)
                    (package / name).replace(target)
            completed.append("copy staged")
            record[field] = prepared
        phase = "saved record"
        if prior != prepared:
            execute_source_json_write({works_path: payload}, dry_run=False, repo_root=repo_root)
            completed.append("Work updated")
        if not remove:
            phase = "Refresh queue"
            queue_playback_change(env, work_id, kind, files, remove=False)
    except (OSError, RuntimeError, ValueError) as error:
        progress = f" Completed: {', '.join(completed)}." if completed else ""
        raise RuntimeError(f"{action} incomplete ({work_id}, {phase}): {error}.{progress}") from error
    return {"ok": True, "work_id": work_id, "prepared": prepared, "duration_seconds": duration}
