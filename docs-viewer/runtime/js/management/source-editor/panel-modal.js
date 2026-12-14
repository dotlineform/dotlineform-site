import { openDocsViewerManagementModal } from "../docs-viewer-management-modal-shell.js";
import { leadingNewlines, trailingNewlines } from "./directive-actions.js";
import { panelOpening } from "./panel-markers.js";
import { sourceBodyStart } from "./source-buffer.js";

function choices(name, legend, options) {
  return `<fieldset class="docsViewer__fieldGroup docsViewerPanelEditor__choices" name="${name}Options">
    <legend>${legend}</legend>
    ${options.map(([value, label]) => `<label class="docsViewer__field docsViewer__field--checkbox">
      <input class="docsViewer__checkboxInput" type="radio" name="${name}" value="${value}">
      <span class="docsViewer__fieldLabel">${label}</span>
    </label>`).join("")}
  </fieldset>`;
}

/** Edit the opening line alone. Insertion and removal keep the enclosed Markdown verbatim. */
export function openPanelModal(root, adapter, selection) {
  const { value: source, revision } = adapter.getBufferSnapshot();
  if (selection.revision !== revision) throw new Error("The Source buffer changed. Choose Panel again.");
  if (selection.start < sourceBodyStart(source)) throw new Error("Place the panel in the document body.");
  const panel = adapter.panelAtSelection(selection);
  if (panel?.overlap) throw new Error("Select text outside existing panels or place the caret inside one to edit it.");
  if (panel && !panel.opening) throw new Error("Check the panel markers. Each panel needs its own closing ::: and cannot contain another panel.");

  function replace(api, start, end, replacement, point) {
    const capture = { start, end, text: source.slice(start, end), revision };
    if (!adapter.replaceCapturedRange(capture, replacement, { start: point, end: point })) {
      api.setStatus("The Source buffer changed. Close this dialog and try again.");
      return false;
    }
    return true;
  }

  function remove(api) {
    const body = source.slice(panel.openEnd, panel.closeStart).replace(/^\n{1,2}|\n{1,2}$/g, "");
    if (replace(api, panel.start, panel.end, body, panel.start)) api.close({ confirmed: true });
  }

  const initial = panel?.opening || { width: "full", position: "right", title: "" };
  const actions = [{ role: "modal-primary", label: "Apply" }, { role: "modal-cancel", label: "Cancel" }];
  if (panel) actions.unshift({ role: "remove-panel", label: "Remove panel" });
  let fields;
  adapter.setStatus("", false);
  return openDocsViewerManagementModal({
    root,
    title: panel ? "Edit panel" : "Insert panel",
    size: "compact",
    restoreFocus: adapter,
    focusSelector: '[name="panelTitle"]',
    submitOnEnter: true,
    bodyHtml: `<label class="docsViewer__field">
      <span class="docsViewer__fieldLabel">Title (optional)</span>
      <input class="docsViewer__fieldInput" type="text" name="panelTitle" autocomplete="off">
    </label>
    ${choices("width", "Width", [["full", "Full"], ["half", "50%"], ["third", "33%"]])}
    ${choices("position", "Position", [["left", "Left"], ["right", "Right"]])}
    <p class="docsViewer__modalNote muted small">Adjacent panels share a row equally, up to three per row. Width and position apply to a panel on its own.</p>`,
    actions,
    onOpen(api) {
      const form = api.host.querySelector("form");
      fields = form.elements;
      fields.panelTitle.value = initial.title;
      fields.width.value = initial.width;
      fields.position.value = initial.position;
      function updatePosition() {
        fields.positionOptions.hidden = fields.width.value === "full";
      }
      form.addEventListener("change", updatePosition);
      updatePosition();
      if (panel) api.host.querySelector('[data-role="remove-panel"]').addEventListener("click", () => remove(api));
    },
    onSubmit(api) {
      const marker = panelOpening({ width: fields.width.value, position: fields.position.value, title: fields.panelTitle.value.trim() });
      if (panel) {
        const point = panel.start + marker.length + Math.max(0, selection.start - panel.openEnd);
        return replace(api, panel.start, panel.openEnd, marker, point);
      }
      // Imported Markdown can have spaces on blank lines. Leave those separators in place.
      const leading = /\n[ \t]*\n$/.test(source.slice(0, selection.start)) ? "" : leadingNewlines(source, selection.start, 2);
      const trailing = /^\n[ \t]*\n/.test(source.slice(selection.end)) ? "" : trailingNewlines(source, selection.end);
      const before = leading + marker + "\n\n";
      const after = "\n\n:::" + trailing;
      return replace(api, selection.start, selection.end, before + selection.text + after, selection.start + before.length);
    }
  });
}
