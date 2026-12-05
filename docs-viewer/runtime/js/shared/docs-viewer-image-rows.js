/** Group adjacent figures once per document mount, before the media openers are bound. */
export function groupWrappedImages(root, catalogueReferences) {
  const catalogueSides = new Map();
  for (const reference of catalogueReferences) {
    if (reference.presentation === "image" && reference.options.placement.startsWith("wrap-")) {
      catalogueSides.set(reference.reference_id, reference.options.placement);
    }
  }

  function wrappedSide(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    if (node.classList.contains("docsViewerFigure--wrap-left")) return "wrap-left";
    if (node.classList.contains("docsViewerFigure--wrap-right")) return "wrap-right";
    return catalogueSides.get(node.dataset.docsCatalogueRef);
  }

  for (const parent of [root, ...root.querySelectorAll(".docsViewer__readingPage, .docsViewer__conceptPassage")]) {
    let first;
    let last;
    let side;
    let count = 0;
    let imageDetail = null;
    function finishRow() {
      if (count > 1) {
        const range = root.ownerDocument.createRange();
        range.setStartBefore(first);
        range.setEndAfter(last);
        const row = root.ownerDocument.createElement("div");
        row.className = "docsViewerImageRow";
        row.dataset.placement = side;
        range.surroundContents(row);
      }
      count = 0;
    }
    for (const node of [...parent.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE && !node.data.trim()) continue;
      if (node.nodeType === Node.COMMENT_NODE && node.data.trim() === "dotlineform:image-detail") {
        imageDetail = node;
        continue;
      }
      const nextSide = wrappedSide(node);
      if (side !== nextSide) finishRow();
      if (nextSide) {
        if (!count) first = imageDetail || node;
        last = node;
        count++;
      }
      side = nextSide;
      imageDetail = null;
    }
    finishRow();
  }
}
