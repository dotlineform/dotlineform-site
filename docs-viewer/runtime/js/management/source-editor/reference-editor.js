import { escapeHtml, openDocsViewerManagementModal } from "../docs-viewer-management-modal-shell.js";
import { conceptAssociationChoices } from "./document-link.js";
import { workCaption } from "./catalogue-media-targets.js";
import { supportsBodyLayout } from "./image-placement.js";
import {
  changeReference, createReferenceDraft, destinationPicker, destinations, referenceLabel, references, referenceSource, selectImages, subjects
} from "./reference-draft.js";
import { createReferencePickers } from "./reference-picker.js";

const chooseButton = '[data-role="choose-subject"]';
const destinationButton = '[data-role="choose-destination"]';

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

function textField(field, label, value, readOnly = false) {
  return `<label class="docsViewerReference__line"><span>${label}</span>
    <input class="docsViewer__fieldInput" type="text" autocomplete="off" name="${field}" value="${escapeHtml(value)}"${readOnly ? " readonly" : ""}></label>`;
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
  const thumbnail = draft.side !== "full" && draft.imageSize === "thumbnail";
  let caption = "";
  if (draft.subject === "work") {
    const automatic = draft.useWorkTitleCaption;
    const work = draft.selections.work;
    const value = automatic ? (work ? workCaption(work) : "") : draft.caption;
    caption = check("useWorkTitleCaption", "Use Work title and year as caption", automatic)
      + textField("caption", "Caption", value, automatic);
  } else if (multiple) {
    caption = check("batchCaptions", "Add caption from each image’s display name", draft.batchCaptions);
  } else if (single) {
    caption = textField("caption", "Caption", draft.caption);
  }
  const layout = choices("side", "Layout", [["full", "Full"], ["left", "Left"], ["centre", "Centre"], ["right", "Right"]], draft.side);
  const width = choices("imageSize", "Image width", [["", "50%"], ["third", "33%"], ["thumbnail", "Thumbnail"]], draft.imageSize);
  const body = choices("body", "Body text", [["", "Below image"], ["wrap", "Wrap around image"], ["column", "In a column"]], draft.body);
  return `${multiple ? "" : textField("title", "Title", draft.title)}${caption}
    <div class="docsViewerReference__line"><span>Layout</span><div class="docsViewerReference__choices">
      ${layout}${thumbnail ? "" : check("fillWidth", "Fill available width", draft.fillWidth)}</div></div>
    ${draft.side !== "full" ? `<div class="docsViewerReference__line"><span>Image width</span>${width}</div>` : ""}
    ${supportsBodyLayout(draft.side) ? `<div class="docsViewerReference__line"><span>Body text</span>${body}</div>` : ""}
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
  const question = "What does it link to?";
  const picker = destinationPicker(draft);
  const target = draft.targets[picker];
  const targetName = selectionText(picker, target);
  const search = { work: "Search Works…", gallery: "Search Galleries…", document: "Search documents…" };
  const pick = destination === "url" ? `<label class="docsViewerReference__line"><span>URL</span>
    <input class="docsViewer__fieldInput" type="url" name="url" autocomplete="off" spellcheck="false"
      placeholder="https://…" value="${escapeHtml(draft.url)}"></label>`
    : picker && selection ? `<div class="docsViewerReference__selection">
    ${target ? `<strong>${escapeHtml(targetName)}</strong>` : ""}
    <button class="docsViewer__actionButton docsViewer__actionButton--defaultWidth" type="button" data-role="choose-destination">
      ${target ? "Change…" : search[picker]}</button></div>` : "";
  const suffix = destination === "toEntry" ? " · Catalogue document" : picker === "document" ? "" : " in Media View";
  const destinationText = picker ? targetName && targetName + suffix : targetOptions.find(([id]) => id === destination)?.[1];
  const choose = selection ? "Change…" : subject === "image" ? "Choose from Image Catalogue…" : `Choose ${subjects[subject]}…`;
  let appearance = "";
  if (kind === "image") appearance = imageFields(draft);
  if (kind === "inline" || (kind === "related" && subject !== "document")) {
    appearance = textField("label", kind === "inline" ? "Link text" : "Row label", referenceLabel(draft));
  }
  if (kind === "inline") {
    appearance += '<div class="docsViewerReference__choices">'
      + check("smallText", "Small text", draft.smallText)
      + check("showIcon", "Show destination icon", draft.showIcon) + "</div>";
  }
  const result = [name, targetOptions.length > 1 && (destinationText || "Choose a destination")].filter(Boolean).join(" → ");
  return section(1, "What do you want to create?", choices("kind", "Create", forms, kind))
    + section(2, "What does it describe?", choices("subject", "Subject", types, subject)
      + `<div class="docsViewerReference__selection">${name ? `<strong>${escapeHtml(name)}</strong>` : ""}
        <button class="docsViewer__actionButton docsViewer__actionButton--defaultWidth" type="button" data-role="choose-subject">${choose}</button>
      </div>`)
    + (targetOptions.length ? section(3, question, targetOptions.length === 1 ? escapeHtml(destinationText)
      : choices("destination", question, targetOptions, destination) + pick) : "")
    + (appearance ? section(4, "What does it look like?", appearance) : "")
    + (kind === "inline" && selection?.target?.collection === "concepts"
      ? section(5, "Association", conceptAssociationChoices(draft.association)) : "")
    + (selection ? `<output class="docsViewerReference__result">${escapeHtml(references[kind].label)} · ${escapeHtml(result)}</output>` : "");
}

function editDraft(root, adapter, action, draft, returning) {
  const { token, label, capture } = action;
  return openDocsViewerManagementModal({
    root, signal: adapter.signal, title: label, size: "wide", restoreFocus: adapter,
    focusSelector: returning || '[name="kind"]:checked',
    bodyHtml: `<div class="docsViewerReference">${editorFields(draft)}</div>`,
    actions: [{ role: "modal-primary", label: token ? "Apply" : "Insert" }, { role: "modal-cancel", label: "Cancel" }],
    onOpen(api) {
      const editor = api.host.querySelector(".docsViewerReference");
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      function updateAction() {
        const selection = draft.selections[draft.subject];
        const needsLabel = draft.kind === "inline" || (draft.kind === "related" && draft.subject !== "document");
        const picker = destinationPicker(draft);
        primary.disabled = !selection || (picker && !draft.targets[picker]) || !draft.destination
          || (draft.destination === "url" && !draft.url.trim()) || (needsLabel && !referenceLabel(draft).trim());
        if (!token) primary.textContent = draft.subject === "image" && selection?.length > 1 ? `Insert ${selection.length} images` : "Insert";
      }
      function rememberExpansion() {
        const details = editor.querySelector("details");
        if (details) draft.expanded = details.open;
      }
      editor.addEventListener("click", event => {
        const destination = event.target.closest(destinationButton);
        if (!destination && !event.target.closest(chooseButton)) return;
        rememberExpansion();
        api.close({ choose: destination ? destinationButton : chooseButton });
      });
      editor.addEventListener("input", ({ target }) => {
        if (target.type === "radio") return;
        const field = target.name;
        if (field === "alt") draft.selections.image[0][field] = target.value;
        else draft[field] = target.type === "checkbox" ? target.checked : target.value;
        updateAction();
      });
      editor.addEventListener("change", ({ target }) => {
        if (target.type !== "radio" && target.name !== "useWorkTitleCaption") return;
        rememberExpansion();
        const { name, value } = target;
        if (name === "kind" || name === "subject") changeReference(draft, name, value);
        else if (target.type === "radio") draft[name] = value;
        editor.innerHTML = editorFields(draft);
        editor.querySelector(`input[name="${name}"]${target.type === "radio" ? ":checked" : ""}`).focus({ preventScroll: true });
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
      const source = referenceSource(draft, action);
      if (!source) {
        const url = api.host.querySelector('[name="url"]');
        url?.focus();
        api.setStatus(url ? "Enter a full http:// or https:// address without a username or password."
          : "Check the image or link fields before applying.");
        return false;
      }
      if (!adapter.replaceCapturedRange(capture, source)) {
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
  const { token } = action;
  let target = null;
  if (token?.family === "catalogue") target = await pickers.savedTarget(token);
  if (token?.presentation === "inline" && token.target.collection === "catalogue") {
    // Restore the Work and its Gallery choices even though the link is a document edge.
    target = await pickers.savedTarget({ targetType: "work", targetId: token.target.doc_id });
  }
  const draft = createReferenceDraft(action, target);
  if (destinationPicker(draft) === "work") {
    draft.targets.work = await pickers.savedTarget({ targetType: "work", targetId: action.token.opens.split(":")[1] }, { memberships: false });
  }
  let returning;
  while (adapter.isCurrent()) {
    const result = await editDraft(root, adapter, action, draft, returning);
    if (!result.choose || !adapter.isCurrent()) return;
    returning = result.choose;
    const choosingTarget = returning === destinationButton;
    const subject = choosingTarget ? destinationPicker(draft) : draft.subject;
    const query = choosingTarget || draft.selections[subject] ? "" : action.selectedText;
    const pictured = choosingTarget && draft.subject === "work" ? draft.selections.work : null;
    const choice = await pickers.choose(subject, !action.token, query, draft.selections[subject], pictured);
    if (!adapter.isCurrent()) return;
    if (!choice) continue;
    if (choosingTarget) {
      if (choice.target?.collection === "catalogue") {
        draft.targets.work = { targetId: choice.target.doc_id, title: choice.title };
        draft.destination = "toEntry";
      } else draft.targets[subject] = choice;
    } else if (subject === "image") {
      selectImages(draft, choice, adapter.imageOptions().prefixes, adapter.getDocumentTarget().doc_id);
    } else {
      draft.selections[subject] = choice;
      changeReference(draft, "subject", subject);
    }
  }
}
