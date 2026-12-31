"""Working-only image intake. Document copies and publication have separate owners."""

from __future__ import annotations

import json
from pathlib import Path
import re
import tempfile
from typing import Any

from docs_image_renditions import rendition_files, rendition_names
from docs_import_common import RASTER_IMAGE_STAGED_SUFFIXES, SVG_STAGED_SUFFIXES
from docs_publication_paths import confined
from docs_workspace_config import DocsWorkspaceConfig, select_workspace_stage
from docs_source_image_conversion import TIFF_SUFFIXES, prepare_image_renditions
from docs_source_media_upload import MAX_MEDIA_BYTES, SourceMediaUpload, parse_native_file
from docs_source_model import write_bytes_atomic, write_text_atomic
from docs_svg_sanitizer import sanitize_inline_svg_markup, sanitize_svg_bytes


IMAGE_SUFFIXES = RASTER_IMAGE_STAGED_SUFFIXES | SVG_STAGED_SUFFIXES | TIFF_SUFFIXES


def parse_image_import(content_type: str, raw: bytes) -> tuple[dict[str, Any], SourceMediaUpload]:
    return parse_native_file(content_type, raw, field="image", action="Image import")


def read_image_index(path: Path) -> dict[str, dict]:
    """The master and derived usage index are each created by their first write."""
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}
    except OSError as error:
        raise RuntimeError(f"Could not read {path.name}: {error.strerror}") from error


def image_uses_path(workspace: DocsWorkspaceConfig) -> Path:
    return confined(workspace.workspace_root.path, Path("working/generated") / workspace.image_catalogue_directory / "document-uses.json")


def browser_image_record(record: dict) -> dict:
    image = {key: record[key] for key in ("display_name", "collection", "original_filename", "filename", "preserve_resolution")}
    image["original"] = record.get("original")
    if "thumbnail_crop" in record:
        image["thumbnail_crop"] = record["thumbnail_crop"]
    if "raster" in record:
        primaries, thumbnail, _ = rendition_names(record["filename"], record["raster"])
        image.update(thumbnail=thumbnail, preview=primaries[max(primaries)], raster=record["raster"])
    else:
        image.update(thumbnail=record["filename"], preview=record["filename"])
    return image


def preview_file(workspace: DocsWorkspaceConfig, name: str) -> Path:
    """The private original and master are outside this read boundary."""
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|svg|jpg)", name):
        raise ValueError("Expected a prepared image filename")
    return confined(workspace.image_catalogue.path, Path("prepared") / name)


def require_unused(workspace: DocsWorkspaceConfig, stem: str) -> None:
    uses = read_image_index(image_uses_path(workspace))
    if any(stem in stems for documents in uses.values() for stems in documents.values()):
        raise ValueError(f"{stem} is in use. Remove its saved references first.")


def write_master(path: Path, images: dict) -> None:
    write_text_atomic(path, json.dumps(images, ensure_ascii=False, indent=2) + "\n")


def image_collection(workspace: DocsWorkspaceConfig, value: str) -> str:
    """An author can assign one named media collection or leave the image unassigned."""
    if value != "" and value not in workspace.assets.document_media_collections:
        raise ValueError("Choose a collection or None")
    return value


def edit_image(workspace: DocsWorkspaceConfig, body: dict, *, delete: bool) -> dict:
    """Update metadata alone, or remove exactly the confirmed unused image."""
    field = "confirm" if delete else "collection" if "collection" in body else "display_name"
    if set(body) != {"stem", field} or not isinstance(body["stem"], str):
        raise ValueError("Expected an Image Catalogue selection")
    stem = body["stem"]
    root = workspace.image_catalogue.path
    path = confined(root, "images.json")
    images = read_image_index(path)
    if stem not in images:
        raise ValueError("Select an existing catalogue image")
    record = images[stem]
    try:
        if delete:
            if body["confirm"] is not True:
                raise ValueError("Confirm image deletion")
            require_unused(workspace, stem)
            for relative in sorted(managed_paths(record)):
                confined(root, relative).unlink()
            del images[stem]
            write_master(path, images)
            return {"ok": True, "stem": stem, "deleted": True}
        value = body[field]
        if field == "collection":
            value = image_collection(workspace, value)
        else:
            if not isinstance(value, str) or not value.strip():
                raise ValueError("Enter a display name")
            value = value.strip()
        if value != record[field]:
            record[field] = value
            write_master(path, images)
        return {"ok": True, "stem": stem, "image": browser_image_record(record)}
    except OSError as error:
        raise RuntimeError(f"Could not finish {'deleting' if delete else 'saving'} {stem}: {error.strerror}") from error


def catalogue_payload(workspace: DocsWorkspaceConfig) -> dict:
    """Return metadata for selection without opening any image or document."""
    root = workspace.image_catalogue.path
    images = read_image_index(confined(root, "images.json"))
    return {
        "ok": True,
        "relative_root": root.relative_to(workspace.workspace_root.path).as_posix(),
        "collections": [
            {"collection": child.collection, "title": child.title, "icon": child.icon}
            for child in select_workspace_stage(workspace, "working").media_collections
        ],
        "images": {stem: browser_image_record(record) for stem, record in images.items()},
        "document_uses": read_image_index(image_uses_path(workspace)) if images else {},
        "accept": ",".join(sorted(IMAGE_SUFFIXES)),
        "max_file_bytes": MAX_MEDIA_BYTES,
    }


def prepare_catalogue_image(stem: str, source: SourceMediaUpload | Path, *, preserve_resolution: bool,
                            thumbnail_crop: dict | None = None,
                            sanitized_svg: bytes | None = None, inline_svg: bool = False) -> tuple[dict, dict[str, bytes], list[str]]:
    """Prepare once under the selected key, independent of the incoming basename or document count."""
    source_name = source.name if isinstance(source, Path) else source.filename
    suffix = Path(source_name).suffix.lower()
    if suffix not in IMAGE_SUFFIXES:
        raise ValueError("Select a JPEG, PNG, WebP, single-frame GIF, single-image TIFF or SVG")
    vector = suffix in SVG_STAGED_SUFFIXES
    filename = stem + (".svg" if vector else ".webp")
    record = {
        "original_filename": source_name,
        "source_format": "inline_svg" if inline_svg or sanitized_svg is not None else suffix[1:],
        "original": f"originals/{stem}{suffix}",
        "filename": filename,
        "preserve_resolution": preserve_resolution and not vector,
    }
    if thumbnail_crop is not None:
        record["thumbnail_crop"] = thumbnail_crop
    if vector:
        if sanitized_svg is not None:
            return record, {filename: sanitized_svg}, []
        data = source.read_bytes() if isinstance(source, Path) else source.data
        svg = sanitize_inline_svg_markup(data.decode("utf-8")) if inline_svg else sanitize_svg_bytes(data)
        return record, {filename: svg.bytes}, list(svg.warnings)

    with tempfile.TemporaryDirectory(prefix="docs-image-") as temporary:
        if isinstance(source, Path):
            original = source
        else:
            original = Path(temporary) / ("source" + suffix)
            original.write_bytes(source.data)
        facts, files = prepare_image_renditions(
            original, filename, Path(temporary) / "outputs", preserve_resolution=preserve_resolution,
            thumbnail_crop=thumbnail_crop,
        )
        record["raster"] = facts
        # Small sources share an encoded file across multiple width targets.
        encoded = {path: path.read_bytes() for path in set(files.values())}
        return record, {name: encoded[path] for name, path in files.items()}, []


def store_catalogue_images(root: Path, images: dict, additions: dict, files: dict[str, bytes], completed: list[str]) -> None:
    """Write supplied originals and renditions, then commit their records in one master write."""
    for relative, data in files.items():
        write_bytes_atomic(confined(root, relative), data)
        completed.append(relative)
    updated = {**images, **additions}
    write_master(confined(root, "images.json"), updated)
    images.update(additions)
    completed.append("images.json")


def prepared_names(record: dict) -> list[str]:
    return rendition_files(record["filename"], record["raster"]) if "raster" in record else [record["filename"]]


def managed_paths(record: dict) -> set[str]:
    paths = {"prepared/" + name for name in prepared_names(record)}
    if record.get("original"):
        paths.add(record["original"])
    return paths


def attach_original(workspace: DocsWorkspaceConfig, body: dict, upload: SourceMediaUpload) -> dict:
    """Store the chosen source privately without preparing it or updating saved uses."""
    if set(body) != {"stem"} or not isinstance(body["stem"], str):
        raise ValueError("Select an image that needs an original")
    stem = body["stem"]
    root = workspace.image_catalogue.path
    images = read_image_index(confined(root, "images.json"))
    if stem not in images or images[stem].get("original"):
        raise ValueError("Attach original requires an image without a managed original")
    suffix = Path(upload.filename).suffix.lower()
    if suffix not in IMAGE_SUFFIXES:
        raise ValueError("Select a supported original image")
    record = {**images[stem], "original": f"originals/{stem}{suffix}",
              "original_filename": upload.filename, "source_format": suffix[1:]}
    completed = []
    try:
        store_catalogue_images(root, images, {stem: record}, {record["original"]: upload.data}, completed)
    except OSError as error:
        raise RuntimeError(f"Could not attach original for {stem}: {error}. Completed: {completed}") from error
    return {"ok": True, "stem": stem, "image": browser_image_record(record)}
