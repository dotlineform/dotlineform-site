import { IMAGE_PLACEMENTS, validImageSize } from "./image-placement.js";

const workId = /^[0-9]{5}$/;
const galleryId = /^(?:[0-9]{3}|[1-9][0-9]{3,})$/;

/** A single Doc image may open an absolute web address without credentials. */
function validImageUrl(value) {
  if (!/^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(value) || /[\s\\\p{Cc}]/u.test(value)) return false;
  const url = URL.parse(value);
  return url !== null && url.port !== "0";
}

function validDestination(opens, pictured) {
  if (typeof opens !== "string") return false;
  if (opens.startsWith("url:")) return !pictured && validImageUrl(opens.slice(4));
  const parts = opens.split(":");
  if (parts.length === 1) return (pictured ? ["work", "entry"] : ["detail", "none"]).includes(opens);
  const kind = parts[0], id = parts.at(-1);
  if (kind === "doc") {
    return (parts.length === 2 || (parts.length === 3 && parts[1] !== "catalogue" && /^[a-z0-9][a-z0-9_-]*$/.test(parts[1])))
      && /^d-\d{8}-\d{6}-[0-9a-f]{6}$/.test(id);
  }
  if (parts.length !== 2) return false;
  if (kind === "gallery") return !pictured && galleryId.test(id);
  return (kind === "work" || (kind === "entry" && !pictured)) && id !== pictured && workId.test(id);
}

function encodeImageValue(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, character => "%" + character.charCodeAt(0).toString(16).toUpperCase());
}

var TEXT_SPACE = /[\t\n\v\f\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+/g;

function imageText(value, multiline) {
  function line(text) {
    return Array.from(text).map(function (character) {
      var code = character.charCodeAt(0);
      return code >= 28 && code <= 31 ? " " : character;
    }).join("").replace(TEXT_SPACE, " ").replace(/^ +| +$/g, "");
  }
  return multiline
    ? value.replace(/\r\n?/g, "\n").split("\n").map(line).join("\n").replace(/^[ \n]+|[ \n]+$/g, "")
    : line(value);
}

function encodePath(value) {
  return value.split("/").map(encodeImageValue).join("/");
}

function validPath(value) {
  return /^docs\/(?:collections\/[a-z0-9][a-z0-9-]*\/)?(?:img|svg)\/.+$/.test(value)
    && !Array.from(value).some(function (character) {
      var code = character.charCodeAt(0);
      return code < 32 || code === 127 || character === "\\";
    })
    && value.split("/").every(function (part) { return part && part !== "." && part !== ".."; });
}

/** Both image identities use the same ordered fields and destination grammar. */
export function serializeImageToken({
  targetId = "", mediaPath, alt = "", useWorkTitleCaption, title = "", caption = "", summary = "",
  placement, fillWidth, imageSize = "", opens, galleryLabel = ""
}) {
  if (!IMAGE_PLACEMENTS.has(placement) || typeof fillWidth !== "boolean"
      || !validImageSize(imageSize, placement, fillWidth) || !validDestination(opens, targetId)) return "";
  const fields = [];
  let identity;
  try {
    if (targetId) {
      if (!workId.test(targetId) || typeof useWorkTitleCaption !== "boolean") return "";
      identity = "catalogue:image:work:" + targetId;
      fields.push(["use_work_title_caption", String(useWorkTitleCaption)]);
    } else {
      if (!mediaPath || !validPath(mediaPath) || !imageText(alt)) return "";
      identity = "image:" + encodePath(mediaPath);
      fields.push(["alt", imageText(alt)]);
    }
    title = imageText(title);
    caption = imageText(caption);
    summary = imageText(summary, true);
    galleryLabel = imageText(galleryLabel);
    if (Boolean(galleryLabel) !== opens.startsWith("gallery:") || (useWorkTitleCaption && caption)) return "";
    if (title) fields.push(["title", title]);
    if (caption) fields.push(["caption", caption]);
    if (summary) fields.push(["summary", summary]);
    fields.push(["placement", placement], ["fill_width", String(fillWidth)]);
    if (imageSize) fields.push(["image_size", imageSize]);
    fields.push(["opens", opens]);
    if (galleryLabel) fields.push(["gallery_label", galleryLabel]);
    return "[[" + identity + "|" + fields.map(([key, value]) => key + "=" + encodeImageValue(value)).join("&") + "]]";
  } catch (error) {
    if (error instanceof URIError) return "";
    throw error;
  }
}

/** Re-encoding enforces required fields, ordering and canonical UTF-8 escapes. */
export function parseImageToken(raw, { start = 0 } = {}) {
  const match = /^\[\[(image|catalogue:image:work):([^|]+)\|([^\r\n]+)\]\]$/.exec(raw);
  if (!match) return null;
  const work = match[1] !== "image";
  const fields = Object.create(null);
  let picture;
  try {
    picture = work ? { family: "catalogue", targetType: "work", targetId: match[2] }
      : { family: "image", mediaPath: decodeURIComponent(match[2]) };
    for (const pair of match[3].split("&")) {
      const split = pair.indexOf("=");
      fields[pair.slice(0, split)] = decodeURIComponent(pair.slice(split + 1));
    }
  } catch { return null; }
  const token = {
    ...picture, raw, start, end: start + raw.length, presentation: "image", visible: true,
    alt: fields.alt || "", useWorkTitleCaption: work && fields.use_work_title_caption === "true",
    title: fields.title || "", caption: fields.caption || "", summary: fields.summary || "",
    placement: fields.placement, fillWidth: fields.fill_width === "true", imageSize: fields.image_size || "",
    opens: fields.opens, galleryLabel: fields.gallery_label || ""
  };
  return serializeImageToken(token) === raw ? token : null;
}
