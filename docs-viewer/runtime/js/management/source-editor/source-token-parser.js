import { IMAGE_PLACEMENTS, validImageLeftSize } from "./image-placement.js";

var IMAGE_FIELDS = new Set(["use_work_title_caption", "summary", "placement", "fill_width", "left_size", "gallery_label", "open_entry"]);
var CATALOGUE_TARGET_ID_PATTERNS = { work: /^[0-9]{5}$/, gallery: /^(?:[0-9]{3}|[1-9][0-9]{3,})$/ };
const RELATED_ENTRY_MODIFIER = "related=entry";

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function summaryText(value) {
  return String(value == null ? "" : value)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map(function (line) { return line.trim().replace(/\s+/g, " "); })
    .join("\n")
    .trim();
}

export function encodeImageValue(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, function (character) {
    return "%" + character.charCodeAt(0).toString(16).toUpperCase();
  });
}

export function decodeImageValue(value) {
  try {
    var decoded = decodeURIComponent(value);
    return encodeImageValue(decoded) === value ? decoded : null;
  } catch (_error) {
    return null;
  }
}

function escapedTitle(value) {
  return value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\]/g, "\\]");
}

/** The source label is a single-line snapshot. The picker supplies the exact destination. */
export function serializeDocumentToken({ target, title }, presentation) {
  const owner = target.collection ? target.collection + ":" : "";
  const label = title.replace(/[\r\n]+/g, " ").trim();
  return `[[doc:${presentation}:${owner}${target.doc_id}${label ? "|" + escapedTitle(label) : ""}]]`;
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
  const match = /^\[\[doc:(related|tile|tile-text|text):(?:([a-z0-9][a-z0-9_-]*):)?([^:\s|\]]+)(?:\|([^\r\n]*))?\]\]$/.exec(raw);
  if (!match) return null;
  const [, presentation, collection = "", id, label] = match;
  if (presentation !== "related" && collection !== "concepts") return null;
  const idPattern = collection === "catalogue" ? CATALOGUE_TARGET_ID_PATTERNS.work : /^d-\d{8}-\d{6}-[0-9a-f]{6}$/;
  const title = label === undefined ? "" : unescapeTitle(label);
  if (!idPattern.test(id) || title === null) return null;
  return { raw, start, end: start + raw.length, family: "doc", presentation, title, target: { collection, doc_id: id } };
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
  var modifier = options.visible === false ? ":visible=false" : "";
  if (options.relatedEntry) {
    if (targetType !== "work" || gallery) return "";
    modifier = ":" + RELATED_ENTRY_MODIFIER;
  }
  return "[[catalogue:media:" + targetType + ":" + targetId + (gallery ? ":gallery:" + gallery : "")
    + modifier + "|" + escapedTitle(title) + "]]";
}

/** Serialize a Work image's presentation and optional Catalogue entry destination. */
export function serializeCatalogueImageToken(options = {}) {
  var targetType = cleanString(options.targetType);
  var targetId = cleanString(options.targetId);
  if (targetType !== "work" || !isCatalogueTargetId(targetType, targetId)) return "";
  if (
    typeof options.useWorkTitleCaption !== "boolean"
    || typeof options.fillWidth !== "boolean"
    || (options.summary !== undefined && typeof options.summary !== "string")
  ) return "";
  var summary = summaryText(options.summary);
  var placement = cleanString(options.placement).toLowerCase();
  if (!IMAGE_PLACEMENTS.has(placement)) return "";
  var leftSize = options.leftSize === undefined ? "" : options.leftSize;
  if (!validImageLeftSize(leftSize, placement, options.fillWidth)) return "";
  var fields = [
    ["use_work_title_caption", options.useWorkTitleCaption ? "true" : "false"]
  ];
  if (summary) fields.push(["summary", summary]);
  fields.push(["placement", placement], ["fill_width", options.fillWidth ? "true" : "false"]);
  if (leftSize) fields.push(["left_size", leftSize]);
  var gallery = options.galleryId;
  if (options.openEntry === true) {
    if (gallery) return "";
    fields.push(["open_entry", "true"]);
  }
  if (gallery) {
    if (!isCatalogueTargetId("gallery", gallery) || !options.galleryLabel?.trim() || /[\r\n]/.test(options.galleryLabel)) return "";
    fields.push(["gallery_label", options.galleryLabel]);
  }
  var query = fields.map(function (field) {
    return field[0] + "=" + encodeImageValue(field[1]);
  }).join("&");
  return "[[catalogue:image:work:" + targetId + (gallery ? ":gallery:" + gallery : "") + "|" + query + "]]";
}

function parseCatalogueImageFields(rawQuery, options) {
  if (!rawQuery) return null;
  var fields = {};
  var pairs = rawQuery.split("&");
  for (var index = 0; index < pairs.length; index += 1) {
    var separator = pairs[index].indexOf("=");
    if (separator < 1) return null;
    var key = pairs[index].slice(0, separator);
    var encodedValue = pairs[index].slice(separator + 1);
    if (!IMAGE_FIELDS.has(key) || Object.prototype.hasOwnProperty.call(fields, key) || !encodedValue) {
      return null;
    }
    var value = decodeImageValue(encodedValue);
    if (value === null) return null;
    fields[key] = value;
  }
  if (["use_work_title_caption", "placement", "fill_width"].some(function (key) {
    return !Object.prototype.hasOwnProperty.call(fields, key);
  })) return null;
  if (["use_work_title_caption", "fill_width"].some(function (key) {
    return fields[key] !== "true" && fields[key] !== "false";
  })) return null;
  var openEntry = fields.open_entry === "true";
  var serialized = serializeCatalogueImageToken({
    targetType: options.targetType,
    targetId: options.targetId,
    galleryId: options.galleryId,
    galleryLabel: fields.gallery_label,
    openEntry: openEntry,
    useWorkTitleCaption: fields.use_work_title_caption === "true",
    summary: fields.summary || "",
    placement: fields.placement,
    fillWidth: fields.fill_width === "true",
    leftSize: fields.left_size
  });
  if (!serialized || serialized.slice(serialized.indexOf("|") + 1, -2) !== rawQuery) return null;
  return {
    galleryLabel: fields.gallery_label || "",
    openEntry: openEntry,
    useWorkTitleCaption: fields.use_work_title_caption === "true",
    summary: summaryText(fields.summary),
    placement: cleanString(fields.placement),
    fillWidth: fields.fill_width === "true",
    leftSize: fields.left_size || ""
  };
}

export function parseCatalogueToken(raw, options = {}) {
  var source = String(raw || "");
  if (!source.startsWith("[[") || !source.endsWith("]]") || /[\r\n]/.test(source)) return null;
  var body = source.slice(2, -2);
  var separator = body.indexOf("|");
  if (separator < 0) return null;
  var identity = body.slice(0, separator).split(":");
  var relatedEntry = identity[1] === "media" && identity[2] === "work"
    && identity.length === 5 && identity[4] === RELATED_ENTRY_MODIFIER;
  var visible = !relatedEntry && identity.at(-1) !== "visible=false";
  if (identity[1] === "media" && (!visible || (identity[2] === "gallery" && identity.at(-1) === "visible=true"))) identity.pop();
  var paired = identity.length === 6 && identity[2] === "work" && identity[4] === "gallery" && isCatalogueTargetId("gallery", identity[5]);
  if (identity.length !== 4 && !paired) return null;
  var galleryId = paired ? identity[5] : "";
  var imagePresentation = identity[1] === "image" && identity[2] === "work";
  var mediaPresentation = identity[1] === "media";
  if (identity[0] !== "catalogue" || (!imagePresentation && !mediaPresentation)) return null;
  var targetType = identity[2];
  var targetId = identity[3];
  if (!isCatalogueTargetId(targetType, targetId)) return null;
  var rawFields = body.slice(separator + 1);
  var imageFields = imagePresentation
    ? parseCatalogueImageFields(rawFields, {
        targetType: targetType,
        targetId: targetId, galleryId: galleryId
      })
    : null;
  var title = imagePresentation
    ? ""
    : unescapeTitle(rawFields);
  if (imagePresentation ? !imageFields : !title) return null;
  var start = Number.isInteger(options.start) ? options.start : 0;
  return {
    raw: source,
    family: "catalogue",
    targetType: targetType,
    targetId: targetId,
    title: title,
    start: start,
    end: start + source.length,
    presentation: imagePresentation ? "image" : "media",
    visible: visible,
    relatedEntry: relatedEntry,
    galleryId: galleryId,
    galleryLabel: imageFields ? imageFields.galleryLabel : "",
    openEntry: imageFields?.openEntry === true,
    useWorkTitleCaption: imageFields ? imageFields.useWorkTitleCaption : null,
    summary: imageFields ? imageFields.summary : "",
    placement: imageFields ? imageFields.placement : "",
    fillWidth: imageFields ? imageFields.fillWidth : null,
    leftSize: imageFields ? imageFields.leftSize : ""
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

/** Authored token fields are plain text; their punctuation cannot open Markdown literal contexts. */
function tokenContextSource(markdown) {
  var source = String(markdown || "");
  var parts = [];
  var start = 0;
  const openingPattern = /\[\[(?:catalogue|doc):/g;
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

export function sourceTokenTextRanges(markdown) {
  var contextSource = tokenContextSource(markdown);
  var ranges = [];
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
    } else if (!inFence && (inLiteral || !/^(?: {4}|\t)/.test(line))) {
      var result = outsideLiteralRanges(contextSource, offset, offset + line.length, inLiteral);
      ranges = ranges.concat(result.ranges);
      inLiteral = result.inLiteral;
    }
    offset += line.length;
  });
  return ranges;
}

/** Scan tokens of the supplied grammar through the shared inactive-source boundaries. */
export function parseSourceTokens(markdown, parseToken) {
  var source = String(markdown || "");
  if (source.indexOf("[[") < 0) return [];
  var tokens = [];
  sourceTokenTextRanges(source).forEach(function (range) {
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
