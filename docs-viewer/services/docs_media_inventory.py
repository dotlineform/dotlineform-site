#!/usr/bin/env python3
"""Registered Docs media references and local filename inventory."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import re
import sys
from typing import Iterable

from docs_artifact_locations import list_filesystem_artifact_identities
from docs_workspace_config import DocsStageConfig, DocsCollectionConfig
from docs_image_renditions import lookup_record, rendition_files
from docs_source_model import parse_source_text

BUILD_DIR = Path(__file__).resolve().parents[1] / "build"
if str(BUILD_DIR) not in sys.path:
    sys.path.insert(0, str(BUILD_DIR))

from docs_builder.source_tokens import SourceTokenOccurrence, parse_source_tokens  # noqa: E402


MEDIA_REFERENCE_PATTERN = re.compile(r"\[\[(?:media|html-media):(?P<path>[^\]\s]+)(?:[^\]]*)\]\]")


@dataclass(frozen=True)
class DocsMediaReference:
    doc_id: str
    media_type: str
    identity: str
    logical_path: str


@dataclass(frozen=True)
class DocsMediaFile:
    collection: str
    media_type: str
    identity: str
    role: str


def source_media_references(
    config: DocsStageConfig | DocsCollectionConfig,
    source: str,
    *,
    doc_id: str,
) -> tuple[DocsMediaReference, ...]:
    """Return configured, source-collection-owned media references from one document."""

    if config.media is None:
        return ()
    _metadata, body = parse_source_text(source)
    return parsed_source_media_references(
        config, source, body_start=len(source) - len(body),
        source_tokens=parse_source_tokens(body),
        doc_id=doc_id,
    )


def parsed_source_media_references(
    config: DocsStageConfig | DocsCollectionConfig,
    source: str,
    *,
    body_start: int,
    source_tokens: Iterable[SourceTokenOccurrence],
    doc_id: str,
    image_cache: dict | None = None,
    selected_images: set | None = None,
) -> tuple[DocsMediaReference, ...]:
    """Extract body media using completed token parsing; artwork is independent."""

    if config.media is None:
        return ()
    found: set[tuple[str, str, str]] = set()
    if image_cache is None:
        image_cache = {}
    media_types = {
        media_type: media for media_type, media in config.media.types.items()
        if media_type != "thumbs"
    }
    # Document labels can quote a media path. Only scan the surrounding source for loose paths.
    surrounding = []
    offset = 0
    for token in source_tokens:
        if token.family == "doc" and token.title:
            surrounding.append(source[offset:body_start + token.start])
            offset = body_start + token.end
        if token.family != "image":
            continue
        for media_type, media in media_types.items():
            prefix = media.reference_prefix.as_posix() + "/"
            if media_type in {"img", "svg"} and token.media_path.startswith(prefix):
                identity = token.media_path.removeprefix(prefix)
                facts = lookup_record(config, identity, image_cache) if media_type == "img" else None
                if facts is not None:
                    if selected_images is not None and identity.startswith(doc_id + "/"):
                        selected_images.add(identity.split("/", 1)[1])
                    for name in rendition_files(identity, facts):
                        found.add((media_type, name, prefix + name))
                else:
                    found.add((media_type, identity, token.media_path))
    # New token fields and inactive examples must not leak into legacy path scans.
    if surrounding:
        source = " ".join([*surrounding, source[offset:]])
    legacy_source = re.sub(r"\[\[image:.*?\]\]", "", source, flags=re.DOTALL)
    for match in MEDIA_REFERENCE_PATTERN.finditer(legacy_source):
        logical_path = match.group("path").lstrip("/")
        for media_type, media in media_types.items():
            prefix = media.reference_prefix.as_posix() + "/"
            if logical_path.startswith(prefix):
                found.add((media_type, logical_path.removeprefix(prefix), logical_path))
    for media_type, media in media_types.items():
        for prefix in (media.reference_prefix.as_posix(), media.served_path_prefix):
            normalized_prefix = prefix.rstrip("/")
            pattern = re.compile(
                rf"{re.escape(normalized_prefix)}/"
                rf"(?P<identity>[^\s)\]\"'<>?#]+)"
            )
            for match in pattern.finditer(legacy_source):
                identity = match.group("identity").rstrip(".,;:")
                if identity:
                    found.add(
                        (
                            media_type,
                            identity,
                            f"{media.reference_prefix.as_posix()}/{identity}",
                        )
                    )
    return tuple(
        DocsMediaReference(
            doc_id=doc_id,
            media_type=media_type,
            identity=identity,
            logical_path=logical_path,
        )
        for media_type, identity, logical_path in sorted(found)
    )


def list_collection_media(
    repo_root: Path,
    config: DocsStageConfig | DocsCollectionConfig,
    *,
    exclude_media_types: frozenset[str] = frozenset(),
) -> tuple[DocsMediaFile, ...]:
    """List configured ready media and build sources without reading or joining documents.

    Callers may omit selected ready-media families without listing them.
    Storage placeholders are omitted. Display exclusions and ordering belong to
    consumers; no source bodies, paths or credentials enter the returned records.
    """
    if config.media is None:
        return ()
    published = {
        media_type: media.asset_location for media_type, media in config.media.types.items()
        if media_type not in exclude_media_types
    }
    items: list[DocsMediaFile] = []
    for media_type, location in published.items():
        for identity in list_filesystem_artifact_identities(repo_root, location):
            if Path(identity).name == ".gitkeep":
                continue
            items.append(DocsMediaFile(
                collection=getattr(config, "collection", ""),
                media_type=media_type,
                identity=identity,
                role="source",
            ))
    return tuple(items)


__all__ = [
    "DocsMediaFile",
    "DocsMediaReference",
    "list_collection_media",
    "parsed_source_media_references",
    "source_media_references",
]
