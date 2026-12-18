var CATALOGUE_TARGET_ID_PATTERNS = { work: /^[0-9]{5}$/, gallery: /^(?:[0-9]{3}|[1-9][0-9]{3,})$/ };
const relatedModifiers = { work: "related=entry", gallery: "related=media" };

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function escapedTitle(value) {
  return value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\]/g, "\\]");
}

function inlineModifiers({ smallText, showIcon }) {
  return (smallText ? ":small" : "") + (showIcon ? ":icon" : "");
}

export function supportsSmallDocumentText(presentation) {
  return presentation === "inline" || presentation === "tile-text" || presentation === "text";
}

/** Both inline families put presentation after the complete destination, before the literal label. */
function takeInlineModifiers(parts, allowIcon) {
  const showIcon = allowIcon && parts.at(-1) === "icon";
  if (showIcon) parts.pop();
  const smallText = parts.at(-1) === "small";
  if (smallText) parts.pop();
  return { smallText, showIcon };
}

/** Inline links keep authored words. Other document labels are title snapshots. */
export function serializeDocumentToken({ target, title, smallText, showIcon, association }, presentation) {
  const owner = target.collection ? target.collection + ":" : "";
  const label = title.replace(/[\r\n]+/g, " ").trim();
  if (presentation === "inline" && !label) return "";
  const override = target.collection === "concepts" && presentation !== "related"
    && (association === "document" || association === "none") ? ":association=" + association : "";
  const modifiers = inlineModifiers({
    smallText: supportsSmallDocumentText(presentation) && smallText,
    showIcon: presentation === "inline" && showIcon
  });
  return `[[doc:${presentation}:${owner}${target.doc_id}${override}${modifiers}${label ? "|" + escapedTitle(label) : ""}]]`;
}

function unescapeTitle(value) {
  var output = "";
  var index = 0;
  while (index < value.length) {
    if (value[index] !== "\\") {
      output += value[index];
      index += 1;
      continue;
    }
    var escaped = value[index + 1];
    if (escaped !== "\\" && escaped !== "|" && escaped !== "]") return null;
    output += escaped;
    index += 2;
  }
  return cleanString(output) || null;
}

function isCatalogueTargetId(targetType, targetId) {
  return Object.hasOwn(CATALOGUE_TARGET_ID_PATTERNS, targetType)
    && CATALOGUE_TARGET_ID_PATTERNS[targetType].test(targetId);
}

export function parseDocumentToken(raw, { start = 0 } = {}) {
  const match = /^\[\[doc:(inline|related|tile|tile-text|text):([^|\r\n]+)(?:\|([^\r\n]*))?\]\]$/.exec(raw);
  if (!match) return null;
  const [, presentation, identity, label] = match;
  const parts = identity.split(":");
  const appearance = supportsSmallDocumentText(presentation) ? takeInlineModifiers(parts, presentation === "inline") : {};
  let association = "automatic";
  if (parts[0] === "concepts" && presentation !== "related" && parts.length === 3
      && ["association=none", "association=document"].includes(parts[2])) {
    association = parts.pop().slice("association=".length);
  }
  if (parts.length !== 1 && (parts.length !== 2 || !/^[a-z0-9][a-z0-9_-]*$/.test(parts[0]))) return null;
  const collection = parts.length === 2 ? parts[0] : "";
  const id = parts.at(-1);
  if (presentation !== "related" && presentation !== "inline" && collection !== "concepts") return null;
  const idPattern = collection === "catalogue" ? CATALOGUE_TARGET_ID_PATTERNS.work : /^d-\d{8}-\d{6}-[0-9a-f]{6}$/;
  const title = label === undefined ? "" : unescapeTitle(label);
  if (!idPattern.test(id) || title === null || (presentation === "inline" && !title)) return null;
  return { raw, start, end: start + raw.length, family: "doc", presentation, title, association, target: { collection, doc_id: id }, ...appearance };
}

function sourceTokenClosingIndex(text, start) {
  var index = start;
  while (index < text.length - 1) {
    if (text[index] === "\\") {
      index += 2;
      continue;
    }
    if (text.slice(index, index + 2) === "]]") return index;
    index += 1;
  }
  return -1;
}

export function serializeCatalogueMediaToken(options = {}) {
  var targetType = cleanString(options.targetType);
  var targetId = cleanString(options.targetId);
  var title = cleanString(options.title);
  if (!title || /[\r\n]/.test(title)) return "";
  if (!isCatalogueTargetId(targetType, targetId)) return "";
  var gallery = options.galleryId;
  if (gallery && (targetType !== "work" || !isCatalogueTargetId("gallery", gallery))) return "";
  if (options.related && gallery) return "";
  const modifier = options.related ? ":" + relatedModifiers[targetType] : inlineModifiers(options);
  return "[[catalogue:media:" + targetType + ":" + targetId + (gallery ? ":gallery:" + gallery : "")
    + modifier + "|" + escapedTitle(title) + "]]";
}

export function parseCatalogueToken(raw, options = {}) {
  var source = String(raw || "");
  if (!source.startsWith("[[") || !source.endsWith("]]") || /[\r\n]/.test(source)) return null;
  var body = source.slice(2, -2);
  var separator = body.indexOf("|");
  if (separator < 0) return null;
  var identity = body.slice(0, separator).split(":");
  const appearance = takeInlineModifiers(identity, true);
  const related = identity.length === 5 && identity[4] === relatedModifiers[identity[2]];
  if (related && (appearance.smallText || appearance.showIcon)) return null;
  if (related) identity.pop();
  var paired = identity.length === 6 && identity[2] === "work" && identity[4] === "gallery" && isCatalogueTargetId("gallery", identity[5]);
  if (identity.length !== 4 && !paired) return null;
  var galleryId = paired ? identity[5] : "";
  if (identity[0] !== "catalogue" || identity[1] !== "media") return null;
  var targetType = identity[2];
  var targetId = identity[3];
  if (!isCatalogueTargetId(targetType, targetId)) return null;
  var title = unescapeTitle(body.slice(separator + 1));
  if (!title) return null;
  var start = Number.isInteger(options.start) ? options.start : 0;
  return {
    raw: source,
    family: "catalogue",
    targetType: targetType,
    targetId: targetId,
    title: title,
    start: start,
    end: start + source.length,
    presentation: "media",
    ...appearance,
    related,
    galleryId: galleryId
  };
}

function outsideInlineCodeRanges(text, start, end) {
  var ranges = [];
  var index = start;
  while (index < end) {
    var match = /`+/.exec(text.slice(index, end));
    if (!match) {
      ranges.push([index, end]);
      break;
    }
    var tickStart = index + match.index;
    var tickEnd = tickStart + match[0].length;
    if (tickStart > index) ranges.push([index, tickStart]);
    var close = text.indexOf(match[0], tickEnd);
    if (close < 0 || close >= end) break;
    index = close + match[0].length;
  }
  return ranges;
}

function outsideLiteralRanges(text, start, end, inLiteral) {
  var ranges = [];
  var index = start;
  var literal = inLiteral;
  while (index < end) {
    if (literal) {
      var close = (literal === "comment" ? /-->/ : /<\/pre\s*>/i).exec(text.slice(index, end));
      if (!close) return { ranges: ranges, inLiteral: literal };
      index += close.index + close[0].length;
      literal = "";
      continue;
    }
    var codeRanges = outsideInlineCodeRanges(text, index, end);
    var opening = null;
    for (var range of codeRanges) {
      var marker = /<!--|<pre\b/i.exec(text.slice(range[0], range[1]));
      if (marker) {
        opening = { index: range[0] + marker.index, kind: marker[0] === "<!--" ? "comment" : "pre" };
        if (opening.index > range[0]) ranges.push([range[0], opening.index]);
        break;
      }
      ranges.push(range);
    }
    if (!opening) return { ranges: ranges, inLiteral: "" };
    index = opening.index + 4;
    literal = opening.kind;
  }
  return { ranges: ranges, inLiteral: literal };
}

function tokenOpeningIsEscaped(source, opening) {
  var escapes = /\\+$/.exec(source.slice(0, opening));
  return Boolean(escapes && escapes[0].length % 2);
}

/** Mask literal link labels before scanning for Markdown. Image fields are already percent encoded. */
function tokenContextSource(markdown) {
  var source = String(markdown || "");
  var parts = [];
  var start = 0;
  const openingPattern = /\[\[(?:catalogue:media|doc):/g;
  let match;
  while ((match = openingPattern.exec(source))) {
    var opening = match.index;
    var closing = sourceTokenClosingIndex(source, opening + 2);
    if (closing < 0) break;
    var end = closing + 2;
    const raw = source.slice(opening, end);
    if (!tokenOpeningIsEscaped(source, opening) && (parseDocumentToken(raw) || parseCatalogueToken(raw))) {
      parts.push(source.slice(start, opening), "x".repeat(end - opening));
      start = end;
    }
    openingPattern.lastIndex = end;
  }
  return parts.join("") + source.slice(start);
}

/** Panel labels are literal. Share the fence and comment walk with panel selection. */
export function scanSourceBlocks(markdown) {
  var contextSource = tokenContextSource(markdown);
  const ranges = [];
  const markers = [];
  var lines = contextSource.match(/[^\n]*\n|[^\n]+$/g) || [];
  var offset = 0;
  var inFence = false;
  var fenceCharacter = "";
  var inLiteral = "";
  var fenceLength = 0;
  lines.forEach(function (line) {
    var fence = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence && !inLiteral) {
      if (inFence && fence[1][0] === fenceCharacter && fence[1].length >= fenceLength
        && /^[ \t\r\n]*$/.test(line.slice(fence[0].length))) {
        inFence = false;
        fenceCharacter = "";
      } else if (!inFence) {
        inFence = true;
        fenceCharacter = fence[1][0];
        fenceLength = fence[1].length;
      }
    } else if (!inFence && !inLiteral && /^ {0,3}:::(?:panel(?:[ \t].*)?)?[ \t]*\n?$/.test(line)) {
      const end = offset + line.length - (line.endsWith("\n") ? 1 : 0);
      markers.push({ start: offset, end, line: markdown.slice(offset, end).trim() });
    } else if (!inFence && (inLiteral || !/^(?: {4}|\t)/.test(line))) {
      var result = outsideLiteralRanges(contextSource, offset, offset + line.length, inLiteral);
      ranges.push(...result.ranges);
      inLiteral = result.inLiteral;
    }
    offset += line.length;
  });
  return { ranges, markers };
}

/** Scan tokens of the supplied grammar through the shared inactive-source boundaries. */
export function parseSourceTokens(markdown, parseToken, ranges) {
  var source = String(markdown || "");
  if (source.indexOf("[[") < 0) return [];
  var tokens = [];
  (ranges ?? scanSourceBlocks(source).ranges).forEach(function (range) {
    var index = range[0];
    while (index < range[1]) {
      var opening = source.indexOf("[[", index);
      if (opening < 0 || opening >= range[1]) break;
      if (tokenOpeningIsEscaped(source, opening)) { index = opening + 2; continue; }
      var closing = sourceTokenClosingIndex(source, opening + 2);
      if (closing < 0 || closing + 2 > range[1]) break;
      var token = parseToken(source.slice(opening, closing + 2), { start: opening });
      if (token) tokens.push(token);
      index = closing + 2;
    }
  });
  return tokens;
}

/** Activate an exact occurrence selection or a caret strictly inside one supported token. */
export function sourceTokenAtSelection(tokens, selection) {
  var start = Number(selection && selection.start);
  var end = Number(selection && selection.end);
  var active = (Array.isArray(tokens) ? tokens : []).filter(function (token) {
    if (start === end) return token.start < start && start < token.end;
    return token.start === start && token.end === end;
  });
  return active.length === 1 ? active[0] : null;
}
