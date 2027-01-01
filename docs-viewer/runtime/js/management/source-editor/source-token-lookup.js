import { parseImageToken } from "./image-token-parser.js";
import { horizontalRuleForLine } from "./horizontal-rule.js";
import { panelAtSelection as enclosingPanel, panelRanges } from "./panel-markers.js";
import {
  parseCatalogueToken,
  parseDocumentToken,
  parseSourceTokens,
  scanSourceBlocks,
  sourceTokenAtSelection
} from "./source-token-parser.js";
import { sourceBodyStart } from "./source-buffer.js";

/** One mounted editor shares parsed occurrences between tooltips and activation. */
export function createSourceTokenLookup() {
  let parsed;
  function blocks({ value, revision }, bodyStart) {
    if (parsed?.revision !== revision) {
      bodyStart ??= sourceBodyStart(value);
      const body = value.slice(bodyStart);
      const { ranges, markers } = scanSourceBlocks(body);
      parsed = { revision, bodyStart, body, ranges, panels: panelRanges(markers, bodyStart, value.length) };
    }
    return parsed;
  }
  function tokenAtSelection(snapshot, selection) {
    const { value, revision } = snapshot;
    const { start, end } = selection;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const newline = value.indexOf("\n", start);
    const lineEnd = newline < 0 ? value.length : newline;
    const line = value.slice(lineStart, lineEnd);
    const rule = horizontalRuleForLine(line);
    if (rule && (start === end || (start === lineStart && (end === lineEnd || end === newline + 1)))) {
      const current = parsed?.revision === revision;
      if (current && parsed.rule?.start === lineStart) return parsed.rule;
      const bodyStart = current ? parsed.bodyStart : sourceBodyStart(value);
      const offset = lineStart - bodyStart;
      // A line of dashes immediately under prose can be a Setext heading.
      if (offset < 0 || (offset && !/\n[ \t]*\n$/.test(value.slice(0, lineStart)))) return null;
      const { ranges } = blocks(snapshot, bodyStart);
      if (!ranges.some(([from, to]) => from <= offset && offset + line.length <= to)) return null;
      parsed.rule = { family: "rule", style: rule.style, raw: line, start: lineStart, end: lineEnd };
      return parsed.rule;
    }
    if (revision !== parsed?.revision || !parsed.tokens) {
      // Tokens are single-line. Avoid parsing the buffer while typing ordinary prose.
      const opening = line.indexOf("[[");
      if (opening < 0 || lineStart + opening > start || line.lastIndexOf("]]") < end - lineStart - 2) return null;
      const { bodyStart, body, ranges } = blocks(snapshot);
      parsed.tokens = parseSourceTokens(body, (raw, location) => {
        const absolute = { start: bodyStart + location.start };
        if (raw.startsWith("[[doc:")) return parseDocumentToken(raw, absolute);
        return parseImageToken(raw, absolute) || parseCatalogueToken(raw, absolute);
      }, ranges);
    }
    return sourceTokenAtSelection(parsed.tokens, selection);
  }
  return {
    tokenAtSelection,
    panelAtSelection(snapshot, selection) {
      if (snapshot.revision !== parsed?.revision && !snapshot.value.includes(":::panel")) return null;
      return enclosingPanel(blocks(snapshot).panels, selection);
    }
  };
}
