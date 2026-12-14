"""Adopt selected Work facts and project render data into generated documents."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from markdown_it import MarkdownIt
from webp_renditions import primary_candidates, primary_names
from docs_artifact_locations import ArtifactLocation
from docs_catalogue_media import read_catalogue_media_config
from docs_publication_paths import confined, working_owner
from docs_workspace_config import DocsWorkspaceConfig, generated_documents_path


_CREDIT_MARKDOWN = MarkdownIt("zero").enable(["link", "escape"])


def credit_parts(credit: str) -> list[dict[str, str]]:
    """Prepare text and named website links once for the entry, Media View and static output."""
    parts = []
    url = None
    for token in _CREDIT_MARKDOWN.parseInline(credit)[0].children:
        if token.type == "link_open":
            href = token.attrs["href"]
            url = href if href.lower().startswith(("https://", "http://")) else None
        elif token.type == "link_close":
            url = None
        elif token.content:
            part = {"text": token.content}
            if url:
                part["url"] = url
            parts.append(part)
    return parts


def entry_metadata_lines(work: dict[str, Any], work_id: str) -> list[str]:
    lines = [work["year_display"]]
    if work.get("medium") is not None:
        lines.append(work["medium"])
    if work.get("duration"):
        lines.append(work["duration"])
    if (work.get("medium") or "").strip().lower() not in ("video", "music"):
        dimensions = [work[key] for key in ("height_cm", "width_cm", "depth_cm") if work.get(key) is not None]
        if dimensions:
            lines.append(" × ".join(str(int(value)) if value == int(value) else str(value) for value in dimensions) + " cm")
    lines.extend(["", f"cat. {work_id}"])
    return lines


def work_year_display(work: dict[str, Any]) -> str:
    """The first adopted entry line is the Catalogue's year_display, including any range."""
    return work["entry"]["metadata_lines"][0]


def prepare_work_image(
    work_id: str, image: dict[str, Any], policy: dict[str, Any],
) -> tuple[dict[str, Any], str]:
    names = primary_names(work_id, policy["primary"], policy["format"])
    candidates = primary_candidates(names, image["width_px"])
    return {
        **image,
        "default": next(iter(candidates.values())),
        "candidates": [{"identity": identity, "width_px": width} for width, identity in candidates.items()],
    }, names[max(names)]


def adopt_catalogue_work(
    work: dict[str, Any], policy: dict[str, Any], series_galleries: list[dict[str, str]],
) -> dict[str, Any]:
    """Prepare one supplied Refresh result without reading or writing storage."""
    image, full_image = prepare_work_image(work["work_id"], {
        "alt": work["title"],
        "width_px": work["width_px"],
        "height_px": work["height_px"],
        "version": work["media_version"],
    }, policy)
    direct = work["galleries"]
    seen = {gallery["gallery_id"] for gallery in direct}
    galleries = [
        {"id": gallery["gallery_id"], "label": gallery["title"], "relation": relation}
        for relation, selected in (
            ("direct", direct), ("series", [gallery for gallery in series_galleries if gallery["gallery_id"] not in seen]),
        )
        for gallery in selected
    ]
    entry = {
        "metadata_lines": entry_metadata_lines(work, work["work_id"]),
        "resources": [
            {"kind": "download", "label": download["label"], "identity": download["filename"]}
            for download in work.get("downloads", [])
        ] + [
            {"kind": "link", "label": link["label"], "url": link["url"]}
            for link in work.get("links", [])
        ],
    }
    if work.get("credit"):
        entry["credit"] = credit_parts(work["credit"])
    if work.get("has_media_links"):
        entry["has_media_links"] = True
    return {
        **({"series_id": work["series_id"]} if "series_id" in work else {}),
        **({"work_marker": work["medium"]} if work.get("medium") in ("video", "music") else {}),
        "entry": entry,
        **({"audio": work["audio"]} if "audio" in work else {}),
        **({"video": work["video"]} if "video" in work else {}),
        "image": image,
        "full_image": full_image,
        "galleries": galleries,
    }


def catalogue_work_from_document(doc_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    work = payload.get("catalogue", {}).get("work")
    if payload.get("doc_id") == doc_id and work is not None:
        return work
    raise FileNotFoundError(f"Adopted Catalogue Work {doc_id} is unavailable. Complete Catalogue Regenerate.")


class CatalogueDocumentProjection:
    """Project selected document renders, sharing Work reads within this build."""

    def __init__(
        self, repo_root: Path, catalogue_items: Path, catalogue_root: ArtifactLocation,
        adopted_works: dict[str, dict[str, Any]] | None = None,
    ) -> None:
        self.repo_root = repo_root
        self.catalogue_items = catalogue_items
        self.catalogue_root = catalogue_root
        self.adopted_works = adopted_works or {}
        self.loaded: dict[str, dict[str, Any]] = {}
        self.documents: dict[str, dict[str, Any]] = {}
        self.policy: dict[str, Any] | None = None

    def media_policy(self) -> dict[str, Any]:
        if self.policy is None:
            self.policy = read_catalogue_media_config(self.repo_root, workspace=self.catalogue_root)
        return self.policy

    def prepare(self, work_id: str, work: dict[str, Any]) -> dict[str, Any]:
        image, full_image = prepare_work_image(work_id, work["image"], self.media_policy())
        return {**work, "image": image, "full_image": full_image}

    def prepare_image_reference(self, reference: dict[str, Any]) -> None:
        """Resolve the picture and its caption together, independently of the link destination."""
        work_id = reference["work_id"]
        work = self.work(work_id)
        image = work["image"]
        options = reference["options"]
        if options["use_work_title_caption"]:
            options["caption"] = f'{image["alt"]} · {work_year_display(work)}'
        reference["render"] = self.reference_image(work_id, image, options["image_size"])

    def reference_image(self, work_id: str, image: dict[str, Any], image_size: str) -> dict[str, Any]:
        """Carry only the selected inline renditions, with the Work's title and version."""
        if image_size == "third":
            return {**image, "candidates": []}
        if image_size == "thumbnail":
            policy = self.media_policy()
            thumbnail = policy["thumbnails"]
            size = min(thumbnail["sizes"])
            return {
                "alt": image["alt"], "version": image["version"], "width_px": size, "height_px": size,
                "media_type": "thumbs", "default": f"{work_id}-{thumbnail['suffix']}-{size}.{policy['format']}",
                "candidates": [],
            }
        return image

    def work(self, work_id: str) -> dict[str, Any]:
        if work_id in self.adopted_works:
            return self.adopted_works[work_id]
        if work_id not in self.loaded:
            payload = self.read_document(work_id)
            self.documents[work_id] = payload
            self.loaded[work_id] = self.prepare(work_id, catalogue_work_from_document(work_id, payload))
        return self.loaded[work_id]

    def read_document(self, work_id: str) -> dict[str, Any]:
        if work_id in self.documents:
            return self.documents.pop(work_id)
        path = confined(self.catalogue_items, f"{work_id}.json")
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError as error:
            raise FileNotFoundError(f"Adopted Catalogue Work {work_id} is unavailable. Complete Catalogue Regenerate.") from error
        if payload.get("doc_id") != work_id:
            raise ValueError(f"Catalogue document does not match Work {work_id}.")
        return payload

    def document(self, payload: dict[str, Any], previous_text: str | None = None, *, collection: str) -> None:
        envelope = payload.get("catalogue")
        if collection == "catalogue":
            doc_id = payload["doc_id"]
            own = self.adopted_works.get(doc_id) or self.loaded.get(doc_id)
            if own is None:
                previous = json.loads(previous_text) if previous_text is not None else payload
                own = self.prepare(doc_id, catalogue_work_from_document(doc_id, previous))
            envelope = payload.setdefault("catalogue", {"schema": "docs_catalogue_presentation_v2", "references": []})
            envelope["work"] = own
            self.loaded[doc_id] = own
        if envelope is not None:
            for reference in envelope["references"]:
                if reference["presentation"] == "image":
                    self.prepare_image_reference(reference)


def catalogue_preparation_inputs(repo_root: Path, workspace: DocsWorkspaceConfig) -> CatalogueDocumentProjection:
    owner = working_owner(workspace, "catalogue")
    return CatalogueDocumentProjection(
        repo_root, generated_documents_path(owner) / "by-id", workspace.catalogue.working,
    )


def rendered_catalogue_assets(payload: dict[str, Any]) -> tuple[tuple[str, str], ...]:
    """Select only inline Work renditions used by this referring document."""
    references = payload.get("catalogue", {}).get("references", ())
    selected = {}
    for reference in references:
        if reference["presentation"] != "image":
            continue
        image = reference["render"]
        binding = "catalogue/works/" + image.get("media_type", "primary")
        selected[(binding, image["default"])] = None
        for candidate in image["candidates"]:
            selected[(binding, candidate["identity"])] = None
    return tuple(selected)
