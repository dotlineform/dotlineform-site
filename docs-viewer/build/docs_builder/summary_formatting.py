"""Restricted formatting shared by document and image summaries."""

from __future__ import annotations

import re

from markdown_it import MarkdownIt
from markdown_it.rules_inline import StateInline
from markdown_it.token import Token

from .math_rendering import install_docs_math

EMPHASIS_RULES = ["emphasis", "escape"]
IMAGE_TAGS = {f"<{tag}>": f"</{tag}>" for tag in ("sup", "sub", "small", "del")}


def _pair_image_tags(state: StateInline) -> None:
    """Escape all HTML except matching bare tags within the same emphasis span."""
    openings: list[Token] = []
    for token in state.tokens:
        if token.nesting == -1:
            while openings and openings[-1].level > token.level:
                openings.pop()
        if token.type != "html_inline":
            continue
        token.type = "text"
        if token.content in IMAGE_TAGS:
            openings.append(token)
        elif openings and openings[-1].level == token.level and token.content == IMAGE_TAGS[openings[-1].content]:
            openings.pop().type = "html_inline"
            token.type = "html_inline"


def _summary_renderer(*, image: bool, paragraph_breaks: bool) -> MarkdownIt:
    renderer = MarkdownIt("zero", {"breaks": paragraph_breaks, "html": image}).enable(EMPHASIS_RULES)
    if paragraph_breaks:
        renderer.enable("newline")
    if image:
        # Tokenise tags separately from escapes, code and TeX, then restrict them before rendering.
        renderer.enable(["backticks", "html_inline"])
        renderer.inline.ruler2.push("pair_image_tags", _pair_image_tags)
        install_docs_math(renderer)
    return renderer


IMAGE_INLINE = _summary_renderer(image=True, paragraph_breaks=False)
IMAGE_PARAGRAPHS = _summary_renderer(image=True, paragraph_breaks=True)
DOCUMENT_PARAGRAPHS = _summary_renderer(image=False, paragraph_breaks=True)


def render_image_summary(summary: str) -> str:
    """Render Doc and Work image summaries with their original line breaks."""
    return IMAGE_INLINE.renderInline(summary)


def render_summary_paragraphs(summary: str, *, image: bool = False) -> str:
    """Render document summaries or the text-only image presentation in Review."""
    if not summary:
        return ""
    renderer = IMAGE_PARAGRAPHS if image else DOCUMENT_PARAGRAPHS
    return "".join(
        f"<p>{renderer.renderInline(paragraph)}</p>"
        for paragraph in re.split(r"\n[ \t]*\n+", summary)
    )
