import { imageLayoutHtml, mountImageLayout, readImageLayout } from "./image-placement.js";

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

/** Author the caption choice, summary and layout for one exact Work image. */
export function catalogueImagePresentationHtml(options = {}) {
  var requestedIdPrefix = cleanString(options.idPrefix);
  var idPrefix = /^[A-Za-z][A-Za-z0-9_-]*$/.test(requestedIdPrefix)
    ? requestedIdPrefix
    : "docsViewerCatalogueImage";
  return "" +
    '<label class="docsViewer__field docsViewer__field--checkbox">' +
      '<input class="docsViewer__checkboxInput" data-role="catalogue-image-title-caption" type="checkbox" checked>' +
      '<span class="docsViewer__fieldLabel">Title caption</span>' +
    "</label>" +
    '<label class="docsViewer__field docsViewer__field--textarea" for="' + idPrefix + 'Summary">' +
      '<span class="docsViewer__fieldLabel">Summary</span>' +
      '<textarea class="docsViewer__fieldInput docsViewer__fieldInput--textarea" id="' + idPrefix + 'Summary" data-role="catalogue-image-summary" rows="3"></textarea>' +
    "</label>" +
    imageLayoutHtml(idPrefix);
}

export function hydrateCatalogueImagePresentation(host, values) {
  host.querySelector('[data-role="catalogue-image-title-caption"]').checked = values.useWorkTitleCaption;
  host.querySelector('[data-role="catalogue-image-summary"]').value = String(values.summary == null ? "" : values.summary);
  mountImageLayout(host, values);
}

export function readCatalogueImagePresentation(host) {
  return {
    useWorkTitleCaption: host.querySelector('[data-role="catalogue-image-title-caption"]').checked,
    summary: host.querySelector('[data-role="catalogue-image-summary"]').value,
    ...readImageLayout(host)
  };
}
