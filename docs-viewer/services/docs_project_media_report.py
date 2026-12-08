"""Read the saved Music or Videos report. Explicit Refresh scans the selected project subfolders."""

import os
from pathlib import Path
import stat

from catalogue.catalogue_media_files import AUDIO_EXTENSIONS
from catalogue.catalogue_output_paths import output_path
from catalogue.catalogue_report_inputs import WORK_SOURCES_PATH, read_work_resources
from docs_json_files import load_json_object, render_json, write_text_atomic
from docs_management_context import utc_now
from docs_workspace_config import load_docs_workspace_config, project_media_report_path, resolve_external_data_root
from studio.shared.python.projects_directories import resolve_projects_directory


REPORT_INPUTS = {
    "videos": ("video", "video_source", None),
    "music": ("music", "audio_source", AUDIO_EXTENSIONS),
}


def read_report(report_id: str) -> dict[str, object]:
    path = project_media_report_path(resolve_external_data_root(), report_id)
    try:
        report = load_json_object(path, f"{report_id.title()} manifest")
    except FileNotFoundError:
        report = None
    except OSError as error:
        raise RuntimeError(f"Could not read the {report_id.title()} manifest: {error.strerror}") from error
    return {"ok": True, "report": report}


def _project_files(projects: Path, subfolder: str, extensions: frozenset[str] | None) -> dict[str, list[str]]:
    """List direct regular files in physical project subfolders, counting empty folders too."""
    folders = {}
    with os.scandir(projects) as entries:
        for project in entries:
            if project.name.startswith(".") or not project.is_dir(follow_symlinks=False):
                continue
            directory = Path(project.path) / subfolder
            try:
                mode = directory.lstat().st_mode
            except FileNotFoundError:
                continue
            if stat.S_ISDIR(mode):
                with os.scandir(directory) as files:
                    folders[project.name] = [
                        file.name for file in files
                        if file.name != ".DS_Store" and file.is_file(follow_symlinks=False)
                        and (extensions is None or Path(file.name).suffix.lower() in extensions)
                    ]
    return folders


def refresh_report(repo_root: Path, report_id: str) -> dict[str, object]:
    subfolder, source_field, extensions = REPORT_INPUTS[report_id]
    workspace = load_docs_workspace_config(repo_root)
    path = project_media_report_path(workspace.workspace_root.path, report_id)
    sources_path = output_path(workspace.catalogue.working, WORK_SOURCES_PATH)
    try:
        sources = load_json_object(sources_path, "Refreshed Catalogue Work sources")["works"]
        resources = read_work_resources(workspace.catalogue.working)
        projects = resolve_projects_directory("projects")
        folders = _project_files(projects.path, subfolder, extensions)
    except OSError as error:
        raise RuntimeError(f"{report_id.title()} refresh could not read {error.filename}: {error.strerror}") from error
    report = {
        "refreshed_at": utc_now(),
        "subfolder": subfolder,
        "folders": folders,
        "works": {
            work_id: {
                "source": work[source_field],
                "title": work["title"],
                "hosts": [link for link in resources[work_id]["links"] if link.get("hosts_file") is True],
            }
            for work_id, work in sources.items() if work.get(source_field)
        },
    }
    try:
        write_text_atomic(path, render_json(report))
    except OSError as error:
        raise RuntimeError(f"Could not save the {report_id.title()} manifest: {error.strerror}") from error
    return {"ok": True, "report": report}
