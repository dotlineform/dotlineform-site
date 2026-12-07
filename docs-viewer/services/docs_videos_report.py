"""Save the inputs for the local Videos report only on an explicit Refresh."""

import os
from pathlib import Path
import stat

from catalogue.catalogue_output_paths import output_path
from catalogue.catalogue_report_inputs import WORK_SOURCES_PATH
from docs_json_files import load_json_object, render_json, write_text_atomic
from docs_management_context import utc_now
from docs_workspace_config import load_docs_workspace_config, resolve_external_data_root, videos_report_path
from studio.shared.python.projects_directories import resolve_projects_directory


def read_report() -> dict[str, object]:
    path = videos_report_path(resolve_external_data_root())
    try:
        report = load_json_object(path, "Videos manifest")
    except FileNotFoundError:
        report = None
    except OSError as error:
        raise RuntimeError(f"Could not read the Videos manifest: {error.strerror}") from error
    return {"ok": True, "report": report}


def _video_folders(projects: Path) -> dict[str, list[str]]:
    """List direct regular files in each physical project/video directory, including empty folders."""
    folders = {}
    with os.scandir(projects) as entries:
        for project in entries:
            if project.name.startswith(".") or not project.is_dir(follow_symlinks=False):
                continue
            video = Path(project.path) / "video"
            try:
                mode = video.lstat().st_mode
            except FileNotFoundError:
                continue
            if stat.S_ISDIR(mode):
                with os.scandir(video) as files:
                    folders[project.name] = [
                        file.name for file in files
                        if file.name != ".DS_Store" and file.is_file(follow_symlinks=False)
                    ]
    return folders


def refresh_report(repo_root: Path) -> dict[str, object]:
    workspace = load_docs_workspace_config(repo_root)
    path = videos_report_path(workspace.workspace_root.path)
    sources_path = output_path(workspace.catalogue.working, WORK_SOURCES_PATH)
    try:
        works = load_json_object(sources_path, "Refreshed Catalogue Work sources")["works"]
        projects = resolve_projects_directory("projects")
        folders = _video_folders(projects.path)
    except OSError as error:
        raise RuntimeError(f"Videos refresh could not read {error.filename}: {error.strerror}") from error
    report = {
        "refreshed_at": utc_now(),
        "folders": folders,
        "video_sources": {work_id: work["video_source"] for work_id, work in works.items() if work.get("video_source")},
    }
    try:
        write_text_atomic(path, render_json(report))
    except OSError as error:
        raise RuntimeError(f"Could not save the Videos manifest: {error.strerror}") from error
    return {"ok": True, "report": report}
