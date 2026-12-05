import { parseImageToken } from "./image-token-parser.js";
import { parseRelatedDocumentToken, parseSourceTokens, sourceTokenTextRanges } from "./source-token-parser.js";
import { sourceBodyStart } from "./source-buffer.js";

function sourceMediaPaths(source) {
  const body = source.slice(sourceBodyStart(source));
  const images = new Set();
  const direct = new Set();
  const related = parseSourceTokens(body, (raw, location) => {
    if (raw.startsWith("[[doc:related:")) return parseRelatedDocumentToken(raw, location);
    const image = parseImageToken(raw, location);
    if (image) images.add(image.mediaPath);
    const match = /^\[\[(?:media|html-media):([^\]\s]+)\]\]$/.exec(raw);
    if (match) direct.add(match[1]);
    return null;
  });
  // Retain pending bytes when the author rewrites a token as a Markdown/HTML URL.
  const urls = /(?:\]\(\s*|(?:src|href)\s*=\s*["']?|^\s{0,3}\[[^\]\n]+\]:\s*<?)(docs\/[^\s)\]"'<>?#]+)/gm;
  sourceTokenTextRanges(body).forEach(([start, end]) => {
    for (const match of body.slice(start, end).matchAll(urls)) {
      const position = start + match.index;
      if (related.some(token => token.start <= position && position < token.end)) continue;
      try { direct.add(decodeURIComponent(match[1])); } catch (_error) { /* Save owns invalid source. */ }
    }
  });
  return { images, direct };
}

/** Mounted Files survive text edits/Undo; only final references select Save inputs. */
export function createPendingSourceMedia() {
  const files = new Map();
  let cachedSource = null;
  let cachedSelection = null;
  return {
    get(mediaPath) { return files.get(mediaPath); },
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
      const { images, direct } = sourceMediaPaths(source);
      const candidates = new Set(files.values());
      cachedSelection = Array.from(candidates, (entry) => ({
        file: entry.file,
        media_kind: entry.mediaKind,
        preserve_resolution: entry.preserveResolution,
        replace: entry.replace,
        mediaPath: entry.mediaPath,
        imageUse: images.has(entry.mediaPath) ? (direct.has(entry.mediaPath) ? "both" : "token") : "direct"
      })).filter((entry) => images.has(entry.mediaPath) || direct.has(entry.mediaPath));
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
