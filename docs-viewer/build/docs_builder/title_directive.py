"""Render the document title and optional subtitle at the authored marker."""

from collections.abc import Callable, Mapping
from html import escape
from typing import Any

from .standalone_directive import install_standalone_directive


TITLE_DIRECTIVE = "[[title]]"
TITLE_TOKEN = "docs_title"


def render_title(
    title: str, fields: Mapping[str, Any],
) -> str:
    subtitle = fields.get("subtitle", "")
    subtitle_html = f"<p><small>{escape(subtitle)}</small></p>\n" if subtitle else ""
    return f"<h1>{escape(title)}</h1>\n{subtitle_html}"


def install_title_rule(renderer: Any, title_html: Callable[[], str]) -> None:
    install_standalone_directive(renderer, TITLE_DIRECTIVE, TITLE_TOKEN, title_html, top_level=True)
