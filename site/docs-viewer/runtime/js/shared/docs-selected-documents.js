/**
 * Select reader thumbnail metadata from a complete committed document summary.
 * Stored artwork belongs to authored collections; Catalogue uses the document ID.
 * @param {Object} record Committed source metadata.
 * @param {string} collection Exact collection identity, or empty for ordinary docs.
 * @returns {Object} Optional has_thumbnail for authored collections.
 */
function selectedDocumentThumbnailMetadata(record, collection) {
  if (collection && collection !== "catalogue" && record.has_thumbnail === true) {
    return { has_thumbnail: true };
  }
  return {};
}

/**
 * @typedef {{doc_id: string, title: string, last_updated: string, collection?: string, has_thumbnail?: boolean}} SelectedDocumentRow
 * @typedef {SelectedDocumentRow & {key: string, href: string, collectionTitle: string, sortTitle: string, collectionIconUrl: string, thumbnailWorkId: string, thumbnailSrc: string}} PreparedSelectedDocumentRow
 * @typedef {{rows: PreparedSelectedDocumentRow[], byKey: Map<string, PreparedSelectedDocumentRow>}} SelectedDocumentsData
 */

const sorter = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

// Keep grouped numbers such as 10,000 together for numeric comparison only.
function titleForSort(title) {
  return title.replace(/\b\d{1,3}(?:,\d{3})+\b/g, number => number.replaceAll(",", ""));
}

/** Sort the prepared view in place. Only the primary column changes direction.
 * @param {PreparedSelectedDocumentRow[]} rows
 * @param {"collection"|"title"} key
 * @param {"asc"|"desc"} direction
 */
export function sortSelectedDocumentRows(rows, key, direction) {
  const [primary, secondary] = key === "collection" ? ["collectionTitle", "sortTitle"] : ["sortTitle", "collectionTitle"];
  const sign = direction === "desc" ? -1 : 1;
  rows.sort((a, b) => sign * sorter.compare(a[primary], b[primary])
    || sorter.compare(a[secondary], b[secondary]) || a.key.localeCompare(b.key));
}

function selectedKey(collection, docId) {
  return (collection || "") + "/" + docId;
}

function thumbnailWorkId(row) {
  if (row.has_thumbnail === true) return "";
  return row.collection === "catalogue" ? row.doc_id : "";
}

/** Prepare completed rows once; exact route ownership remains with the reader.
 * @param {SelectedDocumentRow[]} rows Saved selection rows, without another schema audit.
 * @param {function(string, {collection: string}): string} viewerUrlForDocument Active reader's route owner.
 * @param {Map<string, {title: string, iconUrl: string}>} collectionsById Configured collection names and artwork.
 * @returns {SelectedDocumentsData} View-owned rows with indexed identities.
 */
export function prepareSelectedDocuments(rows, viewerUrlForDocument, collectionsById) {
  const prepared = rows.map(row => {
    const collection = row.collection ? collectionsById.get(row.collection) : { title: "Index", iconUrl: "" };
    return {
      ...row, key: selectedKey(row.collection, row.doc_id), sortTitle: titleForSort(row.title),
      href: viewerUrlForDocument(row.doc_id, { collection: row.collection || "" }),
      collectionTitle: collection.title, collectionIconUrl: collection.iconUrl,
      thumbnailWorkId: thumbnailWorkId(row), thumbnailSrc: ""
    };
  });
  return { rows: prepared, byKey: new Map(prepared.map((row) => [row.key, row])) };
}

/** Apply one committed effect. Only title changes affect the sort keys.
 * Authored thumbnail assignments still reload on a committed update. Deletion
 * preserves the remaining order. Membership additions remain with normal reload.
 * @param {SelectedDocumentsData} data Prepared retained-view state, mutated in place.
 * @param {object} change Collection provider's complete committed document change.
 * @returns {{row: PreparedSelectedDocumentRow, deleted: boolean, thumbnailChanged: boolean}|null} A relevant effect, or no work.
 */
export function applySelectedDocumentChange(data, change) {
  const row = data.byKey.get(selectedKey(change.target.collection, change.target.doc_id));
  if (!row) return null;
  if (change.deleted) {
    data.byKey.delete(row.key);
    data.rows = data.rows.filter((candidate) => candidate !== row);
    return { row, deleted: true, thumbnailChanged: false };
  }
  const metadata = selectedDocumentThumbnailMetadata(change.record, change.target.collection || "");
  const titleChanged = row.title !== change.record.title;
  const thumbnailChanged = metadata.has_thumbnail === true
    || row.has_thumbnail !== metadata.has_thumbnail;
  if (!titleChanged && !thumbnailChanged) return null;
  if (titleChanged) {
    row.title = change.record.title;
    row.sortTitle = titleForSort(row.title);
  }
  delete row.has_thumbnail;
  Object.assign(row, metadata);
  row.thumbnailWorkId = thumbnailWorkId(row);
  return { row, deleted: false, thumbnailChanged };
}
