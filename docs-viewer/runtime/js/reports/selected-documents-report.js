import { applySelectedDocumentChange, prepareSelectedDocuments, sortSelectedDocumentRows } from "../shared/docs-selected-documents.js";
import { appendCollectionThumbnail, loadCatalogueCollectionThumbnailSettings } from "../shared/docs-collection-browsing.js";
import { catalogueWorkThumbnail } from "../shared/docs-viewer-catalogue-media.js";
import { requestUrl } from "../shared/docs-viewer-asset-url.js";
import { fetchSelectedDocumentRows } from "../shared/docs-viewer-data.js";

/** Mount a saved selection list; disposal ends its local/public retained lifetime. */
export async function mountSelectedDocumentsReport(context) {
  const root = context.reportRoot;
  const documentRef = root.ownerDocument;
  const mediaRoot = context.mediaRoot?.replace(/\/+$/, "");
  let data = null;
  let released = false;
  let initialLoading = true;
  let thumbnailSettings = null;
  let thumbnailSettingsRead = null;
  let thumbnailUpdate = null;
  const pendingThumbnails = new Set();
  root.dataset.reportId = "selected_documents";
  root.dataset.reportColumns = "1";

  const table = documentRef.createElement("div");
  table.className = "docsViewerReport__table";
  const head = documentRef.createElement("div");
  head.className = "docsViewerReport__toolbar docsViewerReport__selectedSort";
  head.setAttribute("role", "group");
  head.setAttribute("aria-label", "Sort selected documents");
  const list = documentRef.createElement("ul");
  list.className = "docsViewerReport__rows";
  table.append(head, list);
  const items = new WeakMap();
  let sortKey = "collection";
  let sortDir = "asc";
  const controls = [["collection", "Collection"], ["title", "Title"]].map(([key, label]) => {
    const button = documentRef.createElement("button");
    button.type = "button";
    button.className = "docsViewer__toolbarIconButton";
    button.dataset.reportSort = key;
    button.addEventListener("click", () => {
      sortDir = key === sortKey && sortDir === "asc" ? "desc" : "asc";
      sortKey = key;
      renderOrder();
    });
    head.appendChild(button);
    return { key, label, button };
  });

  // Move existing links and images so sorting never prepares thumbnails again.
  function renderOrder() {
    for (const { key, label, button } of controls) {
      const active = key === sortKey;
      button.textContent = active ? (sortDir === "asc" ? "▲" : "▼") : "–";
      button.title = `Sort by ${label} ${active && sortDir === "asc" ? "descending" : "ascending"}`;
      button.dataset.state = active ? "active" : "";
      button.setAttribute("aria-label", active
        ? `${button.title}. Currently sorted ${sortDir === "asc" ? "ascending" : "descending"}.`
        : button.title);
    }
    sortSelectedDocumentRows(data.rows, sortKey, sortDir);
    list.replaceChildren(...data.rows.map(row => items.get(row)));
  }

  function prepareThumbnail(row, revision) {
    pendingThumbnails.delete(row);
    if (row.collection && row.has_thumbnail === true) {
      if (!mediaRoot) throw new Error("Selected Documents thumbnail media is not configured.");
      const owner = "collections/" + encodeURIComponent(row.collection);
      row.thumbnailSrc = requestUrl(mediaRoot + "/" + owner + "/thumbs/" + encodeURIComponent(row.doc_id + "-thumb.webp"), { reloadNonce: revision });
    } else if (row.thumbnailWorkId && thumbnailSettings) {
      row.thumbnailSrc = catalogueWorkThumbnail(row.thumbnailWorkId, row.title, thumbnailSettings).src;
    } else {
      row.thumbnailSrc = "";
      if (row.thumbnailWorkId) pendingThumbnails.add(row);
    }
  }

  async function resolvePendingThumbnails() {
    if (!pendingThumbnails.size) return;
    if (!thumbnailSettingsRead) thumbnailSettingsRead = loadCatalogueCollectionThumbnailSettings(context);
    const settings = await thumbnailSettingsRead;
    if (released) return;
    thumbnailSettings = settings;
    pendingThumbnails.forEach((row) => prepareThumbnail(row));
  }

  function render() {
    if (released) return;
    const reserveThumbnailSpace = data.rows.some((row) => row.thumbnailSrc);
    table.classList.toggle("docsViewerReport__table--thumbnails", reserveThumbnailSpace);
    data.rows.forEach(function (row) {
      const item = documentRef.createElement("li");
      item.className = "docsViewerReport__row";
      const link = documentRef.createElement("a");
      link.className = "docsViewerReport__cellLink docsViewerReport__collectionButton";
      link.href = row.href;
      link.setAttribute("aria-label", row.title ? `${row.title}, ${row.collectionTitle}` : row.collectionTitle);
      const icon = documentRef.createElement("span");
      icon.className = "docsViewer__listIcon";
      icon.setAttribute("aria-hidden", "true");
      if (row.collectionIconUrl) icon.style.maskImage = `url("${row.collectionIconUrl}")`;
      else icon.classList.add("docsViewer__icon--dlf-doc");
      link.appendChild(icon);
      if (reserveThumbnailSpace) appendCollectionThumbnail(link, row.thumbnailSrc || undefined);
      const title = documentRef.createElement("span");
      title.className = "docsViewerReport__title";
      title.textContent = row.title;
      link.appendChild(title);
      item.appendChild(link);
      items.set(row, item);
    });
    if (data.rows.length) {
      renderOrder();
      root.replaceChildren(table);
    } else {
      const note = documentRef.createElement("p");
      note.className = "docsViewerReport__status";
      note.textContent = "No selected documents.";
      root.replaceChildren(note);
    }
  }

  function renderError(error) {
    if (released) return;
    const note = documentRef.createElement("p");
    note.className = "docsViewerReport__status";
    note.textContent = error.message;
    root.replaceChildren(note);
  }

  function updateView() {
    if (initialLoading || thumbnailUpdate) return;
    if (!pendingThumbnails.size) { render(); return; }
    thumbnailUpdate = resolvePendingThumbnails().then(render).catch(renderError).finally(() => {
      if (!released) thumbnailUpdate = null;
    });
  }

  context.registerRetainedView?.({
    id: "selected_documents",
    capture: () => ({ key: sortKey, direction: sortDir }),
    restore: saved => {
      if (released || (sortKey === saved.key && sortDir === saved.direction)) return;
      sortKey = saved.key;
      sortDir = saved.direction;
      if (!initialLoading) renderOrder();
    },
    dispose: () => {
      released = true;
      data = null;
      pendingThumbnails.clear();
      thumbnailSettings = null;
      thumbnailSettingsRead = null;
      thumbnailUpdate = null;
    }
  });
  if (context.collectionProvider && context.collectionProvider.subscribeDocumentChanges) context.collectionProvider.subscribeDocumentChanges(function (change) {
    if (released || !data) return;
    const effect = applySelectedDocumentChange(data, change);
    if (!effect) return;
    if (effect.deleted) pendingThumbnails.delete(effect.row);
    else if (effect.thumbnailChanged) prepareThumbnail(effect.row, String(Date.now()));
    updateView();
  });

  try {
    if (released) return false;
    const rows = await fetchSelectedDocumentRows(context.selectedUrl);
    if (released) return false;
    data = prepareSelectedDocuments(rows, context.viewerUrlForDocument, context.workspaceConfig.collectionsById);
    data.rows.forEach((row) => prepareThumbnail(row));
    await resolvePendingThumbnails();
    if (released) return false;
    initialLoading = false;
    render();
    return true;
  } catch (error) {
    if (released) return false;
    data = null;
    pendingThumbnails.clear();
    throw error;
  }
}
