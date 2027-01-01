export function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Safely format a document label from the plain-text title and optional subtitle. */
export function renderDocumentLabel(title, subtitle, subtitleStyle) {
  const main = escapeHtml(title);
  if (!subtitle || subtitleStyle === "no-subtitle") return main;
  const detail = escapeHtml(subtitle);
  return main + (subtitleStyle === "inline-italic" ? ` <em>${detail}</em>` : ` — ${detail}`);
}

/**
 * @typedef {Object} DocsViewerResultRow
 * @property {{kind: string, id: string}} [mediaTarget] Work or Gallery to open in Media View.
 * @property {string} [docId] Exact document ID within the ordinary or named collection.
 * @property {string} [collection] Empty for an ordinary document.
 * @property {string} title Link label; titles are not identity.
 * @property {string} [subtitle] Optional subtitle supplied by the result source.
 * @property {string} [subtitleStyle] Optional document-level list treatment.
 * @property {string} [href] Reader-owned route, including exact collection identity.
 * @property {string} iconUrl Configured collection artwork, or empty for a Gallery or ordinary document.
 */

/**
 * Compact icon/title row for a document link or Media View button.
 * @param {DocsViewerResultRow} options Row presentation from already loaded inputs.
 */
export function renderResultEntry(options) {
  var title = '<span>' + renderDocumentLabel(options.title, options.subtitle, options.subtitleStyle) + '</span>';
  var media = options.mediaTarget;
  var gallery = media?.kind === "catalogue-gallery";
  var icon = options.iconUrl
    ? '<span class="docsViewer__listIcon" aria-hidden="true" style="mask-image:url(&quot;' + escapeHtml(options.iconUrl) + '&quot;)"></span>'
    : '<span class="docsViewer__listIcon docsViewer__icon--' + (gallery ? 'images' : 'dlf-doc') + '" aria-hidden="true"></span>';
  if (media) {
    return '<li class="docsViewer__resultItem"><button type="button" class="docsViewer__resultTitle" data-result-media-id="'
      + escapeHtml(media.id) + '" data-result-media-kind="' + escapeHtml(media.kind) + '" aria-label="'
      + escapeHtml(options.title) + (gallery ? ' (Gallery)' : ' (Work)') + '">' + icon + title + '</button></li>';
  }
  return (
    '<li class="docsViewer__resultItem">' +
      '<a class="docsViewer__resultTitle" data-result-doc-id="' + escapeHtml(options.docId) +
      '" data-result-collection="' + escapeHtml(options.collection) + '" href="' + escapeHtml(options.href) + '">' +
      icon + title + '</a>' +
    '</li>'
  );
}
