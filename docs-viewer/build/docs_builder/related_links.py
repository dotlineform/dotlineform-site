"""Render Related Links, inline document links and Concept references."""

from __future__ import annotations

from collections import Counter
import html
import json
from typing import TYPE_CHECKING

from .links_model import DocumentLinks, DocumentSummary, DocumentTarget
from .links_schema import read_relationship_payload
from .related_links_directive import RELATED_LINKS_PREFIX
from docs_document_location import canonical_document_viewer_url
from docs_workspace_config import DocsCollectionConfig, is_manage_only

if TYPE_CHECKING:
    from .pipeline import DocsDataBuilder
    from .source import DocRecord
    from .source_tokens import SourceTokenOccurrence


INLINE_CONCEPT_PRESENTATIONS = ("tile", "tile-text", "text")
GALLERY_ICON = "images"
_RELATIONSHIP_PREFIXES = (
    RELATED_LINKS_PREFIX, *(f"[[doc:{mode}:concepts:" for mode in INLINE_CONCEPT_PRESENTATIONS),
    "&opens=doc%3A", "&opens=work%3A", "&opens=entry",
)


def prepare_related_links(
    builder: DocsDataBuilder, docs: list[DocRecord],
    current_records: dict[DocumentTarget, DocumentLinks | None],
) -> dict[DocumentTarget, DocumentLinks]:
    """Select relationship inputs for sections, Concept references and image destination labels.

    The existing Working Links updater owns relationship maintenance. Reuse its
    results for write and dry-run rendering, without a second refresh or read.
    Source package rendering reads only the selected documents' saved records.
    """
    related_documents = {}
    root = builder.related_links_dir
    for doc in docs:
        if builder.only_doc_ids is not None and doc.doc_id not in builder.only_doc_ids:
            continue
        if (getattr(builder, "collection_id", "") not in {"concepts", "context", "themes", "texts"}
                and not any(prefix in doc.body_markdown for prefix in _RELATIONSHIP_PREFIXES)):
            continue
        target = DocumentTarget(getattr(builder, "collection_id", ""), doc.doc_id)
        if target in current_records:
            record = current_records[target]
        else:
            path = root / f"{doc.doc_id}.json"
            if root.is_symlink() or path.is_symlink() or path.resolve().parent != root.resolve():
                raise ValueError("Related-links JSON must stay inside its configured directory")
            if not path.is_file():
                continue
            record = read_relationship_payload(json.loads(path.read_text()))
            if record is not None and record.document.target != target:
                raise ValueError("Related-links record identity must match its exact document")
        if record is None:
            continue
        related_documents[target] = record
    return related_documents


def document_href(destination: DocumentTarget) -> str:
    return "?" + canonical_document_viewer_url(destination.doc_id, collection=destination.collection).split("?", 1)[1]


def document_icon(destination: DocumentTarget, collections: tuple[DocsCollectionConfig, ...]) -> str:
    """Scope-level documents use the document icon except for the Catalogue host."""
    for owner in collections:
        if owner.collection == destination.collection or (
            not destination.collection and owner.collection == "catalogue" and destination.doc_id == owner.report_host_doc_id
        ):
            return owner.icon
    return "dlf-doc"


def _concept_tile(href: str, label: str, symbol: str, *, related: bool) -> str:
    marker = 'data-docs-related-link' if related else 'data-docs-concept-link'
    return (
        f'<a class="docsViewer__titleSymbol" {marker}="true" href="{href}" '
        f'title="{label}" aria-label="{label}">{html.escape(symbol)}</a>'
    )


def render_inline_document(
    builder: DocsDataBuilder, document_id: str, token: SourceTokenOccurrence, *, reader_symbols: bool,
) -> str:
    """Authored inline labels stay literal. Concept presentations use refreshed metadata."""
    if builder.config.stage == "review":
        # A source Review package has no Working relationships or collection routes.
        return html.escape(token.title)
    target = token.document_target
    href = html.escape(document_href(target))
    if token.presentation == "inline":
        label = html.escape(token.title)
        if token.show_icon:
            icon = builder.inline_icons.render(document_icon(target, builder.config.collections), decorative=True)
            label = f"{icon}&nbsp;{label}"
        return f'<a data-docs-inline-link="true" href="{href}">{label}</a>'
    source = DocumentTarget(getattr(builder, "collection_id", ""), document_id)
    record = builder.related_documents.get(source)
    edge = record.displays.get(target) if record else None
    # Deleting a destination removes its edge. Keep the authored link for Broken Links.
    label = html.escape(edge.title if edge else token.title)
    if reader_symbols and edge and edge.concept_symbol:
        if token.presentation == "tile":
            return _concept_tile(href, label, edge.concept_symbol, related=False)
        if token.presentation == "tile-text":
            return (
                f'<a class="docsViewer__conceptTileText" data-docs-concept-link="true" href="{href}">'
                f'<span class="docsViewer__titleSymbol" aria-hidden="true">{html.escape(edge.concept_symbol)}</span> '
                f'{label}</a>'
            )
    return f'<a data-docs-concept-link="true" href="{href}">{label}</a>'


def render_related_links(
    builder: DocsDataBuilder, doc: DocRecord, heading: str, galleries: dict[str, str], catalogue_entries: dict[str, str],
) -> str:
    """Render document relationships and authored Catalogue destinations together."""
    target = DocumentTarget(getattr(builder, "collection_id", ""), doc.doc_id)
    record = builder.related_documents.get(target)
    entries = {}
    galleries = galleries.copy()
    if record is not None:
        entries.update(record.incoming)
        for key in builder.related_documents_only:
            if key in record.outgoing:
                entries[key] = record.outgoing[key]
        for key, peer in record.passage_peers(shared=True).items():
            if key.collection == "gallery":
                galleries.setdefault(key.doc_id, peer.title)
            else:
                entries[key] = peer
    for work_id, label in catalogue_entries.items():
        destination = DocumentTarget("catalogue", work_id)
        entries[destination] = DocumentSummary(destination, label)
    entries.pop(target, None)
    owners = {owner.collection: owner for owner in builder.config.collections}
    tiles: dict[tuple[str, str], str] = {}
    rows: dict[tuple[str, str, str, str], str] = {}
    titles = Counter(item.title.casefold() for item in entries.values())
    titles.update(title.casefold() for title in galleries.values())

    def accessible(title: str, kind: str) -> str:
        if titles[title.casefold()] == 1:
            return ""
        return f' aria-label="{html.escape(title)} ({html.escape(kind)})"'

    for summary in entries.values():
        destination = summary.target
        if destination.collection:
            owner = owners[destination.collection]
            if is_manage_only(owner) and not is_manage_only(builder.media_owner):
                continue
            icon = owner.icon
            href = document_href(destination)
        else:
            icon = document_icon(destination, builder.config.collections)
            href = (builder.rendered_viewer_target_for(destination.doc_id) if builder.config.stage == "review"
                    else "?" + canonical_document_viewer_url(destination.doc_id).split("?", 1)[1])
        href = html.escape(href, quote=True)
        label = html.escape(summary.title)
        if summary.concept_symbol is not None:
            tile = _concept_tile(href, label, summary.concept_symbol, related=True)
            tiles[(summary.title.casefold(), destination.doc_id)] = f"<li>{tile}</li>"
            continue
        kind = owners[destination.collection].title if destination.collection else "Document"
        aria = accessible(summary.title, kind)
        key = (summary.title.casefold(), "document", destination.collection, destination.doc_id)
        rows[key] = (
            f'<li>{builder.inline_icons.render(icon, decorative=True)} '
            f'<a data-docs-related-link="true" href="{href}"{aria}>{label}</a></li>'
        )
    if galleries:
        icon = builder.inline_icons.render(GALLERY_ICON, decorative=True)
        for gallery_id, label in galleries.items():
            key = (label.casefold(), "gallery", "catalogue", gallery_id)
            item = html.escape(label)
            aria = accessible(label, "Gallery")
            if builder.config.stage != "review":
                item = (
                    '<span data-docs-content-detail="media" data-docs-media-kind="catalogue-gallery" '
                    f'data-docs-media-id="{html.escape(gallery_id, quote=True)}">'
                    '<button type="button" class="docsViewer__mediaTextLink" data-docs-media-open '
                    f'data-docs-related-link="true"{aria}>{item}</button></span>'
                )
            rows[key] = f"<li>{icon} {item}</li>"
    if not tiles and not rows:
        return ""
    level = 2 if target.collection == "catalogue" else 3
    title = f'<h{level}>{html.escape(heading)}</h{level}>\n' if heading else ""
    list_style = ' class="docsViewer__relatedLinksWithTiles"' if tiles else ""
    items = [tiles[key] for key in sorted(tiles)] + [rows[key] for key in sorted(rows)]
    return f'<section data-docs-related-links="true">{title}<ul{list_style}>\n' + "\n".join(items) + "\n</ul></section>\n"
