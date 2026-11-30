/** Locate the Markdown body without interpreting front-matter fields. Unclosed headers stay literal. */
export function sourceBodyStart(source) {
  var text = String(source || "");
  var opening = /^---[ \t]*\r?\n/.exec(text);
  if (!opening) return 0;
  var closing = /^---[ \t]*(?:\r?\n|$)/m.exec(text.slice(opening[0].length));
  return closing ? opening[0].length + closing.index + closing[0].length : text.length;
}

/** Read top-level field positions, skipping the contents of Summary and Book source blocks. */
export function sourceHeaderPairs(lines) {
  var fields = [];
  var blockIndent = null;
  lines.forEach(function (line, index) {
    var trimmed = line.trim();
    var indent = line.length - line.trimStart().length;
    if (blockIndent !== null) {
      if (!trimmed || indent > blockIndent) return;
      blockIndent = null;
    }
    if (!trimmed || trimmed.startsWith("#")) return;
    var pair = /^([^:]+):([\s\S]*)$/.exec(trimmed);
    if (!pair) return;
    var key = pair[1].trim();
    var raw = pair[2].trim();
    if ((key === "summary" && /^[|>]/.test(raw))
      || (!raw && (key === "copied_from_library" || key === "library_sources"))) blockIndent = indent;
    fields.push({ key: key, raw: raw, index: index });
  });
  return fields;
}

export function sourceFieldText(field) {
  const raw = field?.raw || "";
  if (raw.startsWith('"')) return JSON.parse(raw);
  if (raw.startsWith("'") && raw.endsWith("'")) return raw.slice(1, -1).replace(/\\'/g, "'");
  return raw;
}

/** Give Title authoring feedback locally; the service owns complete header syntax. */
export function sourceTitleError(source, collection) {
  var match = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(String(source || ""));
  if (!match) return "";
  var allowsEmptyTitle = collection === "concepts";
  var requiredMessage = allowsEmptyTitle ? "Enter a Title field in front matter." : "Enter a nonblank Title in front matter.";
  var titles = sourceHeaderPairs(match[1].split(/\r?\n/))
    .filter(function (field) { return field.key === "title"; })
    .map(function (field) { return field.raw; });
  if (!titles.length) return requiredMessage;
  if (titles.length !== 1) return "";
  var title = titles[0];
  if (title.startsWith('"')) {
    try { title = JSON.parse(title); } catch (_error) { return ""; }
  } else if (title.startsWith("'")) {
    if (title.length < 2 || !title.endsWith("'")) return "";
    title = title.slice(1, -1).replace(/\\'/g, "'");
  } else if (/^(?:true|false|-?\d+)$/i.test(title)) {
    return "Title must be text; quote numeric or boolean titles.";
  }
  if (typeof title !== "string") return "Title must be text.";
  return allowsEmptyTitle || title.trim() ? "" : requiredMessage;
}
