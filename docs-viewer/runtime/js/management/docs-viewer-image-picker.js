import { readImageCatalogue } from "./docs-viewer-management-client.js";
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

export function imageUrl(client, filename) {
  return client.baseUrl + "/docs/image-catalogue/preview?file=" + encodeURIComponent(filename);
}

export const imageListHtml = `
  <input type="search" class="docsViewer__fieldInput" placeholder="Search images" aria-label="Search images">
  <div class="imageCatalogue__filters">
    <button type="button" aria-pressed="true">All images</button>
    <button type="button" aria-pressed="false">Unused</button>
  </div>
  <div class="imageCatalogue__list" aria-label="Images" role="group"></div>`;

export function mountImageList(host, catalogue, client, onSelect) {
  const search = host.querySelector('[type="search"]');
  const [all, unused] = host.querySelectorAll(".imageCatalogue__filters button");
  const list = host.querySelector(".imageCatalogue__list");
  const rows = new Map();
  const empty = document.createElement("p");
  empty.textContent = "No images found.";
  list.append(empty);
  let selected, onlyUnused = false;

  function select(stem) {
    rows.get(selected)?.button.setAttribute("aria-pressed", "false");
    selected = stem;
    rows.get(stem)?.button.setAttribute("aria-pressed", "true");
    onSelect(stem);
  }

  function filterRows(preferred = selected) {
    const query = search.value.trim().toLowerCase();
    let first;
    for (const [stem, row] of rows) {
      row.button.hidden = (onlyUnused && catalogue.uses.has(stem)) || !row.search.includes(query);
      if (!row.button.hidden) first ??= stem;
    }
    empty.hidden = Boolean(first);
    select(rows.has(preferred) && !rows.get(preferred).button.hidden ? preferred : first);
    rows.get(selected)?.button.scrollIntoView({ block: "nearest" });
  }

  // Filtering keeps the loaded thumbnails mounted. Only changed records need new rows.
  function render(preferred = selected) {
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
        button.innerHTML = `<img loading="lazy" alt="" src="${escapeHtml(imageUrl(client, image.thumbnail))}">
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

  function filter(value) {
    onlyUnused = value;
    all.setAttribute("aria-pressed", String(!value));
    unused.setAttribute("aria-pressed", String(value));
  }
  search.addEventListener("input", () => filterRows());
  all.addEventListener("click", () => { filter(false); filterRows(); });
  unused.addEventListener("click", () => { filter(true); filterRows(); });
  list.addEventListener("click", event => {
    const row = event.target.closest("button");
    if (row && row.dataset.stem !== selected) select(row.dataset.stem);
  });
  return {
    render,
    updateUses() {
      if (!onlyUnused) return;
      if (catalogue.uses.has(selected)) filter(false);
      filterRows();
    },
    reveal(stem) {
      search.value = "";
      filter(false);
      render(stem);
    }
  };
}

/** The import commits independently. Only the chosen image goes to the occurrence dialog. */
export async function pickCatalogueImage(options) {
  const catalogue = await loadImageCatalogue(options.client);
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
        api.host.querySelector('[data-role="import-and-insert"]').addEventListener("click", () => api.close({ import: true }));
        mountImageList(api.host, catalogue, options.client, stem => {
          if (stem && stem === selected && preview.firstElementChild) return;
          selected = stem;
          primary.disabled = !stem;
          const image = catalogue.images[stem];
          preview.innerHTML = image
            ? `<img src="${escapeHtml(imageUrl(options.client, image.preview))}" alt="${escapeHtml(image.display_name)}">`
            : "Choose or import an image.";
        }).render(selected);
      }
    });
    if (!choice.import) return choice.confirmed ? catalogue.images[selected] : null;
    const imported = await chooseCatalogueImageImport(catalogue, options);
    if (imported.confirmed) return { ...imported.result.image, warnings: imported.result.warnings };
  }
}
