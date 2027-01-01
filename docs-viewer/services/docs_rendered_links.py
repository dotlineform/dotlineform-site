"""Pure rendered-anchor collection and Docs Viewer target resolution."""

from __future__ import annotations

import re
from html.parser import HTMLParser
from typing import Any, Iterable
from urllib.parse import parse_qs, urljoin, urlparse


LOCAL_ORIGIN = "https://dotlineform.local"
WHITESPACE_PATTERN = re.compile(r"\s+")


def normalize_text(value: Any) -> str:
    return WHITESPACE_PATTERN.sub(" ", str(value or "")).strip()


class AnchorCollector(HTMLParser):
    """Exclude code, generated rows and links already counted from source tokens."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.anchors: list[dict[str, str]] = []
        self._current_href: str | None = None
        self._current_parts: list[str] = []
        self._code_depth = 0

    def handle_starttag(
        self,
        tag: str,
        attrs: list[tuple[str, str | None]],
    ) -> None:
        normalized_tag = tag.lower()
        if normalized_tag in {"code", "pre"}:
            self._code_depth += 1
        if normalized_tag != "a" or self._code_depth > 0:
            return
        if any(key.lower() in {"data-docs-related-link", "data-docs-concept-link", "data-docs-image-link", "data-docs-inline-link"} for key, _ in attrs):
            return
        href = ""
        for key, value in attrs:
            if key.lower() == "href":
                href = str(value or "").strip()
                break
        self._current_href = href
        self._current_parts = []

    def handle_endtag(self, tag: str) -> None:
        normalized_tag = tag.lower()
        if normalized_tag in {"code", "pre"}:
            self._code_depth = max(0, self._code_depth - 1)
        if normalized_tag != "a" or self._current_href is None:
            return
        self.anchors.append(
            {
                "href": self._current_href,
                "text": normalize_text("".join(self._current_parts)),
            }
        )
        self._current_href = None
        self._current_parts = []

    def handle_data(self, data: str) -> None:
        if self._current_href is not None:
            self._current_parts.append(data)


def collect_anchors(html_text: str) -> list[dict[str, str]]:
    parser = AnchorCollector()
    parser.feed(html_text)
    parser.close()
    return parser.anchors


def resolve_href(
    href: str,
    from_page_url: str,
    *,
    local_origin: str = LOCAL_ORIGIN,
) -> str:
    raw = normalize_text(href)
    if not raw:
        return ""
    absolute = urljoin(f"{local_origin}{from_page_url}", raw)
    parsed = urlparse(absolute)
    if parsed.netloc != urlparse(local_origin).netloc:
        return absolute
    path = parsed.path or "/"
    if parsed.query:
        path = f"{path}?{parsed.query}"
    if parsed.fragment:
        path = f"{path}#{parsed.fragment}"
    return path


def parse_docs_target(
    resolved_href: str,
    *,
    viewer_routes: Iterable[str],
    local_origin: str = LOCAL_ORIGIN,
) -> dict[str, str] | None:
    """Parse exact workspace links; retired scope parameters are invalid.

    The optional collection and document ID identify the exact storage owner.
    Host-plus-subdoc routes are rejected rather than inferred.
    """

    raw = normalize_text(resolved_href)
    if not raw or raw.startswith("#"):
        return None

    parsed = urlparse(raw)
    if parsed.scheme and parsed.scheme not in {"http", "https"}:
        return None
    if (
        parsed.scheme in {"http", "https"}
        and parsed.netloc != urlparse(local_origin).netloc
    ):
        return None

    path = parsed.path or ""
    query = parse_qs(parsed.query, keep_blank_values=True)
    trimmed_path = path.rstrip("/")
    fragment = normalize_text(parsed.fragment)

    for viewer_base_url in viewer_routes:
        viewer_path = normalize_text(viewer_base_url).rstrip("/")
        if trimmed_path != viewer_path:
            continue
        if {"stage", "scope", "subdoc"} & query.keys() or any(len(query.get(key, [])) > 1 for key in ("doc", "collection")):
            return {"kind": "invalid_viewer", "fragment": fragment}
        doc_id = normalize_text(query.get("doc", [""])[0])
        if not doc_id:
            return None
        target = {
            "kind": "viewer",
            "doc_id": doc_id,
            "collection": normalize_text(query.get("collection", [""])[0]),
            "fragment": fragment,
        }
        if "catalogue-search" in query:
            target["catalogue_search"] = query["catalogue-search"][0]
        if "catalogue-view" in query:
            target["catalogue_view"] = query["catalogue-view"][0]
        return target

    if path.endswith(".md"):
        return {
            "kind": "source_markdown",
            "path": path,
            "fragment": fragment,
        }

    return None


def is_same_doc_fragment_link(
    *,
    current_doc_id: str,
    target: dict[str, str],
    current_collection: str = "",
) -> bool:
    if not normalize_text(target.get("fragment")):
        return False
    return (
        target.get("kind") == "viewer"
        and normalize_text(target.get("doc_id"))
        == normalize_text(current_doc_id)
        and normalize_text(target.get("collection")) == current_collection
    )
