import { parseImageToken } from "./image-token-parser.js";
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
  function blocks({ value, revision }) {
    if (parsed?.revision !== revision) {
      const bodyStart = sourceBodyStart(value);
      const body = value.slice(bodyStart);
      const { ranges, markers } = scanSourceBlocks(body);
      parsed = { revision, bodyStart, body, ranges, panels: panelRanges(markers, bodyStart, value.length) };
    }
    return parsed;
  }
  function tokenAtSelection(snapshot, selection) {
    const { value, revision } = snapshot;
    if (revision !== parsed?.revision || !parsed.tokens) {
      // Tokens are single-line. Avoid parsing the buffer while typing ordinary prose.
      const { start, end } = selection;
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const lineEnd = value.indexOf("\n", start);
      const line = value.slice(lineStart, lineEnd < 0 ? value.length : lineEnd);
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
