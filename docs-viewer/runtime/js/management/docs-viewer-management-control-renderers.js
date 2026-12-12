import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";
import { renderDocsViewerEditMenu } from "./docs-viewer-management-edit-menu.js";
import { SOURCE_TOOLBAR } from "./source-editor/source-toolbar.js";

function renderDocumentActionButton(context, { domId, artwork, dialog }) {
  if (context.existingRoot) return context.existingRoot;
  const button = context.document.createElement("button");
  if (domId) button.id = domId;
  button.type = "button";
  button.className = "docsViewer__toolbarIconButton";
  if (dialog) button.setAttribute("aria-haspopup", "dialog");
  button.appendChild(createDocsViewerToolbarIcon(context.document, "docsViewer__icon--" + artwork));
  return button;
}

export function createDocsViewerManagementControlRenderers() {
  return {
    "recent-exclusions-open": context => renderDocumentActionButton(context, {
      domId: "docsViewerRecentExclusionsOpenButton",
      artwork: "file-code-corner"
    }),
    "manage-edit": renderDocsViewerEditMenu,
    "collection-open-source": context => renderDocumentActionButton(context, { artwork: "square-code" }),
    ...Object.fromEntries(SOURCE_TOOLBAR.map(button => [
      button.id, context => renderDocumentActionButton(context, button)
    ]))
  };
}
