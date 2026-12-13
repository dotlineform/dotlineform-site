"""Selected static Catalogue presentation; no generation, queues or destination writes."""

from __future__ import annotations

from dataclasses import dataclass
import html
from pathlib import Path
import re
from typing import Any
from urllib.parse import quote, urlencode, urlsplit

from docs_image_tokens import figure_markup
from docs_catalogue_projection import catalogue_preparation_inputs
from docs_publication_media import catalogue_public_thumbnail_location
from docs_workspace_config import DocsWorkspaceConfig


@dataclass(frozen=True)
class CatalogueMedia:
    """An exact object under the configured Work media owner, never document media."""

    media_type: str
    identity: str
    url: str

    @property
    def binding(self) -> str:
        return f"catalogue/works/{self.media_type}"


@dataclass(frozen=True)
class PreparedCatalogueDocument:
    payload: dict[str, Any]
    media: tuple[CatalogueMedia, ...]
    work_links: dict[str, str]


def resource_url(value: str) -> str:
    """Keep URL safety at the markup boundary, trusting authored resource fields."""
    if not value or re.search(r"[\s\x00-\x1f\x7f\\]", value):
        raise ValueError("Catalogue resource URL is unsafe")
    if value.startswith("/") and not value.startswith("//"):
        return value
    parsed = urlsplit(value)
    if (parsed.scheme not in {"http", "https"} or not parsed.hostname
            or parsed.username is not None or parsed.password is not None
            or (parsed.port is not None and parsed.port <= 0)):
        raise ValueError("Catalogue resource URL requires an HTTP(S) target")
    return value


class CatalogueStaticInputs:
    """Carry the selected adopted Works and stage asset roots through HTML preparation."""

    def __init__(
        self, repo_root: Path, workspace: DocsWorkspaceConfig, *, public_media: dict[str, Any] | None = None,
    ) -> None:
        self.repo_root = repo_root
        self.viewer_base_url = workspace.public_viewer_base_url
        self.projection = catalogue_preparation_inputs(repo_root, workspace)
        if public_media is None:
            self.primary_base = workspace.assets.url(workspace.assets.work_primary) + "/"
            self.thumbnail_base = workspace.assets.url(workspace.assets.work_thumbnails) + "/"
            self.files_base = workspace.assets.url(workspace.assets.work_files) + "/"
        else:
            base = public_media["base"].rstrip("/")
            self.primary_base = base + "/" + public_media["image_works"].strip("/") + "/"
            self.thumbnail_base = "/" + catalogue_public_thumbnail_location(workspace).path.relative_to("site").as_posix() + "/"
            self.files_base = base + "/" + public_media["files_works"].strip("/") + "/"
        self.icons: Any = None

    def image_asset(self, identity: str, version: int, *, media_type: str = "primary") -> CatalogueMedia:
        base = self.thumbnail_base if media_type == "thumbs" else self.primary_base
        return CatalogueMedia(media_type, identity, base + quote(identity, safe="") + f"?v={version}")

    def download(self, identity: str) -> CatalogueMedia:
        return CatalogueMedia("files", identity, self.files_base + quote(identity, safe=""))

    def icon(self, name: str) -> str:
        if self.icons is None:
            from docs_inline_icon_artwork import InlineIconArtwork

            self.icons = InlineIconArtwork(self.repo_root)
        return self.icons.render(name, decorative=True)


def image_control(presentation: dict[str, Any], *, entry: bool, destination_label: str, entry_href: str) -> str:
    image = presentation["image"]
    title = html.escape(presentation["label"], quote=True)
    width, height = image["width_px"], image["height_px"]
    frame = ' docsViewerCatalogueEntry__frame' if entry else ""
    ratio = f' style="aspect-ratio: {width} / {height};"' if entry else ""
    srcset = ", ".join(f"{resource_url(item['src'])} {item['width_px']}w" for item in image["candidates"])
    responsive = f'srcset="{html.escape(srcset, quote=True)}" sizes="100vw" ' if srcset else ""
    image_markup = (
        f'<img data-docs-media-image src="{html.escape(resource_url(image["src"]), quote=True)}" '
        f'{responsive}alt="{title}" width="{width}" height="{height}" decoding="async">'
    )
    if entry_href:
        return (
            '<a class="docsViewer__mediaImageLink docsViewerFigure__imageLink" '
            f'href="{html.escape(entry_href, quote=True)}" aria-label="Open {html.escape(destination_label, quote=True)}">'
            f'{image_markup}</a>'
        )
    return (
        f'<button type="button" class="docsViewer__mediaImageLink docsViewerFigure__imageLink{frame}"{ratio} '
        f'data-docs-media-open aria-label="Open {html.escape(destination_label, quote=True)}">'
        f'{image_markup}'
        f'<span data-docs-media-placeholder hidden>{title}</span></button>'
    )


def credit_markup(parts: list[dict[str, str]]) -> str:
    content = []
    for part in parts:
        label = html.escape(part["text"])
        if "url" in part:
            try:
                href = html.escape(resource_url(part["url"]), quote=True)
            except ValueError:
                pass
            else:
                label = f'<a href="{href}" target="_blank" rel="noopener noreferrer">{label}</a>'
        content.append(label)
    return "".join(content)


def reference_markup(reference: dict[str, Any], presentation: dict[str, Any] | None, inputs: CatalogueStaticInputs) -> str:
    target, options = reference["target"], reference["options"]
    entry_href = ""
    if target["kind"] == "document":
        params = {"collection": target["collection"]} if target["collection"] else {}
        query = urlencode({**params, "doc": target["id"]})
        entry_href = f"{inputs.viewer_base_url}?{query}"
    attrs = "" if entry_href else (
        f' data-docs-content-detail="media" data-docs-media-kind="{target["kind"]}" '
        f'data-docs-media-id="{html.escape(target["id"], quote=True)}"'
    )
    mode = reference["presentation"]
    if mode == "media":
        icon = inputs.icon(options["icon"]) + "&nbsp;" if options.get("icon") else ""
        return (f'<span{attrs}><button type="button" class="docsViewer__mediaTextLink" data-docs-media-open>'
                f'{icon}{html.escape(options["label"])}</button></span>')
    image = image_control(
        presentation, entry=mode == "entry", destination_label=options.get("destination_label") or presentation["label"],
        entry_href=entry_href,
    )
    if mode == "image":
        return figure_markup(
            image, placement=options["placement"], fill_width=options["fill_width"], image_size=options["image_size"],
            title=options["title"], caption=presentation["label"] if options["use_work_title_caption"] else options["caption"],
            summary_html=options["summary_html"], attributes=attrs,
        )
    entry = presentation["entry"]
    *details, _, catalogue_number = entry["metadata_lines"]
    metadata = "<p>" + "<br>".join(html.escape(line) for line in details) + "</p>"
    if presentation["galleries"]:
        icon = inputs.icon("images")
        gallery_rows = "".join(f'<li>{icon} {html.escape(gallery["label"])}</li>' for gallery in presentation["galleries"])
        metadata += f'<ul class="docsViewerCatalogueEntry__galleries" aria-label="Galleries">{gallery_rows}</ul>'
    resources = []
    for resource in entry["resources"]:
        icon = inputs.icon("file" if resource["kind"] == "download" else "link")
        resources.append(f'<li>{icon} <a href="{html.escape(resource_url(resource["url"]), quote=True)}" '
                         f'target="_blank" rel="noopener noreferrer">{html.escape(resource["label"])}</a></li>')
    resources_html = f'<ul data-catalogue-resource="links">{"".join(resources)}</ul>' if resources else ""
    credit = "<p>" + credit_markup(entry["credit"]) + "</p>" if entry.get("credit") else ""
    return ('<article class="docsViewerCatalogueEntry"><div class="docsViewerCatalogueEntry__record">'
            f'<h1>{html.escape(presentation["label"])}</h1>'
            f'<figure class="docsViewerCatalogueEntry__image"{attrs}>{image}</figure>'
            f'<div class="docsViewerCatalogueEntry__metadata">{metadata}</div></div>'
            f'<footer class="docsViewerCatalogueEntry__resources">{resources_html}{credit}'
            f'<p>{html.escape(catalogue_number)}</p></footer></article>')


def prepare_catalogue_document(
    payload: dict[str, Any], inputs: CatalogueStaticInputs, *, export: bool = False,
) -> PreparedCatalogueDocument:
    """Materialize selected static HTML and the exact Work assets used by Export."""
    envelope = payload.get("catalogue")
    if envelope is None:
        return PreparedCatalogueDocument(payload, (), {})
    content = payload["content_html"]
    work_links = {}
    media = {}

    def select(asset: CatalogueMedia) -> str:
        if export:
            media[(asset.binding, asset.identity)] = asset
        return asset.url

    for reference in envelope["references"]:
        mode = reference["presentation"]
        target = reference["target"]
        presentation = None
        image_size = reference["options"]["image_size"] if mode == "image" else ""
        work_id = reference["work_id"] if mode == "image" else target["id"]
        primary_url = ""
        if mode in ("entry", "image"):
            if mode == "entry":
                work = envelope["work"] if export else inputs.projection.work(work_id)
                image = work["image"]
            elif export:
                image = reference["render"]
            else:
                image = inputs.projection.reference_image(work_id, inputs.projection.work(work_id)["image"], image_size)
            media_type = image.get("media_type", "primary")
            src = select(inputs.image_asset(image["default"], image["version"], media_type=media_type))
            if media_type == "primary":
                primary_url = src
            candidates = [] if export else [
                {"src": inputs.image_asset(candidate["identity"], image["version"]).url,
                 "width_px": candidate["width_px"]} for candidate in image["candidates"]
            ]
            presentation = {"label": image["alt"], "image": {**image, "src": src, "candidates": candidates}}
        if export and target["kind"] == "catalogue-work":
            destination = target["id"]
            if not primary_url or work_id != destination:
                primary = inputs.projection.work(destination)["image"]
                primary_url = select(inputs.image_asset(primary["default"], primary["version"]))
            work_links[f"catalogue-work:{destination}"] = primary_url
        if mode == "destination":
            continue
        if mode == "entry":
            entry = work["entry"]
            presentation["galleries"] = work["galleries"]
            presentation["entry"] = {
                **entry,
                "resources": [
                    {**resource, "url": select(inputs.download(resource["identity"]))}
                    if resource["kind"] == "download" else resource
                    for resource in entry["resources"]
                ],
            }
        tag = "span" if mode == "media" else "div"
        slot = f'<{tag} data-docs-catalogue-ref="{reference["reference_id"]}">'
        markup = reference_markup(reference, presentation, inputs)
        rendered_slot = slot
        if image_size == "thumbnail":
            width = presentation["image"]["width_px"]
            rendered_slot = f'{slot[:-1]} style="--docs-viewer-thumbnail-width: {width}px">'
        content = content.replace(f"{slot}</{tag}>", f"{rendered_slot}{markup}</{tag}>")
    return PreparedCatalogueDocument({**payload, "content_html": content}, tuple(media.values()), work_links)
