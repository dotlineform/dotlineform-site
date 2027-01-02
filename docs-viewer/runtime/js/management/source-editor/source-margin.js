import { sourceBodyStart } from "./source-buffer.js";
import { isBodyParagraph, markdown, markdownBlocks } from "./source-markdown-blocks.js";

const open = "[[margin]]";
const close = "[[/margin]]";
const select = { error: "Select one or more complete paragraphs, or place the cursor inside a margin note." };
const attachment = { error: "Place the margin note immediately before a body paragraph." };
const noteTokens = new Set(["text", "softbreak", "hardbreak", "em_open", "em_close", "strong_open", "strong_close"]);

/** Keep the words selected so another press removes the two surrounding lines. */
export function marginEdit(value, capture, panel) {
  const offset = sourceBodyStart(value);
  if (capture.start < offset) return select;
  const parsed = markdownBlocks(value.slice(offset));
  const blocks = parsed.blocks.filter(block => block.level === 0 && block.map);
  const from = block => offset + parsed.starts[block.map[0]];
  const to = block => Math.min(value.length, offset + parsed.starts[block.map[1]] - 1);
  let opening, inPair = false;
  for (const block of blocks) {
    if (block.type === "paragraph_open" && from(block) < capture.start) {
      const marker = value.slice(from(block), to(block)).trim();
      if (marker === "[[concepts_titles]]") inPair = true;
      if (marker === "[[/concepts_titles]]") inPair = false;
    }
    if (block.type !== "margin_marker") continue;
    if (block.content === open) opening = block;
    else if (opening) {
      const start = from(opening), end = to(block);
      if (capture.start >= start && capture.end <= end + 1) {
        const replacement = value.slice(to(opening) + 1, from(block) - 1);
        return { start, end, replacement, selection: "select" };
      }
      opening = null;
    }
  }
  const text = capture.text.trim();
  if (!text) return select;
  const first = blocks.findIndex(block => from(block) === capture.start + capture.text.indexOf(text));
  if (first < 0) return select;
  const start = from(blocks[first]);
  const last = blocks.findIndex(block => to(block) >= start + text.length);
  if (last < first) return select;
  const end = to(blocks[last]);
  const words = value.slice(start, end);
  if (words.trimEnd() !== text) return select;
  if (panel || inPair) return { error: "Place margin notes outside panels and paired Concept readings." };
  const next = blocks[last + 1];
  if (blocks[first - 1]?.content === close || !isBodyParagraph(parsed, next) ||
      value.slice(from(next), to(next)).trimStart().startsWith("![")) return attachment;
  for (const block of blocks.slice(first, last + 1)) {
    if (!isBodyParagraph(parsed, block)) return select;
    const raw = value.slice(from(block), to(block));
    const inline = markdown.parseInline(raw, parsed.environment)[0].children;
    if (raw.includes("[[") || /\$[^\s$][^$\n]*\$/.test(raw) ||
        inline.some(part => !noteTokens.has(part.type))) {
      return { error: "Use paragraphs with optional italics or bold in margin notes. Keep links, images and other formatting in the body." };
    }
  }
  const position = start + open.length + 1;
  return { start, end, replacement: open + "\n" + words + "\n" + close,
    selection: { start: position, end: position + words.length } };
}
