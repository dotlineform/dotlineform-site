export const IMAGE_PLACEMENTS = new Set(["full", "left", "right", "wrap-left", "wrap-right", "column-left", "column-right"]);

export function validImageLeftSize(leftSize, placement, fillWidth) {
  return leftSize === "" || (["left", "wrap-left", "column-left"].includes(placement)
    && (leftSize === "third" || (leftSize === "thumbnail" && !fillWidth)));
}

function radioOptions(name, role, choices) {
  return choices.map(([value, label]) =>
    '<label class="docsViewerSourceEditorMedia__placementOption">' +
      '<input class="docsViewerSourceEditorMedia__radioInput" data-role="' + role + '" type="radio" name="' + name + '" value="' + value + '">' +
      '<span>' + label + '</span>' +
    '</label>'
  ).join("");
}

/** Shared layout controls for document and Catalogue image occurrences. */
export function imageLayoutHtml(idPrefix) {
  return '<div class="docsViewerSourceEditorMedia__placement" role="group" aria-labelledby="' + idPrefix + 'PlacementLabel">' +
      '<span class="docsViewer__fieldLabel" id="' + idPrefix + 'PlacementLabel">Layout</span>' +
      '<div class="docsViewerSourceEditorMedia__layoutControls">' +
        '<div class="docsViewerSourceEditorMedia__placementOptions" role="radiogroup" aria-labelledby="' + idPrefix + 'PlacementLabel">' +
          radioOptions(idPrefix + "Placement", "image-placement", [["full", "Full"], ["left", "Left"], ["right", "Right"]]) +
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
      '<div class="docsViewerSourceEditorMedia__bodyText" data-role="image-body-options" role="radiogroup" aria-labelledby="' + idPrefix + 'BodyLabel" hidden>' +
        '<span class="docsViewer__fieldLabel" id="' + idPrefix + 'BodyLabel">Body text</span>' +
        '<div class="docsViewerSourceEditorMedia__placementOptions">' +
          radioOptions(idPrefix + "Body", "image-body", [["", "Below image"], ["wrap", "Wrap around image"], ["column", "In a column"]]) +
        "</div>" +
      "</div>" +
    "</div>";
}

export function mountImageLayout(host, { placement = "full", fillWidth = true, leftSize = "" }) {
  const [body, side] = placement.includes("-") ? placement.split("-") : ["", placement];
  const bodyOptions = host.querySelector('[data-role="image-body-options"]');
  const sizeInput = host.querySelector('[data-role="image-left-size"]');
  const fillInput = host.querySelector('[data-role="image-fill-width"]');
  const sizeField = sizeInput.closest("label");
  const fillField = fillInput.closest("label");

  bodyOptions.querySelectorAll('[data-role="image-body"]').forEach((radio) => {
    radio.checked = radio.value === body;
  });
  sizeInput.value = leftSize;
  fillInput.checked = leftSize === "thumbnail" || fillWidth;

  function showFillWidth() {
    fillField.hidden = !sizeField.hidden && sizeInput.value === "thumbnail";
  }
  function showSideOptions(selectedSide) {
    bodyOptions.hidden = selectedSide === "full";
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
  const body = side === "full" ? "" : host.querySelector('[data-role="image-body"]:checked').value;
  const leftSize = side === "left" ? host.querySelector('[data-role="image-left-size"]').value : "";
  return {
    placement: body ? body + "-" + side : side,
    leftSize,
    fillWidth: leftSize !== "thumbnail" && host.querySelector('[data-role="image-fill-width"]').checked
  };
}
