import { createCatalogueSeries } from "./catalogue-editor-service-client.js";
import { suggestNextSeriesId } from "./catalogue-series-records.js";
import { openWorkDefinitionModal } from "./catalogue-work-definition-modal.js";
import { openWorkGalleryModal, saveWorkGalleryDefinition } from "./catalogue-work-gallery-modal.js";
import { openWorkSeriesTitleModal } from "./catalogue-work-series-modal.js";
import { catalogueSaveCompletionError, catalogueSavedActionError } from "./catalogue-save-result.js";
import { syncWorkRouteBusyState } from "./catalogue-work-route-state.js";

function removeGalleryMembership(record, galleryId) {
  if (Array.isArray(record?.gallery_ids)) {
    record.gallery_ids = record.gallery_ids.filter(id => id !== galleryId);
    if (record.track_ids) delete record.track_ids[galleryId];
  }
}

function applyGalleryResult(state, response, { deleteEmpty, attachToDraft }) {
  const id = response.gallery_id;
  if (response.deleted) {
    state.galleriesById.delete(id);
    // The completed Work Save already removed the last direct membership.
    if (deleteEmpty) return;
    // A draft may include the Gallery even when there are no saved members.
    for (const record of [state.draft, state.baselineDraft, state.currentRecord]) {
      removeGalleryMembership(record, id);
    }
    for (const workId of response.affected_work_ids) {
      removeGalleryMembership(state.workSearchById.get(workId), id);
      removeGalleryMembership(state.sourceWorkRecordsById.get(workId), id);
      removeGalleryMembership(state.bulkRecords.get(workId), id);
    }
  } else {
    state.galleriesById.set(id, response.record);
    if (response.created && attachToDraft) {
      state.draft.gallery_ids = [...(state.draft.gallery_ids || []), id].sort();
      if (state.mode === "bulk") state.bulkTouchedFields.add("gallery_ids");
    }
  }
}

function applySeriesResult(state, response) {
  const id = response.deleted ? response.id : response.series_id;
  if (response.deleted) {
    state.seriesById.delete(id);
    if (state.draft.series_id === id) state.draft.series_id = "";
  } else {
    state.seriesById.set(id, response.record);
  }
}

function validateResponse(kind, requestedId, response) {
  const key = kind === "Gallery" ? "gallery_id" : "series_id";
  const id = kind === "Series" && response?.deleted ? response.id : response?.[key];
  if (!response?.ok || typeof id !== "string" || !id || (requestedId && id !== requestedId)
    || (!requestedId && !response.created)
    || (response.deleted && kind === "Series" && response.kind !== "series")
    || (!response.deleted && (response.record?.[key] !== id || typeof response.record.title !== "string"))) {
    throw new Error(`${kind} response is missing its exact record.`);
  }
}

/** Keep the Work draft while a shared definition saves; refresh saved labels and membership baselines. */
export async function editWorkDefinition(state, {
  kind, id = "", restoreFocus, refresh, noteCatalogueSaved, deleteEmpty = false, createFromBrowser = false
}) {
  if (state.isEditingDefinition || state.isSaving || state.isBuilding || state.isDeleting || !state.serverAvailable) return null;
  if (!deleteEmpty) state.messageController.clearActionMessages();
  state.isEditingDefinition = true;
  const panels = [...state.root.children].filter(node => node !== state.modalHost);
  const previousInert = panels.map(node => node.inert);
  const lockPanels = () => panels.forEach(node => { node.inert = true; });
  lockPanels();
  let result;
  let response = null;
  let errorMessage = "";
  let definitionChanged = false;
  try {
    const onBusyChange = busy => {
      state.isSaving = busy;
      syncWorkRouteBusyState(state);
    };
    const modalOptions = { restoreFocus, onBusyChange };
    if (createFromBrowser) {
      result = await openWorkDefinitionModal(state, {
        ...modalOptions, kind, chooseKind: true,
        save: ({ kind: selectedKind, title, description, marker }) => selectedKind === "Gallery"
          ? saveWorkGalleryDefinition(state.galleriesById, { title, description, marker })
          : createCatalogueSeries({ series_id: suggestNextSeriesId(state.seriesById.values()), record: { title } })
      });
    } else {
      result = kind === "Gallery"
        ? await openWorkGalleryModal(state, { ...modalOptions, galleryId: id, deleteEmpty })
        : await openWorkSeriesTitleModal(state, { ...modalOptions, seriesId: id });
    }
    if (result.confirmed) {
      response = result.response;
      noteCatalogueSaved(response);
      validateResponse(result.kind, id, response);
      if (result.kind === "Gallery") applyGalleryResult(state, response, { deleteEmpty, attachToDraft: !createFromBrowser });
      else applySeriesResult(state, response);
      definitionChanged = response.changed || response.created || response.deleted;
      errorMessage = catalogueSaveCompletionError(response);
    }
  } catch (error) {
    errorMessage = catalogueSavedActionError(response, error) || error.message;
    result = null;
  } finally {
    state.isEditingDefinition = false;
    state.isSaving = false;
    panels.forEach((node, index) => { node.inert = previousInert[index]; });
    try {
      if (!createFromBrowser) {
        refresh();
        if (definitionChanged) state.seriesBrowser?.refresh();
      }
    } catch (error) {
      errorMessage = catalogueSavedActionError(response, error) || error.message;
      result = null;
    }
    restoreFocus?.focus({ preventScroll: true });
  }
  if (errorMessage) {
    const message = deleteEmpty ? `Work changes saved, but Gallery cleanup did not finish. ${errorMessage}` : errorMessage;
    state.messageController.setActionTextWithState(state.statusNode, message, "error");
  } else if (result?.confirmed) {
    if (deleteEmpty) state.messageController.clearActionMessages();
    state.messageController.setActionTextWithState(state.statusNode, response.deleted ? `Deleted ${result.kind}.` : "Saved.", "success");
  }
  return result;
}

/** Offer each Gallery emptied by a completed Work Save as its own explicit deletion. */
export async function offerEmptyGalleryCleanup(state, { galleryIds, ...options }) {
  for (const id of galleryIds) {
    const result = await editWorkDefinition(state, { ...options, kind: "Gallery", id, deleteEmpty: true });
    if (!result || catalogueSaveCompletionError(result.response)) break;
  }
}
