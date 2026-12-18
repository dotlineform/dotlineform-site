"""Standalone related-links Markdown blocks with optional plain headings."""

from collections.abc import Callable
from typing import Any

from markdown_it.rules_block import StateBlock
from markdown_renderer import normalize_markdown_blank_lines

from .math_rendering import build_docs_markdown_renderer
from .panels import PANEL_OPEN, install_panel_rule
from .title_directive import TITLE_DIRECTIVE, install_title_rule


RELATED_LINKS_PREFIX = "[[links|"


def install_related_links_rule(renderer: Any, render_section: Callable[[str], str]) -> None:
    """Preserve fenced/indented code and raw HTML; allow an empty heading."""
    def parse(state: StateBlock, start_line: int, end_line: int, silent: bool) -> bool:
        del end_line
        if state.is_code_block(start_line):
            return False
        start = state.bMarks[start_line] + state.tShift[start_line]
        line = state.src[start:state.eMarks[start_line]].strip()
        if not line.startswith(RELATED_LINKS_PREFIX) or not line.endswith("]]"):
            return False
        heading = line[len(RELATED_LINKS_PREFIX):-2].strip()
        if "]]" in heading:
            return False
        if not silent:
            token = state.push("docs_related_links", "", 0)
            token.content = heading
            token.map = [start_line, start_line + 1]
            state.line = start_line + 1
        return True

    def render(tokens: Any, index: int, options: Any, env: Any) -> str:
        del options, env
        return render_section(tokens[index].content)

    renderer.block.ruler.before("paragraph", "docs_related_links", parse, {"alt": ["paragraph", "reference", "blockquote", "list"]})
    renderer.renderer.rules["docs_related_links"] = render


def render_for_link_collection(markdown: str, *, title_heading: bool) -> str:
    """Render authored anchors while treating related-link headings and TeX as text."""
    renderer = build_docs_markdown_renderer(typeset_math=False)
    if title_heading and TITLE_DIRECTIVE in markdown:
        install_title_rule(renderer, lambda: "<h1></h1>")
    if PANEL_OPEN in markdown:
        install_panel_rule(renderer)
    if RELATED_LINKS_PREFIX in markdown:
        install_related_links_rule(renderer, lambda heading: "")
    return renderer.render(normalize_markdown_blank_lines(markdown))
