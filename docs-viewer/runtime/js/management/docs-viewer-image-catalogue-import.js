import { attachCatalogueOriginal, fetchManagementJson, importCatalogueImage } from "./docs-viewer-management-client.js";
import { escapeHtml, openDocsViewerManagementModal } from "./docs-viewer-management-modal-shell.js";

function proposedStem(filename) {
  return filename.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const resolutionOption = `
  <label class="docsViewer__field docsViewer__field--checkbox">
    <input class="docsViewer__checkboxInput" name="preserve" type="checkbox">
    <span class="docsViewer__fieldLabel">Preserve original resolution</span>
  </label>`;

function savedUses(catalogue, stem) {
  const documents = catalogue.uses.get(stem);
  if (!documents?.size) return "This image is unused.";
  const uses = Array.from(documents.values(), use => use.collection + "/" + (use.title || use.doc_id));
  return "This updates every saved use in " + uses.join(", ") + ".";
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
        const name = file?.name;
        const suffix = name && name.slice(name.lastIndexOf(".")).toLowerCase();
        let error = "";
        if (file && !suffixes.includes(suffix)) error = "Choose a JPEG, PNG, WebP, single-frame GIF, single-image TIFF or SVG.";
        if (file && (!file.size || file.size > catalogue.max_file_bytes)) {
          error = "Choose a nonempty image of at most " + (catalogue.max_file_bytes / 1048576) + " MiB.";
        }
        if (error) file = null;
        vector = suffix === ".svg";
        stem.disabled = !file && !fixed;
        if (!fixed) stem.value = file ? proposedStem(file.name) : "";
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

export function renameCatalogueImage(catalogue, { root, stem, client, restoreFocus }) {
  const image = catalogue.images[stem];
  const count = catalogue.uses.get(stem)?.size || 0;
  const usage = count === 1 ? "one saved document" : count + " saved documents";
  const themed = image.filename.endsWith("-themed.svg");
  return openDocsViewerManagementModal({
    root, restoreFocus, title: "Rename file", size: "compact", focusSelector: '[name="new-stem"]',
    bodyHtml: `
      <p class="docsViewer__modalNote">Rename “${escapeHtml(image.filename)}” in Working${count ? " and update " + usage : ""}. The original filename and display name stay the same.</p>
      <label class="docsViewer__field">
        <span class="docsViewer__fieldLabel">Filename without extension</span>
        <input class="docsViewer__fieldInput" name="new-stem" type="text" value="${escapeHtml(stem)}" spellcheck="false" autocomplete="off">
      </label>
      <p class="docsViewer__modalNote small" data-role="selection" aria-live="polite"></p>`,
    actions: [{ role: "modal-cancel", label: "Cancel" }, { role: "modal-primary", label: "Rename file", disabled: true }],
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
      const result = await fetchManagementJson("/docs/image-catalogue/rename", "POST", { stem, new_stem: newStem }, client);
      return { confirmed: true, result };
    }
  });
}
