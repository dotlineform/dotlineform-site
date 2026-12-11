"""Selected document media references and owned-file differences for generation."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from docs_document_images import document_thumbnail_filename, supports_document_thumbnail
from docs_media_inventory import BodyImage, active_image_source, body_images, parsed_source_media_references
from docs_image_renditions import read_records
from docs_builder.source_tokens import SourceTokenOccurrence, parse_source_tokens


@dataclass(frozen=True)
class BodyMedia:
    body: str
    tokens: list[SourceTokenOccurrence]
    images: set[BodyImage]


def parse_body_media(owner: Any, doc_id: str, body: str) -> BodyMedia:
    tokens = parse_source_tokens(body) if owner.media is not None else []
    active = active_image_source(body) if owner.media is not None else body
    return BodyMedia(active, tokens, body_images(owner, doc_id, active, tokens))


def document_media_references(owner: Any, *, doc_id: str, parsed: BodyMedia, image_cache: dict | None = None,
                              selected_images: set | None = None) -> dict[str, list[str]]:
    """Extract body media; independent artwork belongs to publication metadata."""
    if owner.media is None:
        return {}
    references: dict[str, set[str]] = {}
    for reference in parsed_source_media_references(
        owner, parsed.body, body_start=0,
        source_tokens=parsed.tokens, doc_id=doc_id, image_cache=image_cache, selected_images=selected_images,
    ):
        references.setdefault(reference.media_type, set()).add(reference.identity)
    return {kind: sorted(names) for kind, names in references.items()}


def owned_document_files(doc_id: str, owner: Any, references: dict[str, list[str]]) -> dict[str, set[str]]:
    """Limit removals to this document's namespace and fixed thumbnail identity."""
    media: dict[str, set[str]] = {}
    for kind, identities in references.items():
        if kind == "thumbs":
            thumbnail = document_thumbnail_filename(doc_id)
            owned = {thumbnail} if supports_document_thumbnail(owner) and thumbnail in identities else set()
        else:
            owned = {identity for identity in identities if identity.startswith(doc_id + "/")}
        if owned:
            media[kind] = owned
    return media


def removed_files(previous: dict[str, set[str]], current: dict[str, set[str]]) -> dict[str, list[str]]:
    return {kind: sorted(removed) for kind, identities in previous.items()
            if (removed := identities - current.get(kind, set()))}


@dataclass(frozen=True)
class DocumentMediaChange:
    """One authoring operation's references and exact owned removals, in memory."""

    current: dict[str, list[str]]
    removed: dict[str, list[str]]
    added: dict[str, list[str]]
    ready: dict[str, list[str]] = field(default_factory=dict)
    image_records: dict | None = None
    records_changed: bool = False
    images: set[BodyImage] = field(default_factory=set)
    previous_images: set[BodyImage] | None = None
    catalogue_stems: set[str] = field(default_factory=set)
    image_sources: dict[str, tuple[str, str]] = field(default_factory=dict)


def compare_document_media(owner: Any, doc_id: str, *, previous: BodyMedia, selected_body: BodyMedia,
                           image_updates: dict | None = None, previous_records: dict | None = None) -> DocumentMediaChange:
    """Compare body-file ownership; Thumb owns independent artwork differences."""
    original = {} if previous_records is None else {doc_id: previous_records}
    before = document_media_references(owner, doc_id=doc_id, parsed=previous, image_cache=original)
    if previous.body == selected_body.body and not image_updates:
        return DocumentMediaChange(before, {}, {}, image_records=original.get(doc_id),
                                   images=previous.images, previous_images=previous.images)
    cache = original
    if image_updates:
        if doc_id not in original:
            original[doc_id] = read_records(owner, doc_id)
        cache = {**original, doc_id: {**original[doc_id], **image_updates}}
    selected = set()
    current = document_media_references(owner, doc_id=doc_id, parsed=selected_body, image_cache=cache, selected_images=selected)
    records = None
    if doc_id in cache:
        records = {key: cache[doc_id][key] for key in sorted(selected)}
        if image_updates and len({key.rsplit(".", 1)[0].casefold() for key in records}) != len(records):
            raise FileExistsError("Two raster images share a rendition name. Choose distinct image basenames.")
    return DocumentMediaChange(
        current=current,
        removed=removed_files(owned_document_files(doc_id, owner, before), owned_document_files(doc_id, owner, current)),
        added={kind: sorted(added) for kind, names in current.items() if (added := set(names) - set(before.get(kind, [])))},
        image_records=records,
        records_changed=records is not None and records != original[doc_id],
        images=selected_body.images, previous_images=previous.images,
    )
