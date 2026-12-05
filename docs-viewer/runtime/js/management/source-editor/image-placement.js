export const IMAGE_PLACEMENTS = new Set(["full", "left", "right", "wrap-left", "wrap-right"]);

export function validImageLeftSize(leftSize, placement, fillWidth) {
  return leftSize === "" || ((placement === "left" || placement === "wrap-left")
    && (leftSize === "third" || (leftSize === "thumbnail" && !fillWidth)));
}

/** Shared layout controls for document and Catalogue image occurrences. */
export function imageLayoutHtml(idPrefix) {
  return '<div class="docsViewerSourceEditorMedia__placement" role="group" aria-labelledby="' + idPrefix + 'PlacementLabel">' +
      '<span class="docsViewer__fieldLabel" id="' + idPrefix + 'PlacementLabel">Layout</span>' +
      '<div class="docsViewerSourceEditorMedia__layoutControls">' +
        '<div class="docsViewerSourceEditorMedia__placementOptions" role="radiogroup" aria-labelledby="' + idPrefix + 'PlacementLabel">' +
          '<label class="docsViewerSourceEditorMedia__placementOption">' +
            '<input class="docsViewerSourceEditorMedia__radioInput" data-role="image-placement" type="radio" name="' + idPrefix + 'Placement" value="full" checked>' +
            '<span>Full</span>' +
          "</label>" +
          '<label class="docsViewerSourceEditorMedia__placementOption">' +
            '<input class="docsViewerSourceEditorMedia__radioInput" data-role="image-placement" type="radio" name="' + idPrefix + 'Placement" value="left">' +
            '<span>Left</span>' +
          "</label>" +
          '<label class="docsViewerSourceEditorMedia__placementOption">' +
            '<input class="docsViewerSourceEditorMedia__radioInput" data-role="image-placement" type="radio" name="' + idPrefix + 'Placement" value="right">' +
            '<span>Right</span>' +
          "</label>" +
        "</div>" +
        '<label class="docsViewer__field docsViewer__field--checkbox">' +
          '<input class="docsViewer__checkboxInput" data-role="image-fill-width" type="checkbox" checked>' +
          '<span class="docsViewer__fieldLabel">Fill available width</span>' +
        "</label>" +
      "</div>" +
      '<label class="docsViewer__field docsViewer__field--compactLabel docsViewerSourceEditorMedia__leftSize" hidden>' +
        '<span class="docsViewer__fieldLabel">Image width</span>' +
        '<select class="docsViewer__fieldInput" data-role="image-left-size">' +
          '<option value="">50%</option>' +
          '<option value="third">33%</option>' +
          '<option value="thumbnail">Thumbnail</option>' +
        "</select>" +
      "</label>" +
      '<label class="docsViewer__field docsViewer__field--checkbox docsViewerSourceEditorMedia__wrap" hidden>' +
        '<input class="docsViewer__checkboxInput" data-role="image-wrap" type="checkbox">' +
        '<span class="docsViewer__fieldLabel">Wrap body text</span>' +
      "</label>" +
    "</div>";
}

export function mountImageLayout(host, { placement = "full", fillWidth = true, leftSize = "" }) {
  const side = placement.replace(/^wrap-/, "");
  const wrapInput = host.querySelector('[data-role="image-wrap"]');
  const sizeInput = host.querySelector('[data-role="image-left-size"]');
  const fillInput = host.querySelector('[data-role="image-fill-width"]');
  const wrapField = wrapInput.closest("label");
  const sizeField = sizeInput.closest("label");
  const fillField = fillInput.closest("label");

  wrapInput.checked = placement.startsWith("wrap-");
  sizeInput.value = leftSize;
  fillInput.checked = leftSize === "thumbnail" || fillWidth;

  function showFillWidth() {
    fillField.hidden = !sizeField.hidden && sizeInput.value === "thumbnail";
  }
  function showSideOptions(selectedSide) {
    wrapField.hidden = selectedSide === "full";
    sizeField.hidden = selectedSide !== "left";
    showFillWidth();
  }
  showSideOptions(side);
  sizeInput.addEventListener("change", showFillWidth);
  host.querySelectorAll('[data-role="image-placement"]').forEach((radio) => {
    radio.checked = radio.value === side;
    radio.addEventListener("change", () => showSideOptions(radio.value));
  });
}

export function readImageLayout(host) {
  const side = host.querySelector('[data-role="image-placement"]:checked').value;
  const wrap = side !== "full" && host.querySelector('[data-role="image-wrap"]').checked;
  const leftSize = side === "left" ? host.querySelector('[data-role="image-left-size"]').value : "";
  return {
    placement: wrap ? "wrap-" + side : side,
    leftSize,
    fillWidth: leftSize !== "thumbnail" && host.querySelector('[data-role="image-fill-width"]').checked
  };
}
