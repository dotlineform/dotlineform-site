import {
  buildWorkEmbeddedDeleteConfirmation,
  buildWorkEmbeddedEntry,
  buildWorkEmbeddedModalDescriptor,
  validateWorkEmbeddedEntryValues
} from "./catalogue-editor-embedded-items.js";
import {
  activateStudioModalFrame,
  openConfirmModal,
  renderStudioModalFrame
} from "./studio-modal.js";
import {
  normalizeText
} from "./catalogue-work-fields.js";
import { createStudioIcon } from "./studio-icon.js";

const ENTRY_SAVE_ROLE = "entry-modal-save";
const ENTRY_CANCEL_ROLE = "entry-modal-cancel";

// Paper dimensions in centimetres. Store each sheet once, short edge first.
const PAPER_SIZES = [
  { name: "A1", short: 59.4, long: 84.1 },
  { name: "A2", short: 42, long: 59.4 },
  { name: "A3", short: 29.7, long: 42 },
  { name: "A4", short: 21, long: 29.7 }
];

export function openWorkPaperSizes(state, orientation, opener) {
  const host = state.modalHost;
  host.innerHTML = renderStudioModalFrame({
    hidden: false, size: "compact", dialogClass: "cataloguePaperSizes",
    title: `${orientation} paper sizes`, titleId: "cataloguePaperSizesTitle",
    actionsHtml: '<ul class="cataloguePaperSizes__list"></ul>'
  });
  const close = document.createElement("button");
  close.type = "button";
  close.className = "studioUi__iconButton";
  close.dataset.role = "modal-cancel";
  close.title = "Close";
  close.setAttribute("aria-label", close.title);
  close.append(createStudioIcon(document, "x"));
  host.querySelector(".studioModal__header").append(close);

  const list = host.querySelector(".cataloguePaperSizes__list");
  for (const { name, short, long } of PAPER_SIZES) {
    const [height, width] = orientation === "Portrait" ? [long, short] : [short, long];
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `${name}, height ${height} cm, width ${width} cm`);
    const size = document.createElement("span");
    size.textContent = `${height} × ${width} cm`;
    button.append(name, size);
    button.addEventListener("click", () => controller.close({ confirmed: true, height, width }));
    item.append(button);
    list.append(item);
  }
  const controller = activateStudioModalFrame(host, {
    restoreFocus: opener, focusSelector: ".cataloguePaperSizes__list button", submitOnEnter: false
  });
  state.activeModalController = controller;
  return controller.promise.finally(() => {
    if (state.activeModalController === controller) state.activeModalController = null;
  });
}

export function closeCatalogueWorkModal(state) {
  if (state && state.activeModalController) {
    const controller = state.activeModalController;
    state.activeModalController = null;
    controller.destroy({ restoreFocus: false });
    return;
  }
  if (state && state.modalHost) state.modalHost.innerHTML = "";
}

export function openWorkEmbeddedEntryModal(state, kind, index = null) {
  const bulk = state?.mode === "bulk";
  if (!state || (bulk && (kind !== "link" || index !== null))) return Promise.resolve(null);
  if (!bulk && state.mode !== "new" && !state.currentRecord) return Promise.resolve(null);
  const descriptor = buildWorkEmbeddedModalDescriptor(kind, index, state.draft);
  if (!descriptor) return Promise.resolve(null);
  if (bulk) descriptor.title = "Add link to selected Works";
  const hasSource = work => Boolean(work.audio_source || work.video_source);
  descriptor.offerHosting = kind === "link" && (bulk
    ? state.bulkWorkIds.every(id => hasSource(state.bulkRecords.get(id))) : hasSource(state.draft));
  descriptor.hostsFile = descriptor.editing && descriptor.entries[index].hosts_file === true;
  const firstField = descriptor.fields[0];
  const secondField = descriptor.fields[1];

  closeCatalogueWorkModal(state);
  state.modalHost.innerHTML = renderWorkEmbeddedEntryModalHtml(descriptor);

  const controller = activateStudioModalFrame(state.modalHost, {
    cancelRoles: [ENTRY_CANCEL_ROLE],
    submitRoles: [ENTRY_SAVE_ROLE],
    focusSelector: `#${firstField.readOnly ? secondField.fieldId : firstField.fieldId}`,
    selectInitialFocus: true,
    onSubmit(api) {
      const firstNode = state.modalHost.querySelector(`#${firstField.fieldId}`);
      const secondNode = state.modalHost.querySelector(`#${secondField.fieldId}`);
      const firstValue = firstField.readOnly ? firstField.value : normalizeText(firstNode && firstNode.value);
      const secondValue = normalizeText(secondNode && secondNode.value);
      const validationMessage = validateWorkEmbeddedEntryValues(kind, firstValue, secondValue);
      if (validationMessage) {
        api.setStatus("error", validationMessage);
        if (firstNode && !firstValue) firstNode.focus();
        else if (secondNode && !secondValue) secondNode.focus();
        return false;
      }
      const nextEntry = buildWorkEmbeddedEntry(kind, firstValue, secondValue);
      if (descriptor.offerHosting && state.modalHost.querySelector("[data-hosts-file]").checked) nextEntry.hosts_file = true;
      const nextEntries = descriptor.entries.slice();
      if (descriptor.editing) {
        nextEntries[index] = nextEntry;
      } else {
        nextEntries.push(nextEntry);
      }
      return {
        entriesKey: descriptor.entriesKey,
        entries: nextEntries,
        entry: nextEntry,
        editing: descriptor.editing,
        index: descriptor.editing ? index : null
      };
    }
  });
  state.activeModalController = controller;
  return controller.promise.finally(() => {
    if (state.activeModalController === controller) state.activeModalController = null;
  });
}

export async function confirmWorkEmbeddedDeleteModal(state, kind, index) {
  if (!state || (state.mode !== "new" && !state.currentRecord) || state.mode === "bulk") return null;
  const confirmation = buildWorkEmbeddedDeleteConfirmation(kind, state.draft, index);
  if (!confirmation) return null;
  const result = await openConfirmModal({
    root: state.root,
    title: confirmation.title,
    body: confirmation.body,
    primaryLabel: "Delete",
    cancelLabel: "Cancel",
    defaultAction: "cancel",
    size: "compact"
  });
  if (!result || !result.confirmed) return { confirmed: false };
  const nextEntries = confirmation.entries.slice();
  nextEntries.splice(index, 1);
  return {
    confirmed: true,
    entriesKey: confirmation.entriesKey,
    entries: nextEntries,
    index
  };
}

export function renderWorkEmbeddedEntryModalHtml(descriptor) {
  const firstField = descriptor.fields[0];
  const secondField = descriptor.fields[1];
  return renderStudioModalFrame({
    hidden: false,
    title: descriptor.title,
    titleId: descriptor.titleId,
    modalRole: "studio-modal",
    backdropRole: ENTRY_CANCEL_ROLE,
    bodyHtml: `
      <div class="studioForm__fields">
        ${modalFieldHtml(firstField)}
        ${modalFieldHtml(secondField)}
        ${descriptor.offerHosting ? `<label><input type="checkbox" data-hosts-file${descriptor.hostsFile ? " checked" : ""}> Hosts file</label>` : ""}
      </div>
      <p class="studioForm__status studioModal__status" data-role="modal-status" id="${escapeHtml(descriptor.statusId)}" hidden></p>
    `,
    actions: [
      { role: ENTRY_CANCEL_ROLE, label: "Cancel" },
      { role: ENTRY_SAVE_ROLE, label: "Save", primary: true }
    ]
  });
}

function modalFieldHtml({ fieldId, label, value, type = "text", readOnly = false }) {
  return `
    <label class="studioForm__field" for="${escapeHtml(fieldId)}">
      <span class="studioForm__label">${escapeHtml(label)}</span>
      <input class="studioUi__input" id="${escapeHtml(fieldId)}" type="${escapeHtml(type)}" value="${escapeHtml(value)}"${readOnly ? " readonly" : ""}>
    </label>
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
