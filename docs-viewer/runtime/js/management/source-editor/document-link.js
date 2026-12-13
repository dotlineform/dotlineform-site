import { serializeDocumentToken } from "./source-token-parser.js";

/** Keep All (null), ordinary (empty string), and exact child filters distinct. */
export function filterDocumentLinkTargets(documents, query, collection = null) {
  var search = String(query || "").trim().toLowerCase();
  return documents.filter(function (record) {
    return (collection === null || record.target.collection === collection)
      && (!search || record.title.toLowerCase().includes(search) || record.target.doc_id.includes(search));
  }).sort(function (left, right) {
    return left.title.localeCompare(right.title) || left.target.collection.localeCompare(right.target.collection)
      || left.target.doc_id.localeCompare(right.target.doc_id);
  });
}

/** Insert the document title as literal inline text and preserve the supplied ordinary href. */
export function documentLinkMarkdown(record) {
  var title = record.title.replace(/\s+/g, " ").trim()
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/([\\[\]`*_])/g, "\\$1");
  return "[" + title + "](<" + record.href + ">)";
}

/** Both the reference editor and Concept grid place new related tokens after selected prose. */
export function documentTokenSource(record, display, { token, capture }) {
  const prefix = display === "related" && !token ? capture.text : "";
  return prefix + serializeDocumentToken(record, display);
}
