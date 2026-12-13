import { escapeHtml, openDocsViewerManagementModal } from "../docs-viewer-management-modal-shell.js";
import {
  changeReference, createReferenceDraft, destinations, referenceLabel, references, referenceSource, selectImages, subjects
} from "./reference-draft.js";
import { createReferencePickers } from "./reference-picker.js";

const chooseButton = '[data-role="choose-subject"]';

function choices(field, label, options, selected) {
  return `<div class="docsViewerReference__choices" role="radiogroup" aria-label="${label}">
    ${options.map(([value, text]) => `<label>
      <input class="docsViewer__checkboxInput" type="radio" name="${field}" value="${escapeHtml(value)}"${value === selected ? " checked" : ""}>
      ${escapeHtml(text)}</label>`).join("")}
  </div>`;
}

function check(field, label, checked) {
  return `<label class="docsViewer__field docsViewer__field--checkbox">
    <input class="docsViewer__checkboxInput" name="${field}" type="checkbox"${checked ? " checked" : ""}>${label}</label>`;
}

function textField(field, label, value) {
  return `<label class="docsViewerReference__line"><span>${label}</span>
    <input class="docsViewer__fieldInput" type="text" autocomplete="off" name="${field}" value="${escapeHtml(value)}"></label>`;
}

function section(number, label, content) {
  return `<section class="docsViewerReference__section">
    <h3><span>${number}</span>${label}</h3><div class="docsViewerReference__answers">${content}</div></section>`;
}

function selectionText(subject, selection) {
  if (!selection) return "";
  if (subject === "document") {
    return [selection.target.collection, selection.title, selection.target.doc_id].filter(Boolean).join(" · ");
  }
  if (subject === "image") {
    const names = selection.map(image => image.mediaPath.split("/").pop());
    return names.length === 1 ? names[0] : `${names.length} images · ${names[0]} … ${names.at(-1)}`;
  }
  return [selection.targetId, selection.title].filter(Boolean).join(" · ");
}

function imageFields(draft) {
  const images = draft.subject === "image" && draft.selections.image;
  const single = images?.length === 1;
  const multiple = images?.length > 1;
  const thumbnail = draft.side === "left" && draft.leftSize === "thumbnail";
  const caption = draft.subject === "work"
    ? check("useWorkTitleCaption", "Use Work title as caption", draft.useWorkTitleCaption)
    : multiple ? check("batchCaptions", "Add caption from each image’s display name", draft.batchCaptions)
      : single ? textField("caption", "Caption", images[0].caption) : "";
  const layout = choices("side", "Layout", [["full", "Full"], ["left", "Left"], ["right", "Right"]], draft.side);
  const width = choices("leftSize", "Image width", [["", "50%"], ["third", "33%"], ["thumbnail", "Thumbnail"]], draft.leftSize);
  const body = choices("body", "Body text", [["", "Below image"], ["wrap", "Wrap around image"], ["column", "In a column"]], draft.body);
  return `${caption}
    <div class="docsViewerReference__line"><span>Layout</span><div class="docsViewerReference__choices">
      ${layout}${thumbnail ? "" : check("fillWidth", "Fill available width", draft.fillWidth)}</div></div>
    ${draft.side === "left" ? `<div class="docsViewerReference__line"><span>Image width</span>${width}</div>` : ""}
    ${draft.side === "full" ? "" : `<div class="docsViewerReference__line"><span>Body text</span>${body}</div>`}
    <details${draft.expanded ? " open" : ""}>
      <summary>${single ? "Alt text and summary" : "Summary"}</summary>
      ${single ? textField("alt", "Alt text", images[0].alt) : ""}
      <label class="docsViewerReference__line"><span>${multiple ? "Summary for all images" : "Summary"}</span>
        <textarea class="docsViewer__fieldInput docsViewer__fieldInput--textarea" name="summary" rows="3">${escapeHtml(draft.summary)}</textarea>
      </label>
    </details>`;
}

function editorFields(draft) {
  const { subject, kind, destination } = draft;
  const selection = draft.selections[subject];
  const name = selectionText(subject, selection);
  const forms = Object.entries(references).map(([key, item]) => [key, item.label]);
  const types = references[kind].subjects.map(key => [key, subjects[key]]);
  const targetOptions = destinations(draft);
  const question = kind === "hidden" ? "What is it associated with?" : "What does it link to?";
  const destinationText = targetOptions.find(([id]) => id === destination)?.[1];
  const choose = selection ? "Change…" : subject === "image" ? "Choose from Image Catalogue…" : `Choose ${subjects[subject]}…`;
  let appearance = "";
  if (kind === "image") appearance = imageFields(draft);
  if (kind === "inline" || (kind === "related" && subject === "work")) {
    appearance = textField("label", kind === "inline" ? "Link text" : "Row label", referenceLabel(draft));
  }
  const result = [name, targetOptions.length > 1 && (destinationText || "Choose a destination")].filter(Boolean).join(" → ");
  return section(1, "What do you want to create?", choices("kind", "Create", forms, kind))
    + section(2, "What does it describe?", choices("subject", "Subject", types, subject)
      + `<div class="docsViewerReference__selection">${name ? `<strong>${escapeHtml(name)}</strong>` : ""}
        <button class="docsViewer__actionButton docsViewer__actionButton--defaultWidth" type="button" data-role="choose-subject">${choose}</button>
      </div>`)
    + (targetOptions.length ? section(3, question, targetOptions.length === 1 ? escapeHtml(destinationText)
      : choices("destination", question, targetOptions, destination)) : "")
    + (appearance ? section(4, "What does it look like?", appearance) : "")
    + (selection ? `<output class="docsViewerReference__result">${escapeHtml(references[kind].label)} · ${escapeHtml(result)}</output>` : "");
}

function editDraft(root, adapter, action, draft, returning) {
  const { token, label, capture } = action;
  return openDocsViewerManagementModal({
    root, signal: adapter.signal, title: label, size: "wide", restoreFocus: adapter,
    focusSelector: returning ? chooseButton : '[name="kind"]:checked',
    bodyHtml: `<div class="docsViewerReference">${editorFields(draft)}</div>`,
    actions: [{ role: "modal-primary", label: token ? "Apply" : "Insert" }, { role: "modal-cancel", label: "Cancel" }],
    onOpen(api) {
      const editor = api.host.querySelector(".docsViewerReference");
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      function updateAction() {
        const selection = draft.selections[draft.subject];
        const needsLabel = draft.kind === "inline" || (draft.kind === "related" && draft.subject === "work");
        const needsDestination = !(draft.kind === "hidden" && draft.subject === "gallery");
        primary.disabled = !selection || (needsDestination && !draft.destination) || (needsLabel && !referenceLabel(draft).trim());
        if (!token) primary.textContent = draft.subject === "image" && selection?.length > 1 ? `Insert ${selection.length} images` : "Insert";
      }
      function rememberExpansion() {
        const details = editor.querySelector("details");
        if (details) draft.expanded = details.open;
      }
      editor.addEventListener("click", event => {
        if (!event.target.closest(chooseButton)) return;
        rememberExpansion();
        api.close({ choose: true });
      });
      editor.addEventListener("input", ({ target }) => {
        if (target.type === "radio") return;
        const field = target.name;
        if (field === "alt" || field === "caption") draft.selections.image[0][field] = target.value;
        else draft[field] = target.type === "checkbox" ? target.checked : target.value;
        updateAction();
      });
      editor.addEventListener("change", ({ target }) => {
        if (target.type !== "radio") return;
        rememberExpansion();
        const { name, value } = target;
        if (name === "kind" || name === "subject") changeReference(draft, name, value);
        else draft[name] = value;
        editor.innerHTML = editorFields(draft);
        editor.querySelector(`input[name="${name}"]:checked`).focus({ preventScroll: true });
        updateAction();
      });
      editor.addEventListener("focusin", event => event.target.scrollIntoView({ block: "nearest" }));
      updateAction();
    },
    onSubmit(api) {
      const alt = api.host.querySelector('[name="alt"]');
      if (alt && !alt.value.trim()) {
        alt.closest("details").open = true;
        alt.focus();
        api.setStatus("Enter alt text for this image.");
        return false;
      }
      const source = referenceSource(draft, action, adapter.documentHref);
      if (!source) {
        api.setStatus("Check the image or link fields before applying.");
        return false;
      }
      if (!adapter.replaceCapturedSelection(capture, source)) {
        api.setStatus("Markdown source changed while this editor was open. Cancel and try again.");
        return false;
      }
      return { confirmed: true };
    }
  });
}

/** Only the final Apply writes to the captured range. Each picker temporarily replaces the editor. */
export async function openReferenceEditor({ root, adapter, action }) {
  const pickers = createReferencePickers(root, adapter);
  const target = action.token?.family === "catalogue" ? await pickers.savedTarget(action.token) : null;
  const draft = createReferenceDraft(action, target);
  let returning = false;
  while (adapter.isCurrent()) {
    const result = await editDraft(root, adapter, action, draft, returning);
    if (!result.choose || !adapter.isCurrent()) return;
    const subject = draft.subject;
    const query = action.token || draft.selections[subject] ? "" : action.capture.text.trim();
    const choice = await pickers.choose(subject, !action.token, query, draft.selections[subject]);
    if (!adapter.isCurrent()) return;
    if (choice && subject === "image") {
      selectImages(draft, choice, adapter.imageOptions().prefixes, adapter.getDocumentTarget().doc_id);
    } else if (choice) {
      draft.selections[subject] = choice;
      changeReference(draft, "subject", subject);
    }
    returning = true;
  }
}
