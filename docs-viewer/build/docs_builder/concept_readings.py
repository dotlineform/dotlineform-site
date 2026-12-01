"""Pair two top-level Markdown passages in a Concept reading."""

from collections.abc import Callable, Mapping
from html import escape
from typing import Any

from markdown_it.rules_core import StateCore


PAIR_OPEN = "[[concepts_titles]]"
HEXAGRAM_READING = "[[hexagram_reading]]"
PAIR_CLOSE = "[[/concepts_titles]]"
PAIR_MARKERS = (PAIR_OPEN, HEXAGRAM_READING, PAIR_CLOSE)
PAIR_TOKEN = "docs_concept_pair_marker"


def mark_complete_pairs(state: StateCore) -> None:
    """Only a complete sequence of standalone paragraphs establishes sections."""
    tokens = state.tokens
    markers = [
        index for index, token in enumerate(tokens)
        if token.type == "inline" and token.level == 1 and token.content in PAIR_MARKERS
        and tokens[index - 1].type == "paragraph_open"
    ]
    for start, middle, end in zip(markers, markers[1:], markers[2:]):
        if (tokens[start].content, tokens[middle].content, tokens[end].content) == PAIR_MARKERS:
            for index in (start, middle, end):
                tokens[index - 1].hidden = True
                tokens[index].type = PAIR_TOKEN
                tokens[index + 1].hidden = True


def install_concept_pair_rule(renderer: Any, render_marker: Callable[[str], str]) -> None:
    renderer.core.ruler.after("block", PAIR_TOKEN, mark_complete_pairs)
    renderer.renderer.rules[PAIR_TOKEN] = lambda tokens, index, *_: render_marker(tokens[index].content)


def render_pair_marker(
    marker: str, *, title: str, fields: Mapping[str, Any], hexagrams: Mapping[str, dict[str, str]], reader_symbols: bool,
) -> str:
    if marker == PAIR_OPEN:
        heading = ""
        if title:
            symbol = fields.get("concept_symbol") if reader_symbols else ""
            tile = f'<span class="docsViewer__titleSymbol" aria-hidden="true">{escape(symbol)}</span>' if symbol else ""
            heading = f'<h1 class="docsViewer__conceptHeading">{tile}<span>{escape(title)}</span></h1>\n'
        return f'<div class="docsViewer__conceptPair">\n<section class="docsViewer__conceptPassage">\n{heading}'
    if marker == HEXAGRAM_READING:
        heading = ""
        if (number := fields.get("hexagram_number")) is not None:
            figure = hexagrams[str(number)]
            glyph = f'<span class="docsViewer__titleHexagram" aria-hidden="true">{escape(figure["glyph"])}</span>' if reader_symbols else ""
            heading = (
                f'<h1 class="docsViewer__conceptHeading" aria-description="Hexagram {number}">{glyph}'
                f'<span>{escape(figure["name"])}</span></h1>\n'
            )
        return f'</section>\n<section class="docsViewer__conceptPassage">\n{heading}'
    return "</section>\n</div>\n"
