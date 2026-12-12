import { openCatalogueMediaModal } from "./catalogue-media-modal.js";
import { openDocumentLinkModal } from "./document-link-contribution.js";

function trailingNewlines(source, insertionPoint) {
  if (/^\n+$/.test(source.slice(insertionPoint))) return "";
  if (insertionPoint === source.length) return "\n";
  var count = 0;
  while (count < 2 && source.charAt(insertionPoint + count) === "\n") count += 1;
  return "\n".repeat(2 - count);
}

function leadingNewlines(source, insertionPoint, requiredCount) {
  if (insertionPoint === 0) return "";
  var count = 0;
  while (count < requiredCount && source.charAt(insertionPoint - count - 1) === "\n") count += 1;
  return "\n".repeat(requiredCount - count);
}

// Insert before the selection and select just the editable part of a placeholder.
function insertDirective({ adapter, capture }, text, { inline, blankLines, placeholder } = {}) {
  const { value } = adapter.getBufferSnapshot();
  const leading = inline ? "" : leadingNewlines(value, capture.start, blankLines ? 2 : 1);
  const trailing = inline ? "" : trailingNewlines(value, capture.start);
  const inserted = leading + text + trailing;
  if (!adapter.replaceCapturedRange(capture, inserted + capture.text, "end")) return;
  const start = placeholder === undefined ? inserted.length : leading.length + placeholder;
  const end = placeholder === undefined ? start : leading.length + text.length - 2;
  adapter.selectCapturedRange({
    start: capture.start + start,
    end: capture.start + end,
    text: inserted.slice(start, end),
    revision: adapter.getBufferSnapshot().revision
  });
}

export function insertIcon(selection) {
  insertDirective(selection, "[[icon:refresh-cw]]", { inline: true, placeholder: "[[icon:".length });
}

export function insertRelatedLinks(selection) {
  insertDirective(selection, "[[links|]]", { placeholder: "[[links|".length });
}

export function insertPageBreak(selection) {
  insertDirective(selection, "[[pagebreak]]", { blankLines: true });
}

export async function openTitle({ root, adapter, capture }) {
  const { openTitleModal } = await import("./title.js");
  if (adapter.isCurrent()) return openTitleModal(root, adapter, capture, "[[title]]");
}

export async function openTableOptions({ root, adapter, capture }) {
  const { openTableOptionsModal } = await import("./table-options.js");
  if (adapter.isCurrent()) return openTableOptionsModal(root, adapter, capture);
}

export function addImage({ adapter, action }) {
  return adapter.addSourceMedia("image", action);
}

export function addCatalogueReference({ root, adapter, action }) {
  return openCatalogueMediaModal({ root, adapter, action });
}

export function addFile({ adapter, capture }) {
  return adapter.addSourceMedia("file", { capture }, adapter.getBufferSnapshot().value);
}

export function insertDocLink({ root, adapter, capture }) {
  return openDocumentLinkModal({ root, adapter, capture, isCurrent: adapter.isCurrent });
}

export function openVsCode({ adapter, openSourceInVsCode }) {
  return openSourceInVsCode(adapter.getDocumentTarget());
}
