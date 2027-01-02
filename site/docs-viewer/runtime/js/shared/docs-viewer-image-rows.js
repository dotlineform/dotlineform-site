/** Group wrapped rows and image-led paragraphs once, before Catalogue slots are filled. */
export function groupDocumentImages(root, catalogueReferences) {
  const cataloguePlacements = new Map();
  for (const reference of catalogueReferences) {
    if (reference.presentation === "image") {
      cataloguePlacements.set(reference.reference_id, reference.options.placement);
    }
  }

  function placement(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.dataset.docsCatalogueRef) return cataloguePlacements.get(node.dataset.docsCatalogueRef);
    if (!node.classList.contains("docsViewerFigure")) return;
    if (node.classList.contains("docsViewerFigure--wrap-left")) return "wrap-left";
    if (node.classList.contains("docsViewerFigure--wrap-right")) return "wrap-right";
    if (node.classList.contains("docsViewerFigure--column-left")) return "column-left";
    if (node.classList.contains("docsViewerFigure--column-right")) return "column-right";
  }

  for (const parent of [root, ...root.querySelectorAll(".docsViewer__readingPage, .docsViewer__marginBody, .docsViewer__conceptPassage, .docsViewerPanel")]) {
    let body;
    let wrapSide;
    let firstWrapped;
    let row;
    for (const node of [...parent.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE && !node.data.trim()) continue;
      if (body && node.nodeName === "P") {
        body.append(node);
        continue;
      }
      body = null;
      const layout = placement(node);
      // A single wrapped image floats on its own. Start a row at the second.
      if (wrapSide && layout === wrapSide) {
        if (!row) {
          row = root.ownerDocument.createElement("div");
          row.className = "docsViewerImageRow";
          row.dataset.placement = layout;
          firstWrapped.before(row);
          row.append(firstWrapped);
        }
        row.append(node);
        continue;
      }
      row = null;
      wrapSide = layout?.startsWith("wrap-") ? layout : null;
      if (wrapSide) firstWrapped = node;

      if (layout?.startsWith("column-")) {
        const columns = root.ownerDocument.createElement("div");
        columns.className = "docsViewerImageColumns";
        columns.dataset.placement = layout;
        body = root.ownerDocument.createElement("div");
        body.className = "docsViewerImageColumns__body";
        node.before(columns);
        columns.append(node, body);
      }
    }
  }
}
