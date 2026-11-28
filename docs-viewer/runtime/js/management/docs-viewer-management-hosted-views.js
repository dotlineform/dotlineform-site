import {
  DOCS_VIEWER_ACTION_IDS
} from "./docs-viewer-action-definitions.js";
import {
  directiveActionsControlDefinition, SOURCE_TITLE_CONTROL_ID
} from "./source-editor/directive-actions.js";
import { SOURCE_BOLD_CONTROL_ID } from "./source-editor/source-editor-bold.js";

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
      {
        id: "return-to-doc",
        label: "Return to doc",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["markdown-source"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["source-editing"],
        renderer: "return-to-doc"
      },
      {
        id: "return-to-collection",
        label: "Return to collection",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["markdown-source"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["source-editing"],
        renderer: "return-to-collection"
      },
      {
        id: "save-markdown-source",
        actionId: DOCS_VIEWER_ACTION_IDS.MARKDOWN_SAVE,
        label: "Save Markdown source",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["markdown-source"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["source-editing"],
        renderer: "markdown-source-save"
      },
      directiveActionsControlDefinition(),
      {
        id: SOURCE_BOLD_CONTROL_ID,
        label: "Bold",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["markdown-source"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["source-editing"],
        renderer: SOURCE_BOLD_CONTROL_ID
      },
      {
        id: "source-add-date",
        label: "Add date",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["markdown-source"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["source-editing"],
        renderer: "source-add-date"
      },
      {
        id: SOURCE_TITLE_CONTROL_ID,
        label: "Title",
        ownerType: "view",
        ownerViewId: "rendered-document",
        modeIds: ["markdown-source"],
        surfaceId: "main-view",
        appKinds: ["manage"],
        features: ["source-editing"],
        renderer: SOURCE_TITLE_CONTROL_ID
      }
    ]
  };
}
