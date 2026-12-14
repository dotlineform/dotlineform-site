import { parseDocumentToken, parseSourceTokens, scanSourceBlocks } from "./source-token-parser.js";
import { sourceBodyStart } from "./source-buffer.js";

function sourceMediaPaths(source) {
  const body = source.slice(sourceBodyStart(source));
  const { ranges } = scanSourceBlocks(body);
  const direct = new Set();
  const documentTokens = parseSourceTokens(body, (raw, location) => {
    if (raw.startsWith("[[doc:")) return parseDocumentToken(raw, location);
    const match = /^\[\[(?:media|html-media):([^\]\s]+)\]\]$/.exec(raw);
    if (match) direct.add(match[1]);
    return null;
  }, ranges);
  // Retain pending bytes when the author rewrites a token as a Markdown/HTML URL.
  const urls = /(?:\]\(\s*|(?:src|href)\s*=\s*["']?|^\s{0,3}\[[^\]\n]+\]:\s*<?)(docs\/[^\s)\]"'<>?#]+)/gm;
  ranges.forEach(([start, end]) => {
    for (const match of body.slice(start, end).matchAll(urls)) {
      const position = start + match.index;
      if (documentTokens.some(token => token.start <= position && position < token.end)) continue;
      try { direct.add(decodeURIComponent(match[1])); } catch (_error) { /* Save owns invalid source. */ }
    }
  });
  return direct;
}

/** Mounted Files survive text edits/Undo; only final references select Save inputs. */
export function createPendingSourceMedia() {
  const files = new Map();
  let cachedSource = null;
  let cachedSelection = null;
  return {
    check(entry, editedPath) {
      const existing = files.get(entry.mediaPath);
      if (existing && existing.file !== entry.file && editedPath !== entry.mediaPath) {
        throw new Error("Competing pending files for " + entry.mediaPath + ". Edit that reference or choose another filename.");
      }
    },
    add(entry) {
      files.set(entry.mediaPath, entry);
      cachedSelection = null;
    },
    selected(source) {
      if (cachedSelection && cachedSource === source) return cachedSelection;
      if (!files.size) return [];
      const direct = sourceMediaPaths(source);
      cachedSelection = Array.from(files.values()).filter(entry => direct.has(entry.mediaPath));
      cachedSource = source;
      return cachedSelection;
    },
    clear() {
      files.clear();
      cachedSource = null;
      cachedSelection = null;
    }
  };
}
