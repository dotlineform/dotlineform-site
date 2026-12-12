import { encodeDecodedLocalTarget, fetchManagementJson, imagePreviewUrl, openLocalTarget, readImageCatalogue } from "./docs-viewer-management-client.js";
import { addCollectionFilters, mountImageMenu } from "./docs-viewer-image-collections.js";
import { escapeHtml, openDocsViewerManagementModal } from "./docs-viewer-management-modal-shell.js";
import { chooseCatalogueImageImport } from "./docs-viewer-image-catalogue-import.js";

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

export function mountImageList(host, catalogue, { client, docsBasePath }, onSelect, setError, view = { filter: "", query: "" }) {
  const search = host.querySelector('[type="search"]');
  search.value = view.query;
  addCollectionFilters(host, catalogue.collections);
  const filters = host.querySelectorAll(".imageCatalogue__rail [data-filter]");
  const list = host.querySelector(".imageCatalogue__list");
  const rows = new Map();
  const empty = document.createElement("p");
  empty.textContent = "No images found.";
  list.append(empty);
  let selected;

  function select(stem) {
    rows.get(selected)?.button.setAttribute("aria-pressed", "false");
    selected = stem;
    rows.get(stem)?.button.setAttribute("aria-pressed", "true");
    onSelect(stem);
  }

  function matches(stem, image) {
    if (view.filter === UNUSED) return !catalogue.uses.has(stem);
    return !view.filter || image.collection === view.filter;
  }

  function describeCollection(button, image) {
    const title = catalogue.collections.find(item => item.collection === image.collection)?.title || "None";
    button.title = "Collection · " + title + " · Right-click for image actions";
  }

  function filterRows(preferred = selected) {
    const query = view.query.trim().toLowerCase();
    let first;
    for (const [stem, row] of rows) {
      row.button.hidden = !matches(stem, row.image) || !row.search.includes(query);
      if (!row.button.hidden) first ??= stem;
    }
    empty.hidden = Boolean(first);
    select(rows.has(preferred) && !rows.get(preferred).button.hidden ? preferred : first);
    rows.get(selected)?.button.scrollIntoView({ block: "nearest" });
  }

  // Filtering keeps the loaded thumbnails mounted. Only changed records need new rows.
  function render(preferred = selected) {
    closeMenu();
    const previous = new Map(rows);
    rows.clear();
    const entries = Object.entries(catalogue.images).sort(([, a], [, b]) =>
      a.display_name.localeCompare(b.display_name, undefined, { numeric: true }));
    let index = 0;
    for (const [stem, image] of entries) {
      let row = previous.get(stem);
      if (row?.image !== image) {
        row?.button.remove();
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.stem = stem;
        button.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-haspopup", "menu");
        describeCollection(button, image);
        button.innerHTML = `<img loading="lazy" alt="" src="${escapeHtml(imagePreviewUrl(client, image.thumbnail))}">
          <span><strong>${escapeHtml(image.display_name)}</strong><small>${escapeHtml(image.filename)}</small></span>`;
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

  async function copyPath(image) {
    const file = image.original || "prepared/" + image.preview;
    setError("");
    try {
      await navigator.clipboard.writeText([docsBasePath, catalogue.relative_root, file].join("/"));
    } catch {
      setError("Could not copy the path. Check clipboard access for this site.");
    }
  }

  async function showInFinder(image) {
    setError("");
    try {
      const relativePath = catalogue.relative_root + "/" + image.original;
      await openLocalTarget("docs:" + encodeDecodedLocalTarget(relativePath), client);
    } catch (error) {
      setError(error.message);
    }
  }

  async function assign(stem, collection) {
    try {
      const result = await fetchManagementJson("/docs/image-catalogue/metadata", "POST", { stem, collection }, client);
      const row = rows.get(stem);
      row.image.collection = result.image.collection;
      describeCollection(row.button, row.image);
      if (matches(stem, row.image)) return;
      filterRows();
      (rows.get(selected)?.button || search).focus({ preventScroll: true });
    } catch (error) {
      setError(error.message);
    }
  }
  const closeMenu = mountImageMenu(list, catalogue, { copyPath, showInFinder, assign });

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
    if (row && row.dataset.stem !== selected) select(row.dataset.stem);
  });
  return {
    render,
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
    }
  };
}

/** The import commits independently. Only the chosen image goes to the occurrence dialog. */
export async function pickCatalogueImage(options) {
  const catalogue = await loadImageCatalogue(options.client);
  const view = { filter: "", query: "" };
  let selected;
  while (true) {
    const choice = await openDocsViewerManagementModal({
      root: options.root, title: "Add image", size: "imagePicker", focusSelector: '[type="search"]',
      bodyHtml: `<div class="imageCatalogue__picker">
        <div class="imageCatalogue__rail">${imageListHtml}</div>
        <div class="imageCatalogue__preview"></div>
      </div>`,
      actions: [
        { role: "import-and-insert", label: "Import and insert" },
        { role: "modal-cancel", label: "Cancel" },
        { role: "modal-primary", label: "Use image" }
      ],
      onOpen(api) {
        const preview = api.host.querySelector(".imageCatalogue__preview");
        const primary = api.host.querySelector('[data-role="modal-primary"]');
        const list = mountImageList(api.host, catalogue, options, stem => {
          if (stem && stem === selected && preview.firstElementChild) return;
          selected = stem;
          primary.disabled = !stem;
          const image = catalogue.images[stem];
          preview.innerHTML = image
            ? `<img src="${escapeHtml(imagePreviewUrl(options.client, image.preview))}" alt="${escapeHtml(image.display_name)}">`
            : "Choose or import an image.";
        }, api.setStatus, view);
        list.render(selected);
        api.host.querySelector('[data-role="import-and-insert"]').addEventListener("click", () =>
          api.close({ import: true, collection: list.collection }));
      }
    });
    if (!choice.import) return choice.confirmed ? catalogue.images[selected] : null;
    const imported = await chooseCatalogueImageImport(catalogue, { ...options, collection: choice.collection });
    if (imported.confirmed) return { ...imported.result.image, warnings: imported.result.warnings };
  }
}
