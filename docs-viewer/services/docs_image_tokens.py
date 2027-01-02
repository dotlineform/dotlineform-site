"""Shared image grammar and figure presentation for Doc images and Catalogue Works."""

from __future__ import annotations

from dataclasses import dataclass
import html
import re
from urllib.parse import quote, unquote_to_bytes, urlsplit

from docs_document_identity import CATALOGUE_WORK_DOC_ID_PATTERN, IMMUTABLE_DOC_ID_PATTERN
from docs_workspace_config import COLLECTION_ID_PATTERN


FIGURE_PLACEMENT_CLASSES = {
    "full": "docsViewerFigure--full-column",
    "left": "docsViewerFigure--image-left",
    "centre": "docsViewerFigure--image-centre",
    "right": "docsViewerFigure--image-right",
    "wrap-left": "docsViewerFigure--wrap-left",
    "wrap-right": "docsViewerFigure--wrap-right",
    "column-left": "docsViewerFigure--column-left",
    "column-right": "docsViewerFigure--column-right",
}
IMAGE_SIZE_CLASSES = {
    "third": "docsViewerFigure--third",
    "thumbnail": "docsViewerFigure--thumbnail",
}
GALLERY_ID_PATTERN = re.compile(r"(?:[0-9]{3}|[1-9][0-9]{3,})")
TEXT_SPACE = re.compile(r"[\t\n\v\f\r \x1c-\x1f\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+")
IMAGE_PATH = re.compile(r"docs/(?:collections/[a-z0-9][a-z0-9-]*/)?(?P<media_type>img|svg)/.+")


@dataclass(frozen=True)
class ImageToken:
    """Decoded authored fields; media_path is logical identity, never a URL."""

    media_path: str
    alt: str
    caption: str
    summary: str
    placement: str
    fill_width: bool
    title: str = ""
    image_size: str = ""
    opens: str = "detail"
    work_id: str = ""
    use_work_title_caption: bool | None = None
    gallery_label: str = ""

    @property
    def media_type(self) -> str:
        return IMAGE_PATH.fullmatch(self.media_path).group("media_type")


def valid_image_url(value: str) -> bool:
    """Accept only absolute HTTP(S) links without credentials in authored image tokens."""
    if re.search(r"[\s\x00-\x1f\x7f-\x9f\ufeff\\]", value):
        return False
    try:
        url = urlsplit(value)
        return (url.scheme in {"http", "https"} and bool(url.hostname)
                and url.username is None and url.port != 0)
    except ValueError:
        return False


def valid_destination(opens: str, work_id: str) -> bool:
    """Self destinations use the short form. Catalogue documents use entry."""
    if opens.startswith("url:"):
        return not work_id and valid_image_url(opens[4:])
    parts = opens.split(":")
    if len(parts) == 1:
        return opens in (("work", "entry") if work_id else ("detail", "none"))
    kind, identity = parts[0], parts[-1]
    if kind == "doc":
        if len(parts) == 3 and (parts[1] == "catalogue" or not COLLECTION_ID_PATTERN.fullmatch(parts[1])):
            return False
        return len(parts) in (2, 3) and bool(IMMUTABLE_DOC_ID_PATTERN.fullmatch(identity))
    if len(parts) != 2:
        return False
    if kind == "gallery":
        return not work_id and bool(GALLERY_ID_PATTERN.fullmatch(identity))
    return (
        (kind == "work" or (kind == "entry" and not work_id))
        and identity != work_id and bool(CATALOGUE_WORK_DOC_ID_PATTERN.fullmatch(identity))
    )


def image_figure_classes(placement: str, fill_width: bool, image_size: str) -> str:
    """Render the authored layout for either image family."""
    classes = ["docsViewerFigure", FIGURE_PLACEMENT_CLASSES[placement]]
    if not fill_width:
        classes.append("docsViewerFigure--natural-width")
    if image_size:
        classes.append(IMAGE_SIZE_CLASSES[image_size])
    return " ".join(classes)


def image_text(value: str, *, multiline: bool = False) -> str:
    """Normalize literal text identically to the browser image serializer."""
    if multiline:
        lines = value.replace("\r\n", "\n").replace("\r", "\n").split("\n")
        return "\n".join(TEXT_SPACE.sub(" ", line).strip(" ") for line in lines).strip(" \n")
    return TEXT_SPACE.sub(" ", value).strip(" ")


def encode_image_value(value: str) -> str:
    return quote(value, safe="-._~")


def encode_image_path(value: str) -> str:
    return quote(value, safe="/-._~")


def valid_image_path(value: str) -> bool:
    """Reject non-Docs roles, ambiguous separators and traversal before resolution."""
    return bool(
        IMAGE_PATH.fullmatch(value)
        and not re.search(r"[\\\x00-\x1f\x7f]", value)
        and all(part not in {"", ".", ".."} for part in value.split("/"))
    )


def serialize_image_token(
    *, media_path: str = "", alt: str = "", work_id: str = "", use_work_title_caption: bool | None = None,
    title: str = "", caption: str = "", summary: str = "", placement: str, fill_width: bool,
    image_size: str = "", opens: str = "detail", gallery_label: str = "",
) -> str:
    """Write one canonical spelling for either picture and its independent destination."""
    if placement not in FIGURE_PLACEMENT_CLASSES or type(fill_width) is not bool or not valid_destination(opens, work_id):
        return ""
    if image_size and (placement == "full" or image_size not in IMAGE_SIZE_CLASSES or (image_size == "thumbnail" and fill_width)):
        return ""
    title = image_text(title)
    caption = image_text(caption)
    summary = image_text(summary, multiline=True)
    gallery_label = image_text(gallery_label)
    if bool(gallery_label) != opens.startswith("gallery:"):
        return ""
    if work_id:
        if not CATALOGUE_WORK_DOC_ID_PATTERN.fullmatch(work_id) or type(use_work_title_caption) is not bool:
            return ""
        if use_work_title_caption and caption:
            return ""
        identity = f"catalogue:image:work:{work_id}"
        fields = [("use_work_title_caption", str(use_work_title_caption).lower())]
    else:
        alt = image_text(alt) if alt else ""
        if not valid_image_path(media_path) or not alt:
            return ""
        identity = f"image:{encode_image_path(media_path)}"
        fields = [("alt", alt)]
    fields.extend((key, value) for key, value in (("title", title), ("caption", caption), ("summary", summary)) if value)
    fields.extend((("placement", placement), ("fill_width", str(fill_width).lower())))
    if image_size:
        fields.append(("image_size", image_size))
    fields.append(("opens", opens))
    if gallery_label:
        fields.append(("gallery_label", gallery_label))
    query = "&".join(f"{key}={encode_image_value(value)}" for key, value in fields)
    return f"[[{identity}|{query}]]"


def parse_image_token(raw: str) -> ImageToken | None:
    """Round-trip the decoded fields to enforce order, encoding and required choices."""
    if not raw.startswith(("[[image:", "[[catalogue:image:work:")) or not raw.endswith("]]"):
        return None
    identity, _, query = raw[2:-2].partition("|")
    work = identity.startswith("catalogue:")
    try:
        media_path = "" if work else unquote_to_bytes(identity.removeprefix("image:")).decode("utf-8")
        fields = {}
        for pair in query.split("&"):
            key, _, encoded = pair.partition("=")
            fields[key] = unquote_to_bytes(encoded).decode("utf-8")
    except UnicodeError:
        return None
    token = ImageToken(
        media_path=media_path, work_id=identity.removeprefix("catalogue:image:work:") if work else "",
        alt=fields.get("alt", ""), use_work_title_caption=fields.get("use_work_title_caption") == "true" if work else None,
        title=fields.get("title", ""), caption=fields.get("caption", ""), summary=fields.get("summary", ""),
        placement=fields.get("placement", ""), fill_width=fields.get("fill_width") == "true",
        image_size=fields.get("image_size", ""), opens=fields.get("opens", ""), gallery_label=fields.get("gallery_label", ""),
    )
    return token if serialize_image_token(**vars(token)) == raw else None


def figure_markup(
    image: str, *, placement: str, fill_width: bool, image_size: str, title: str, caption: str, summary_html: str,
    attributes: str = "",
) -> str:
    """Float or position the picture and its caption as a unit, separate from commentary."""
    classes = image_figure_classes(placement, fill_width, image_size)
    credit = f'<figcaption class="docsViewerFigure__caption">{html.escape(caption)}</figcaption>' if caption else ""
    copy = f'<span class="docsViewerFigure__title">{html.escape(title)}</span>' if title else ""
    if summary_html:
        copy += f'<span class="docsViewerFigure__summary">{summary_html}</span>'
    commentary = f'<div class="docsViewerFigure__copy">{copy}</div>' if copy else ""
    return (f'<div class="{classes}"{attributes}><figure class="docsViewerFigure__picture">'
            f'{image}{credit}</figure>{commentary}</div>')
