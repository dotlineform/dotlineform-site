import { openDocsViewerManagementModal } from "../docs-viewer-management-modal-shell.js";
import { insertDirective, trailingNewlines } from "./directive-actions.js";
import { sourceBodyStart } from "./source-buffer.js";

const rules = [
  ["plain", "Plain"],
  ["short", "Short rule"],
  ["fade", "Faded ends"],
  ["circle", "Open circle"],
  ["circle-fade", "Circle and fade"]
].map(([style, label]) => ({
  style, label, source: style === "plain" ? "---" : `<hr data-rule="${style}">`
}));

// Only reopen the forms written by this editor. Leave other authored HTML intact.
export function horizontalRuleForLine(line) {
  return rules.find(rule => rule.source === line);
}

export function openHorizontalRule({ root, adapter, action }) {
  const { token, capture, label } = action;
  const { value } = adapter.getBufferSnapshot();
  if (!token && capture.start < sourceBodyStart(value)) throw new Error("Place the horizontal rule in the document body.");
  const initial = token?.style ?? "plain";
  adapter.setStatus("", false);
  return openDocsViewerManagementModal({
    root, title: label, size: "compact", restoreFocus: adapter, signal: adapter.signal,
    focusSelector: '[name="ruleStyle"]:checked', submitOnEnter: true,
    bodyHtml: `<fieldset class="docsViewer__fieldGroup docsViewerRuleOptions" aria-label="Rule style">
      ${rules.map(({ style, label }) => `<label class="docsViewer__field docsViewer__field--checkbox">
        <input class="docsViewer__checkboxInput" type="radio" name="ruleStyle" value="${style}" ${style === initial ? "checked" : ""}>
        <span class="docsViewer__fieldLabel">${label}</span>
        <span class="docsViewerRuleSample" data-rule="${style}" aria-hidden="true"></span>
      </label>`).join("")}
    </fieldset>`,
    actions: [{ role: "modal-primary", label: token ? "Apply" : "Insert" }, { role: "modal-cancel", label: "Cancel" }],
    onSubmit(api) {
      const choice = api.host.querySelector('[name="ruleStyle"]:checked').value;
      const { source } = rules.find(rule => rule.style === choice);
      // An HTML block needs a blank line before the following Markdown resumes.
      const suffix = token?.style === "plain" && choice !== "plain" && capture.end < value.length
        ? trailingNewlines(value, capture.end) : "";
      const applied = token
        ? adapter.replaceCapturedRange(capture, source + suffix)
        : insertDirective({ adapter, capture }, source, { blankLines: true });
      if (!applied) {
        api.setStatus("The Source buffer changed. Close this dialog and try again.");
        return false;
      }
      return true;
    }
  });
}
