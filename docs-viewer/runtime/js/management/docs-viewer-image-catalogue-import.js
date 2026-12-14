import { attachCatalogueOriginal, fetchManagementJson, importCatalogueImage } from "./docs-viewer-management-client.js";
import { escapeHtml, openDocsViewerManagementModal } from "./docs-viewer-management-modal-shell.js";

function imageSource(file, suffixes, maxBytes) {
  const suffix = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (!suffixes.includes(suffix)) return null;
  const stem = file.name.slice(0, -suffix.length).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const problem = !file.size ? "Empty file" : file.size > maxBytes ? "Over " + maxBytes / 1048576 + " MiB" : "";
  return { file, stem, vector: suffix === ".svg", problem };
}

const resolutionOption = `
  <label class="docsViewer__field docsViewer__field--checkbox">
    <input class="docsViewer__checkboxInput" name="preserve" type="checkbox">
    <span class="docsViewer__fieldLabel">Prepare full-resolution WebP</span>
  </label>`;

function savedUses(catalogue, stem) {
  const documents = catalogue.uses.get(stem);
  if (!documents?.size) return "This image is unused.";
  const uses = Array.from(documents.values(), use => use.collection + "/" + (use.title || use.doc_id));
  return "This updates every saved use in " + uses.join(", ") + ".";
}

function folderImages(files, catalogue) {
  const suffixes = catalogue.accept.split(",");
  const rows = [];
  const counts = new Map();
  for (const file of files) {
    if (file.name.startsWith(".") || file.webkitRelativePath.split("/").length !== 2) continue;
    const row = imageSource(file, suffixes, catalogue.max_file_bytes);
    if (!row) continue;
    counts.set(row.stem, (counts.get(row.stem) || 0) + 1);
    rows.push(row);
  }
  const order = new Intl.Collator(undefined, { numeric: true });
  rows.sort((a, b) => order.compare(a.file.name, b.file.name));
  for (const row of rows) {
    if (!row.stem) row.problem = "No usable filename";
    else if (Object.hasOwn(catalogue.images, row.stem)) row.problem = "Already in catalogue";
    else if (counts.get(row.stem) > 1) row.problem = "Name conflict in folder";
  }
  return rows;
}

function imageCount(count) {
  return count + (count === 1 ? " image" : " images");
}

/** Review direct children locally. Only confirmed, new images go to the service, one at a time. */
export function chooseCatalogueFolderImport(catalogue, files, { root, restoreFocus, client, collection }) {
  const folder = files[0]?.webkitRelativePath.split("/")[0];
  const owner = catalogue.collections.find(item => item.collection === collection);
  const rows = folderImages(files, catalogue);
  const ready = rows.filter(row => !row.problem);
  const skipped = rows.length - ready.length;
  const bytes = ready.reduce((total, row) => total + row.file.size, 0);
  const size = bytes < 1e6 ? Math.ceil(bytes / 1000) + " kB" : (bytes / 1e6).toFixed(2) + " MB";
  const summary = [
    imageCount(ready.length) + " ready to import", ready.length && size, skipped && skipped + " skipped"
  ].filter(Boolean).join(" · ");
  const table = rows.length ? `
    <div class="imageCatalogue__folderReview" tabindex="0">
      <table>
        <thead><tr><th>Original filename</th><th>Catalogue filename</th><th>Status</th></tr></thead>
        <tbody>${rows.map(({ file, stem, vector, problem }) => `
          <tr><td>${escapeHtml(file.name)}</td><td>${stem ? stem + (vector ? ".svg" : ".webp") : "—"}</td>
          ${problem ? `<td>Skipped · ${escapeHtml(problem)}</td>` : "<td data-ready>Ready</td>"}</tr>`).join("")}
        </tbody>
      </table>
    </div>` : '<p class="docsViewer__modalNote">No supported images directly in this folder.</p>';
  return openDocsViewerManagementModal({
    root, restoreFocus, title: "Import folder", size: "import",
    focusSelector: ready.length ? '[data-role="modal-primary"]' : 'button[data-role="modal-cancel"]',
    bodyHtml: `
      <p class="docsViewer__modalNote imageCatalogue__folderName"><strong>Folder</strong> ${escapeHtml(folder)} · <strong>Collection</strong> ${escapeHtml(owner?.title || "None")}</p>
      ${table}
      ${ready.some(row => !row.vector) ? resolutionOption : ""}
      ${rows.length ? `<p class="docsViewer__modalNote" role="status">${summary}</p>` : ""}`,
    actions: ready.length ? [
      { role: "modal-cancel", label: "Cancel" },
      { role: "modal-primary", label: "Import " + imageCount(ready.length) }
    ] : [{ role: "modal-cancel", label: "Close" }],
    async onSubmit({ host }) {
      const preserve = host.querySelector('[name="preserve"]')?.checked;
      const status = host.querySelector('[role="status"]');
      const cells = host.querySelectorAll("[data-ready]");
      const batch = { additions: {}, changed_previews: [] };
      const details = [];
      let first;
      let failed = 0;
      for (const [index, { file, stem, vector }] of ready.entries()) {
        status.textContent = `Importing ${index + 1} of ${ready.length} · ${file.name}`;
        const cell = cells[index];
        cell.textContent = "Importing…";
        cell.scrollIntoView({ block: "nearest" });
        const selection = { stem, collection, replace: false, preserve_resolution: !vector && preserve };
        try {
          const result = await importCatalogueImage(file, selection, client, batch);
          first ??= result.stem;
          cell.textContent = "Imported";
          for (const warning of result.warnings) details.push(file.name + " · " + warning);
        } catch (error) {
          failed++;
          cell.textContent = "Failed";
          details.push(file.name + " · " + error.message);
        }
      }
      const message = [
        "Imported " + imageCount(ready.length - failed), skipped && skipped + " skipped", failed && failed + " failed"
      ].filter(Boolean).join(" · ");
      return { confirmed: true, batch, first, message, details };
    }
  });
}

/** Prepare from the file in Working. A newly attached source can differ from the prepared format. */
export function prepareCatalogueImage(catalogue, { root, stem, client, restoreFocus }) {
  const image = catalogue.images[stem];
  const filename = image.original.split("/").pop();
  const vector = filename.endsWith(".svg");
  return openDocsViewerManagementModal({
    root, restoreFocus, title: "Prepare image", size: "compact",
    bodyHtml: `
      <p class="docsViewer__modalNote">Prepare from the latest saved version of “${escapeHtml(filename)}”?</p>
      ${vector ? "" : resolutionOption}
      <p class="docsViewer__modalNote small">${escapeHtml(savedUses(catalogue, stem))}</p>`,
    actions: [{ role: "modal-cancel", label: "Cancel" }, { role: "modal-primary", label: "Prepare image" }],
    onOpen(api) {
      if (!vector) api.host.querySelector('[name="preserve"]').checked = image.preserve_resolution;
    },
    async onSubmit(api) {
      const preserve = !vector && api.host.querySelector('[name="preserve"]').checked;
      const result = await fetchManagementJson("/docs/image-catalogue/prepare", "POST", {
        stem, preserve_resolution: preserve
      }, client);
      return { confirmed: true, result };
    }
  });
}

/** Choose an identity against the loaded master. No bytes leave the browser before confirmation. */
export function chooseCatalogueImageImport(catalogue, options) {
  const images = catalogue.images;
  const fixed = options.stem;
  const attach = options.attach === true;
  const action = attach ? "Attach original" : fixed ? "Re-import" : "Import";
  const collection = catalogue.collections.find(item => item.collection === options.collection);
  const suffixes = catalogue.accept.split(",");
  let file, stem, preserve, match, vector;
  return openDocsViewerManagementModal({
    root: options.root,
    restoreFocus: options.restoreFocus,
    title: fixed ? action + " · " + images[fixed].display_name : "Image Catalogue",
    size: "standard",
    focusSelector: '[name="image"]',
    bodyHtml:
      '<label class="docsViewer__field">' +
        '<span class="docsViewer__fieldLabel">' + (fixed ? "Source file" : "Import image") + '</span>' +
        '<input class="docsViewer__fieldInput" name="image" type="file" accept="' + escapeHtml(catalogue.accept) + '">' +
      '</label>' +
      '<label class="docsViewer__field">' +
        '<span class="docsViewer__fieldLabel">Filename without extension</span>' +
        '<input class="docsViewer__fieldInput" name="stem" type="text" spellcheck="false" autocomplete="off" disabled>' +
      '</label>' +
      (attach ? "" : resolutionOption) +
      '<p class="docsViewer__modalNote small" data-role="selection" aria-live="polite"></p>',
    actions: [{ role: "modal-cancel", label: "Cancel" }, { role: "modal-primary", label: action, disabled: true }],
    onOpen(api) {
      const input = api.host.querySelector('[name="image"]');
      stem = api.host.querySelector('[name="stem"]');
      if (fixed) {
        stem.value = fixed;
        stem.readOnly = true;
      }
      preserve = api.host.querySelector('[name="preserve"]');
      const note = api.host.querySelector('[data-role="selection"]');
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      function updateSelection() {
        const previous = match;
        match = Object.hasOwn(images, stem.value) ? images[stem.value] : null;
        if (preserve) {
          preserve.disabled = !file || vector;
          if (match !== previous) preserve.checked = !vector && Boolean(match?.preserve_resolution);
        }
        const valid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(stem.value);
        primary.disabled = !file || !valid;
        primary.textContent = match && !fixed ? "Replace" : action;
        note.dataset.state = match && !attach ? "warn" : "";
        if (attach) {
          note.textContent = "Save this original in Working. Prepared images and saved documents will stay unchanged.";
        } else if (fixed && !file) {
          note.textContent = "Choose a replacement for “" + match.filename + "”. The catalogue stem stays the same.";
        } else if (!file) {
          note.textContent = "Import saves a copy of the original and prepares the image in Working.";
        } else if (!valid) {
          note.textContent = "Use lowercase letters, digits and single hyphens.";
        } else if (match) {
          note.textContent = "Replace “" + match.filename + "” with “" + file.name + "”? " +
            savedUses(catalogue, stem.value) + (fixed ? "" : " Choose a different filename to keep both images.");
        } else {
          note.textContent = "Import “" + file.name + "” as “" + stem.value + (vector ? ".svg" : ".webp") +
            (collection ? "” in " + collection.title + "." : "” without a collection.");
        }
      }
      function selectSource() {
        file = input.files[0];
        const source = file && imageSource(file, suffixes, catalogue.max_file_bytes);
        let error = "";
        if (file && !source) error = "Choose a JPEG, PNG, WebP, single-frame GIF, single-image TIFF or SVG.";
        if (source?.problem) error = "Choose a nonempty image of at most " + (catalogue.max_file_bytes / 1048576) + " MiB.";
        if (error) file = null;
        vector = source?.vector;
        stem.disabled = !file && !fixed;
        if (!fixed) stem.value = file ? source.stem : "";
        if (preserve) preserve.checked = false;
        match = null;
        updateSelection();
        if (error) note.textContent = error;
      }
      input.addEventListener("change", selectSource);
      stem.addEventListener("input", updateSelection);
      updateSelection();
    },
    async onSubmit() {
      if (attach) {
        const result = await attachCatalogueOriginal(file, fixed, options.client);
        return { confirmed: true, result, attached: true };
      }
      const selection = { stem: stem.value, replace: Boolean(match), preserve_resolution: preserve.checked };
      if (!match) selection.collection = options.collection;
      const result = await importCatalogueImage(file, selection, options.client);
      return { confirmed: true, result, replaced: selection.replace };
    }
  });
}

/** Rename and Duplicate both need an unused catalogue stem with the same file type. */
export function chooseCatalogueImageName(catalogue, { root, stem, client, restoreFocus, operation }) {
  const image = catalogue.images[stem];
  const themed = image.filename.endsWith("-themed.svg");
  const duplicate = operation === "duplicate";
  const title = duplicate ? "Duplicate image" : "Rename file";
  const suggestion = duplicate ? (themed ? stem.replace(/-themed$/, "-copy-themed") : stem + "-copy") : stem;
  let note;
  if (duplicate) {
    const files = image.original ? "the original and prepared files" : "the prepared files";
    note = `Copy ${files} for “${image.filename}”. The copy keeps the collection and starts unused.`;
  } else {
    const count = catalogue.uses.get(stem)?.size || 0;
    const usage = count === 1 ? "one saved document" : count + " saved documents";
    note = `Rename “${image.filename}” in Working${count ? " and update " + usage : ""}. The original filename and display name stay the same.`;
  }
  return openDocsViewerManagementModal({
    root, restoreFocus, title, size: "compact", focusSelector: '[name="new-stem"]',
    bodyHtml: `
      <p class="docsViewer__modalNote">${escapeHtml(note)}</p>
      <label class="docsViewer__field">
        <span class="docsViewer__fieldLabel">Filename without extension</span>
        <input class="docsViewer__fieldInput" name="new-stem" type="text" value="${escapeHtml(suggestion)}" spellcheck="false" autocomplete="off">
      </label>
      <p class="docsViewer__modalNote small" data-role="selection" aria-live="polite"></p>`,
    actions: [{ role: "modal-cancel", label: "Cancel" }, { role: "modal-primary", label: title, disabled: true }],
    onOpen(api) {
      const input = api.host.querySelector('[name="new-stem"]');
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      const note = api.host.querySelector('[data-role="selection"]');
      function project() {
        const value = input.value;
        let error = "";
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) error = "Use lowercase letters, digits and single hyphens.";
        else if (themed && !value.endsWith("-themed")) error = "Keep the -themed ending for SVG theme switching.";
        else if (value === stem) error = "Enter a different filename.";
        else if (Object.hasOwn(catalogue.images, value)) error = "That filename is already in use.";
        note.textContent = error || "New filename: " + value + image.filename.slice(stem.length);
        primary.disabled = Boolean(error);
      }
      input.addEventListener("input", project);
      project();
    },
    async onSubmit(api) {
      const newStem = api.host.querySelector('[name="new-stem"]').value;
      const result = await fetchManagementJson("/docs/image-catalogue/" + operation, "POST", { stem, new_stem: newStem }, client);
      return { confirmed: true, result };
    }
  });
}
