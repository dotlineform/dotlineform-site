import { conceptPalaceTile } from "../../shared/docs-concept-palaces.js";
import { openDocsViewerManagementModal } from "../docs-viewer-management-modal-shell.js";
import { conceptAssociationChoices, documentTokenSource } from "./document-link.js";
import { supportsSmallDocumentText } from "./source-token-parser.js";

const displays = [
  ["tile", "Tile"],
  ["tile-text", "Tile + text"],
  ["text", "Text link"],
  ["inline", "Selected text"],
  ["related", "Related Links only"]
];

function conceptButton(record) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "docsViewerReport__conceptTile";
  button.setAttribute("role", "radio");
  button.setAttribute("aria-checked", "false");
  button.tabIndex = -1;
  const tint = conceptPalaceTile(record.hexagram_number);
  if (tint) {
    button.style.setProperty("--palace-fill", tint.fill);
    button.style.setProperty("--palace-ink", tint.ink);
  }
  const symbol = document.createElement("span");
  symbol.className = "docsViewerReport__conceptSymbol";
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = record.concept_symbol;
  const title = document.createElement("span");
  title.className = "docsViewerReport__conceptTitle";
  title.textContent = record.title;
  if (!record.title) button.setAttribute("aria-label", "Untitled Concept " + record.doc_id);
  button.append(symbol, title);
  return button;
}

/** Follow the collection's column-first A–Z order, with one tab stop for the group. */
function mountConceptChoices(grid, records, currentId, onSelect) {
  const rows = Math.ceil(records.length / 8);
  grid.style.setProperty("--docs-viewer-concept-grid-rows", rows);
  const buttons = records.map(conceptButton);
  let active = 0;
  function select(index) {
    buttons[active].setAttribute("aria-checked", "false");
    buttons[active].tabIndex = -1;
    active = index;
    buttons[index].setAttribute("aria-checked", "true");
    buttons[index].tabIndex = 0;
    buttons[index].focus();
    onSelect(records[index]);
  }
  const steps = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rows, ArrowLeft: -rows };
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => select(index));
    button.addEventListener("keydown", event => {
      const step = steps[event.key];
      if (!step) return;
      event.preventDefault();
      select((index + step + buttons.length) % buttons.length);
    });
  });
  grid.append(...buttons);
  const current = records.findIndex(record => record.doc_id === currentId);
  if (current >= 0) select(current);
  else {
    buttons[0].tabIndex = 0;
    buttons[0].focus();
  }
}

/** Apply the chosen destination and presentation to the original Source range. */
export function openConceptLinkModal({ root, adapter, action }) {
  const { token, label, capture, selectedText } = action;
  let display = token?.presentation ?? "tile";
  // Defaults apply to new choices. A saved full-size label is an explicit choice on edit.
  const smallByDisplay = new Map([["tile-text", true]]);
  if (token) smallByDisplay.set(display, token.smallText);
  let selected;
  return openDocsViewerManagementModal({
    root,
    title: label,
    size: "wide",
    restoreFocus: adapter,
    focusSelector: ".docsViewerConceptPicker",
    bodyHtml: `<div class="docsViewerConceptPicker docsViewerReport__conceptTiles docsViewerReport__conceptTiles--tinted"
      role="radiogroup" aria-label="Concepts"></div>
      <fieldset class="docsViewer__fieldGroup docsViewer__fieldGroup--horizontal" aria-label="Display" disabled>
        ${displays.map(([value, text]) => `<label class="docsViewer__field docsViewer__field--checkbox">
          <input class="docsViewer__checkboxInput" type="radio" name="conceptDisplay" value="${value}"
            ${value === display ? "checked" : ""}
            ${value === "inline" && !selectedText ? "disabled" : ""}>
          <span class="docsViewer__fieldLabel">${text}</span>
        </label>`).join("")}
        <label class="docsViewer__field docsViewer__field--checkbox">
          <input class="docsViewer__checkboxInput" type="checkbox" name="smallText">
          <span class="docsViewer__fieldLabel">Small text</span>
        </label>
      </fieldset>
      <div data-association><div class="docsViewerReference__line"><span>Association</span>
        ${conceptAssociationChoices(token?.association ?? "automatic")}</div></div>`,
    actions: [
      { role: "modal-primary", label: token ? "Apply" : "Insert link", disabled: true },
      { role: "modal-cancel", label: "Cancel" }
    ],
    async onOpen(api) {
      const grid = api.host.querySelector(".docsViewerConceptPicker");
      const fields = api.host.querySelector("fieldset");
      const small = fields.querySelector('[name="smallText"]');
      const association = api.host.querySelector("[data-association]");
      function updateSize() {
        association.hidden = display === "related";
        small.disabled = !supportsSmallDocumentText(display);
        small.checked = smallByDisplay.get(display) ?? false;
      }
      updateSize();
      fields.addEventListener("change", ({ target }) => {
        if (target === small) {
          smallByDisplay.set(display, small.checked);
        } else {
          display = target.value;
          updateSize();
        }
      });
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      try {
        const records = await adapter.readConceptLinkTargets();
        if (!grid.isConnected || !adapter.isCurrent()) return;
        if (!records.length) {
          api.setStatus("No Concepts are available.");
          return;
        }
        fields.disabled = false;
        // The Working manifest already supplies title order.
        mountConceptChoices(grid, records, token?.target.doc_id, record => {
          selected = { target: { collection: "concepts", doc_id: record.doc_id }, title: record.title };
          primary.disabled = false;
        });
      } catch (error) {
        if (grid.isConnected) api.setStatus(error.message);
      }
    },
    onSubmit(api) {
      const record = {
        target: selected.target, title: display === "inline" ? selectedText : selected.title,
        association: api.host.querySelector('[name="association"]:checked').value,
        smallText: smallByDisplay.get(display)
      };
      const source = documentTokenSource(record, display, action);
      // Leave any surrounding whitespace outside the link, including a double-clicked trailing space.
      const replacement = display === "inline" ? capture.text.replace(selectedText, () => source) : source;
      if (!adapter.replaceCapturedRange(capture, replacement)) {
        api.setStatus("Markdown source changed while this editor was open. Cancel and try again.");
        return false;
      }
    }
  });
}
