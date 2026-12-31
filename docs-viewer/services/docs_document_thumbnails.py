"""Save or remove independent document artwork and hand off exact metadata effects."""

import base64
import binascii
from io import BytesIO
from pathlib import Path
from typing import Any

from docs_catalogue_media import read_catalogue_media_config
from docs_document_identity import is_document_id
from docs_document_images import document_thumbnail_path, supports_document_thumbnail, thumbnail_work_path
from docs_image_catalogue import preview_file, read_image_index
from docs_image_renditions import rendition_names
from docs_json_files import load_json_object
from docs_management_document_target import committed_document_record, normalize_managed_document_target
from docs_publication_paths import confined, document_path, shared_path
from docs_publication_preparation import write_json
from docs_publication_queue import read_queue, save_queue, select_document, select_shared
from docs_selected_documents import read_selected, selected_path
from docs_workspace_config import (
    DocsCollectionConfig, DocsStageConfig, load_docs_workspace_config, location_child,
    require_document_authoring, select_workspace_stage,
)


THUMBNAIL_MAX_SHORT_EDGE = 128
THUMBNAIL_MAX_LONG_EDGE = 800


def _document_image_thumbnail(png: str) -> bytes:
    """Encode the browser-rendered thumbnail pixels before replacing the stored file."""
    try:
        from PIL import Image
    except ImportError as error:
        raise RuntimeError("Document image thumbnails require Pillow. Install requirements.txt.") from error
    try:
        data = base64.b64decode(png, validate=True)
        with Image.open(BytesIO(data), formats=("PNG",)) as image:
            short_edge, long_edge = sorted(image.size)
            if short_edge > THUMBNAIL_MAX_SHORT_EDGE or long_edge > THUMBNAIL_MAX_LONG_EDGE:
                raise ValueError(
                    f"Document image thumbnail must fit within {THUMBNAIL_MAX_SHORT_EDGE} × "
                    f"{THUMBNAIL_MAX_LONG_EDGE} pixels in either orientation"
                )
            output = BytesIO()
            image.save(output, "WEBP", quality=85)
            return output.getvalue()
    except (binascii.Error, OSError, Image.DecompressionBombError) as error:
        raise ValueError("Could not read or encode the selected document image") from error


def _thumbnail_owner(working: DocsStageConfig, collection: str) -> DocsCollectionConfig:
    for owner in working.collections:
        if owner.collection == collection and supports_document_thumbnail(owner):
            return owner
    raise ValueError("Thumb is available for configured authored collections with thumbnail storage")


def read_thumbnail_work(repo_root: Path, target: dict[str, str]) -> dict[str, Any]:
    """Read the saved Work ID and its current title only when editing a thumbnail."""
    target = normalize_managed_document_target(target)
    workspace = load_docs_workspace_config(repo_root)
    owner = _thumbnail_owner(select_workspace_stage(workspace, "working"), target["collection"])
    path = thumbnail_work_path(owner, target["doc_id"])
    try:
        work_id = load_json_object(path, "Thumbnail source")["work_id"]
    except FileNotFoundError:
        return {"ok": True, "work_id": None}
    try:
        title = load_json_object(document_path(workspace, "catalogue", work_id), "Catalogue Work")["title"]
    except FileNotFoundError:
        # The independent image and its ID can outlive the Catalogue Work.
        title = None
    return {"ok": True, "work_id": work_id, "title": title}


def set_document_thumbnail(repo_root: Path, body: dict[str, Any]) -> dict[str, Any]:
    """Save submitted pixels, copy either catalogue's square, or delete with work_id=null.

    Source, dates, tokens and relationships are untouched. Saved generated
    metadata owns document/public membership; existing queued body-media writes
    survive this thumbnail-only operation. Only a Work choice retains its ID.
    """
    target_fields = {"collection", "doc_id"}
    if set(body) not in (target_fields | {"work_id"}, target_fields | {"image_png"}, target_fields | {"image_stem"}):
        raise ValueError("Choose one thumbnail source or supply work_id=null to delete")
    target = normalize_managed_document_target({key: body[key] for key in ("collection", "doc_id")})
    collection, doc_id = target["collection"], target["doc_id"]
    if "image_png" in body and not isinstance(body["image_png"], str):
        raise ValueError("Thumb image_png must contain the selected document image as base64 PNG")
    image_png = body.get("image_png")
    work_id = body.get("work_id")
    if work_id is not None and (not isinstance(work_id, str) or not is_document_id(work_id, collection="catalogue")):
        raise ValueError("Choose an exact Catalogue Work")
    workspace = load_docs_workspace_config(repo_root)
    working = select_workspace_stage(workspace, "working")
    require_document_authoring(working)
    square = None
    if "image_stem" in body:
        stem = body["image_stem"]
        images = read_image_index(confined(workspace.image_catalogue.path, "images.json"))
        image = images.get(stem) if isinstance(stem, str) else None
        if not image or "raster" not in image:
            raise ValueError("Choose a prepared raster thumbnail from Image Catalogue")
        _, filename, _ = rendition_names(image["filename"], image["raster"])
        square = preview_file(workspace, filename)
    owner = _thumbnail_owner(working, collection)
    root = owner.generated.documents.location.path
    by_id_path = confined(root, Path("by-id") / f"{doc_id}.json")
    payload = load_json_object(by_id_path, "Document")
    manifest_path = confined(root, "manage-manifest.json")
    manifest = load_json_object(manifest_path, "Collection metadata")
    row = next(row for row in manifest["docs"] if row["doc_id"] == doc_id)
    public_path = shared_path(workspace, collection, "collection_manifest")
    public = load_json_object(public_path, "Public collection metadata")
    public_row = next((row for row in public["docs"] if row["doc_id"] == doc_id), None)
    selected = read_selected(working)
    pending = read_queue(workspace)
    thumbnail = document_thumbnail_path(owner, doc_id)
    work_path = thumbnail_work_path(owner, doc_id)
    present = work_id is not None or image_png is not None or square is not None
    phase = "thumbnail input"
    completed: list[str] = []
    try:
        if present:
            if image_png is not None:
                data = _document_image_thumbnail(image_png)
            elif square is not None:
                data = square.read_bytes()
            else:
                policy = read_catalogue_media_config(repo_root, workspace=workspace.catalogue.working)
                rendition = policy["thumbnails"]
                filename = f"{work_id}-{rendition['suffix']}-{rendition['sizes'][0]}.{policy['format']}"
                try:
                    data = location_child(workspace.assets.work_thumbnails, Path(filename)).path.read_bytes()
                except FileNotFoundError as error:
                    raise ValueError(f"Work {work_id} has no available thumbnail") from error
            phase = "thumbnail write"
            thumbnail.parent.mkdir(parents=True, exist_ok=True)
            thumbnail.write_bytes(data)
            completed.append("thumbnail saved")
            phase = "thumbnail source"
            if work_id is None:
                work_path.unlink(missing_ok=True)
            else:
                write_json(work_path, {"work_id": work_id})

        def project(record: dict[str, Any]) -> None:
            if present:
                record["has_thumbnail"] = True
            else:
                record.pop("has_thumbnail", None)

        phase = "document metadata"
        project(payload)
        project(row)
        write_json(by_id_path, payload)
        write_json(manifest_path, manifest)
        completed.append("Working metadata updated")
        phase = "reader metadata"
        if public_row is not None:
            project(public_row)
            write_json(public_path, public)
            select_shared(pending, collection, "collection_manifest")
        for selected_row in selected["docs"]:
            if selected_row.get("collection") == collection and selected_row["doc_id"] == doc_id:
                project(selected_row)
                write_json(selected_path(working), selected)
                select_shared(pending, "workspace", "selected")
                break
        media = dict(pending["current_documents"].get(doc_id, {}).get("media", {}))
        media.pop("thumbs", None)
        artwork = {"thumbs": [thumbnail.name]}
        if present:
            media.update(artwork)
        if public_row is not None or not present or doc_id in pending["current_documents"] or doc_id in pending["deleted_documents"]:
            select_document(
                pending, doc_id, collection, media=artwork if present else {}, current_media=media,
                removed_media={} if present else artwork, restored_media=artwork if present else {},
                delete=public_row is None,
            )
        phase = "publication handoff"
        save_queue(workspace, pending)
        completed.append("publication queue saved")
        # Save exact publication removals before removing the Working copy.
        if not present:
            phase = "thumbnail removal"
            thumbnail.unlink(missing_ok=True)
            work_path.unlink(missing_ok=True)
    except (OSError, ValueError, RuntimeError) as error:
        effects = ", ".join(completed) or "none"
        raise RuntimeError(f"Thumb {collection}/{doc_id} failed during {phase}: {error}. Completed: {effects}.") from error
    committed = committed_document_record(
        {**row, **payload}, doc_id, owner, collection=collection, thumbnail=present,
    )
    if collection == "themes" and "catalogue_targets" in row:
        committed["catalogue_targets"] = row["catalogue_targets"]
    return {"ok": True, "target": target, "record": committed}
