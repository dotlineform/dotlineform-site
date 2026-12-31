import {
  activateStudioModalFrame,
  renderStudioModalFrame
} from "./studio-modal.js";
import {
  createFilePicker,
  createFilePickerConfig,
  filePickerText
} from "/shared/frontend/js/file-picker.js";
import { clearAutomaticWorkDimensions, clearWorkImagePreview } from "./catalogue-work-image-preview.js";

function projectMediaState(state) {
  if (!state.projectMediaPicker) {
    state.projectMediaPicker = {
      folders: [],
      folderLoadPromise: null,
      mediaSourceId: ""
    };
  }
  return state.projectMediaPicker;
}

/** Seed only single-image picking, using saved records already held by this editor. */
function initialProjectMediaSelection(state, options) {
  const selection = {
    scope: options.getMediaSourceId(),
    folder: state.draft.project_folder,
    subfolder: state.draft.project_subfolder,
    filename: state.draft.project_filename
  };
  if (options.selectionMode === "folder" || selection.folder) return selection;
  const seriesId = options.getDisplayedSeriesId();
  if (!seriesId) return selection;
  let highestId = "";
  let highestWork = null;
  for (const [workId, record] of state.sourceWorkRecordsById) {
    if (record.series_id === seriesId && record.project_folder && workId > highestId) {
      highestId = workId;
      highestWork = record;
    }
  }
  return highestWork ? {
    scope: highestWork.media_source_id ?? state.workMediaSourceConfig.defaultMediaSourceId,
    folder: highestWork.project_folder,
    subfolder: highestWork.project_subfolder,
    filename: ""
  } : selection;
}

export function resetProjectMediaFolders(state) {
  const picker = projectMediaState(state);
  picker.folders = [];
  picker.folderLoadPromise = null;
  picker.mediaSourceId = "";
}

async function loadProjectFolders(state, mediaSourceId, options) {
  const picker = projectMediaState(state);
  if (picker.mediaSourceId !== mediaSourceId) {
    picker.folders = [];
    picker.folderLoadPromise = null;
    picker.mediaSourceId = mediaSourceId;
  }
  if (picker.folderLoadPromise) return picker.folderLoadPromise;
  if (picker.folders.length) return picker.folders;
  const loadPromise = options.loadProjectFolders(mediaSourceId, "")
    .then((payload) => {
      const folders = payload.project_folders.map(record => record.project_folder);
      if (picker.mediaSourceId === mediaSourceId) picker.folders = folders;
      return folders;
    })
    .finally(() => {
      if (picker.folderLoadPromise === loadPromise) picker.folderLoadPromise = null;
    });
  picker.folderLoadPromise = loadPromise;
  return loadPromise;
}

function setDraftField(state, fieldKey, value, options = {}) {
  if (!state.draft) state.draft = {};
  const text = value ?? "";
  if (typeof text !== "string") throw new Error("Work source fields must be text or absent.");
  state.draft[fieldKey] = text;
  const node = state.fieldNodes && state.fieldNodes.get ? state.fieldNodes.get(fieldKey) : null;
  if (node && "value" in node) node.value = state.draft[fieldKey];
  if (node && node.dataset && node.dataset.displayTarget) {
    const displayNode = node.ownerDocument.getElementById(node.dataset.displayTarget);
    if (displayNode) displayNode.textContent = state.draft[fieldKey];
  }
  if (state.mode === "bulk" && state.bulkTouchedFields) state.bulkTouchedFields.add(fieldKey);
  if (typeof options.onFieldInput === "function") {
    options.onFieldInput(fieldKey);
  } else if (typeof options.onStateChange === "function") {
    options.onStateChange();
  }
}

function applyProjectMediaSelection(state, selection, options = {}) {
  state.pendingWorkBatch = null;
  state.pendingSourceFolder = null;
  state.regenerateImage = true;
  const sourceId = selection.media_source_id === state.workMediaSourceConfig.defaultMediaSourceId ? "" : selection.media_source_id;
  if (state.draft.media_source_id !== sourceId ||
      ["project_folder", "project_subfolder", "project_filename"].some(key => state.draft[key] !== (selection[key] ?? ""))) {
    state.draft.thumbnail_crop = null;
  }
  if (state.mode === "new" && !state.draft.work_id) {
    state.draft.work_id = state.nextSuggestedWorkId;
    state.searchNode.value = state.draft.work_id;
  }
  setDraftField(state, "media_source_id", sourceId, options);
  setDraftField(state, "project_folder", selection.project_folder, options);
  setDraftField(state, "project_subfolder", selection.project_subfolder, options);
  setDraftField(state, "project_filename", selection.project_filename, options);
  if (state.mode === "new" && !state.draft.title) {
    setDraftField(state, "title", selection.project_filename.replace(/\.[^.]+$/, ""), options);
  }
}

function renderPickerBody() {
  return '<div data-role="catalogue-project-media-picker"></div>';
}

function createProjectMediaPickerConfig(overrides = {}) {
  return createFilePickerConfig({
    ...overrides,
    search: {
      ...(overrides && overrides.search ? overrides.search : {}),
      openFolderSearchOnFocus: true
    }
  });
}

/**
 * Return picker-selected source identities and the already loaded folder filenames.
 * Callers own initialSelection and requireSubfolder when their workflow needs them.
 * Optional validateSelection returns an authoring error; it receives the completed
 * selection and must not reread or mutate the picker/draft.
 */
export async function openProjectMediaModal(state, options = {}) {
  const host = state.modalHost;
  if (!host || typeof options.loadProjectFiles !== "function" || typeof options.loadProjectFolders !== "function") return null;
  const pickerConfig = createProjectMediaPickerConfig(options.filePickerConfig);
  const initialSelection = options.initialSelection ?? initialProjectMediaSelection(state, options);
  const mediaSourceId = initialSelection.scope;
  const folderMode = options.selectionMode === "folder";
  host.innerHTML = renderStudioModalFrame({
    hidden: false,
    modalRole: "studio-modal",
    backdropRole: "modal-cancel",
    title: filePickerText(pickerConfig, folderMode ? "folderModalTitle" : "modalTitle"),
    size: "wide",
    bodyHtml: renderPickerBody(),
    statusHtml: '<p class="studioForm__status studioModal__status" data-role="modal-status" role="status" hidden></p>',
    actions: [
      { role: "modal-cancel", label: filePickerText(pickerConfig, "cancelButton") },
      { role: "modal-primary", label: filePickerText(pickerConfig, "confirmButton"), primary: true, disabled: true }
    ]
  });

  let modalController = null;
  const pickerRoot = host.querySelector('[data-role="catalogue-project-media-picker"]');
  const primaryNode = host.querySelector('[data-role="modal-primary"]');
  const statusNode = host.querySelector('[data-role="modal-status"]');
  const confirmLabel = primaryNode.textContent;
  let changeNote = "";
  const pickerController = createFilePicker(pickerRoot, {
    id: "catalogueProjectMediaFilePicker",
    scope: mediaSourceId,
    primaryNode,
    config: pickerConfig,
    selectionMode: folderMode ? "folder" : "single",
    requireSubfolder: options.requireSubfolder,
    lockFolder: options.lockFolder,
    initialSelection,
    loadFolders: () => loadProjectFolders(state, mediaSourceId, options),
    loadFiles: async request => {
      const payload = await options.loadProjectFiles({
        kind: options.mediaKind,
        mediaSourceId,
        projectFolder: request.folder,
        projectSubfolder: request.subfolder,
        query: ""
      });
      return {
        subfolders: payload.subfolders.map(record => ({ subfolder: record.project_subfolder })),
        files: payload.files
      };
    },
    onSingleFileChange: options.sourceChangeNote && (selection => {
      changeNote = selection ? options.sourceChangeNote(selection) : "";
      statusNode.textContent = changeNote;
      statusNode.hidden = !changeNote;
      primaryNode.textContent = changeNote ? "Change source" : confirmLabel;
    }),
    onSubmit: () => {
      if (changeNote) primaryNode.focus();
      else if (modalController) modalController.submit();
    }
  });

  modalController = activateStudioModalFrame(host, {
    focusSelector: '[role="dialog"]',
    submitOnEnter: false,
    async onSubmit(api) {
      await pickerController.ready;
      const result = pickerController.submit();
      if (result && result.ok === false) {
        if ("status" in result) api.setStatus(result.statusKind || "error", result.status || "");
        return false;
      }
      const selected = result.selection;
      const selection = {
        media_source_id: selected.scope,
        project_folder: selected.folder,
        project_subfolder: selected.subfolder || "",
        project_filename: selected.filename,
        filenames: selected.filenames
      };
      const error = options.validateSelection?.(selection);
      if (error) {
        api.setStatus("error", error);
        return false;
      }
      return { selection };
    }
  });
  pickerController.ready.then(() => {
    if (host.querySelector('[data-role="studio-modal"]')) pickerController.focusPreferred();
  });

  const result = await modalController.promise;
  pickerController.destroy();
  return result;
}

export async function openProjectMediaPickerForCurrentDraft(state, options = {}) {
  const result = await openProjectMediaModal(state, options);
  if (result && result.confirmed) {
    applyProjectMediaSelection(state, result.selection, options);
    await options.onImageSelected(result.selection);
  }
  return result;
}

/** Store the original within the Work's project, independently of the image subfolder. */
export async function chooseWorkMediaSource(state, kind, options) {
  const key = kind + "_source";
  const scope = state.workMediaSourceConfig.defaultMediaSourceId;
  const folder = state.draft.project_folder;
  const parts = state.draft[key] ? state.draft[key].split("/") : [];
  const filename = parts.pop() || "";
  const subfolder = !filename && kind === "video" && options.getMediaSourceId() === scope
    ? state.draft.project_subfolder : parts.join("/");
  const result = await openProjectMediaModal(state, {
    ...options,
    mediaKind: kind,
    lockFolder: Boolean(folder),
    sourceChangeNote(selected) {
      const saved = state.currentRecord;
      if (!saved?.[kind === "audio" ? "audio_copy" : "video_package"]) return "";
      const path = [selected.subfolder, selected.filename].filter(Boolean).join("/");
      if (selected.folder === saved.project_folder && path === saved[key]) return "";
      return kind === "audio"
        ? "Changing the source keeps the current listening copy. To replace it, save the new source, then prepare and publish the audio."
        : "Changing the source keeps the current film. To clear its files before replacing it, cancel, choose Remove hosted video and publish the removal first.";
    },
    filePickerConfig: { text: { modalTitle: "Choose " + kind } },
    initialSelection: { scope, folder, subfolder, filename }
  });
  if (result?.confirmed) {
    const selected = result.selection;
    if (!folder) setDraftField(state, "project_folder", selected.project_folder, options);
    setDraftField(state, key, [selected.project_subfolder, selected.project_filename].filter(Boolean).join("/"), options);
  }
}

/** Confirm an unsaved batch; Save alone persists it and completes local media. */
export async function openProjectMediaFolderForCurrentDraft(state, options = {}) {
  if (state.mode !== "new") return null;
  const result = await openProjectMediaModal(state, { ...options, selectionMode: "folder", requireSubfolder: true });
  if (!result?.confirmed) return result;
  const selection = result.selection;
  clearWorkImagePreview(state);
  clearAutomaticWorkDimensions(state);
  state.pendingWorkBatch = {
    media_source_id: selection.media_source_id,
    project_folder: selection.project_folder,
    project_subfolder: selection.project_subfolder,
    filenames: selection.filenames.slice()
  };
  state.regenerateImage = false;
  state.draft.work_id = "";
  state.searchNode.value = "";
  setDraftField(state, "title", "", options);
  setDraftField(state, "project_folder", selection.project_folder, options);
  setDraftField(state, "project_subfolder", selection.project_subfolder, options);
  setDraftField(state, "project_filename", "", options);
  return result;
}
