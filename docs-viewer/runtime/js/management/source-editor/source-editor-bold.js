export async function handleSourceBoldControl({ adapter, capture }) {
  if (capture.start === capture.end) return;
  const { value } = adapter.getBufferSnapshot();
  const { toggleBoldInSelection } = await import("./source-bold-selection.js");
  if (!adapter.isCurrent()) return;
  const replacement = toggleBoldInSelection(value, capture);
  if (replacement === null) {
    adapter.setStatus("Select a complete bold span or text within one Markdown paragraph or table cell.", true);
    adapter.focus();
    return;
  }
  if (adapter.replaceCapturedRange(capture, replacement, "select")) adapter.setStatus("", false);
}
