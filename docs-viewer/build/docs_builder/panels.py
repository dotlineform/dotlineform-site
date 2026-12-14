"""Pair top-level panel markers in the document's existing Markdown pass."""

from __future__ import annotations

from html import escape
import json
import re

from markdown_it import MarkdownIt
from markdown_it.rules_block import StateBlock
from markdown_it.rules_core import StateCore
from markdown_it.token import Token


PANEL_OPEN = ":::panel"
PANEL_TOKEN = "docs_panel_marker"
_OPEN = re.compile(
    r':::panel(?: width=(half|third)(?: position=(left|right))?)?(?: title=("(?:[^"\\]|\\.)*"))?'
)


def _marker(state: StateBlock, start: int, end: int, silent: bool) -> bool:
    if state.level or state.is_code_block(start):
        return False
    line = state.src[state.bMarks[start] + state.tShift[start]:state.eMarks[start]].rstrip()
    opening = _OPEN.fullmatch(line)
    if not opening and line != ":::":
        return False
    if not silent:
        token = state.push(PANEL_TOKEN, "", 0)
        token.map = [start, start + 1]
        token.content = line
        if opening:
            width, position, title = opening.groups()
            token.meta = {"width": width, "position": position or "right", "title": json.loads(title) if title else ""}
        state.line = start + 1
    return True


def _group_panels(state: StateCore) -> None:
    """Only complete, non-nested pairs participate. Any intervening block ends the row."""
    depth = 0
    first = None
    rows: list[list[tuple[int, int]]] = []
    for index, token in enumerate(state.tokens):
        if token.type != PANEL_TOKEN:
            continue
        if token.content != ":::":
            first = index if depth == 0 else None
            depth += 1
        elif depth:
            depth -= 1
            if depth or first is None:
                continue
            if not rows or len(rows[-1]) == 3 or rows[-1][-1][1] + 1 != first:
                rows.append([])
            rows[-1].append((first, index))

    for row in rows:
        for start, end in row:
            state.tokens[start].meta["paired"] = True
            state.tokens[end].meta["paired"] = True
        if len(row) > 1:
            state.tokens[row[0][0]].meta["row_start"] = True
            state.tokens[row[-1][1]].meta["row_end"] = True


def _render_marker(tokens: list[Token], index: int, *_: object) -> str:
    marker = tokens[index]
    options = marker.meta
    if not options.get("paired"):
        return f"<p>{escape(marker.content)}</p>\n"
    if marker.content == ":::":
        return "</div>\n" + ("</div>\n" if options.get("row_end") else "")
    row = '<div class="docsViewerPanelRow">\n' if options.get("row_start") else ""
    placement = ""
    if options["width"]:
        placement = f' data-width="{options["width"]}" data-position="{options["position"]}"'
    label = ""
    if options["title"]:
        label = f'<div class="docsViewerPanel__title">{escape(options["title"])}</div>\n'
    return f'{row}<div class="docsViewerPanel"{placement}>\n{label}'


def install_panel_rule(renderer: MarkdownIt) -> None:
    renderer.block.ruler.before("paragraph", PANEL_TOKEN, _marker, {"alt": ["paragraph", "list", "blockquote"]})
    renderer.core.ruler.after("block", PANEL_TOKEN, _group_panels)
    renderer.renderer.rules[PANEL_TOKEN] = _render_marker
