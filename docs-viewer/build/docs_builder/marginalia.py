"""Validate authored notes before token resolution and keep them out of ordinary Search."""

from html import escape
from typing import NamedTuple

from markdown_it.rules_block import StateBlock
from markdown_it.token import Token

from .concept_readings import PAIR_CLOSE, PAIR_OPEN
from .math_rendering import build_docs_markdown_renderer
from .panels import PANEL_OPEN, PANEL_TOKEN, install_panel_rule
from markdown_renderer import normalize_markdown_blank_lines


OPEN = "[[margin]]"
CLOSE = "[[/margin]]"
NOTE_CONTENT = "Use paragraphs with optional italics or bold in margin notes. Keep links, images and other formatting in the body."
ATTACHMENT = "Place the margin note immediately before a body paragraph."
INLINE_HTML = {
    "softbreak": "<br>",
    "hardbreak": "<br>",
    "em_open": "<em>",
    "em_close": "</em>",
    "strong_open": "<strong>",
    "strong_close": "</strong>",
}


class MarginNote(NamedTuple):
    start: int
    after: int
    paragraphs: list[Token]

    def html(self) -> str:
        def paragraph(token: Token) -> str:
            text = "".join(
                escape(child.content) if child.type == "text" else INLINE_HTML[child.type]
                for child in token.children
            )
            return f"<p>{text}</p>"

        return '<aside class="docsViewer__marginNote">' + "".join(map(paragraph, self.paragraphs)) + "</aside>"


def _marker(state: StateBlock, start: int, end: int, silent: bool) -> bool:
    if state.level or state.is_code_block(start):
        return False
    line = state.src[state.bMarks[start] + state.tShift[start]:state.eMarks[start]].rstrip()
    if line not in (OPEN, CLOSE):
        return False
    if not silent:
        token = state.push("margin_marker", "", 0)
        token.map = [start, start + 1]
        token.content = line
        state.line = start + 1
    return True


def _body_paragraph(tokens: list[Token], index: int) -> bool:
    if index >= len(tokens) or tokens[index].type != "paragraph_open" or tokens[index].tag != "p":
        return False
    text = tokens[index + 1].content
    if text.startswith(("![", ":::")) or "[[doc:related:" in text or ":related=" in text:
        return False
    return not text.startswith("[[") or text.startswith(("[[icon:", "[[doc:", "[[catalogue:media:"))


def _note_paragraphs(tokens: list[Token], lines: list[str], first: int, end: int) -> list[Token]:
    paragraphs = []
    cursor = first
    for token in tokens:
        if token.type in ("paragraph_open", "paragraph_close"):
            continue
        if token.type != "inline" or token.level != 1:
            raise ValueError(NOTE_CONTENT)
        start, after = token.map
        # Reference definitions can disappear during Markdown parsing.
        if any(line.strip() for line in lines[cursor:start]) or "[[" in "".join(lines[start:after]):
            raise ValueError(NOTE_CONTENT)
        if any(child.type != "text" and child.type not in INLINE_HTML for child in token.children):
            raise ValueError(NOTE_CONTENT)
        paragraphs.append(token)
        cursor = after
    if not paragraphs or any(line.strip() for line in lines[cursor:end]):
        raise ValueError(NOTE_CONTENT)
    return paragraphs


def parse_marginalia(markdown: str) -> tuple[list[str], list[MarginNote]]:
    """Validate standalone notes and return their ranges in the normalised source lines."""
    if OPEN not in markdown and CLOSE not in markdown:
        return [], []
    markdown = normalize_markdown_blank_lines(markdown)
    renderer = build_docs_markdown_renderer(typeset_math=False)
    if PANEL_OPEN in markdown:
        install_panel_rule(renderer)
    renderer.block.ruler.before("paragraph", "margin_marker", _marker, {"alt": ["paragraph"]})
    tokens = renderer.parse(markdown)
    lines = markdown.split("\n")
    notes = []
    opening = None
    nested = False
    for index, token in enumerate(tokens):
        if token.type == PANEL_TOKEN or (token.type == "inline" and token.content in (PAIR_OPEN, PAIR_CLOSE)):
            nested = token.content not in (":::", PAIR_CLOSE)
        if token.type != "margin_marker":
            continue
        if nested:
            raise ValueError("Place margin notes outside panels and paired Concept readings.")
        if token.content == OPEN:
            if opening is not None:
                raise ValueError("Finish the first margin note before starting another.")
            opening = index
            continue
        if opening is None:
            raise ValueError("Found [[/margin]] without [[margin]].")
        start = tokens[opening].map[0]
        end = token.map[0]
        paragraphs = _note_paragraphs(tokens[opening + 1:index], lines, start + 1, end)
        if not _body_paragraph(tokens, index + 1):
            raise ValueError(ATTACHMENT)
        notes.append(MarginNote(start, end + 1, paragraphs))
        opening = None
    if opening is not None:
        raise ValueError("Close the margin note with [[/margin]] on its own line.")
    return lines, notes


def project_marginalia(markdown: str, *, omit: bool = False) -> str:
    """Replace whole notes before resolving source tokens. Keep prose on either side separate."""
    lines, notes = parse_marginalia(markdown)
    if not notes:
        return markdown
    for note in reversed(notes):
        lines[note.start:note.after] = [""] if omit else ["", note.html(), ""]
    return "\n".join(lines)
