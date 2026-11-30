"""Render the document title and optional subtitle at the authored marker."""

from collections.abc import Callable, Mapping
from html import escape
from typing import Any

from .standalone_directive import install_standalone_directive


TITLE_DIRECTIVE = "[[title]]"
TITLE_TOKEN = "docs_title"


def render_title(
    title: str, fields: Mapping[str, Any], concept_hexagrams: Mapping[str, dict[str, str]] | None,
) -> str:
    """Use the supplied Concepts lookup for reading-page headings."""
    subtitle = fields.get("subtitle", "")
    subtitle_html = f"<p><small>{escape(subtitle)}</small></p>\n" if subtitle else ""
    if not title:
        return subtitle_html

    prefix = ""
    description = ""
    if concept_hexagrams is not None:
        if symbol := fields.get("concept_symbol"):
            prefix = f'<span class="docsViewer__titleSymbol" aria-hidden="true">{escape(symbol)}</span>'
        if (number := fields.get("hexagram_number")) is not None:
            figure = concept_hexagrams[str(number)]
            description = f' aria-description="{escape(figure["name"])} · Hexagram {number}"'
            prefix += f'<span class="docsViewer__titleHexagram" aria-hidden="true">{escape(figure["glyph"])}</span>'
    text = escape(title)
    if prefix:
        return f'<h1 class="docsViewer__conceptHeading"{description}>{prefix}<span>{text}</span></h1>\n{subtitle_html}'
    return f"<h1>{text}</h1>\n{subtitle_html}"


def install_title_rule(renderer: Any, title_html: Callable[[], str]) -> None:
    install_standalone_directive(renderer, TITLE_DIRECTIVE, TITLE_TOKEN, title_html, top_level=True)
