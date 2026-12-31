import { imagePreviewUrl, readImageCatalogue } from "./docs-viewer-management-client.js";
import { showThumbnailCrop } from "/shared/frontend/js/thumbnail-crop.js";
import { addCollectionFilters, mountImageMenu } from "./docs-viewer-image-collections.js";
import { escapeHtml, openDocsViewerManagementModal } from "./docs-viewer-management-modal-shell.js";

/** Keep both directions so a saved document can replace just its own memberships. */
export function applyImageUses(catalogue, { collection, doc_id, stems, title }) {
  const key = collection + "/" + doc_id;
  const previous = catalogue.documents.get(key) || [];
  for (const stem of previous) {
    const uses = catalogue.uses.get(stem);
    uses.delete(key);
    if (!uses.size) catalogue.uses.delete(stem);
  }
  if (stems.length) catalogue.documents.set(key, stems);
  else catalogue.documents.delete(key);
  for (const stem of stems) {
    if (!catalogue.uses.has(stem)) catalogue.uses.set(stem, new Map());
    catalogue.uses.get(stem).set(key, { collection, doc_id, title });
  }
  return [...previous, ...stems];
}

export async function loadImageCatalogue(client) {
  const { document_uses, ...catalogue } = await readImageCatalogue(client);
  catalogue.uses = new Map();
  catalogue.documents = new Map();
  for (const [collection, documents] of Object.entries(document_uses)) {
    for (const [doc_id, stems] of Object.entries(documents)) {
      applyImageUses(catalogue, { collection, doc_id, stems });
    }
  }
  return catalogue;
}

const UNUSED = "#unused";

export const imageListHtml = `
  <input type="search" class="docsViewer__fieldInput" placeholder="Search images" aria-label="Search images">
  <div class="imageCatalogue__filters">
    <button type="button" data-filter="">All images</button>
    <button type="button" data-filter="${UNUSED}">Unused</button>
  </div>
  <div class="imageCatalogue__collections docsViewerReport__collectionFilters" role="group" aria-label="Filter images by collection"></div>
  <div class="imageCatalogue__list" aria-label="Images" role="group"></div>`;

export function mountImageList(host, catalogue, { client, multiple = false, actions, covers = false, selection = [] }, onSelect) {
  const search = host.querySelector('[type="search"]');
  const view = { filter: "", query: search.value, selection: new Set(selection) };
  addCollectionFilters(host, catalogue.collections);
  const filters = host.querySelectorAll(".imageCatalogue__rail [data-filter]");
  const list = host.querySelector(".imageCatalogue__list");
  const rows = new Map();
  const empty = document.createElement("p");
  empty.textContent = "No images found.";
  list.append(empty);
  let visible;
  let selected = selection[0];
  let anchor;

  function select(stem, next) {
    for (const key of view.selection) {
      if (!next.has(key)) rows.get(key)?.button.setAttribute("aria-pressed", "false");
    }
    view.selection = next;
    for (const key of next) rows.get(key).button.setAttribute("aria-pressed", "true");
    selected = next.has(stem) ? stem : next.values().next().value;
    onSelect(selected, next.size);
  }

  function matches(stem, image) {
    if (view.filter === UNUSED) return !catalogue.uses.has(stem);
    return !view.filter || image.collection === view.filter;
  }

  function describeCollection(button, image) {
    const title = catalogue.collections.find(item => item.collection === image.collection)?.title || "None";
    button.title = "Collection · " + title + (actions ? " · Right-click for image actions" : "");
  }

  function filterRows(preferred = selected) {
    const query = view.query.trim().toLowerCase();
    const next = new Set();
    visible = [];
    for (const [stem, row] of rows) {
      row.button.hidden = !matches(stem, row.image) || !row.search.includes(query);
      if (row.button.hidden) continue;
      visible.push(stem);
      if (multiple && view.selection.has(stem)) next.add(stem);
    }
    empty.hidden = visible.length > 0;
    if (!next.size && visible.length) {
      next.add(rows.has(preferred) && !rows.get(preferred).button.hidden ? preferred : visible[0]);
    }
    select(preferred, next);
    anchor = selected;
    rows.get(selected)?.button.scrollIntoView({ block: "nearest" });
  }

  // Filtering keeps the loaded thumbnails mounted. Only changed records need new rows.
  function render(preferred = selected) {
    closeMenu?.();
    const previous = new Map(rows);
    rows.clear();
    const entries = Object.entries(catalogue.images).sort(([, a], [, b]) =>
      a.display_name.localeCompare(b.display_name, undefined, { numeric: true }));
    let index = 0;
    for (const [stem, image] of entries) {
      const svg = image.filename.endsWith(".svg");
      if (covers && !image.raster && !svg) continue;
      let row = previous.get(stem);
      if (row?.image !== image) {
        row?.button.remove();
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.stem = stem;
        button.setAttribute("aria-pressed", "false");
        if (actions) button.setAttribute("aria-haspopup", "menu");
        describeCollection(button, image);
        const preview = document.createElement("img");
        preview.loading = "lazy";
        preview.alt = "";
        preview.src = imagePreviewUrl(client, image.thumbnail);
        // Source chooses the whole diagram. Only catalogue and cover rows show its crop.
        if (svg && (actions || covers)) {
          const frame = document.createElement("span");
          frame.className = "imageCatalogue__square";
          frame.append(preview);
          showThumbnailCrop(preview, image.thumbnail_crop);
          button.append(frame);
        } else {
          button.append(preview);
        }
        button.insertAdjacentHTML("beforeend", `<span><strong>${escapeHtml(image.display_name)}</strong><small>${escapeHtml(image.filename)}</small></span>`);
        row = { button, image, search: [image.display_name, stem, image.original_filename].join(" ").toLowerCase() };
      }
      rows.set(stem, row);
      previous.delete(stem);
      const next = list.children[index++];
      if (row.button !== next) list.insertBefore(row.button, next);
    }
    for (const row of previous.values()) row.button.remove();
    filterRows(preferred);
  }

  const closeMenu = actions && mountImageMenu(list, catalogue, {
    ...actions,
    async assign(stem, collection) {
      const updated = await actions.assign(stem, collection);
      if (!updated) return;
      const row = rows.get(stem);
      row.image.collection = updated.collection;
      describeCollection(row.button, row.image);
      if (matches(stem, row.image)) return;
      filterRows();
      (rows.get(selected)?.button || search).focus({ preventScroll: true });
    }
  });

  function filter(value) {
    view.filter = value;
    for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.filter === value));
  }
  filter(view.filter);
  search.addEventListener("input", () => {
    view.query = search.value;
    filterRows();
  });
  for (const button of filters) button.addEventListener("click", () => {
    filter(button.dataset.filter);
    filterRows();
  });
  list.addEventListener("click", event => {
    const row = event.target.closest("button");
    if (!row) return;
    const stem = row.dataset.stem;
    if (multiple && event.shiftKey && anchor) {
      const start = visible.indexOf(anchor);
      const end = visible.indexOf(stem);
      select(stem, new Set(visible.slice(Math.min(start, end), Math.max(start, end) + 1)));
      return;
    }
    anchor = stem;
    if (multiple && event.metaKey) {
      const next = new Set(view.selection);
      if (!next.delete(stem)) next.add(stem);
      select(stem, next);
    } else if (stem !== selected || view.selection.size > 1) {
      select(stem, new Set([stem]));
    }
  });
  return {
    render,
    selectedImages() {
      if (view.selection.size === 1) return [rows.get(selected).image];
      return visible.filter(stem => view.selection.has(stem)).map(stem => rows.get(stem).image);
    },
    get collection() { return view.filter === UNUSED ? "" : view.filter; },
    updateUses() {
      if (view.filter !== UNUSED) return;
      if (catalogue.uses.has(selected)) filter("");
      filterRows();
    },
    reveal(stem) {
      search.value = view.query = "";
      if (!matches(stem, catalogue.images[stem])) filter("");
      render(stem);
      return rows.get(stem).button;
    }
  };
}

/** Select existing images only. Source receives the visible selection in list order. */
export function pickCatalogueImages({ root, client, multiple, readImages, selection = [], signal }) {
  let list;
  return openDocsViewerManagementModal({
    root, signal, title: "Choose from Image Catalogue", size: "imagePicker", focusSelector: '[type="search"]',
    bodyHtml: `<div class="imageCatalogue__rail imageCatalogue__picker">${imageListHtml}</div>
      ${multiple ? '<p class="docsViewer__modalNote muted small">Shift-click to select a range. ⌘-click to add or remove an image.</p>' : ""}`,
    actions: [
      { role: "modal-cancel", label: "Cancel" },
      { role: "modal-primary", label: "Choose", disabled: true }
    ],
    async onOpen(api) {
      const rail = api.host.querySelector(".imageCatalogue__rail");
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      try {
        const catalogue = await readImages();
        if (!rail.isConnected) return;
        const stems = selection.map(image => image.mediaPath.split("/").pop().replace(/\.[^.]+$/, ""));
        list = mountImageList(rail.parentElement, catalogue, { client, multiple, selection: stems }, (_stem, count) => {
          primary.disabled = !count;
          primary.textContent = count > 1 ? `Choose ${count} images` : "Choose";
        });
        list.render();
      } catch (error) {
        if (rail.isConnected) api.setStatus(error.message);
      }
    },
    onSubmit() { return { images: list.selectedImages() }; }
  });
}
