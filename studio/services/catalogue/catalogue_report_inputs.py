"""Own private Refresh projections shared by local Catalogue report services."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Iterable, Mapping

from studio.services.catalogue.catalogue_output_paths import output_path
from docs_artifact_locations import ArtifactLocation
from docs_json_files import load_json_object


WORK_SOURCES_PATH = "private/work-sources.json"
WORK_RESOURCES_PATH = "private/work-resources.json"
SOURCE_FIELDS = ("series_id", "media_source_id", "project_folder", "project_subfolder", "project_filename", "video_source", "audio_source")


def _source_row(record: Mapping[str, Any]) -> dict[str, Any]:
    """Supply Projects-relative paths for exact matches against the private file inventories."""
    row = {key: record[key] for key in ("work_id", "title", *SOURCE_FIELDS) if key in record}
    for field in ("video_source", "audio_source"):
        if field in row:
            row[field] = f"{record['project_folder']}/{row[field]}"
    return row


def _resource_row(record: Mapping[str, Any]) -> dict[str, Any]:
    """Project resource references with the UI-authored labels unchanged."""
    return {
        "work_id": record["work_id"], "title": record["title"],
        "links": record.get("links", []),
        "download_filenames": [item["filename"] for item in record.get("downloads", [])],
    }


WORK_REPORT_INPUTS = {
    WORK_SOURCES_PATH: ("catalogue_work_sources_v1", _source_row),
    WORK_RESOURCES_PATH: ("catalogue_work_resources_v1", _resource_row),
}


def changed_work_report_inputs(
    previous: Mapping[str, Any] | None, current: Mapping[str, Any] | None,
) -> set[str]:
    """Select only consumed old/new facts; deletion is captured before removal.

    Download labels, staging flags, media revisions, year and Gallery membership
    do not affect these inputs. Creation/deletion selects both Work aggregates.
    """
    if previous is None or current is None:
        return set(WORK_REPORT_INPUTS)
    return {path for path, (_, project) in WORK_REPORT_INPUTS.items() if project(previous) != project(current)}


def catalogue_report_input_payloads(
    works: Mapping[str, Any], *, timestamp: str, selected: set[str],
) -> dict[str, dict[str, Any]]:
    """Explicit full projection, sharing row builders with normal Refresh.

    Keep every Work and its declared sources even when files are missing.
    These inputs are independent of final report rows and public Work payloads.
    Generation time supports Refresh's existing unchanged-content comparison.
    """
    payloads = {}
    for relative in sorted(selected):
        schema, project = WORK_REPORT_INPUTS[relative]
        rows = {key: project(record) for key, record in works.items()}
        payloads[relative] = _payload(schema, rows, timestamp)
    return payloads


def _payload(schema: str, rows: dict[str, Any], timestamp: str) -> dict[str, Any]:
    return {"header": {"schema": schema, "generated_at_utc": timestamp},
            "works": dict(sorted(rows.items()))}


def merge_catalogue_report_input(
    path: Path, *, relative: str, works: Mapping[str, Any], current_ids: Iterable[str],
    deleted_ids: Iterable[str], timestamp: str,
) -> dict[str, Any] | None:
    """Read once, project supplied rows and remove only explicit deletions.

    Trust queued identities and saved contents without row/schema validation.
    Unaffected rows do not join canonical records. None preserves bytes/time;
    unreadable output never triggers a complete projection or filesystem scan.
    """
    schema, project = WORK_REPORT_INPUTS[relative]
    rows = _read_works(path)
    changed = False
    for key in current_ids:
        row = project(works[key])
        if rows.get(key) != row:
            rows[key] = row
            changed = True
    for key in deleted_ids:
        if key in rows:
            del rows[key]
            changed = True
    return _payload(schema, rows, timestamp) if changed else None


def _read_works(path: Path) -> dict[str, dict[str, Any]]:
    """Parse one confined file. Refresh owns the saved Work declarations."""
    try:
        return load_json_object(path, path.name)["works"]
    except (OSError, UnicodeError, ValueError) as error:
        raise ValueError(
            f"Catalogue input {path.name} is unavailable or invalid. Run private report-input maintenance."
        ) from error


def read_work_sources(workspace: ArtifactLocation) -> dict[str, dict[str, Any]]:
    return _read_works(output_path(workspace, WORK_SOURCES_PATH))


def read_work_resources(workspace: ArtifactLocation) -> dict[str, dict[str, Any]]:
    return _read_works(output_path(workspace, WORK_RESOURCES_PATH))
