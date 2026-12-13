import { parseImageToken } from "./image-token-parser.js";
import {
  parseCatalogueToken,
  parseDocumentToken,
  parseSourceTokens,
  sourceTokenAtSelection
} from "./source-token-parser.js";
import { sourceBodyStart } from "./source-buffer.js";

/** One mounted editor shares parsed occurrences between tooltips and activation. */
export function createSourceTokenLookup() {
  let parsedRevision;
  let tokens;
  return function tokenAtSelection({ value, revision }, selection) {
    if (revision !== parsedRevision) {
      // Tokens are single-line. Avoid parsing the buffer while typing ordinary prose.
      const { start, end } = selection;
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const lineEnd = value.indexOf("\n", start);
      const line = value.slice(lineStart, lineEnd < 0 ? value.length : lineEnd);
      const opening = line.indexOf("[[");
      if (opening < 0 || lineStart + opening > start || line.lastIndexOf("]]") < end - lineStart - 2) return null;
      const bodyStart = sourceBodyStart(value);
      tokens = parseSourceTokens(value.slice(bodyStart), (raw, location) => {
        const absolute = { start: bodyStart + location.start };
        if (raw.startsWith("[[doc:")) {
          const token = parseDocumentToken(raw, absolute);
          return token?.target.collection === "concepts" ? token : null;
        }
        return parseImageToken(raw, absolute) || parseCatalogueToken(raw, absolute);
      });
      parsedRevision = revision;
    }
    return sourceTokenAtSelection(tokens, selection);
  };
}
