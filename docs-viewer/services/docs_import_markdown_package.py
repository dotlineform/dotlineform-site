#!/usr/bin/env python3
"""Markdown package discovery and media-link rewriting for Docs imports."""

from __future__ import annotations


import re
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit

from docs_artifact_locations import local_artifact_path
from docs_image_tokens import serialize_image_token
from docs_import_common import (
    APPLE_NOTES_CAPTION_SPAN_PATTERN,
    DOCS_VIEWER_CAPTION_FONT_STYLE,
    FILE_MEDIA_STAGED_SUFFIXES,
    MARKDOWN_IMAGE_REWRITE_PATTERN,
    MARKDOWN_LINK_REWRITE_PATTERN,
    MARKDOWN_STAGED_SUFFIXES,
    RASTER_IMAGE_STAGED_SUFFIXES,
    SVG_STAGED_SUFFIXES,
    humanize,
    normalize_space,
    slugify,
)
from docs_import_media import ImportMediaPreparation, build_media_plan, standalone_image_alt_texts
from docs_workspace_config import managed_media_config
from studio.shared.python.projects_directories import projects_path_marker

def normalize_apple_notes_caption_spans(markdown: str) -> str:
    def replace(match: re.Match[str]) -> str:
        attrs = f"{match.group('attrs') or ''}{match.group('tail') or ''}"
        attrs = re.sub(r'\sstyle="[^"]*"', "", attrs, flags=re.IGNORECASE)
        style = str(match.group("style") or "")
        style_parts = [
            part.strip()
            for part in style.split(";")
            if part.strip() and not part.strip().lower().startswith("font-size:")
        ]
        style_parts.insert(0, DOCS_VIEWER_CAPTION_FONT_STYLE)
        body = str(match.group("body") or "").strip()
        normalized_attrs = normalize_space(attrs)
        attr_text = f" {normalized_attrs}" if normalized_attrs else ""
        return f'<span{attr_text} style="{"; ".join(style_parts)};">{body}</span>'

    return APPLE_NOTES_CAPTION_SPAN_PATTERN.sub(replace, markdown or "")

def is_external_or_special_markdown_target(target: str) -> bool:
    value = str(target or "").strip()
    if not value:
        return True
    if value.startswith("[[media:") and value.endswith("]]"):
        return True
    if value.startswith("#"):
        return True
    parsed = urlsplit(value)
    return bool(parsed.scheme or parsed.netloc)


def resolve_package_link_target(package_root: Path, markdown_path: Path, target: str) -> Path | None:
    if is_external_or_special_markdown_target(target):
        return None
    parsed = urlsplit(str(target or ""))
    if parsed.query or parsed.fragment:
        return None
    raw_path = unquote(parsed.path or "")
    if not raw_path or raw_path.startswith("/"):
        return None
    resolved = (markdown_path.parent / raw_path).resolve()
    package_resolved = package_root.resolve()
    if not resolved.is_relative_to(package_resolved):
        return None
    return resolved


def normalize_package_provenance_label(value: str) -> str:
    label = str(value or "")
    if not label.strip() or "\\" in label:
        raise ValueError("Package provenance label must be one exact relative label")
    parts = label.split("/")
    if any(not part or part in {".", ".."} for part in parts):
        raise ValueError("Package provenance label contains an unsafe segment")
    if any(ord(char) < 32 or ord(char) == 127 for char in label):
        raise ValueError("Package provenance label contains control characters")
    if urlsplit(label).scheme:
        raise ValueError("Package provenance label must not be a URL")
    return label


def package_source_original_path(
    source_path: Path,
    workspace_root: Path,
    *,
    package_root: Path | None = None,
    provenance_label: str = "",
) -> str:
    if provenance_label:
        if package_root is None:
            raise ValueError("Package provenance label requires package_root")
        relative = source_path.resolve().relative_to(package_root.resolve()).as_posix()
        return f"{normalize_package_provenance_label(provenance_label)}/{relative}"
    return projects_path_marker(source_path, workspace_root)


def next_package_media_filename(
    repo_root: Path,
    preparation: ImportMediaPreparation,
    staging_root: Path,
    media_class: str,
    suffix: str,
    extension: str,
    used_filenames: set[str],
) -> str:
    safe_extension = extension.lower().lstrip(".")
    staging_root = staging_root.resolve()
    media = managed_media_config(preparation.config, media_class)
    index = 1
    while True:
        filename = f"{suffix}-{index:02d}.{safe_extension}"
        local_asset_path = local_artifact_path(repo_root, media.asset_location, f"{preparation.doc_id}/{filename}")
        if (
            filename not in used_filenames
            and not (staging_root / filename).exists()
            and not (local_asset_path and local_asset_path.exists())
        ):
            used_filenames.add(filename)
            return filename
        index += 1


def build_package_media_plan(
    preparation: ImportMediaPreparation,
    staging_root: Path,
    workspace_root: Path,
    *,
    package_root: Path,
    source_path: Path,
    filename: str,
    title: str,
    kind: str,
    provenance_label: str = "",
) -> dict[str, Any]:
    media_class = ("svg" if filename.endswith(".svg") else "img") if kind == "image" else "files"
    plan = build_media_plan(
        media_class, Path(filename), title,
        media_config=managed_media_config(preparation.config, media_class),
        artifact_identity=f"{preparation.doc_id}/{filename}",
    )
    source_rel = package_source_original_path(
        source_path,
        workspace_root,
        package_root=package_root,
        provenance_label=provenance_label,
    )
    plan.update(
        {
            "source": f"markdown_package_{kind}",
            "kind": kind,
            "source_original_path": source_rel,
            "package_relative_source_path": source_path.resolve().relative_to(package_root.resolve()).as_posix(),
        }
    )
    if kind == "image":
        plan["conversion"] = {"format": "svg" if media_class == "svg" else "webp"}
    return plan


def readable_package_image_title(doc_id: str, image_index: int) -> str:
    base = slugify(doc_id or "imported-doc").replace("-", " ") or "imported doc"
    return f"{base} image {image_index:02d}"


def find_package_markdown_file(package_root: Path) -> Path:
    markdown_files = sorted(
        [
            path
            for path in package_root.rglob("*")
            if path.is_file() and path.suffix.lower() in MARKDOWN_STAGED_SUFFIXES
        ],
        key=lambda path: path.relative_to(package_root).as_posix().lower(),
    )
    if not markdown_files:
        raise ValueError(f"Markdown package {package_root.name!r} does not contain a Markdown file.")
    if len(markdown_files) > 1:
        names = ", ".join(path.relative_to(package_root).as_posix() for path in markdown_files[:5])
        if len(markdown_files) > 5:
            names += ", ..."
        raise ValueError(f"Markdown package {package_root.name!r} contains multiple Markdown files: {names}")
    return markdown_files[0]


def rewrite_markdown_package_media_links(
    repo_root: Path,
    *,
    staging_root: Path,
    workspace_root: Path,
    package_root: Path,
    markdown_path: Path,
    summary: dict[str, Any],
    preparation: ImportMediaPreparation,
    provenance_label: str = "",
) -> None:
    markdown = str(summary.get("markdown_preview") or "")
    standalone_alts = standalone_image_alt_texts(markdown, MARKDOWN_IMAGE_REWRITE_PATTERN)
    plans: list[dict[str, Any]] = []
    warnings = summary.setdefault("warnings", [])
    used_filenames: set[str] = set()
    plans_by_target: dict[str, dict[str, Any]] = {}
    unresolved_count = 0
    unsupported_count = 0

    def plan_for_image(target: str) -> dict[str, Any] | None:
        nonlocal unresolved_count, unsupported_count
        source = resolve_package_link_target(package_root, markdown_path, target)
        if source is None:
            return None
        key = source.as_posix()
        if key in plans_by_target:
            return plans_by_target[key]
        if not source.exists() or not source.is_file():
            unresolved_count += 1
            warnings.append(f"Package image target was not found: {target}")
            return None
        suffix = source.suffix.lower()
        if suffix not in RASTER_IMAGE_STAGED_SUFFIXES | SVG_STAGED_SUFFIXES:
            unsupported_count += 1
            warnings.append(f"Unsupported package image type {suffix or '(none)'} for {target}; left the link unchanged.")
            return None
        image_index = len([plan for plan in plans if plan.get("kind") == "image"]) + 1
        kind, extension = ("svg", "svg") if suffix in SVG_STAGED_SUFFIXES else ("img", "webp")
        filename = next_package_media_filename(repo_root, preparation, staging_root, kind, "image", extension, used_filenames)
        title = readable_package_image_title(summary["source_doc_id"], image_index)
        plan = build_package_media_plan(
            preparation,
            staging_root,
            workspace_root,
            package_root=package_root,
            source_path=source,
            filename=filename,
            title=title,
            kind="image",
            provenance_label=provenance_label,
        )
        plans.append(plan)
        plans_by_target[key] = plan
        return plan

    def plan_for_attachment(target: str, label: str) -> dict[str, Any] | None:
        nonlocal unresolved_count, unsupported_count
        source = resolve_package_link_target(package_root, markdown_path, target)
        if source is None:
            return None
        key = source.as_posix()
        if key in plans_by_target:
            return plans_by_target[key]
        if not source.exists() or not source.is_file():
            unresolved_count += 1
            warnings.append(f"Package attachment target was not found: {target}")
            return None
        suffix = source.suffix.lower()
        if suffix in RASTER_IMAGE_STAGED_SUFFIXES:
            return None
        if suffix not in FILE_MEDIA_STAGED_SUFFIXES:
            unsupported_count += 1
            warnings.append(f"Unsupported package attachment type {suffix or '(none)'} for {target}; left the link unchanged.")
            return None
        filename = next_package_media_filename(repo_root, preparation, staging_root, "files", "attachment", suffix, used_filenames)
        title = normalize_space(label) or humanize(source.stem) or f"Attachment {len([plan for plan in plans if plan.get('kind') == 'attachment']) + 1:02d}"
        plan = build_package_media_plan(
            preparation,
            staging_root,
            workspace_root,
            package_root=package_root,
            source_path=source,
            filename=filename,
            title=title,
            kind="attachment",
            provenance_label=provenance_label,
        )
        plans.append(plan)
        plans_by_target[key] = plan
        return plan

    def replace_image(match: re.Match[str]) -> str:
        target = match.group("target")
        if str(target or "").startswith("data:image/"):
            return match.group(0)
        plan = plan_for_image(target)
        if not plan:
            return match.group(0)
        title = match.group("title") or ""
        if not title:
            token = serialize_image_token(
                media_path=plan["media_path"], alt=standalone_alts.get(match.start()),
                placement="full", fill_width=False,
            )
            if token:
                plan["image_token"] = True
                return token
        plan["direct_image"] = True
        return f"![{match['alt']}]({plan['media_token']}{title})"

    def replace_link(match: re.Match[str]) -> str:
        plan = plan_for_attachment(match.group("target"), match.group("label"))
        if not plan:
            return match.group(0)
        if plan.get("kind") == "image":
            plan["direct_image"] = True
        return f"[{match.group('label')}]({plan['media_token']}{match.group('title') or ''})"

    markdown = MARKDOWN_IMAGE_REWRITE_PATTERN.sub(replace_image, markdown)
    markdown = MARKDOWN_LINK_REWRITE_PATTERN.sub(replace_link, markdown)
    summary["markdown_preview"] = markdown
    if plans:
        summary["media_plans"] = plans
    summary["source_stats"]["images"] = int(summary["source_stats"].get("images") or 0)
    summary["source_stats"]["attachments"] = len([plan for plan in plans if plan.get("kind") == "attachment"])
    summary["package_media_summary"] = {
        "planned": len(plans),
        "images": len([plan for plan in plans if plan.get("kind") == "image"]),
        "attachments": len([plan for plan in plans if plan.get("kind") == "attachment"]),
        "unresolved": unresolved_count,
        "unsupported": unsupported_count,
    }
