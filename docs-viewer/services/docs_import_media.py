#!/usr/bin/env python3
"""Media planning and materialization for Docs staged source imports."""

from __future__ import annotations

import base64
import binascii
from io import BytesIO
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from markdown_it.token import Token

from docs_import_common import (
    INLINE_RASTER_EXTENSIONS,
    MARKDOWN_INLINE_RASTER_IMAGE_PATTERN,
    normalize_space,
    slugify,
)
from docs_document_image_uses import delivery_names, matches_catalogue_image, prepare_image_copies
from docs_image_catalogue import (
    browser_image_record, image_uses_path, prepare_catalogue_image, read_image_index, store_catalogue_images,
)
from docs_media_inventory import BodyImage, active_image_paths, active_image_source
from docs_builder.source_tokens import parse_source_tokens
from docs_publication_paths import confined
from docs_source_media_upload import SourceMediaUpload
from docs_image_tokens import serialize_image_token
from docs_workspace_config import (
    DocsManagedMediaConfig, DocsStageConfig, DocsCollectionConfig,
    managed_media_config,
)
from docs_source_media_service import prepare_source_media_write, write_prepared_source_media
from docs_svg_sanitizer import sanitize_inline_svg_markup
from docs_artifact_locations import artifact_location_adapter, normalize_artifact_identity
from studio.shared.python.markdown_renderer import build_markdown_renderer
from studio.shared.python.projects_directories import projects_path_marker


INLINE_SVG_PATTERN = re.compile(r"<svg\b[^>]*>.*?</svg>", re.IGNORECASE | re.DOTALL)
INLINE_MEDIA_SOURCE_KINDS = {"inline_data_url", "inline_svg"}


@dataclass
class ImportCatalogue:
    root: Path
    images: dict
    reserved: set[str] = field(default_factory=set)


@dataclass
class ImportMediaPreparation:
    """One conversion's resolved owner, identity and prepared inline bytes."""

    config: DocsStageConfig | DocsCollectionConfig
    doc_id: str = ""
    inline_bytes: dict[tuple[str, str], bytes] = field(default_factory=dict)
    svg_originals: dict[str, bytes] = field(default_factory=dict)
    catalogue: ImportCatalogue | None = None
    reused: set[BodyImage] = field(default_factory=set)
    image_uses: dict | None = None
    image_additions: dict = field(default_factory=dict)


def next_inline_media_filename(staging_root: Path, extension: str, used_names: set[str]) -> str:
    safe_extension = INLINE_RASTER_EXTENSIONS.get(extension.lower(), extension.lower()).lstrip(".")
    index = 1
    while True:
        stem = f"image-{index:02d}"
        filename = f"{stem}.{safe_extension}"
        key = filename if safe_extension == "svg" else stem
        if key not in used_names and not (staging_root / filename).exists():
            used_names.add(key)
            return filename
        index += 1


def inline_media_plan(
    filename: str,
    title: str,
    *,
    media_class: str = "img",
    preparation: ImportMediaPreparation,
    staging_root: Path,
    workspace_root: Path,
    mime_type: str,
    size_bytes: int,
    source: str,
) -> dict[str, Any]:
    source_path = Path(filename)
    plan = build_media_plan(
        media_class, source_path, title,
        media_config=managed_media_config(preparation.config, media_class),
        artifact_identity=f"{preparation.doc_id}/{filename}",
    )
    plan.update(
        {
            "source": source,
            "staging_path": projects_path_marker(staging_root / filename, workspace_root),
            "mime_type": mime_type,
            "size_bytes": size_bytes,
        }
    )
    return plan


def standalone_image_alt_texts(markdown: str, image_pattern: re.Pattern[str]) -> dict[int, str]:
    """Map standalone image offsets to the alt text rendered by Markdown."""
    if "![" not in markdown:
        return {}
    renderer = build_markdown_renderer()
    blocks: list[Token] = []
    # Block parsing locates the paragraph without parsing its potentially large data URL.
    normalized = markdown.replace("\r\n", "\n").replace("\r", "\n")
    renderer.block.parse(normalized, renderer, {}, blocks)
    line_starts = [0, *(match.end() for match in re.finditer(r"\r\n?|\n", markdown))]
    alt_texts = {}
    for index, block in enumerate(blocks):
        if block.type != "paragraph_open" or block.level != 0:
            continue
        image = image_pattern.fullmatch(blocks[index + 1].content)
        if image is None:
            continue
        start = markdown.index("![", line_starts[block.map[0]])
        alt_parts = renderer.parseInline(image["alt"])[0].children
        alt_texts[start] = renderer.renderer.renderInlineAsText(alt_parts, renderer.options, {})
    return alt_texts


def apply_inline_raster_media_plans(
    preparation: ImportMediaPreparation,
    staging_root: Path,
    workspace_root: Path,
    summary: dict[str, Any],
) -> None:
    markdown = str(summary.get("markdown_preview") or "")
    if "data:image/" not in markdown:
        return
    standalone_alts = standalone_image_alt_texts(markdown, MARKDOWN_INLINE_RASTER_IMAGE_PATTERN)

    existing_plans = summary.get("media_plans")
    plans: list[dict[str, Any]] = list(existing_plans) if isinstance(existing_plans, list) else []
    used_stems = {Path(plan["source_path"]).stem for plan in plans if plan.get("media_class") == "img"}
    inline_plans: list[dict[str, Any]] = []
    warnings = summary.setdefault("warnings", [])

    def replace(match: re.Match[str]) -> str:
        subtype = match.group("subtype").lower()
        extension = INLINE_RASTER_EXTENSIONS.get(subtype)
        alt = normalize_space(match.group("alt"))
        if not extension:
            warnings.append(f"Unsupported inline image media type image/{subtype}; left the data URL inline.")
            return match.group(0)
        try:
            decoded = base64.b64decode(match.group("data"), validate=True)
        except (binascii.Error, ValueError):
            warnings.append(f"Could not decode inline image data for {alt or 'an imported image'}; left the data URL inline.")
            return match.group(0)

        filename = next_inline_media_filename(staging_root, extension, used_stems)
        title = alt or f"Inline image {len(inline_plans) + 1:02d}"
        plan = inline_media_plan(
            filename,
            title,
            preparation=preparation,
            staging_root=staging_root,
            workspace_root=workspace_root,
            mime_type=f"image/{'jpeg' if extension == 'jpg' else extension}",
            size_bytes=len(decoded),
            source="inline_data_url",
        )
        plans.append(plan)
        preparation.inline_bytes[("img", filename)] = decoded
        inline_plans.append(plan)
        token = serialize_image_token(
            media_path=plan["media_path"], alt=standalone_alts.get(match.start()),
            placement="full", fill_width=False,
        )
        plan["image_token"] = bool(token)
        return token or f"![{match.group('alt')}]({plan['media_token']})"

    normalized = MARKDOWN_INLINE_RASTER_IMAGE_PATTERN.sub(replace, markdown)
    if inline_plans:
        summary["markdown_preview"] = normalized
        summary["media_plans"] = plans


def apply_inline_svg_media_plans(
    preparation: ImportMediaPreparation,
    staging_root: Path,
    workspace_root: Path,
    summary: dict[str, Any],
    *,
    source_svg_markup: str,
) -> None:
    """Prepare extracted SVG bytes and emit canonical, Source-editable image tokens."""
    markdown = str(summary.get("markdown_preview") or "")
    if "<svg" not in markdown.lower():
        return

    markdown_matches = list(INLINE_SVG_PATTERN.finditer(markdown))
    source_fragments = [
        match.group(0)
        for match in INLINE_SVG_PATTERN.finditer(source_svg_markup)
    ]
    if len(source_fragments) != len(markdown_matches):
        raise ValueError("HTML inline SVG extraction no longer matches the structured document conversion")

    existing_plans = summary.get("media_plans")
    plans: list[dict[str, Any]] = list(existing_plans) if isinstance(existing_plans, list) else []
    used_filenames: set[str] = {
        str(plan.get("source_path") or "")
        for plan in plans
        if isinstance(plan, dict) and str(plan.get("source_path") or "")
    }
    inline_plans: list[dict[str, Any]] = []
    warnings = summary.setdefault("warnings", [])
    source_index = 0

    def replace(match: re.Match[str]) -> str:
        nonlocal source_index
        original = source_fragments[source_index]
        sanitized = sanitize_inline_svg_markup(original)
        source_index += 1
        filename = next_inline_media_filename(staging_root, "svg", used_filenames)
        title = sanitized.title or f"Inline image {len(inline_plans) + 1:02d}"
        plan = inline_media_plan(
            filename,
            title,
            media_class="svg",
            preparation=preparation,
            staging_root=staging_root,
            workspace_root=workspace_root,
            mime_type="image/svg+xml",
            size_bytes=len(sanitized.bytes),
            source="inline_svg",
        )
        plans.append(plan)
        preparation.svg_originals[filename] = original.encode("utf-8")
        preparation.inline_bytes[("svg", filename)] = sanitized.bytes
        inline_plans.append(plan)
        warnings.extend(sanitized.warnings)
        return serialize_image_token(
            media_path=plan["media_path"], alt=title,
            placement="full", fill_width=False,
        )

    normalized = INLINE_SVG_PATTERN.sub(replace, markdown)
    if inline_plans:
        summary["markdown_preview"] = normalized
        summary["media_plans"] = plans


def package_media_source_path(package_root: Path, plan: dict[str, Any]) -> Path:
    source_rel = str(plan.get("package_relative_source_path") or "").strip()
    if not source_rel:
        raise ValueError("Package media plan is missing package_relative_source_path.")
    source_path = (package_root / source_rel).resolve()
    if not source_path.is_relative_to(package_root.resolve()):
        raise ValueError(f"Package media source escapes package root: {source_rel}")
    if not source_path.exists() or not source_path.is_file():
        raise FileNotFoundError(f"Package media source does not exist: {source_rel}")
    return source_path


def plan_catalogue_images(preparation: ImportMediaPreparation, preview: dict, title: str, workspace: Any,
                          catalogue: ImportCatalogue | None = None) -> ImportCatalogue | None:
    """Reserve distinct names across one import. Only generated image targets are rewritten."""
    replacements = {}
    for plan in preview.get("media_plans", []):
        source = plan["source"]
        if source not in INLINE_MEDIA_SOURCE_KINDS and source != "markdown_package_image":
            continue
        filename = plan["source_path"]
        kind = plan["media_class"]
        if source == "inline_data_url" and Path(filename).suffix in {".gif", ".png", ".webp"}:
            # Animated data URLs retain their original file and extension outside the static catalogue.
            from PIL import Image
            try:
                with Image.open(BytesIO(preparation.inline_bytes[kind, filename])) as image:
                    if getattr(image, "is_animated", False):
                        continue
            except (OSError, SyntaxError, Image.DecompressionBombError) as error:
                raise ValueError(f"Could not read inline image {filename}") from error
        if catalogue is None:
            root = workspace.image_catalogue.path
            catalogue = ImportCatalogue(root, read_image_index(confined(root, "images.json")))
        preparation.catalogue = catalogue
        prefix = slugify(title)[:80].rstrip("-")
        base = f"{prefix}-{Path(filename).stem}"
        stem = base
        suffix = 2
        while stem in catalogue.images or stem in catalogue.reserved:
            stem = f"{base}-{suffix}"
            suffix += 1
        catalogue.reserved.add(stem)
        plan["catalogue_stem"] = stem
        name = stem + (".svg" if kind == "svg" else ".webp")
        before = plan["media_path"]
        plan.update(build_media_plan(kind, Path(filename), plan["title"],
                                     media_config=managed_media_config(preparation.config, kind),
                                     artifact_identity=f"{preparation.doc_id}/{name}"))
        replacements[before] = plan["media_path"]
    if replacements:
        preview["markdown_preview"] = re.sub(
            r"(\[\[(?:image|media):)([^|\]\s]+)",
            lambda match: match[1] + replacements.get(match[2], match[2]), preview["markdown_preview"],
        )
    return catalogue


def reuse_imported_images(preparation: ImportMediaPreparation, preview: dict, destination: Any) -> None:
    """Rebase a new document's existing Docs embeds only when their owning document uses the key."""
    body = preview["markdown_preview"]
    if not ("[[image:" in body or ("![" in body and "[[media:" in body)):
        return
    prefixes = {
        media.reference_prefix.as_posix(): (getattr(owner, "collection", "workspace"), kind)
        for owner in (destination.parent_config, *destination.parent_config.media_collections)
        for kind, media in owner.media.types.items() if kind in {"img", "svg"}
    }
    edits = []
    for start, end, path, inline in active_image_paths(active_image_source(body), parse_source_tokens(body)):
        parts = path.rsplit("/", 2)
        if len(parts) != 3 or parts[0] not in prefixes or parts[1] == preparation.doc_id:
            continue
        prefix, source_id, name = parts
        collection, kind = prefixes[prefix]
        image = BodyImage(kind, name, inline)
        if preparation.image_uses is None:
            preparation.image_uses = read_image_index(image_uses_path(destination.workspace))
        if image.stem not in preparation.image_uses.get(collection, {}).get(source_id, []):
            continue
        if preparation.catalogue is None:
            root = destination.workspace.image_catalogue.path
            preparation.catalogue = ImportCatalogue(root, read_image_index(confined(root, "images.json")))
        record = preparation.catalogue.images[image.stem]
        if not matches_catalogue_image(image, record):
            continue
        target = managed_media_config(preparation.config, kind).reference_prefix
        edits.append((start, end, f"{target.as_posix()}/{preparation.doc_id}/{name}"))
        preparation.reused.add(image)
    for start, end, replacement in sorted(edits, reverse=True):
        body = body[:start] + replacement + body[end:]
    preview["markdown_preview"] = body


def prepare_import_image(plan: dict, preparation: ImportMediaPreparation, source_path: Path) -> tuple:
    """Use a converter's completed SVG or the supplied source bytes exactly once."""
    kind, filename = plan["media_class"], plan["source_path"]
    sanitized = None
    if plan["source"] == "markdown_package_image":
        source = package_media_source_path(source_path, plan)
        upload = SourceMediaUpload(source.name, source.read_bytes())
    elif kind == "svg":
        upload = SourceMediaUpload(filename, preparation.svg_originals[filename])
        sanitized = preparation.inline_bytes[kind, filename]
    else:
        upload = SourceMediaUpload(filename, preparation.inline_bytes[kind, filename])
    record, outputs, warnings = prepare_catalogue_image(plan["catalogue_stem"], upload, preserve_resolution=False,
                                                       sanitized_svg=sanitized)
    record["display_name"] = plan["title"]
    record["collection"] = ""
    files = {record["original"]: upload.data, **{"prepared/" + name: data for name, data in outputs.items()}}
    direct = not plan.get("image_token") or plan.get("direct_image")
    names = {}
    if plan.get("image_token"):
        names.update(delivery_names(BodyImage(kind, record["filename"], False), record))
    if direct:
        names.update(delivery_names(BodyImage(kind, record["filename"], True), record))
    return record, files, {name: outputs[key] for name, key in names.items()}, warnings


def materialize_import_media(
    repo_root: Path,
    *,
    source_path: Path,
    import_preview: dict[str, Any],
    preparation: ImportMediaPreparation,
) -> tuple[list[dict[str, Any]], dict]:
    """Carry each selected file into both Working owners without re-encoding or restaging."""
    image_updates = {}
    records = {}
    managed = {}
    adapters = {}
    writes = []
    summaries = []
    for plan in import_preview.get("media_plans", []):
        kind = plan["media_class"]
        media = managed_media_config(preparation.config, kind)
        if kind not in adapters:
            adapters[kind] = artifact_location_adapter(repo_root, media.asset_location)
        conversion = {}
        if "catalogue_stem" in plan:
            record, files, outputs, notes = prepare_import_image(plan, preparation, source_path)
            records[plan["catalogue_stem"]] = record
            managed.update(files)
            if notes:
                import_preview.setdefault("warnings", []).extend(notes)
            if "raster" in record and plan.get("image_token"):
                conversion = record["raster"]
                image_updates[record["filename"]] = conversion
        elif plan["source"] == "markdown_package_attachment":
            outputs = {plan["source_path"]: package_media_source_path(source_path, plan).read_bytes()}
        else:
            # The only non-catalogue inline images are embedded animations.
            name = plan["source_path"]
            outputs = {name: preparation.inline_bytes[kind, name]}
        for name, data in outputs.items():
            identity = f"{preparation.doc_id}/{name}"
            try:
                write = prepare_source_media_write(adapters[kind], kind, identity, data, replace=False)
            except FileExistsError as error:
                raise ValueError(f"Import cannot overwrite {kind}/{identity}") from error
            writes.append(write)
            target = plan if identity == plan["artifact_identity"] else build_media_plan(
                kind, Path(name), plan["title"], media_config=media, artifact_identity=identity,
            )
            summaries.append({
                **{key: target[key] for key in ("source_path", "media_path", "media_token", "media_link",
                                               "location_provider", "artifact_identity", "media_class")},
                "source_original_path": plan.get("source_original_path", ""),
                "size_bytes": len(data), "kind": plan.get("kind", ""),
                "conversion": conversion, "publish_status": "unchanged" if write.status == "unchanged" else "uploaded",
            })
    if preparation.reused:
        catalogue = preparation.catalogue
        copies, facts, _ = prepare_image_copies(
            repo_root, preparation.config, preparation.doc_id, preparation.reused, catalogue.root, catalogue.images,
        )
        writes.extend(copies)
        image_updates.update(facts)
    if records:
        catalogue = preparation.catalogue
        store_catalogue_images(catalogue.root, catalogue.images, records, managed, [])
        preparation.image_additions = {stem: browser_image_record(record) for stem, record in records.items()}
    write_prepared_source_media(writes, [])
    return summaries, image_updates


def build_media_plan(
    media_class: str,
    source_path: Path,
    title: str,
    *,
    media_config: DocsManagedMediaConfig,
    artifact_identity: str,
) -> dict[str, Any]:
    config = media_config
    identity = normalize_artifact_identity(artifact_identity)
    media_path = f"{config.reference_prefix.as_posix()}/{identity}"
    link = f"[[media:{media_path}]]"
    return {
        "location_provider": config.asset_location.provider,
        "artifact_identity": identity,
        "media_class": media_class,
        "source_path": source_path.name,
        "media_path": media_path,
        "media_token": link,
        "media_link": link,
        "served_reference": f"{config.served_path_prefix}/{identity}",
        "title": title,
    }
