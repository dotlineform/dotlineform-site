import { DOCS_VIEWER_ACTION_IDS as ACTION_IDS } from "../docs-viewer-action-definitions.js";
import { handleSourceBoldControl } from "./source-editor-bold.js";
import { handleSourceAddDateControl } from "./source-editor-date.js";
import { openConceptLinkModal } from "./concept-link-modal.js";
import {
  addFile, addImage, addCatalogueReference, insertDocLink, insertIcon, insertRelatedLinks,
  insertPageBreak, openTableOptions, openTitle, openVsCode
} from "./directive-actions.js";

function group(groupLabel, buttons) {
  return buttons.map(button => ({ ...button, groupLabel, id: button.id ?? button.actionId }));
}

// Return and Save keep their document-level dispatch and enablement owners.
const documentButtons = group("Document", [
  { id: "return-to-doc", label: "Return to doc", artwork: "corner-down-left", domId: "docsViewerManageReturnToDocButton" },
  { id: "return-to-collection", label: "Return to collection", artwork: "list" },
  { id: "save-markdown-source", actionId: ACTION_IDS.MARKDOWN_SAVE, label: "Save Markdown source", artwork: "download", domId: "docsViewerManageSourceSaveButton" }
]);

export const SOURCE_ACTIONS = [
  ...group("Formatting", [
    { id: "source-toggle-bold", label: "Bold", requiresSelection: true, artwork: "bold", handle: handleSourceBoldControl },
    { id: "source-add-date", label: "Add date", artwork: "calendar", dialog: true, handle: handleSourceAddDateControl },
    { id: "source-title", label: "Title", artwork: "heading-1", dialog: true, capability: "supportsTitleDirective", handle: openTitle }
  ]),
  ...group("Media", [
    { actionId: ACTION_IDS.SOURCE_ADD_IMAGE, label: "Add image", editLabel: "Edit image", family: "image", artwork: "image", dialog: true, handle: addImage },
    { actionId: ACTION_IDS.SOURCE_ADD_CATALOGUE_IMAGE, label: "Add Catalogue reference", editLabel: "Edit Catalogue reference", family: "catalogue", artwork: "book-image", dialog: true, handle: addCatalogueReference },
    { actionId: ACTION_IDS.SOURCE_ADD_FILE, label: "Add file", artwork: "paperclip", dialog: true, handle: addFile },
    { id: "source-insert-icon", label: "Insert icon", artwork: "shapes", handle: insertIcon }
  ]),
  ...group("Links", [
    { actionId: ACTION_IDS.SOURCE_INSERT_DOC_LINK, label: "Insert doc link", artwork: "file-plus-corner", dialog: true, handle: insertDocLink },
    { id: "source-insert-concept-link", label: "Insert Concept link", editLabel: "Edit Concept link", family: "doc", artwork: "dlf-concept", dialog: true, handle: openConceptLinkModal },
    { id: "source-insert-related-links", label: "Insert related links", artwork: "graph-star", handle: insertRelatedLinks }
  ]),
  ...group("Structure", [
    { id: "source-table-options", label: "Table options", artwork: "table", dialog: true, handle: openTableOptions },
    { id: "source-page-break", label: "Page break", artwork: "between-horizontal-start", capability: "supportsPageBreaks", handle: insertPageBreak }
  ]),
  ...group("External editor", [
    { id: "source-open-vscode", actionId: ACTION_IDS.OPEN_VSCODE, label: "Open in VS Code", artwork: "file-code-corner", handle: openVsCode }
  ])
];

export const SOURCE_TOOLBAR = [...documentButtons, ...SOURCE_ACTIONS];

/** Capture once on activation. Dialogs keep the original range until Apply. */
export async function runSourceAction({ detail, sourceEditorServices, root, openSourceInVsCode }, button) {
  if (detail.eventType !== "click" || detail.target.disabled || detail.target.hidden) return;
  const adapter = sourceEditorServices.getActiveSourceEditorContextAdapter();
  if (!adapter?.isCurrent()) return;
  const capture = adapter.captureSelection();
  try {
    let action;
    if (button.family) {
      const token = adapter.tokenAtSelection(capture);
      action = token?.family === button.family
        ? { token, label: button.editLabel, capture: { start: token.start, end: token.end, text: token.raw, revision: capture.revision } }
        : { token: null, label: button.label, capture };
    }
    await button.handle({ root, adapter, capture, action, openSourceInVsCode });
  } catch (error) {
    if (adapter.isCurrent()) {
      adapter.setStatus(error.message || button.label + " failed.", true);
      adapter.focus();
    }
  }
}
