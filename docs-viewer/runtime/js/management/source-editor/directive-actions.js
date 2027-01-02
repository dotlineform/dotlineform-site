export function trailingNewlines(source, insertionPoint) {
  if (/^\n+$/.test(source.slice(insertionPoint))) return "";
  if (insertionPoint === source.length) return "\n";
  var count = 0;
  while (count < 2 && source.charAt(insertionPoint + count) === "\n") count += 1;
  return "\n".repeat(2 - count);
}

export function leadingNewlines(source, insertionPoint, requiredCount) {
  if (insertionPoint === 0) return "";
  var count = 0;
  while (count < requiredCount && source.charAt(insertionPoint - count - 1) === "\n") count += 1;
  return "\n".repeat(requiredCount - count);
}

// Insert before the selection and select just the editable part of a placeholder.
export function insertDirective({ adapter, capture }, text, { inline, blankLines, placeholder } = {}) {
  const { value } = adapter.getBufferSnapshot();
  const leading = inline ? "" : leadingNewlines(value, capture.start, blankLines ? 2 : 1);
  const trailing = inline ? "" : trailingNewlines(value, capture.start);
  const inserted = leading + text + trailing;
  const start = placeholder === undefined ? inserted.length : leading.length + placeholder;
  const end = placeholder === undefined ? start : leading.length + text.length - 2;
  return adapter.replaceCapturedRange(capture, inserted + capture.text, {
    start: capture.start + start,
    end: capture.start + end
  });
}

export async function toggleCentre({ adapter, capture }) {
  const { value } = adapter.getBufferSnapshot();
  const { paragraphStart } = await import("./source-markdown-blocks.js");
  if (!adapter.isCurrent()) return;
  const paragraph = paragraphStart(value, capture);
  if (paragraph === null) {
    adapter.setStatus("Place the cursor or select text within one body paragraph.", true);
    adapter.focus();
    return;
  }
  const marker = "[[centre]] ";
  const shade = "[[shade]] ";
  const start = value.startsWith(shade + marker, paragraph) ? paragraph + shade.length : paragraph;
  const remove = value.startsWith(marker, start);
  const text = remove ? marker : "";
  const edit = { start, end: start + text.length, text, revision: capture.revision };
  // Keep the cursor or selection on the same words as the prefix is added or removed.
  const shift = pos => pos < start ? pos : Math.max(start, pos + (remove ? -marker.length : marker.length));
  if (adapter.replaceCapturedRange(edit, remove ? "" : marker, {
    start: shift(capture.start), end: shift(capture.end)
  })) adapter.setStatus("", false);
}

export async function toggleMargin({ adapter, capture }) {
  const { value } = adapter.getBufferSnapshot();
  const { marginEdit } = await import("./source-margin.js");
  if (!adapter.isCurrent()) return;
  const edit = marginEdit(value, capture, adapter.panelAtSelection(capture));
  if (edit.error) {
    adapter.setStatus(edit.error, true);
    adapter.focus();
    return;
  }
  const { start, end, replacement, selection } = edit;
  const range = { start, end, text: value.slice(start, end), revision: capture.revision };
  if (adapter.replaceCapturedRange(range, replacement, selection)) adapter.setStatus("", false);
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

export async function openPanel({ root, adapter, capture }) {
  const { openPanelModal } = await import("./panel-modal.js");
  if (adapter.isCurrent()) return openPanelModal(root, adapter, capture);
}

export function addFile({ adapter, capture }) {
  return adapter.addSourceFile(capture);
}

export function openVsCode({ adapter, openSourceInVsCode }) {
  return openSourceInVsCode(adapter.getDocumentTarget());
}
