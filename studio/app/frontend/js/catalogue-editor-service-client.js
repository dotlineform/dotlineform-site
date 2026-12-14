import {
  CATALOGUE_READ_ENDPOINTS,
  CATALOGUE_WRITE_ENDPOINTS,
  getJson,
  postJson,
  postForm
} from "./studio-transport.js";
import { buildWorkSaveForm } from "./catalogue-work-attachments.js";

/**
 * @typedef {Object} WorkSaveMedia
 * @property {boolean} regenerateImage Confirmed picker intent, outside canonical metadata.
 * @property {Map<string, File>} pendingAttachments Draft files keyed by their displayed managed identity.
 * @property {{total_bytes: number, metadata_bytes: number}} attachmentLimits Service-owned limits.
 */

export function saveCatalogueBulkRecords(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.bulkSave, payload);
}

export function readSelectedCatalogueWorks(ids) {
  return postJson(CATALOGUE_READ_ENDPOINTS.workLookup, { ids });
}

/** Change only the Catalogue document's star in Working Selected Documents. */
export function setWorkSelected(workId, selected) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.setWorkSelected, { work_id: workId, selected });
}

/** Delete exact Work IDs or a UI-confirmed empty Series, without revision comparisons. */
export function applyCatalogueDelete(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.deleteApply, payload);
}

/** Create and complete one Work; canonical success can include a local completion error.
 * @param {Object} payload Canonical record and Gallery memberships.
 * @param {WorkSaveMedia} media Draft-held media operations submitted with this Save.
 */
export function createCatalogueWork(payload, media) {
  return postWorkSave(CATALOGUE_WRITE_ENDPOINTS.createWork, payload, media);
}

/** Await creation and normal media completion for exactly the confirmed filenames. */
export function createCatalogueWorkBatch(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.createWorkBatch, payload);
}

/** Await Work Save and its local media completion in one request.
 * @param {Object} payload Canonical draft, Work identity and Gallery memberships.
 * @param {WorkSaveMedia} media Draft-held media operations submitted with this Save.
 */
export function saveCatalogueWork(payload, media) {
  return postWorkSave(CATALOGUE_WRITE_ENDPOINTS.saveWork, payload, media);
}

function postWorkSave(url, payload, media) {
  const request = { ...payload, regenerate_image: media.regenerateImage };
  return media.pendingAttachments.size
    ? postForm(url, buildWorkSaveForm(request, media.pendingAttachments, media.attachmentLimits))
    : postJson(url, request);
}

/** Resolve a draft's source identity at the local Catalogue owner without saving it. */
export function openWorkProjectMedia(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.openProjectMedia, payload);
}

/** Receive one disposable WebP and its original source measurements. */
export async function previewWorkProjectMedia(selection, { signal } = {}) {
  const response = await fetch(CATALOGUE_WRITE_ENDPOINTS.previewProjectMedia, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      media_source_id: selection.media_source_id,
      project_folder: selection.project_folder,
      project_subfolder: selection.project_subfolder,
      project_filename: selection.project_filename
    }),
    signal
  });
  if (!response.ok) {
    const payload = await response.json();
    throw new Error(payload.error || `HTTP ${response.status}`);
  }
  const width = Number(response.headers.get("X-Source-Width-Px"));
  const height = Number(response.headers.get("X-Source-Height-Px"));
  const blob = await response.blob();
  return { blob, width_px: width, height_px: height };
}

export function createCatalogueSeries(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.createSeries, payload);
}

export function saveCatalogueSeries(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.saveSeries, payload);
}

export function createCatalogueGallery(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.createGallery, payload);
}

export function saveCatalogueGallery(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.saveGallery, payload);
}

export function deleteCatalogueGallery(payload) {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.deleteGallery, payload);
}

export function refreshCatalogue() {
  return postJson(CATALOGUE_WRITE_ENDPOINTS.refresh, {});
}

export function changeHostedPlayback(workId, kind, remove) {
  const endpoints = remove ? CATALOGUE_WRITE_ENDPOINTS.removePlayback : CATALOGUE_WRITE_ENDPOINTS.preparePlayback;
  return postJson(endpoints[kind], { work_id: workId });
}

export function readCatalogueRefreshStatus() {
  return getJson(CATALOGUE_WRITE_ENDPOINTS.refreshStatus);
}

function queryString(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    const raw = String(value == null ? "" : value);
    const text = key.startsWith("project_") || key === "media_source_id" ? raw : raw.trim();
    if (text) search.set(key, text);
  });
  return search.toString();
}

export function readWorkMediaSources() {
  const qs = queryString({ mode: "sources" });
  return getJson(`${CATALOGUE_WRITE_ENDPOINTS.projectMedia}?${qs}`);
}

export function readProjectMediaFolders(mediaSourceId = "", query = "") {
  const qs = queryString({ mode: "folders", media_source_id: mediaSourceId, q: query });
  return getJson(`${CATALOGUE_WRITE_ENDPOINTS.projectMedia}?${qs}`);
}

export function readProjectMediaFiles(options = {}) {
  const qs = queryString({
    mode: "files",
    kind: options.kind,
    media_source_id: options.mediaSourceId,
    project_folder: options.projectFolder,
    project_subfolder: options.projectSubfolder,
    q: options.query
  });
  return getJson(`${CATALOGUE_WRITE_ENDPOINTS.projectMedia}?${qs}`);
}
