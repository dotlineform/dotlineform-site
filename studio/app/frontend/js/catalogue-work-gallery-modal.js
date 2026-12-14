import { createCatalogueGallery, saveCatalogueGallery, deleteCatalogueGallery } from "./catalogue-editor-service-client.js";
import { loadStudioServerReadJson } from "./studio-data.js";
import { openWorkDefinitionModal } from "./catalogue-work-definition-modal.js";

function nextGalleryId(galleriesById) {
  let highestId = 0;
  for (const id of galleriesById.keys()) highestId = Math.max(highestId, Number(id));
  return String(highestId + 1).padStart(3, "0");
}

export function saveWorkGalleryDefinition(galleriesById, {
  galleryId = "", title, seriesId = null, related = false, description, marker
}) {
  const payload = {
    gallery_id: galleryId || nextGalleryId(galleriesById),
    title,
    series_id: seriesId,
    related_to_series: Boolean(seriesId && related),
    ...(description ? { description } : {}),
    ...(marker ? { marker } : {})
  };
  return galleryId ? saveCatalogueGallery(payload) : createCatalogueGallery(payload);
}

/** Edit a Gallery in the current browse context or confirm removal of an empty Gallery. */
export async function openWorkGalleryModal(state, { galleryId = "", restoreFocus, onBusyChange, deleteEmpty = false } = {}) {
  const browsingGallery = state.browseKind === "gallery";
  const seriesId = browsingGallery || deleteEmpty ? null : state.draft.series_id || null;
  const series = seriesId ? state.seriesById.get(seriesId) : null;
  if (seriesId && (!series || series.series_id !== seriesId || typeof series.title !== "string")) {
    throw new Error("The displayed Series context is unavailable. Reload the Work before editing a Gallery.");
  }
  let record = galleryId ? state.galleriesById.get(galleryId) : {};
  let relatedToSeries = false;
  if (galleryId && seriesId) {
    const lookup = await loadStudioServerReadJson("catalogue_gallery_record", galleryId, { cache: "no-store" });
    if (lookup.gallery_id !== galleryId || lookup.record?.gallery_id !== galleryId
      || typeof lookup.record.title !== "string"
      || !Array.isArray(lookup.related_series_ids)) {
      throw new Error("Gallery lookup is missing its exact record or Series associations.");
    }
    record = lookup.record;
    relatedToSeries = lookup.related_series_ids.includes(seriesId);
  }
  const { title = "" } = record;
  let deleteMessage = "";
  if (deleteEmpty) {
    deleteMessage = `Your Work changes were saved. “${title}” (${galleryId}) now has no Works. Deleting it also removes any Series-wide relevance for this Gallery.`;
  } else if (galleryId) {
    deleteMessage = () => {
      const count = state.seriesBrowser.savedGalleryMemberCount(galleryId);
      const membership = count
        ? `This removes the Gallery from ${count} ${count === 1 ? "Work" : "Works"}. All Works will be kept.`
        : "This Gallery has no Works.";
      return `Delete “${title}” (${galleryId})? ${membership} Any Series-wide relevance will also be removed.`;
    };
  }
  let deleteError = null;
  const result = await openWorkDefinitionModal(state, {
    kind: "Gallery", id: galleryId, title, restoreFocus, onBusyChange, deleteMessage,
    galleryPresentation: record,
    deleteOnly: deleteEmpty, cancelLabel: deleteEmpty ? "Keep Gallery" : "Cancel",
    checkbox: deleteEmpty ? null : {
      label: "Relates to all works in this series",
      context: browsingGallery ? "Edit Series-wide relevance in Series view."
        : series ? `Series: ${series.title} (${seriesId})` : "Choose a Series for this Work to enable this option.",
      checked: relatedToSeries,
      disabled: !series
    },
    save: ({ title: savedTitle, related, description, marker }) => saveWorkGalleryDefinition(state.galleriesById, {
      galleryId, title: savedTitle, seriesId, related, description, marker
    }),
    remove: galleryId ? async () => {
      try {
        return await deleteCatalogueGallery({ gallery_id: galleryId });
      } catch (error) {
        deleteError = error;
        throw error;
      }
    } : undefined
  });
  if (deleteEmpty && deleteError && !result.confirmed) throw deleteError;
  return result;
}
