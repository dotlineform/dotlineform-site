from __future__ import annotations

import html
from uuid import uuid4
from dataclasses import dataclass, replace
from typing import Any, Callable, Iterable

from .links_model import DocumentTarget
from .related_links import (
    GALLERY_ICON, INLINE_CONCEPT_PRESENTATIONS, document_href, document_icon, render_inline_document,
)
from .summary_formatting import render_image_summary, render_summary_paragraphs
from docs_image_renditions import THUMB, image_presentation, lookup_record
from docs_document_identity import CATALOGUE_WORK_DOC_ID_PATTERN, is_document_id
from docs_image_tokens import GALLERY_ID_PATTERN, ImageToken, figure_markup, parse_image_token
from docs_source_token_scan import active_source_ranges, source_token_spans
from docs_workspace_config import COLLECTION_ID_PATTERN


CATALOGUE_TARGET_ID_PATTERNS = {"work": CATALOGUE_WORK_DOC_ID_PATTERN, "gallery": GALLERY_ID_PATTERN}
RELATED_MODIFIERS = {"work": "related=entry", "gallery": "related=media"}


@dataclass(frozen=True)
class SourceTokenOccurrence:
    raw: str
    family: str
    target_type: str
    target_id: str
    title: str
    start: int
    end: int
    presentation: str
    visible: bool = True
    association: str = "automatic"
    gallery_id: str = ""
    image: ImageToken | None = None
    collection: str = ""
    small_text: bool = False
    show_icon: bool = False

    @property
    def document_target(self) -> DocumentTarget | None:
        if self.family == "doc":
            return DocumentTarget(self.collection, self.target_id)
        if self.image:
            parts = self.image.opens.split(":")
            if parts[0] == "doc":
                return DocumentTarget(parts[1] if len(parts) == 3 else "", parts[-1])
            if parts[0] == "entry":
                return DocumentTarget("catalogue", parts[1] if len(parts) == 2 else self.target_id)
        return None

    def catalogue_targets(self) -> Iterable[tuple[str, str, str]]:
        """The pictured Work and independent destinations are associations of the source."""
        if self.family == "catalogue":
            yield self.target_type, self.target_id, self.title
        if self.gallery_id:
            yield "gallery", self.gallery_id, self.title
        if self.image:
            kind, _, identity = self.image.opens.partition(":")
            if identity and kind in ("work", "entry"):
                yield "work", identity, ""
            elif kind == "gallery":
                yield "gallery", identity, self.image.gallery_label

    @property
    def source_range(self) -> dict[str, int]:
        return {"start": self.start, "end": self.end}


def unescape_token_label(value: str) -> str | None:
    out: list[str] = []
    index = 0
    while index < len(value):
        char = value[index]
        if char != "\\":
            out.append(char)
            index += 1
            continue
        if index + 1 >= len(value) or value[index + 1] not in {"\\", "|", "]"}:
            return None
        out.append(value[index + 1])
        index += 2
    title = "".join(out).strip()
    return title or None


def parse_source_token(raw: str) -> SourceTokenOccurrence | None:
    image = parse_image_token(raw)
    if image is not None:
        return SourceTokenOccurrence(
            raw=raw, family="catalogue" if image.work_id else "image",
            target_type="work" if image.work_id else image.media_type, target_id=image.work_id or image.media_path,
            title="", start=0, end=len(raw), presentation="image", image=image,
        )
    if not raw.startswith("[[") or not raw.endswith("]]") or "\n" in raw or "\r" in raw:
        return None
    body = raw[2:-2]
    identity, separator, raw_fields = body.partition("|")
    parts = identity.split(":")
    # Concept titles share the size suffix. Only authored inline and Media View labels offer icons.
    small_text = show_icon = False
    if identity.startswith(("doc:inline:", "doc:tile-text:", "doc:text:", "catalogue:media:")):
        show_icon = parts[-1] == "icon" and parts[1] in {"inline", "media"}
        if show_icon:
            parts.pop()
        small_text = parts[-1] == "small"
        if small_text:
            parts.pop()
    if parts[0] == "doc":
        association = "automatic"
        if (len(parts) == 5 and parts[2] == "concepts" and parts[1] != "related"
                and parts[-1] in ("association=none", "association=document")):
            association = parts.pop().partition("=")[2]
        if len(parts) not in (3, 4):
            return None
        presentation = parts[1]
        collection = parts[2] if len(parts) == 4 else ""
        if presentation not in {"inline", "related"} and (collection != "concepts" or presentation not in INLINE_CONCEPT_PRESENTATIONS):
            return None
        if len(parts) == 4 and not COLLECTION_ID_PATTERN.fullmatch(collection):
            return None
        doc_id = parts[-1]
        if doc_id != doc_id.strip() or not is_document_id(doc_id, collection=collection):
            return None
        title = unescape_token_label(raw_fields) if separator else ""
        if title is None or (presentation == "inline" and not title):
            return None
        return SourceTokenOccurrence(
            raw=raw, family="doc", target_type="document", target_id=doc_id, collection=collection,
            title=title, start=0, end=len(raw), presentation=presentation, visible=presentation != "related",
            small_text=small_text, show_icon=show_icon, association=association,
        )
    if len(parts) < 4 or parts[0] != "catalogue":
        return None
    family, presentation, target_type, target_id = parts[:4]
    if len(parts) == 4 and presentation == "entry":
        if separator or target_type != "work" or not CATALOGUE_WORK_DOC_ID_PATTERN.fullmatch(target_id):
            return None
        return SourceTokenOccurrence(
            raw=raw, family=family, target_type=target_type, target_id=target_id, title="",
            start=0, end=len(raw), presentation=presentation,
        )
    related = presentation == "media" and len(parts) == 5 and parts[4] == RELATED_MODIFIERS.get(target_type)
    if related:
        if small_text or show_icon:
            return None
        parts.pop()
    gallery_id = ""
    if len(parts) == 6 and target_type == "work" and parts[4] == "gallery" and CATALOGUE_TARGET_ID_PATTERNS["gallery"].fullmatch(parts[5]):
        gallery_id = parts[5]
    elif len(parts) != 4:
        return None
    if not separator or presentation != "media":
        return None
    id_pattern = CATALOGUE_TARGET_ID_PATTERNS.get(target_type)
    if id_pattern is None or not id_pattern.fullmatch(target_id):
        return None
    title = unescape_token_label(raw_fields)
    if title is None:
        return None
    return SourceTokenOccurrence(
        raw=raw,
        family=family,
        target_type=target_type,
        target_id=target_id,
        title=title,
        start=0,
        end=len(raw),
        presentation=presentation,
        visible=not related,
        gallery_id=gallery_id, small_text=small_text, show_icon=show_icon,
    )


def source_token_text_ranges(markdown: str) -> Iterable[tuple[int, int]]:
    return active_source_ranges(markdown, parse_token=parse_source_token)


def parse_source_tokens(markdown: str) -> list[SourceTokenOccurrence]:
    return [
        replace(token, start=start, end=end)
        for start, end, token in source_token_spans(markdown, parse_source_token)
    ]


def replace_source_tokens(
    markdown: str,
    *,
    replacer: Callable[[SourceTokenOccurrence], str],
) -> str:
    tokens = parse_source_tokens(markdown)
    if not tokens:
        return markdown
    output: list[str] = []
    offset = 0
    for token in tokens:
        output.append(markdown[offset:token.start])
        output.append(replacer(token))
        offset = token.end
    output.append(markdown[offset:])
    return "".join(output)


def catalogue_reference(token: SourceTokenOccurrence, reference_id: str) -> dict[str, Any]:
    target = {"kind": f"catalogue-{token.target_type}", "id": token.target_id}
    if token.gallery_id:
        target = {"kind": "catalogue-gallery", "id": token.gallery_id}
    return {
        "reference_id": reference_id, "target": target,
        **({"work_id": token.target_id} if token.gallery_id else {}),
        "presentation": token.presentation,
        "options": {"label": token.title} if token.presentation == "media" else {},
    }


def catalogue_reference_slot(reference: dict[str, Any]) -> str:
    """The same explicit slot is filled by live or static presentation owners."""
    tag = "span" if reference["presentation"] == "media" else "div"
    return f'<{tag} data-docs-catalogue-ref="{reference["reference_id"]}"></{tag}>'


def image_text_only(image: ImageToken) -> str:
    """Review can omit a picture when it has no local representation."""
    text = "".join(f"<p>{html.escape(item)}</p>" for item in (image.caption, image.title) if item)
    return text + render_summary_paragraphs(image.summary, image=True)


def render_image_reference(
    image: ImageToken, src: str | None, attributes: dict, target: dict | None, label: str,
) -> str:
    if src is None:
        return image_text_only(image)
    detail_attr = " data-docs-image-detail" if image.opens == "detail" else ""
    image_attrs = "".join(f' {name}="{html.escape(str(value), quote=True)}"' for name, value in attributes.items())
    picture = f'<img src="{html.escape(src, quote=True)}" alt="{html.escape(image.alt, quote=True)}"{detail_attr}{image_attrs}>'
    attrs = ""
    if target:
        control = 'class="docsViewer__mediaImageLink docsViewerFigure__imageLink"'
        if target["kind"] != "url":
            control += f' aria-label="Open {html.escape(label)}"'
        if target["kind"] in ("document", "url"):
            href = target["href"] if target["kind"] == "url" else document_href(DocumentTarget(target["collection"], target["id"]))
            picture = f'<a data-docs-image-link="true" {control} href="{html.escape(href)}">{picture}</a>'
        else:
            attrs = (f' data-docs-content-detail="media" data-docs-media-kind="{target["kind"]}"'
                     f' data-docs-media-id="{target["id"]}"')
            picture = f'<button type="button" {control} data-docs-media-open>{picture}</button>'
    return figure_markup(
        picture, placement=image.placement, fill_width=image.fill_width, image_size=image.image_size,
        title=image.title, caption=image.caption, summary_html=render_image_summary(image.summary), attributes=attrs,
    )


class SourceTokensMixin:
    def document_image_source(self, image: ImageToken) -> tuple[str | None, dict]:
        path = image.media_path
        src = self.image_token_media_url(path)
        if self.config.stage == "review" or image.media_type != "img":
            return src, {}
        media = self.media_owner.media.types["img"]
        identity = path.removeprefix(media.reference_prefix.as_posix() + "/")
        facts = lookup_record(self.media_owner, identity, self.image_record_cache)
        if facts is None:
            return src, {}
        candidates, thumb, detail = image_presentation(src, facts)
        primary = next(iter(candidates.values()))
        attrs = {"data-docs-image-primary": primary}
        if image.opens == "detail":
            attrs["data-docs-image-target"] = detail
        if image.image_size == "thumbnail":
            size = THUMB["sizes"][0]
            return thumb, {**attrs, "width": size, "height": size}
        srcset = ", ".join(f"{url} {width}w" for width, url in candidates.items())
        return primary, {**attrs, "width": facts["width"], "height": facts["height"], "srcset": srcset}

    def resolve_image(self, token: SourceTokenOccurrence, document_id: str) -> str:
        image = token.image
        target = None
        label = ""
        review = self.config.stage == "review"
        if review and image.work_id:
            return image_text_only(image)
        if not review and image.opens.startswith("url:"):
            target = {"kind": "url", "href": image.opens[4:]}
        elif not review and image.opens not in ("detail", "none"):
            destination = token.document_target
            if destination:
                target = {"kind": "document", "collection": destination.collection, "id": destination.doc_id}
            else:
                kind, _, identity = image.opens.partition(":")
                target = {"kind": "catalogue-" + kind, "id": identity or image.work_id}
                if kind == "gallery":
                    label = image.gallery_label
                elif identity:
                    destination = DocumentTarget("catalogue", identity)
            if destination:
                source = DocumentTarget(getattr(self, "collection_id", ""), document_id)
                record = self.related_documents.get(source)
                edge = record.outgoing.get(destination) if record else None
                label = edge.title if edge else destination.doc_id
                if destination.collection == "catalogue" and target["kind"] == "document":
                    label = "Catalogue entry for " + label
        if not image.work_id:
            if target and (target["kind"].startswith("catalogue-") or target.get("collection") == "catalogue"):
                # The Doc picture is already in the HTML. Export and Projects need only its target.
                self.catalogue_references.append({"presentation": "destination", "target": target})
            src, attrs = self.document_image_source(image)
            return render_image_reference(image, src, attrs, target, label)
        reference = {
            "reference_id": f"c{len(self.catalogue_references) + 1}",
            "target": target, "work_id": image.work_id, "presentation": "image",
            "options": {
                "use_work_title_caption": image.use_work_title_caption, "caption": image.caption, "title": image.title,
                "summary_html": render_image_summary(image.summary), "placement": image.placement,
                "fill_width": image.fill_width, "image_size": image.image_size, "destination_label": label,
            },
        }
        self.catalogue_references.append(reference)
        return catalogue_reference_slot(reference)

    def restore_source_token_html(self, content_html: str) -> str:
        """Restore built fragments after Markdown so authored labels stay literal."""
        for marker, fragment in self._source_token_html.items():
            content_html = content_html.replace(marker, fragment)
        return content_html

    def resolve_source_tokens(
        self,
        markdown: str,
        *, document_id: str, reader_symbols: bool,
    ) -> str:
        """Render document references and media using the selected document's inputs."""
        self._source_token_html: dict[str, str] = {}
        self.catalogue_references: list[dict[str, Any]] = []
        self.related_galleries: dict[str, str] = {}
        self.related_documents_only: set[DocumentTarget] = set()
        self.related_catalogue_entries: dict[str, str] = {}
        entry_seen = False

        def replace(token: SourceTokenOccurrence) -> str:
            nonlocal entry_seen
            if token.family == "doc":
                if not token.visible:
                    self.related_documents_only.add(token.document_target)
                    return ""
                fragment = render_inline_document(self, document_id, token, reader_symbols=reader_symbols)
            else:
                if not token.visible:
                    if self.config.stage != "review":
                        choices = self.related_galleries if token.target_type == "gallery" else self.related_catalogue_entries
                        choices.setdefault(token.target_id, token.title)
                    return ""
                if token.image:
                    fragment = self.resolve_image(token, document_id)
                elif self.config.stage == "review":
                    fragment = html.escape(token.title)
                else:
                    if token.presentation == "entry":
                        if getattr(self, "collection_id", "") != "catalogue" or token.target_id != document_id or entry_seen:
                            raise ValueError("Catalogue Entry requires one token matching its Catalogue document identity")
                        entry_seen = True
                    reference = catalogue_reference(token, f"c{len(self.catalogue_references) + 1}")
                    if token.show_icon:
                        reference["options"]["icon"] = (
                            GALLERY_ICON if reference["target"]["kind"] == "catalogue-gallery"
                            else document_icon(DocumentTarget("catalogue", token.target_id), self.config.collections)
                        )
                    self.catalogue_references.append(reference)
                    fragment = catalogue_reference_slot(reference)
            if not fragment:
                return ""
            marker_id = uuid4().hex
            # Comments start HTML blocks at line beginnings; inline references must not.
            marker = (
                f"<!--source-token-{marker_id}-->"
                if token.presentation in {"image", "entry"}
                else f'<span data-source-token-fragment="{marker_id}"></span>'
            )
            self._source_token_html[marker] = f"<small>{fragment}</small>" if token.small_text else fragment
            return marker

        return replace_source_tokens(markdown, replacer=replace)
