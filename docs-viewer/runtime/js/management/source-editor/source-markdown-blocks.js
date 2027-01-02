import MarkdownIt from "../vendor/markdown-it/markdown-it.mjs";
import { parseImageToken } from "./image-token-parser.js";
import { sourceBodyStart } from "./source-buffer.js";
import { parseCatalogueToken, parseDocumentToken, parseSourceTokens } from "./source-token-parser.js";

export const markdown = new MarkdownIt("commonmark").enable("table");

// Standalone note boundaries can touch the first and last lines of prose.
markdown.block.ruler.before("paragraph", "margin_marker", (state, start, end, silent) => {
  if (state.level || state.sCount[start] - state.blkIndent >= 4) return false;
  const from = state.bMarks[start] + state.tShift[start];
  if (!state.src.startsWith("[[", from)) return false;
  const line = state.src.slice(from, state.eMarks[start]).trimEnd();
  if (line !== "[[margin]]" && line !== "[[/margin]]") return false;
  if (!silent) {
    const token = state.push("margin_marker", "", 0);
    token.map = [start, start + 1];
    token.content = line;
    state.line = start + 1;
  }
  return true;
}, { alt: ["paragraph"] });

function lineOffsets(source) {
  const starts = [0];
  for (const newline of source.matchAll(/\n/g)) starts.push(newline.index + 1);
  starts.push(source.length + 1);
  return starts;
}

function maskSourceTokens(body, tokens) {
  if (!tokens.length) return body;
  const chunks = [];
  let offset = 0;
  for (const token of tokens) {
    const masked = token.presentation === "image"
      ? "<!--" + "x".repeat(token.raw.length - 7) + "-->" : "x".repeat(token.raw.length);
    chunks.push(body.slice(offset, token.start), masked);
    offset = token.end;
  }
  chunks.push(body.slice(offset));
  return chunks.join("");
}

export function markdownBlocks(body) {
  const tokens = /\[\[(?:image|catalogue|doc):/.test(body) ? parseSourceTokens(body, (raw, location) =>
    parseImageToken(raw, location) || parseCatalogueToken(raw, location) || parseDocumentToken(raw, location)) : [];
  const source = maskSourceTokens(body, tokens);
  const blocks = [];
  const environment = {};
  markdown.block.parse(source, markdown, environment, blocks);
  const starts = lineOffsets(source);
  return { tokens, source, blocks, environment, starts };
}

export function isBodyParagraph({ source, starts, tokens }, block) {
  if (block?.type !== "paragraph_open" || block.level !== 0) return false;
  const from = starts[block.map[0]], to = starts[block.map[1]];
  const text = source.slice(from, to).trimStart();
  // Standalone directives and invisible references have no paragraph to align.
  if (text.startsWith(":::") || text.startsWith("$$")) return false;
  if (/^\[\[(?!shade\]\] |centre\]\] |icon:)/.test(text)) return false;
  return !tokens.some(t => t.start >= from && t.start < to && (t.related || t.presentation === "related"));
}

/** Locate the first character of a single body paragraph. The selection may include its final newline. */
export function paragraphStart(value, { start, end }) {
  const offset = sourceBodyStart(value);
  if (start < offset) return null;
  const parsed = markdownBlocks(value.slice(offset));
  const { blocks, source, starts } = parsed;
  for (const block of blocks) {
    if (block.type !== "paragraph_open" || block.level !== 0) continue;
    const [first, after] = block.map;
    const from = starts[first], to = starts[after];
    if (start < offset + from || start >= offset + to || end > offset + to) continue;
    const raw = source.slice(from, to);
    if (!isBodyParagraph(parsed, block)) return null;
    return offset + from + raw.length - raw.trimStart().length;
  }
  return null;
}
