import { imageLayoutHtml, mountImageLayout, readImageLayout } from "./image-placement.js";

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function booleanValue(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

export function imagePresentationHtml(options = {}) {
  var requestedIdPrefix = cleanString(options.idPrefix);
  var idPrefix = /^[A-Za-z][A-Za-z0-9_-]*$/.test(requestedIdPrefix)
    ? requestedIdPrefix
    : "docsViewerSourceMedia";
  const captionField = options.multiple ? "" :
    '<div class="docsViewerSourceEditorMedia__presentation" data-role="media-presentation">' +
      '<label class="docsViewer__field" for="' + idPrefix + 'Caption">' +
        '<span class="docsViewer__fieldLabel">Caption</span>' +
        '<input class="docsViewer__fieldInput" id="' + idPrefix + 'Caption" data-role="media-caption-text" type="text" required>' +
      "</label>" +
    "</div>";
  return "" +
    '<label class="docsViewer__field docsViewer__field--checkbox">' +
      '<input class="docsViewer__checkboxInput" data-role="media-caption" type="checkbox" checked>' +
      '<span class="docsViewer__fieldLabel">' + (options.multiple ? "Add caption from each image’s display name" : "Add caption") + '</span>' +
    "</label>" +
    captionField +
    '<label class="docsViewer__field docsViewer__field--textarea" for="' + idPrefix + 'Summary">' +
      '<span class="docsViewer__fieldLabel">' + (options.multiple ? "Summary for all images" : "Summary") + '</span>' +
      '<textarea class="docsViewer__fieldInput docsViewer__fieldInput--textarea" id="' + idPrefix + 'Summary" data-role="media-summary" rows="3"></textarea>' +
    "</label>" +
    imageLayoutHtml(idPrefix);
}

export function mountImagePresentation(host, values = {}) {
  var captionToggle = host.querySelector('[data-role="media-caption"]');
  var captionInput = host.querySelector('[data-role="media-caption-text"]');
  var captionField = host.querySelector('[data-role="media-presentation"]');
  var summaryInput = host.querySelector('[data-role="media-summary"]');
  captionToggle.checked = booleanValue(values.addCaption, true);
  summaryInput.value = String(values.summary == null ? "" : values.summary).trim();
  mountImageLayout(host, values);

  if (!captionInput) return;
  captionInput.value = cleanString(values.caption);
  function projectCaption() {
    captionField.hidden = captionInput.disabled = !captionToggle.checked;
  }
  captionToggle.addEventListener("change", projectCaption);
  projectCaption();
}

export function readImagePresentation(host) {
  var captionToggle = host.querySelector('[data-role="media-caption"]');
  var captionInput = host.querySelector('[data-role="media-caption-text"]');
  var summaryInput = host.querySelector('[data-role="media-summary"]');
  return {
    addCaption: captionToggle.checked,
    caption: captionInput?.value.trim(),
    summary: summaryInput.value.trim(),
    ...readImageLayout(host)
  };
}
