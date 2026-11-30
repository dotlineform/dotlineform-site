"""Render the document title and optional subtitle at the authored marker."""

from html import escape
from typing import Any

from .standalone_directive import install_standalone_directive


TITLE_DIRECTIVE = "[[title]]"
TITLE_TOKEN = "docs_title"


def install_title_rule(renderer: Any, title: str, subtitle: str = "") -> None:
    def render_title() -> str:
        heading = f"<h1>{escape(title)}</h1>\n" if title else ""
        if subtitle:
            heading += f"<p><small>{escape(subtitle)}</small></p>\n"
        return heading

    install_standalone_directive(renderer, TITLE_DIRECTIVE, TITLE_TOKEN, render_title, top_level=True)
