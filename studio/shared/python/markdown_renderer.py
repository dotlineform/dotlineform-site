#!/usr/bin/env python3
"""Shared Markdown rendering helpers for Python app builders."""

from __future__ import annotations

from dataclasses import dataclass
from html import unescape
from html.parser import HTMLParser
import re
from typing import Any, Dict, List

from markdown_it import MarkdownIt
from markdown_it.renderer import RendererHTML
from markdown_it.rules_core import StateCore
from markdown_it.token import Token


@dataclass(frozen=True)
class MarkdownRenderOptions:
    """Renderer options that define the current Docs Viewer v2 contract."""

    enable_tables: bool = True
    allow_raw_html: bool = True
    content_detail_default_table: bool = False


DEFAULT_MARKDOWN_RENDER_OPTIONS = MarkdownRenderOptions()

FENCED_CODE_OPEN_PATTERN = re.compile(r"^(?P<indent> {0,3})(?P<fence>`{3,}|~{3,})(?P<info>.*)$")
PRE_OPEN_PATTERN = re.compile(r"<pre(?:\s[^>]*)?>", re.IGNORECASE)
PRE_CLOSE_PATTERN = re.compile(r"</pre\s*>", re.IGNORECASE)
MARKDOWN_LINE_ENDING_PATTERN = re.compile(r"(\r\n|\r|\n|\u2028|\u2029)")
BULLET_STYLES = {"-": "docsViewer__openBullets", "*": "docsViewer__filledBullets"}
PARAGRAPH_STYLES = {
    "[[shade]]": "docsViewer__shadedParagraph",
    "[[centre]]": "docsViewer__centredParagraph",
}
CLEAR_DIRECTIVE = "[[clear]]"
TABLE_DETAIL_DIRECTIVE = "<!-- dotlineform:table-detail -->"
TABLE_DETAIL_DIRECTIVE_PATTERN = re.compile(
    r'<!-- dotlineform:table-detail(?: title="(?P<title>[^"\r\n]*)")? -->(?:\r\n|\r|\n)?'
)
TABLE_STYLE_CLASSES = {
    "shade-first-column": "docsViewerTable--shadedFirstColumn",
    "small-text": "docsViewerTable--smallText",
    "horizontal-rules": "docsViewerTable--horizontalRules",
    "center-body-vertically": "docsViewerTable--centerBodyVertically",
    "no-header": "docsViewerTable--noHeader",
}
TABLE_COLUMN_STYLES = {"bold": "docsViewerTable__boldCell", "large": "docsViewerTable__largeCell"}
TABLE_PLACEMENTS = ("left", "center", "right", "wrap-left", "wrap-right")
TABLE_OPTIONS_DIRECTIVE_PATTERN = re.compile(
    r'<!-- dotlineform:table(?= [a-z])(?: width="(?P<width>[^"\r\n]*)")?'
    r'(?: placement="(?P<placement>[^"\r\n]*)")?(?: caption="(?P<caption>[^"\r\n]*)")?'
    r'(?: widths="(?P<widths>[^"\r\n]*)")?'
    r'(?: bold-columns="(?P<bold>[^"\r\n]*)")?(?: large-columns="(?P<large>[^"\r\n]*)")?'
    rf'(?P<styles>(?: (?:{"|".join(TABLE_STYLE_CLASSES)}))*) -->(?:\r\n|\r|\n)?'
)
TABLE_DETAIL_ATTRIBUTE = "data-docs-content-detail"
TABLE_DETAIL_TITLE_ATTRIBUTE = "data-docs-content-detail-title"


def _apply_table_widths(table: Token, cells: list[Token], ratio: str) -> None:
    parts = ratio.split(":")
    if len(parts) != len(cells) or any(not re.fullmatch(r"0*[1-9][0-9]*", part) for part in parts):
        raise ValueError(f'Table widths "{ratio}" must have one positive integer per column ({len(cells)} columns).')
    weights = [int(part) for part in parts]
    total = sum(weights)
    table.attrJoin("class", "docsViewerTable--weightedColumns")
    for cell, weight in zip(cells, weights):
        width = f"width:{100 * weight / total:.10g}%"
        alignment = cell.attrGet("style")
        cell.attrSet("style", f"{alignment};{width}" if alignment else width)


def _format_first_table_row(tokens: list[Token], table_index: int, widths: str | None, has_header: bool) -> int:
    """Apply widths and cell roles, returning the parsed column count."""
    cells = []
    head_start = table_index + 1
    head_end = head_start + 1
    while tokens[head_end].type != "thead_close":
        token = tokens[head_end]
        if token.type == "th_open":
            cells.append(token)
        if not has_header and token.tag == "th":
            token.tag = "td"
            token.type = "td_open" if token.nesting == 1 else "td_close"
        head_end += 1
    if widths is not None:
        _apply_table_widths(tokens[table_index], cells, widths)
    if not has_header:
        group = tokens[head_start]
        group.type, group.tag, group.map = "tbody_open", "tbody", tokens[table_index].map
        if tokens[head_end + 1].type == "tbody_open":
            # Join the first row and the remaining rows into one body.
            del tokens[head_end:head_end + 2]
        else:
            tokens[head_end].type, tokens[head_end].tag = "tbody_close", "tbody"
    return len(cells)


def _style_table_body(tokens: list[Token], table_index: int, column_count: int, styles: dict[str, str]) -> None:
    """Attach the selected classes to body cells while preserving inline content and alignment."""
    classes_by_column: dict[int, list[str]] = {}
    for style, selection in styles.items():
        columns = selection.split()
        if any(not re.fullmatch(r"0*[1-9][0-9]*", col) or int(col) > column_count for col in columns):
            raise ValueError(f'Table {style}-columns "{selection}" must use column numbers from 1 to {column_count}.')
        for column in set(map(int, columns)):
            classes_by_column.setdefault(column, []).append(TABLE_COLUMN_STYLES[style])

    column = 0
    index = table_index + 1
    while tokens[index].type != "table_close":
        token = tokens[index]
        if token.type == "tr_open":
            column = 0
        elif token.type == "td_open":
            column += 1
            if column in classes_by_column:
                token.attrJoin("class", " ".join(classes_by_column[column]))
        index += 1


def _wrap_table(tokens: list[Token], start: int, end: int, width: str, placement: str) -> None:
    """Keep the inline layout and its Open control outside the table cloned for Detail."""
    if not re.fullmatch(r"(?:[1-9][0-9]?|100)%", width):
        raise ValueError(f'Table width "{width}" must be a whole percentage from 1% to 100%.')
    if placement not in TABLE_PLACEMENTS:
        raise ValueError(f'Table placement "{placement}" must be one of {", ".join(TABLE_PLACEMENTS)}.')
    wrapper = Token("table_layout_open", "div", 1, block=True)
    wrapper.attrSet("class", "docsViewerTableLayout")
    wrapper.attrSet("style", f"--docs-viewer-table-width:{width}")
    wrapper.attrSet("data-placement", placement)
    tokens.insert(end + 1, Token("table_layout_close", "div", -1, block=True))
    tokens.insert(start, wrapper)


def project_paragraph_layout(state: StateCore) -> None:
    """Apply paragraph layout before parsing inline Markdown, including for Search."""
    if CLEAR_DIRECTIVE not in state.src and not any(marker in state.src for marker in PARAGRAPH_STYLES):
        return
    for index, paragraph in enumerate(state.tokens):
        if paragraph.type != "paragraph_open" or paragraph.hidden:
            continue
        inline = state.tokens[index + 1]
        if paragraph.level == 0 and inline.content == CLEAR_DIRECTIVE:
            # An empty block ends floats and image columns without starting a new passage.
            paragraph.tag = state.tokens[index + 2].tag = "div"
            paragraph.attrSet("class", "docsViewer__clear")
            inline.content = ""
        while inline.content.startswith("[["):
            marker, space, content = inline.content.partition(" ")
            if not space or marker not in PARAGRAPH_STYLES:
                break
            paragraph.attrJoin("class", PARAGRAPH_STYLES[marker])
            inline.content = content


def project_table_directives(state: StateCore) -> None:
    """Apply consecutive standalone table comments to the following parsed table."""
    if state.md.options.get("content_detail_default_table"):
        tables = [token for token in state.tokens if token.type == "table_open"]
        if len(tables) == 1:
            tables[0].attrSet(TABLE_DETAIL_ATTRIBUTE, "table")

    if "<!-- dotlineform:table" not in state.src:
        return
    lines = state.src.splitlines(keepends=True)
    # Work backwards so inserting a wrapper or caption leaves earlier table positions intact.
    for index in range(len(state.tokens) - 1, -1, -1):
        table = state.tokens[index]
        if table.type == "table_close":
            table_end = index
            continue
        if table.type != "table_open" or not table.map:
            continue
        settings = {}
        has_header = True
        column_styles = {}
        boundary = table.map[0]
        for previous in range(index - 1, -1, -1):
            comment = state.tokens[previous]
            if comment.type != "html_block" or comment.level != table.level or not comment.map:
                break
            start, end = comment.map
            if any(line.strip() for line in lines[end:boundary]):
                break
            source = "".join(lines[start:end])
            if detail := TABLE_DETAIL_DIRECTIVE_PATTERN.fullmatch(source):
                table.attrSet(TABLE_DETAIL_ATTRIBUTE, "table")
                if title := detail.group("title"):
                    table.attrSet(TABLE_DETAIL_TITLE_ATTRIBUTE, unescape(title))
            elif options := TABLE_OPTIONS_DIRECTIVE_PATTERN.fullmatch(source):
                for name in ("width", "placement", "caption", "widths"):
                    if options[name] is not None:
                        settings[name] = options[name]
                for style in TABLE_COLUMN_STYLES:
                    if options[style] is not None:
                        column_styles[style] = options[style]
                for style in options["styles"].split():
                    table.attrJoin("class", TABLE_STYLE_CLASSES[style])
                    if style == "no-header":
                        has_header = False
            else:
                break
            boundary = start
        if "width" in settings or "placement" in settings:
            _wrap_table(state.tokens, index, table_end, settings.get("width", "100%"), settings.get("placement", "left"))
            index += 1
        widths = settings.get("widths")
        if widths is not None or not has_header or column_styles:
            column_count = _format_first_table_row(state.tokens, index, widths, has_header)
            if column_styles:
                _style_table_body(state.tokens, index, column_count, column_styles)
        if caption := settings.get("caption"):
            state.tokens[index + 1:index + 1] = [
                Token("caption_open", "caption", 1, attrs={"class": "docsViewerTable__caption"}),
                Token("text", "", 0, content=unescape(caption)),
                Token("caption_close", "caption", -1, block=True),
            ]


def normalize_plain_text(value: str | None) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def normalize_markdown_blank_lines(markdown: str | None) -> str:
    """Normalize Unicode Markdown line boundaries outside literal blocks."""

    source = markdown or ""
    parts = MARKDOWN_LINE_ENDING_PATTERN.split(source)
    normalized: List[str] = []
    fence_character = ""
    fence_length = 0
    pre_depth = 0

    for index in range(0, len(parts), 2):
        line = parts[index]
        line_ending = parts[index + 1] if index + 1 < len(parts) else ""
        literal_line_ending = "\n" if line_ending in {"\u2028", "\u2029"} else line_ending

        if fence_character:
            normalized.extend((line, literal_line_ending))
            if re.fullmatch(
                rf" {{0,3}}{re.escape(fence_character)}{{{fence_length},}}[ \t]*",
                line,
            ):
                fence_character = ""
                fence_length = 0
            continue

        if pre_depth:
            normalized.extend((line, literal_line_ending))
            pre_depth += len(PRE_OPEN_PATTERN.findall(line))
            pre_depth = max(0, pre_depth - len(PRE_CLOSE_PATTERN.findall(line)))
            continue

        fence_match = FENCED_CODE_OPEN_PATTERN.match(line)
        if fence_match:
            fence = fence_match.group("fence")
            info = fence_match.group("info")
            if fence[0] != "`" or "`" not in info:
                fence_character = fence[0]
                fence_length = len(fence)
                normalized.extend((line, literal_line_ending))
                continue

        pre_depth = max(
            0,
            len(PRE_OPEN_PATTERN.findall(line)) - len(PRE_CLOSE_PATTERN.findall(line)),
        )
        if pre_depth:
            normalized.extend((line, literal_line_ending))
            continue

        is_unicode_space_only = (
            bool(line)
            and line.isspace()
            and any(character not in " \t" for character in line)
        )
        normalized_line = "" if is_unicode_space_only else line
        if line_ending == "\u2028":
            if normalized_line and not normalized_line.endswith(("  ", "\\")):
                normalized_line += " " if normalized_line.endswith(" ") else "  "
            line_ending = "\n"
        elif line_ending == "\u2029":
            line_ending = "\n\n"
        normalized.extend((normalized_line, line_ending))

    return "".join(normalized)


class PlainTextRenderer(HTMLParser):
    BLOCK_TAGS = {
        "article",
        "aside",
        "blockquote",
        "div",
        "figure",
        "footer",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "header",
        "main",
        "p",
        "pre",
        "section",
        "table",
        "tr",
    }

    def __init__(self, *, title: str = "") -> None:
        super().__init__(convert_charrefs=True)
        self.title = normalize_plain_text(title)
        self.lines: List[str] = []
        self.current_line = ""
        self.skip_depth = 0
        self.list_stack: List[dict[str, Any]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_name = tag.lower()
        if tag_name in {"script", "style"}:
            self.skip_depth += 1
            return
        if self.skip_depth:
            return
        if tag_name in self.BLOCK_TAGS:
            self.block_break()
        elif tag_name == "br":
            self.flush_line()
        elif tag_name in {"ul", "ol"}:
            self.block_break()
            self.list_stack.append({"tag": tag_name, "counter": 0})
        elif tag_name == "li":
            self.flush_line()
            marker = "- "
            if self.list_stack and self.list_stack[-1]["tag"] == "ol":
                self.list_stack[-1]["counter"] += 1
                marker = f"{self.list_stack[-1]['counter']}. "
            self.current_line += marker
        elif tag_name == "img":
            attrs_by_name = {key.lower(): str(value or "") for key, value in attrs}
            alt = normalize_plain_text(attrs_by_name.get("alt", ""))
            self.flush_line()
            self.lines.append(f"[image: {alt}]" if alt else "[image]")
            self.block_break()

    def handle_endtag(self, tag: str) -> None:
        tag_name = tag.lower()
        if self.skip_depth:
            if tag_name in {"script", "style"}:
                self.skip_depth = max(0, self.skip_depth - 1)
            return
        if tag_name in self.BLOCK_TAGS:
            self.block_break()
        elif tag_name == "li":
            self.flush_line()
        elif tag_name in {"ul", "ol"}:
            if self.list_stack:
                self.list_stack.pop()
            self.block_break()

    def handle_data(self, data: str) -> None:
        if self.skip_depth:
            return
        text = normalize_plain_text(data)
        if not text:
            return
        if self.current_line and not self.current_line.endswith(" ") and text[0] not in ".,;:!?)]}":
            self.current_line += " "
        self.current_line += text

    def flush_line(self) -> None:
        line = normalize_plain_text(self.current_line)
        if line:
            self.lines.append(line)
        self.current_line = ""

    def block_break(self) -> None:
        self.flush_line()
        if self.lines and self.lines[-1] != "":
            self.lines.append("")

    def text(self) -> str:
        self.flush_line()
        lines = trim_blank_lines(self.lines)
        if lines and self.title and lines[0] == self.title:
            lines = trim_blank_lines(lines[1:])
        return "\n".join(collapse_blank_lines(lines)).strip()


@dataclass(frozen=True)
class MarkdownRenderResult:
    html: str
    plain_text: str


@dataclass(frozen=True)
class MarkdownSearchFields:
    headings: tuple[str, ...]
    body: str
    code: str


class MarkdownSearchFieldRenderer(HTMLParser):
    HEADING_TAGS = {"h1", "h2", "h3", "h4", "h5", "h6"}
    SKIPPED_TAGS = {"script", "style"}

    def __init__(self, *, title: str = "") -> None:
        super().__init__(convert_charrefs=True)
        self.title_key = normalize_plain_text(title).casefold()
        self.in_heading = False
        self.literal_depth = 0
        self.skip_depth = 0
        self.heading_parts: List[str] = []
        self.headings: List[str] = []
        self.heading_keys: set[str] = set()
        self.body_parts: List[str] = []
        self.code_parts: List[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_name = tag.lower()
        if tag_name in self.SKIPPED_TAGS:
            self.skip_depth += 1
        elif self.skip_depth:
            return
        elif tag_name in self.HEADING_TAGS:
            self.flush_heading()
            self.in_heading = True
        elif tag_name in {"pre", "code"}:
            self.literal_depth += 1
        elif tag_name == "img":
            attrs_by_name = {key.lower(): str(value or "") for key, value in attrs}
            self.append_text(attrs_by_name.get("alt", ""))

    def handle_endtag(self, tag: str) -> None:
        tag_name = tag.lower()
        if tag_name in self.SKIPPED_TAGS:
            self.skip_depth = max(0, self.skip_depth - 1)
        elif self.skip_depth:
            return
        elif tag_name in self.HEADING_TAGS:
            self.in_heading = False
            self.flush_heading()
        elif tag_name in {"pre", "code"}:
            self.literal_depth = max(0, self.literal_depth - 1)

    def handle_data(self, data: str) -> None:
        self.append_text(data)

    def append_text(self, value: str) -> None:
        if self.skip_depth:
            return
        text = normalize_plain_text(value)
        if not text:
            return
        parts = self.heading_parts if self.in_heading else (
            self.code_parts if self.literal_depth else self.body_parts
        )
        parts.append(text)

    def flush_heading(self) -> None:
        heading = normalize_plain_text(" ".join(self.heading_parts))
        self.heading_parts = []
        key = heading.casefold()
        if not heading or key == self.title_key or key in self.heading_keys:
            return
        self.heading_keys.add(key)
        self.headings.append(heading)

    def fields(self) -> MarkdownSearchFields:
        self.flush_heading()
        return MarkdownSearchFields(
            headings=tuple(self.headings),
            body=normalize_plain_text(" ".join(self.body_parts)),
            code=normalize_plain_text(" ".join(self.code_parts)),
        )


def trim_blank_lines(lines: List[str]) -> List[str]:
    result = list(lines)
    while result and result[0] == "":
        result.pop(0)
    while result and result[-1] == "":
        result.pop()
    return result


def collapse_blank_lines(lines: List[str]) -> List[str]:
    result: List[str] = []
    previous_blank = False
    for line in lines:
        is_blank = line == ""
        if is_blank and previous_blank:
            continue
        result.append(line)
        previous_blank = is_blank
    return result


def _render_bullet_list_open(renderer: RendererHTML, tokens: list[Token], index: int, options: Any, env: Any) -> str:
    token = tokens[index]
    if style := BULLET_STYLES.get(token.markup):
        token.attrSet("class", style)
    return renderer.renderToken(tokens, index, options, env)


def build_markdown_renderer(options: MarkdownRenderOptions | None = None) -> MarkdownIt:
    render_options = options or DEFAULT_MARKDOWN_RENDER_OPTIONS
    renderer = MarkdownIt(
        "commonmark",
        {"content_detail_default_table": render_options.content_detail_default_table},
    )
    if render_options.enable_tables:
        renderer.enable("table")
    if not render_options.allow_raw_html:
        renderer.disable("html_block")
        renderer.disable("html_inline")
    renderer.core.ruler.after("block", "table_directives", project_table_directives)
    renderer.core.ruler.before("inline", "paragraph_layout", project_paragraph_layout)
    renderer.add_render_rule("bullet_list_open", _render_bullet_list_open)
    return renderer


def render_markdown_to_html(markdown: str | None, options: MarkdownRenderOptions | None = None) -> str:
    return build_markdown_renderer(options).render(normalize_markdown_blank_lines(markdown))


def plain_text_from_html(content_html: str | None, *, title: str = "") -> str:
    parser = PlainTextRenderer(title=title)
    parser.feed(content_html or "")
    parser.close()
    return parser.text()


def render_markdown_document(
    markdown: str | None,
    *,
    title: str = "",
    options: MarkdownRenderOptions | None = None,
) -> MarkdownRenderResult:
    html = render_markdown_to_html(markdown, options)
    return MarkdownRenderResult(html=html, plain_text=plain_text_from_html(html, title=title))


def extract_markdown_search_fields(
    markdown: str | None,
    *,
    title: str = "",
    options: MarkdownRenderOptions | None = None,
) -> MarkdownSearchFields:
    parser = MarkdownSearchFieldRenderer(title=title)
    parser.feed(render_markdown_to_html(markdown, options))
    parser.close()
    return parser.fields()


def markdown_renderer_contract(options: MarkdownRenderOptions | None = None) -> Dict[str, Any]:
    render_options = options or DEFAULT_MARKDOWN_RENDER_OPTIONS
    enabled_rules: List[str] = []
    if render_options.enable_tables:
        enabled_rules.append("table")
    return {
        "library": "markdown-it-py",
        "preset": "commonmark",
        "enabled_rules": enabled_rules,
        "enabled_plugins": [],
        "allow_raw_html": render_options.allow_raw_html,
        "content_detail_default_table": render_options.content_detail_default_table,
        "table_detail_directive": TABLE_DETAIL_DIRECTIVE,
        "table_layout_directive": '<!-- dotlineform:table width="50%" placement="center" caption="Search terms" -->',
        "table_placements": list(TABLE_PLACEMENTS),
        "table_widths_directive": '<!-- dotlineform:table widths="1:2:2" -->',
        "table_column_styles": [f"{style}-columns" for style in TABLE_COLUMN_STYLES],
        "table_style_options": list(TABLE_STYLE_CLASSES),
        "sanitizes_html": False,
    }
