import {
  DOCS_VIEWER_ACTION_IDS
} from "./docs-viewer-action-definitions.js";
import { SOURCE_TOOLBAR } from "./source-editor/source-toolbar.js";

export function createDocsViewerManagementViewDefinitions() {
  return {
    views: [{
      id: "saved-results",
      label: "Saved results",
      panel: "index",
      renderer: "index-results",
      appKinds: ["manage"],
      features: ["management", "search"]
    }],
    modes: [{
      id: "markdown-source",
      features: ["source-editing"],
      label: "Markdown source",
      ownerViewId: "rendered-document",
      appKinds: ["manage"],
      load: function () {
        return import("./source-editor/source-editor.js")
          .then(function (module) {
            return module.createDocsViewerSourceEditorMode();
          });
      }
    }],
    controls: [
      {
        id: "saved-results",
        label: "Saved results",
        ownerType: "app",
        surfaceId: "index-lists",
        appKinds: ["manage"],
        features: ["management", "search"],
        renderer: "saved-results-button"
      },
      {
        id: "open-recent-exclusions",
        label: "Open Recent exclusions in VS Code",
        ownerType: "view",
        ownerViewId: "recent-results",
        surfaceId: "index-view",
        appKinds: ["manage"],
        features: ["management", "recent"],
        renderer: "recent-exclusions-open"
      },
      {
        id: "image-catalogue",
        actionId: DOCS_VIEWER_ACTION_IDS.IMAGE_CATALOGUE,
        label: "Image Catalogue",
        ownerType: "app",
        surfaceId: "app-management",
        appKinds: ["manage"],
        features: ["management"],
        renderer: "image-catalogue"
      },
      {
        id: "manage-actions",
        label: "Actions",
        ownerType: "app",
        surfaceId: "app-management",
        appKinds: ["manage"],
        features: ["management"],
        renderer: "manage-actions-menu"
      },
      {
        id: "edit",
        label: "Document actions",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["rendered-document"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["management", "source-editing"],
        renderer: "manage-edit"
      },
      {
        id: "collection-open-source",
        actionId: DOCS_VIEWER_ACTION_IDS.EDIT_DOCUMENT,
        label: "Source editor",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["rendered-document"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["management", "source-editing"],
        renderer: "collection-open-source"
      },
      ...SOURCE_TOOLBAR.map(({ id, label, actionId, groupLabel }) => ({
        id, label, actionId, groupLabel,
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["markdown-source"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["source-editing"],
        renderer: id
      }))
    ]
  };
}
