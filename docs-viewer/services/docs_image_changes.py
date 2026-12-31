"""Apply one Image Catalogue decision to its saved Working uses and publication selections."""

from __future__ import annotations

from dataclasses import dataclass, replace
from pathlib import Path
import re
import shutil
import tempfile
from typing import Any

from docs_build_manifest import remove_build_manifest
from docs_document_image_uses import prepare_image_copies
from docs_document_media_ownership import BodyMedia, DocumentMediaChange, compare_document_media, parse_body_media
from docs_generation import generate_documents, saved_navigation_parents
from docs_image_catalogue import (
    browser_image_record, image_collection, image_uses_path, managed_paths, prepare_catalogue_image, prepared_names,
    read_image_index, store_catalogue_images, write_master,
)
from docs_image_renditions import write_records
from docs_source_image_conversion import prepare_image_renditions
from webp_renditions import validate_thumbnail_crop
from docs_management_document_target import confined_document_path, resolve_managed_document_collection, source_doc_from_path
from docs_media_inventory import active_image_paths
from docs_publication_metadata import saved_public_membership
from docs_publication_paths import confined
from docs_publication_preparation import load_preparation, remove_working_media
from docs_publication_queue import read_queue, save_queue, select_document
from docs_source_media_service import PreparedSourceMediaWrite, write_prepared_source_media
from docs_source_media_upload import SourceMediaUpload
from docs_source_model import SourceDoc, write_text_atomic
from docs_workspace_config import DocsWorkspaceConfig, is_manage_only, select_workspace_stage
from docs_write_rebuild import prepared_build_record


@dataclass
class DocumentUpdate:
    document: SourceDoc
    writes: list[PreparedSourceMediaWrite]
    media: DocumentMediaChange | None
    changed_files: dict[str, list[str]]


def _stem(value: Any) -> str:
    if not isinstance(value, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value):
        raise ValueError("Use lowercase letters, digits and single hyphens in the filename stem")
    return value


def _reference(owner: Any, doc_id: str, filename: str) -> str:
    kind = "svg" if filename.endswith(".svg") else "img"
    return f"{owner.media.types[kind].reference_prefix.as_posix()}/{doc_id}/{filename}"


def change_image_paths(config: Any, document: SourceDoc, before: BodyMedia, names: dict[str, str]) -> BodyMedia:
    """Change active filenames together so a document with several renames renders once."""
    paths = {_reference(config, document.doc_id, old): _reference(config, document.doc_id, new)
             for old, new in names.items()}
    edits = [(start, end, paths[path]) for start, end, path, _ in active_image_paths(before.body, before.tokens)
             if path in paths]
    # Apply each span to the unmasked source. Leave literal examples, presentation and dates intact.
    body = document.body
    for start, end, new in sorted(edits, reverse=True):
        start += int(body[start] == "/")
        body = body[:start] + new + body[end:]
    document.body = body
    document.source_text = document.parts.prefix + body
    return parse_body_media(config, document.doc_id, body)


def _document_update(
    repo_root: Path, owner: Any, doc_id: str, previous: dict, stem: str, record: dict,
    root: Path, prepared: dict[str, bytes], replacements: frozenset[str],
) -> DocumentUpdate:
    config = owner.document_config
    document = source_doc_from_path(
        path=confined_document_path(owner.source_root, doc_id), requested_doc_id=doc_id, collection=owner.collection,
    )
    before = parse_body_media(config, doc_id, document.body)
    after = before
    changed_path = previous["filename"] != record["filename"]
    if changed_path:
        after = change_image_paths(config, document, before, {previous["filename"]: record["filename"]})

    selected = {image for image in after.images if image.filename == record["filename"]}
    writes, facts, stems = prepare_image_copies(
        repo_root, config, doc_id, selected, root, {stem: record}, prepared_files=prepared, replacements=replacements,
    )
    changed_files = {}
    for item in writes:
        if item.status != "unchanged":
            changed_files.setdefault(item.media_type, []).append(item.identity)
    change = None
    if changed_path or (facts and previous.get("raster") != record["raster"]):
        change = compare_document_media(config, doc_id, previous=before, selected_body=after, image_updates=facts)
        # New paths need publication even when a destination already contains the selected bytes.
        for kind, names in change.added.items():
            changed_files[kind] = sorted(set(changed_files.get(kind, [])) | set(names))
        change = replace(change, catalogue_stems=stems, ready=changed_files)
    return DocumentUpdate(document, writes, change, changed_files)


def _render(
    publication: Any, owner: Any, updates: list[DocumentUpdate], uses: dict, rendering_inputs: Any,
) -> list[dict]:
    """Regenerate selected figures. Image path edits leave Links, dates and discovery membership alone."""
    from docs_builder.collection import CollectionDocsBuilder
    from docs_builder.pipeline import DocsDataBuilder

    arguments = dict(
        repo_root=publication.repo_root, config=owner.parent_config, workspace=publication.workspace,
        only_doc_ids=[item.document.doc_id for item in updates], links_doc_ids=[], skip_media_builds=True,
        rendering_inputs=rendering_inputs,
    )
    parents = None
    if owner.collection:
        builder = CollectionDocsBuilder(**arguments, collection=owner.document_config)
    else:
        remove_build_manifest(publication.repo_root, owner.parent_config)
        builder = DocsDataBuilder(**arguments, skip_recent=True)
        parents = saved_navigation_parents(publication)

    records = []
    for item in updates:
        document = item.document
        if parents is not None:
            document.parent_id = parents[document.doc_id]
        document.report = builder.document_report(
            document.source_text, document.front_matter, document.body, source_name=document.path.name,
        )
        records.append(prepared_build_record(builder, document))

    result = generate_documents(
        builder, write=True, documents=records, parent_ids=parents, related_records={}, stale_item_ids=[],
        update_selected=False, publication=publication, expand_dependencies=False, finalize_publication=False,
        media_changes={item.document.doc_id: item.media for item in updates}, image_uses=uses,
        media_writes={item.document.doc_id: item.changed_files for item in updates},
    )
    return result.get("image_use_changes", [])


def apply_image_updates(
    repo_root: Path, workspace: DocsWorkspaceConfig, groups: list, uses: dict, *, changed_path: bool, completed: list,
) -> list[dict]:
    """Carry one queue and one set of rendering inputs across all affected owners."""
    from docs_builder.rendering_inputs import RenderingInputs

    regenerating = any(item.media is not None for _, updates in groups for item in updates)
    publication = load_preparation(repo_root, workspace) if regenerating else None
    pending = publication.pending if publication else None
    rendering_inputs = None
    use_changes = []
    public_changes = False
    for owner, updates in groups:
        collection = owner.collection
        config = owner.document_config
        if is_manage_only(config):
            eligible = set()
        elif publication:
            eligible = publication.metadata.membership(collection)
        else:
            _, eligible = saved_public_membership(workspace, collection)
        render = []
        for item in updates:
            document = item.document
            doc_id = document.doc_id
            if doc_id in eligible:
                public_changes = True
            try:
                write_prepared_source_media(item.writes, [])
                if item.media is not None:
                    if changed_path:
                        write_text_atomic(document.path, document.source_text)
                    if item.media.records_changed:
                        write_records(config, doc_id, item.media.image_records)
                    if changed_path or doc_id not in eligible:
                        # Old names must keep working on deployed pages until manual post-deployment cleanup.
                        publication.record_working_removals(config, item.media.removed)
                        item.media = replace(item.media, removed={})
                    render.append(item)
                elif doc_id in eligible:
                    # The URLs and rendition facts did not change. Keep all earlier selections for this document.
                    if pending is None:
                        pending = read_queue(workspace)
                    earlier = pending["current_documents"].get(doc_id, {})
                    select_document(pending, doc_id, collection, media=item.changed_files, current_media=earlier.get("media", {}))
                completed.append(doc_id)
            except (OSError, ValueError, RuntimeError) as error:
                raise RuntimeError(f"Updating {collection or 'workspace'}/{doc_id} failed: {error}") from error
        if render:
            if rendering_inputs is None:
                rendering_inputs = RenderingInputs.load(repo_root)
            use_changes.extend(_render(publication, owner, render, uses, rendering_inputs))
            completed.append(f"generated {collection or 'workspace'}")
    if publication:
        publication.write_metadata()
    if public_changes:
        save_queue(workspace, pending)
        completed.append("publication queue")
    if publication:
        remove_working_media(publication.working_removals, publication.removal_effects)
    return use_changes


def _file_pairs(previous: dict, record: dict) -> dict[str, str]:
    """Map the selected image's prepared variants and optional original to a new stem."""
    pairs = {}
    if previous.get("original"):
        pairs[previous["original"]] = record["original"]
    for old, new in zip(prepared_names(previous), prepared_names(record), strict=True):
        pairs[f"prepared/{old}"] = f"prepared/{new}"
    return pairs


def _change(
    repo_root: Path, workspace: DocsWorkspaceConfig, images: dict, old_stem: str, stem: str,
    record: dict, *, prepared: dict[str, bytes] | None = None, upload: SourceMediaUpload | None = None,
) -> dict:
    root = workspace.image_catalogue.path
    previous = images.get(old_stem)
    rename = old_stem != stem
    completed = []
    phase = "comparing prepared files"
    try:
        replacements = frozenset()
        if previous and previous["filename"] == record["filename"]:
            # Every managed use has the same prepared bytes. Compare once per rendition.
            replacements = frozenset(prepared_names(previous))
            prepared = {
                name: data for name, data in prepared.items()
                if name not in replacements or confined(root, Path("prepared") / name).read_bytes() != data
            }
        phase = "selecting saved uses"
        select = previous and (rename or prepared or previous.get("raster") != record.get("raster"))
        uses = read_image_index(image_uses_path(workspace)) if select else {}
        targets = {key: [doc_id for doc_id, stems in docs.items() if old_stem in stems] for key, docs in uses.items()}
        moves = {}
        if rename:
            moves = _file_pairs(previous, record)
            if any(targets.values()):
                phase = "reading prepared files for document copies"
                prepared = {Path(new).name: confined(root, old).read_bytes()
                            for old, new in moves.items() if old.startswith("prepared/")}

        groups = []
        affected = []
        working = select_workspace_stage(workspace, "working")
        for key, ids in targets.items():
            if not ids:
                continue
            owner = resolve_managed_document_collection(repo_root, collection=None if key == "workspace" else key, config=working)
            updates = []
            for doc_id in ids:
                phase = f"preparing {key}/{doc_id}"
                item = _document_update(repo_root, owner, doc_id, previous, stem, record, root, prepared, replacements)
                if item.media is not None or item.changed_files:
                    updates.append(item)
                    affected.append({"collection": key, "doc_id": doc_id})
            if updates:
                groups.append((owner, updates))

        phase = "writing the catalogue"
        if rename:
            for old, new in moves.items():
                confined(root, old).rename(confined(root, new))
                completed.append(new)
            del images[old_stem]
            images[stem] = record
            write_master(confined(root, "images.json"), images)
            completed.append("images.json")
        else:
            files = {"prepared/" + name: data for name, data in prepared.items()}
            if upload is not None:
                files[record["original"]] = upload.data
            if files or previous != record:
                store_catalogue_images(root, images, {stem: record}, files, completed)

        changes = []
        if groups:
            phase = "updating saved document copies and publication selections"
            changes = apply_image_updates(
                repo_root, workspace, groups, uses, changed_path=previous["filename"] != record["filename"], completed=completed,
            )
        if previous and not rename:
            for relative in sorted(managed_paths(previous) - managed_paths(record)):
                phase = "removing " + relative
                confined(root, relative).unlink()
                completed.append("removed " + relative)
    except Exception as error:
        effects = ". Completed: " + ", ".join(completed) if completed else ""
        reason = error.strerror if isinstance(error, OSError) and error.strerror else str(error)
        message = f"Image {old_stem} failed while {phase}: {reason}{effects}"
        if isinstance(error, ValueError):
            raise ValueError(message) from error
        raise RuntimeError(message) from error

    image = browser_image_record(record)
    changed_previews = []
    if not rename:
        changed_previews = [name for name in prepared if name in (image["preview"], image["thumbnail"])]
    return {
        "ok": True, "stem": stem, "image": image,
        **({"changed_previews": changed_previews} if changed_previews else {}),
        **({"previous_stem": old_stem} if rename else {}),
        **({"image_use_changes": changes} if changes else {}),
        "updated_documents": affected,
    }


def _new_image_name(master: Path, body: dict) -> tuple[dict, str, str, dict]:
    """Resolve the selected image and retain its file type and theme convention under an unused name."""
    if set(body) != {"stem", "new_stem"}:
        raise ValueError("Choose a catalogue image and an available filename stem")
    old, stem = _stem(body["stem"]), _stem(body["new_stem"])
    images = read_image_index(master)
    if old not in images or stem in images:
        raise ValueError("Select an existing image and a different, unused filename stem")
    record = dict(images[old])
    if record["filename"].endswith("-themed.svg") and not stem.endswith("-themed"):
        raise ValueError("Keep the -themed ending to preserve SVG theme switching")
    record["filename"] = stem + Path(record["filename"]).suffix
    if record.get("original"):
        record["original"] = f"originals/{stem}{Path(record['original']).suffix}"
    return images, old, stem, record


def rename_image(repo_root: Path, workspace: DocsWorkspaceConfig, body: dict) -> dict:
    images, old, stem, record = _new_image_name(confined(workspace.image_catalogue.path, "images.json"), body)
    return _change(repo_root, workspace, images, old, stem, record)


def duplicate_image(workspace: DocsWorkspaceConfig, body: dict) -> dict:
    """Copy a complete Working image without re-encoding, reading uses or touching documents."""
    root = workspace.image_catalogue.path
    master = confined(root, "images.json")
    images, old, stem, record = _new_image_name(master, body)
    record["display_name"] = stem
    pairs = _file_pairs(images[old], record)
    completed = []
    try:
        for source, destination in pairs.items():
            phase = f"copying {source} to {destination}"
            with confined(root, source).open("rb") as src, confined(root, destination).open("xb") as dst:
                shutil.copyfileobj(src, dst)
            completed.append(destination)
        phase = "saving images.json"
        images[stem] = record
        write_master(master, images)
    except (OSError, ValueError) as error:
        effects = ". Completed: " + ", ".join(completed) if completed else ""
        reason = error.strerror if isinstance(error, OSError) else str(error)
        raise RuntimeError(f"Duplicating {old} failed while {phase}: {reason}{effects}") from error

    image = browser_image_record(record)
    return {"ok": True, "stem": stem, "image": image,
            "changed_previews": list(dict.fromkeys((image["preview"], image["thumbnail"])))}


def import_image(repo_root: Path, workspace: DocsWorkspaceConfig, body: dict, upload: SourceMediaUpload) -> dict:
    """Import, duplicate Replace and explicit Re-import share one preparation and write."""
    fields = {"stem", "replace", "preserve_resolution"}
    if body.get("replace") is False:
        fields.add("collection")
    if (set(body) != fields
            or type(body["replace"]) is not bool or type(body["preserve_resolution"]) is not bool):
        raise ValueError("Image import requires a stem, replacement choice and resolution choice")
    stem = _stem(body["stem"])
    images = read_image_index(confined(workspace.image_catalogue.path, "images.json"))
    previous = images.get(stem)
    if previous and not body["replace"]:
        raise ValueError(f"{stem} already exists. Choose Replace or a different filename stem.")
    if not previous and body["replace"]:
        raise ValueError(f"There is no catalogue image named {stem} to replace.")
    collection = previous["collection"] if previous else image_collection(workspace, body["collection"])
    return _prepare_import(repo_root, workspace, images, stem, collection, body["preserve_resolution"], upload)


def edit_thumbnail(repo_root: Path, workspace: DocsWorkspaceConfig, body: dict) -> dict:
    """Save SVG framing as metadata only. Rasters also need a new prepared square."""
    if set(body) != {"stem", "thumbnail_crop"}:
        raise ValueError("Select an image and its thumbnail crop")
    stem, crop = _stem(body["stem"]), body["thumbnail_crop"]
    validate_thumbnail_crop(crop)
    root = workspace.image_catalogue.path
    images = read_image_index(confined(root, "images.json"))
    current = images.get(stem, {})
    vector = current.get("filename", "").endswith(".svg")
    if not vector and ("raster" not in current or not current.get("original")):
        raise ValueError("Choose an SVG or a raster image with a managed original")
    record = dict(current)
    if crop is None:
        record.pop("thumbnail_crop", None)
    else:
        record["thumbnail_crop"] = crop
    if vector:
        # The browser frames the existing sanitised SVG. No change to any document file.
        return _change(repo_root, workspace, images, stem, stem, record, prepared={})
    with tempfile.TemporaryDirectory(prefix="docs-thumb-") as temporary:
        _, files = prepare_image_renditions(
            confined(root, current["original"]), current["filename"], Path(temporary),
            preserve_resolution=current["preserve_resolution"], thumbnail_crop=crop, thumbnail_only=True,
        )
        prepared = {name: path.read_bytes() for name, path in files.items()}
    return _change(repo_root, workspace, images, stem, stem, record, prepared=prepared)


def prepare_original(repo_root: Path, workspace: DocsWorkspaceConfig, body: dict) -> dict:
    """Read the current managed file, including any edits saved in place."""
    if set(body) != {"stem", "preserve_resolution"} or type(body["preserve_resolution"]) is not bool:
        raise ValueError("Select a managed original and resolution choice")
    stem = _stem(body["stem"])
    images = read_image_index(confined(workspace.image_catalogue.path, "images.json"))
    if not images.get(stem, {}).get("original"):
        raise ValueError("Attach an original before preparing from Working")
    return _prepare_import(repo_root, workspace, images, stem, images[stem]["collection"], body["preserve_resolution"], None)


def _prepare_import(
    repo_root: Path, workspace: DocsWorkspaceConfig, images: dict, stem: str, collection: str, preserve: bool,
    upload: SourceMediaUpload | None,
) -> dict:
    previous = images.get(stem)
    try:
        source = upload if upload is not None else confined(workspace.image_catalogue.path, previous["original"])
        record, prepared, warnings = prepare_catalogue_image(
            stem, source, preserve_resolution=preserve,
            thumbnail_crop=previous.get("thumbnail_crop") if upload is None else None,
            inline_svg=upload is None and previous["source_format"] == "inline_svg",
        )
    except OSError as error:
        raise RuntimeError(f"Image {stem} could not be prepared: {error.strerror}") from error
    if upload is None:
        record["original"] = previous["original"]
        record["original_filename"] = previous["original_filename"]
    if previous and "raster" in previous and "raster" in record:
        # A .png figure and a .webp figure with this stem address the same WebP renditions.
        record["filename"] = previous["filename"]
    record["display_name"] = previous["display_name"] if previous else Path(upload.filename).stem
    record["collection"] = collection
    result = _change(repo_root, workspace, images, stem, stem, record, prepared=prepared, upload=upload)
    return {**result, "warnings": warnings}
