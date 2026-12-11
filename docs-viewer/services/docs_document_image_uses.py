"""Materialize selected catalogue images and record completed Working document uses."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from docs_artifact_locations import artifact_location_adapter
from docs_document_media_ownership import DocumentMediaChange, document_media_references, parse_body_media
from docs_image_catalogue import image_uses_path, read_image_index
from docs_image_renditions import PRIMARY, read_records, rendition_files, rendition_names, write_records
from docs_media_inventory import BodyImage
from docs_publication_paths import confined
from docs_source_media_service import PreparedSourceMediaWrite, prepare_source_media_write, selected_media_write, write_prepared_source_media
from docs_source_model import write_text_atomic
from docs_workspace_config import DocsWorkspaceConfig


def matches_catalogue_image(image: BodyImage, record: dict | None) -> bool:
    """The filename identifies the delivery family even for an exact inline JPEG."""
    return (record is not None and record["filename"] == image.filename
            and image.kind == ("svg" if image.filename.endswith(".svg") else "img"))


def delivery_names(image: BodyImage, record: dict) -> dict[str, str]:
    """Map document filenames to prepared catalogue files. Inline Markdown needs one literal URL."""
    if "raster" not in record:
        return {image.filename: record["filename"]}
    if image.inline:
        primaries, _, _ = rendition_names(record["filename"], record["raster"])
        return {image.filename: primaries[min(PRIMARY["widths"])]}
    return {name: name for name in rendition_files(image.filename, record["raster"])}


def prepare_image_copies(
    repo_root: Path, owner: Any, doc_id: str, selected: set[BodyImage], root: Path, images: dict,
    *, prepared_files: dict[str, bytes] | None = None, replacements: frozenset[str] = frozenset(),
) -> tuple[list[PreparedSourceMediaWrite], dict, set[str]]:
    """Resolve distinct document copies from the stored catalogue or a completed preparation."""
    adapters = {}
    files = {}
    facts = {}
    stems = set()
    for image in sorted(selected):
        record = images.get(image.stem)
        if not matches_catalogue_image(image, record):
            continue
        stems.add(image.stem)
        if "raster" in record and not image.inline:
            facts[image.filename] = record["raster"]
        for name, prepared in delivery_names(image, record).items():
            files[image.kind, f"{doc_id}/{name}"] = prepared
    writes = []
    data = {} if prepared_files is None else prepared_files
    for (kind, identity), prepared in files.items():
        if prepared_files is not None and prepared not in data:
            continue  # An unchanged rendition has no document writes.
        if kind not in adapters:
            adapters[kind] = artifact_location_adapter(repo_root, owner.media.types[kind].asset_location)
        if prepared_files is None and prepared not in data:
            data[prepared] = confined(root, Path("prepared") / prepared).read_bytes()
        if prepared in replacements:
            writes.append(selected_media_write(adapters[kind], kind, identity, data[prepared], "replace"))
        else:
            writes.append(prepare_source_media_write(adapters[kind], kind, identity, data[prepared], replace=False))
    return writes, facts, stems


def prepare_saved_images(repo_root: Path, workspace: DocsWorkspaceConfig, owner: Any, doc_id: str,
                         added: set[BodyImage], supplied: set[str]) -> tuple[list, dict, set[str]]:
    """Foreign adoptions already supply their own bytes. Only new local paths need resolution."""
    selected = {image for image in added if image.filename not in supplied}
    if not selected:
        return [], {}, set()
    root = workspace.image_catalogue.path
    images = read_image_index(confined(root, "images.json"))
    try:
        return prepare_image_copies(repo_root, owner, doc_id, selected, root, images)
    except OSError as error:
        raise ValueError(f"Document {doc_id} image preparation failed: {error.strerror or error}") from error


def prepare_build_media(builder: Any, docs: list, changes: dict, *, write: bool,
                        supplied: dict, dependencies: set[str], images: dict | None = None,
                        uses: dict | None = None) -> tuple[dict[str, DocumentMediaChange], dict | None]:
    """Resolve explicitly built documents before rendering. Save supplies completed selections."""
    owner = builder.media_owner
    prepared = dict(changes)
    if owner.media is None:
        return prepared, uses
    for doc in docs:
        doc_id = doc.doc_id
        if doc_id in prepared:
            continue
        parsed = parse_body_media(owner, doc_id, doc.body_markdown)
        stems = set()
        if parsed.images and doc_id not in supplied and doc_id not in dependencies:
            root = builder.workspace.image_catalogue.path
            if images is None:
                images = read_image_index(confined(root, "images.json"))
            selected = set()
            for image in parsed.images:
                record = images.get(image.stem)
                if not matches_catalogue_image(image, record):
                    continue
                # Existing copies establish a use too, including when building the derived index from scratch.
                stems.add(image.stem)
                if "raster" in record and not image.inline:
                    if doc_id not in builder.image_record_cache:
                        builder.image_record_cache[doc_id] = read_records(owner, doc_id)
                    if image.filename in builder.image_record_cache[doc_id]:
                        continue
                else:
                    folder = owner.media.types[image.kind].asset_location.path
                    if confined(folder, Path(doc_id) / image.filename).is_file():
                        continue
                selected.add(image)
            if selected:
                writes, facts, _ = prepare_image_copies(builder.repo_root, owner, doc_id, selected, root, images)
                if write:
                    write_prepared_source_media(writes, [])
                if facts:
                    records = builder.image_record_cache[doc_id]
                    records.update(facts)
                    if write:
                        write_records(owner, doc_id, records)
        current = document_media_references(owner, doc_id=doc_id, parsed=parsed, image_cache=builder.image_record_cache)
        prepared[doc_id] = DocumentMediaChange(
            current, {}, {}, images=parsed.images, previous_images=parsed.images if doc_id in dependencies else None,
            catalogue_stems=stems, image_sources=supplied.get(doc_id, {}),
        )
    return prepared, uses


def save_image_uses(workspace: DocsWorkspaceConfig, collection: str, changes: dict[str, DocumentMediaChange],
                    deleted: list[str], uses: dict | None) -> list[dict]:
    """Merge only completed document selections, including private owners and removals."""
    selected = {key: change for key, change in changes.items() if change.images != change.previous_images}
    if not selected and not deleted:
        return []
    path = image_uses_path(workspace)
    if uses is None:
        uses = read_image_index(path)
    key = collection or "workspace"
    documents = uses.get(key, {})
    updates = []
    for doc_id in [*selected, *deleted]:
        change = selected.get(doc_id)
        previous = documents.get(doc_id, [])
        current = set()
        if change is not None:
            sources = change.image_sources
            for image in change.images:
                if image.stem in previous or image.stem in change.catalogue_stems:
                    current.add(image.stem)
                elif image.filename in sources:
                    source, source_id = sources[image.filename]
                    if image.stem in uses.get(source, {}).get(source_id, []):
                        current.add(image.stem)
        stems = sorted(current)
        if stems == previous:
            continue
        if stems:
            documents[doc_id] = stems
        else:
            del documents[doc_id]
        updates.append({"collection": key, "doc_id": doc_id, "stems": stems})
    if updates:
        if documents:
            uses[key] = documents
        else:
            del uses[key]
        write_text_atomic(path, json.dumps(uses, ensure_ascii=False, indent=2) + "\n")
    return updates
