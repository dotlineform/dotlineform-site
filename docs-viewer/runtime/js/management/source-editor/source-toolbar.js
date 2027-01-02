import { DOCS_VIEWER_ACTION_IDS as ACTION_IDS } from "../docs-viewer-action-definitions.js";
import { handleSourceBoldControl } from "./source-editor-bold.js";
import { handleSourceAddDateControl } from "./source-editor-date.js";
import { openConceptLinkModal } from "./concept-link-modal.js";
import { openHorizontalRule } from "./horizontal-rule.js";
import {
  addFile, insertIcon, insertRelatedLinks,
  insertPageBreak, openPanel, openTableOptions, openTitle, openVsCode, toggleCentre, toggleMargin
} from "./directive-actions.js";

function group(groupLabel, buttons) {
  return buttons.map(button => ({ ...button, groupLabel, id: button.id ?? button.actionId }));
}

async function editReference(options) {
  const { openReferenceEditor } = await import("./reference-editor.js");
  if (options.adapter.isCurrent()) return openReferenceEditor(options);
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
    { id: "source-toggle-centre", label: "Centre paragraph", artwork: "text-align-center", handle: toggleCentre },
    { id: "source-toggle-margin", label: "Margin", artwork: "margin", handle: toggleMargin },
    { id: "source-add-date", label: "Add date", artwork: "calendar", dialog: true, handle: handleSourceAddDateControl },
    { id: "source-title", label: "Title", artwork: "heading-1", dialog: true, capability: "supportsTitleDirective", handle: openTitle }
  ]),
  ...group("Media", [
    { id: "source-insert-image", actionId: ACTION_IDS.SOURCE_INSERT_REFERENCE, label: "Insert image", editLabel: "Edit image",
      referenceKind: "image", edits: token => token.presentation === "image", artwork: "image", dialog: true, handle: editReference },
    { actionId: ACTION_IDS.SOURCE_ADD_FILE, label: "Add file", artwork: "paperclip", dialog: true, handle: addFile },
    { id: "source-insert-icon", label: "Insert icon", artwork: "shapes", handle: insertIcon }
  ]),
  ...group("Links", [
    { id: "source-insert-link", actionId: ACTION_IDS.SOURCE_INSERT_REFERENCE, label: "Insert link", editLabel: "Edit link",
      referenceKind: "inline", edits: token => ["inline", "media", "related"].includes(token.presentation), artwork: "link", dialog: true, handle: editReference },
    { id: "source-insert-concept-link", label: "Insert Concept link", editLabel: "Edit Concept link",
      edits: token => token.family === "doc" && token.presentation !== "inline" && token.target.collection === "concepts", artwork: "dlf-concept", dialog: true, handle: openConceptLinkModal },
    { id: "source-insert-related-links", label: "Insert related links", artwork: "graph-star", handle: insertRelatedLinks }
  ]),
  ...group("Structure", [
    { id: "source-panel", label: "Insert panel", editLabel: "Edit panel", artwork: "panel", dialog: true, handle: openPanel },
    { id: "source-table-options", label: "Table options", artwork: "table", dialog: true, handle: openTableOptions },
    { id: "source-horizontal-rule", label: "Insert horizontal rule", editLabel: "Edit horizontal rule",
      edits: token => token.family === "rule", artwork: "line-style", dialog: true, handle: openHorizontalRule },
    { id: "source-page-break", label: "Page break", artwork: "between-horizontal-start", capability: "supportsPageBreaks", handle: insertPageBreak }
  ]),
  ...group("External editor", [
    { id: "source-open-vscode", actionId: ACTION_IDS.OPEN_VSCODE, label: "Open in VS Code", artwork: "file-code-corner", handle: openVsCode }
  ])
];

export const SOURCE_TOOLBAR = [
  ...documentButtons,
  ...SOURCE_ACTIONS,
  { id: "source-help", groupLabel: "Help", label: "Source editor help", artwork: "info", href: "/docs/help/source/" }
];

/** Capture once on activation. Dialogs keep the original range until Apply. */
export async function runSourceAction({ detail, sourceEditorServices, root, openSourceInVsCode }, button) {
  if (detail.eventType !== "click" || detail.target.disabled || detail.target.hidden) return;
  const adapter = sourceEditorServices.getActiveSourceEditorContextAdapter();
  if (!adapter?.isCurrent()) return;
  const capture = adapter.captureSelection();
  try {
    let action;
    if (button.edits) {
      const token = adapter.tokenAtSelection(capture);
      const editing = token && button.edits(token);
      action = {
        kind: button.referenceKind,
        token: editing ? token : null,
        label: editing ? button.editLabel : button.label,
        capture: editing ? { start: token.start, end: token.end, text: token.raw, revision: capture.revision } : capture,
        selectedText: token ? "" : capture.text.trim()
      };
    }
    await button.handle({ root, adapter, capture, action, openSourceInVsCode });
  } catch (error) {
    if (adapter.isCurrent()) {
      adapter.setStatus(error.message || button.label + " failed.", true);
      adapter.focus();
    }
  }
}
