import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";
import { renderDocsViewerEditMenu } from "./docs-viewer-management-edit-menu.js";
import { SOURCE_TOOLBAR } from "./source-editor/source-toolbar.js";

function renderDocumentControl(context, { domId, artwork, dialog, href }) {
  if (context.existingRoot) return context.existingRoot;
  const control = context.document.createElement(href ? "a" : "button");
  if (href) {
    control.href = href;
    control.target = "_blank";
    control.rel = "noopener";
  } else {
    control.type = "button";
  }
  if (domId) control.id = domId;
  control.className = "docsViewer__toolbarIconButton";
  if (dialog) control.setAttribute("aria-haspopup", "dialog");
  control.appendChild(createDocsViewerToolbarIcon(context.document, "docsViewer__icon--" + artwork));
  return control;
}

export function createDocsViewerManagementControlRenderers() {
  return {
    "image-catalogue": context => renderDocumentControl(context, {
      domId: "docsViewerManageImageCatalogueButton",
      artwork: "images"
    }),
    "recent-exclusions-open": context => renderDocumentControl(context, {
      domId: "docsViewerRecentExclusionsOpenButton",
      artwork: "file-code-corner"
    }),
    "manage-edit": renderDocsViewerEditMenu,
    "collection-open-source": context => renderDocumentControl(context, { artwork: "square-code" }),
    ...Object.fromEntries(SOURCE_TOOLBAR.map(button => [
      button.id, context => renderDocumentControl(context, button)
    ]))
  };
}
