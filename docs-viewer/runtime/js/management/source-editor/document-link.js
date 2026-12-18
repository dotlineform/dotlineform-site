import { serializeDocumentToken } from "./source-token-parser.js";

/** A visible Concept can assign its passage, the document or neither. */
export function conceptAssociationChoices(selected) {
  return '<div class="docsViewerReference__choices" role="radiogroup" aria-label="Association">' +
    ["Automatic", "Document", "None"].map(label => {
      const value = label.toLowerCase();
      return `<label><input type="radio" name="association" class="docsViewer__checkboxInput"
        value="${value}"${value === selected ? " checked" : ""}>${label}</label>`;
    }).join("") + "</div>";
}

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

/** Both the reference editor and Concept grid place new related tokens after selected prose. */
export function documentTokenSource(record, display, { token, capture }) {
  const prefix = display === "related" && !token ? capture.text : "";
  return prefix + serializeDocumentToken(record, display);
}
