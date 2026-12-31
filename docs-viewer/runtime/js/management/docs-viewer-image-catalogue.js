import { buildViewerUrl } from "../shared/docs-viewer-router.js";
import { editThumbnail } from "/shared/frontend/js/thumbnail-crop.js";
import { fetchDocsCollectionManifest } from "../shared/docs-viewer-data.js";
import { announceCatalogueAdditions, encodeDecodedLocalTarget, fetchManagementJson, imagePreviewUrl, listenForImageChanges, openLocalTarget } from "./docs-viewer-management-client.js";
import { escapeHtml, openDocsViewerConfirmModal } from "./docs-viewer-management-modal-shell.js";
import { chooseCatalogueFolderImport, chooseCatalogueImageImport, chooseCatalogueImageName, prepareCatalogueImage } from "./docs-viewer-image-catalogue-import.js";
import { applyImageUses, imageListHtml, loadImageCatalogue, mountImageList } from "./docs-viewer-image-picker.js";
import { canEditThumbnail } from "./docs-viewer-image-collections.js";

const button = "docsViewer__actionButton docsViewer__actionButton--defaultWidth";
const icon = name => `<span class="docsViewer__toolbarIcon docsViewer__icon--${name}" aria-hidden="true"></span>`;

function imageDetails(stem, image, client) {
  const raster = image.raster;
  const format = image.preview.split(".").pop().toUpperCase();
  const prepared = raster ? "Responsive WebP" + (raster.full ? " + full size" : "")
    : image.filename.endsWith(".svg") ? "Sanitized SVG" : "JPEG";
  return `
    <h1>${escapeHtml(image.display_name)}</h1>
    <div class="imageCatalogue__content">
      <figure>
        <div class="imageCatalogue__preview">
          <img src="${escapeHtml(imagePreviewUrl(client, image.preview))}" alt="${escapeHtml(image.display_name)}">
        </div>
        <figcaption>${escapeHtml(format)} <span data-dimensions></span></figcaption>
      </figure>
      <div class="imageCatalogue__details">
        <h2>Image details</h2>
        <form>
          <label class="docsViewer__fieldLabel" for="catalogueName">Display name</label>
          <div class="imageCatalogue__name">
            <input class="docsViewer__fieldInput" id="catalogueName" required value="${escapeHtml(image.display_name)}">
            <button class="${button}" disabled>Save</button>
          </div>
        </form>
        <div>
          <label class="docsViewer__fieldLabel" for="catalogueStem">Catalogue stem</label>
          <div class="imageCatalogue__name">
            <input readonly id="catalogueStem" class="docsViewer__fieldInput" value="${escapeHtml(stem)}">
            <button type="button" class="${button}" data-role="rename-image">Rename file</button>
          </div>
        </div>
        <dl>
          <div><dt>Prepared file</dt><dd>${prepared}</dd></div>
        </dl>
        <div class="imageCatalogue__actions">
          ${canEditThumbnail(image) ? `<button type="button" class="${button}" data-role="edit-thumbnail">${icon("image")} Edit thumbnail…</button>` : ""}
          ${image.original ? `<button type="button" class="${button}" data-role="prepare-image">${icon("refresh-cw")} Prepare image…</button>` : ""}
          <button type="button" class="${button}" data-role="reimport-image">${icon("import")} Re-import…</button>
          ${image.original ? "" : `<button type="button" class="${button}" data-role="attach-original">${icon("paperclip")} Attach original…</button>`}
        </div>
        <div class="imageCatalogue__uses" aria-live="polite"></div>
        <button type="button" class="${button}" data-tone="danger" disabled>${icon("trash")} Delete image…</button>
      </div>
    </div>`;
}

/** Only resolve titles for visible links. Reuse the ordinary index and each requested manifest. */
function usageLinks({ collections, documentIndex }) {
  const titles = new Map();
  return function link(use) {
    const { collection, doc_id } = use;
    const owner = collection === "workspace" ? null : collections.get(collection);
    const row = document.createElement("div");
    const anchor = document.createElement("a");
    anchor.href = buildViewerUrl({ docId: doc_id, collection: owner?.collection, viewerBaseUrl: location.pathname });
    anchor.target = "_blank";
    anchor.rel = "noopener";
    anchor.textContent = use.title || (!owner && documentIndex.docsById.get(doc_id)?.title) || doc_id;
    if (owner && !use.title) {
      if (!titles.has(collection)) {
        titles.set(collection, fetchDocsCollectionManifest(owner.manifestUrl)
          .then(data => new Map(data.docs.map(doc => [doc.doc_id, doc.title]))));
      }
      titles.get(collection).then(index => {
        anchor.textContent = index.get(doc_id) || doc_id;
      }).catch(error => { anchor.title = error.message; });
    }
    const label = document.createElement("small");
    label.textContent = owner?.title || "Documents";
    if (owner) {
      const symbol = document.createElement("img");
      symbol.src = owner.iconUrl;
      symbol.alt = "";
      row.append(symbol);
    }
    row.append(anchor, label);
    return row;
  };
}

export async function openImageCatalogue(options) {
  const { root, client, restoreFocus } = options;
  let catalogue;
  try {
    catalogue = await loadImageCatalogue(client);
  } catch (error) {
    options.setMessage(error.message, true);
    return;
  }

  const scroll = { top: window.scrollY, left: window.scrollX, behavior: "instant" };
  const background = root.querySelectorAll(":is(.docsViewer__sidePanels, [data-docs-viewer-main-view-mount]):not([inert])");
  for (const panel of background) panel.inert = true;
  const header = document.createElement("div");
  header.className = "imageCatalogue__toolbar";
  header.innerHTML = `
    <button class="docsViewer__toolbarIconButton" type="button" title="Back to document" aria-label="Back to document">${icon("arrow-left")}</button>
    <strong>Image Catalogue</strong>
    <a class="docsViewer__toolbarIconButton" data-role="open-catalogue" target="_blank" rel="noopener" title="Open in new tab" aria-label="Open in new tab">${icon("external-link")}</a>
    <a class="docsViewer__toolbarIconButton" href="/docs/help/image-catalogue/" target="_blank" rel="noopener" title="Image Catalogue help" aria-label="Image Catalogue help">${icon("info")}</a>`;
  const editor = document.createElement("section");
  editor.className = "imageCatalogue";
  editor.setAttribute("aria-label", "Image Catalogue");
  editor.innerHTML = `
    <div class="imageCatalogue__rail">
      <div class="imageCatalogue__heading">
        <h2>Images</h2>
        <div class="imageCatalogue__imports">
          <button class="${button}" type="button" data-role="import-image">${icon("image-plus")} Import image</button>
          <button class="${button}" type="button" data-role="import-folder">${icon("folder-open")} Import folder</button>
          <input type="file" webkitdirectory hidden>
        </div>
      </div>
      ${imageListHtml}
    </div>
    <div class="imageCatalogue__main">
      <div role="status"></div>
      <div data-selection></div>
    </div>`;
  root.querySelector(".docsViewer__topBar").before(header);
  root.append(editor);
  root.dataset.imageCatalogue = "open";
  const back = header.querySelector("button");
  const separate = header.querySelector('[data-role="open-catalogue"]');
  const selection = editor.querySelector("[data-selection]");
  const status = editor.querySelector('[role="status"]');
  const importButton = editor.querySelector('[data-role="import-image"]');
  const folderButton = editor.querySelector('[data-role="import-folder"]');
  const folderInput = editor.querySelector('[type="file"]');
  const link = usageLinks(options);
  let selected, shown;

  function showUses() {
    const uses = catalogue.uses.get(selected);
    const host = selection.querySelector(".imageCatalogue__uses");
    host.innerHTML = "<h2>Used in</h2>";
    if (uses) host.append(...Array.from(uses.values(), link));
    else host.insertAdjacentHTML("beforeend", "<p>Unused</p>");
    selection.querySelector('[data-tone="danger"]').disabled = Boolean(uses);
  }

  async function edit(action, body) {
    editor.inert = true;
    status.textContent = "";
    try {
      const result = await fetchManagementJson("/docs/image-catalogue/" + action, "POST", body, client);
      updateRecord(result);
      status.textContent = result.deleted ? "Image deleted." : "Display name saved.";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      editor.inert = false;
    }
  }

  function show(stem) {
    const image = catalogue.images[stem];
    if (image && image === shown) return;
    selected = stem;
    shown = image;
    const url = new URL(location.href);
    url.searchParams.set("image-catalogue", stem || "");
    separate.href = url.href;
    status.textContent = "";
    if (!image) {
      selection.textContent = Object.keys(catalogue.images).length
        ? "No matching images." : "Import an image to start your catalogue.";
      return;
    }
    selection.innerHTML = imageDetails(stem, image, client);
    const preview = selection.querySelector("figure img");
    const dimensions = selection.querySelector("[data-dimensions]");
    function showSize(width, height) {
      dimensions.textContent = "· " + width + " × " + height;
    }
    if (image.raster) showSize(image.raster.width, image.raster.height);
    else preview.onload = () => showSize(preview.naturalWidth, preview.naturalHeight);
    const form = selection.querySelector("form");
    const name = form.querySelector("input");
    const save = form.querySelector("button");
    name.addEventListener("input", () => {
      save.disabled = !name.value.trim() || name.value.trim() === image.display_name;
      status.textContent = "";
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!save.disabled) edit("metadata", { stem, display_name: name.value.trim() });
    });
    const rename = selection.querySelector('[data-role="rename-image"]');
    rename.addEventListener("click", async () => {
      const choice = await chooseCatalogueImageName(catalogue, { root, stem, client, restoreFocus: rename, operation: "rename" });
      if (choice.confirmed) await finish(choice.result, "File renamed.");
    });
    selection.querySelector('[data-role="edit-thumbnail"]')?.addEventListener("click", () => changeThumbnail(stem));
    const prepare = selection.querySelector('[data-role="prepare-image"]');
    prepare?.addEventListener("click", async () => {
      const choice = await prepareCatalogueImage(catalogue, { root, stem, client, restoreFocus: prepare });
      if (choice.confirmed) await finish(choice.result, "Image prepared.", false);
    });
    const reimport = selection.querySelector('[data-role="reimport-image"]');
    reimport.addEventListener("click", () => importFile(reimport, stem));
    const attach = selection.querySelector('[data-role="attach-original"]');
    attach?.addEventListener("click", () => importFile(attach, stem, true));
    const remove = selection.querySelector('[data-tone="danger"]');
    remove.addEventListener("click", async () => {
      const confirmed = await openDocsViewerConfirmModal({
        root, restoreFocus: remove, title: "Delete image", primaryLabel: "Delete image",
        initialFocus: "cancel", primaryTone: "danger",
        body: `Delete “${image.display_name}” from Working? This removes its catalogue entry, original and prepared files.`
      });
      if (confirmed) await edit("delete", { stem, confirm: true });
    });
    showUses();
  }

  async function changeThumbnail(stem) {
    const image = catalogue.images[stem];
    const choice = await editThumbnail({ src: imagePreviewUrl(client, image.preview), crop: image.thumbnail_crop });
    if (!choice) return;
    editor.inert = true;
    try {
      const result = await fetchManagementJson("/docs/image-catalogue/thumbnail", "POST", {
        stem, thumbnail_crop: choice.crop
      }, client);
      await finish(result, "Thumbnail saved.", false);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      editor.inert = false;
    }
  }

  const actions = {
    editThumbnail: changeThumbnail,
    async copyPath(image) {
      const file = image.original || "prepared/" + image.preview;
      status.textContent = "";
      try {
        await navigator.clipboard.writeText([options.docsBasePath, catalogue.relative_root, file].join("/"));
      } catch {
        status.textContent = "Could not copy the path. Check clipboard access for this site.";
      }
    },
    async showInFinder(image) {
      status.textContent = "";
      try {
        const path = catalogue.relative_root + "/" + image.original;
        await openLocalTarget("docs:" + encodeDecodedLocalTarget(path), client);
      } catch (error) {
        status.textContent = error.message;
      }
    },
    async duplicate(stem, row) {
      let focusRow = row;
      const choice = await chooseCatalogueImageName(catalogue, {
        root, stem, client, restoreFocus: () => focusRow, operation: "duplicate"
      });
      if (!choice.confirmed) return;
      focusRow = updateRecord(choice.result, true);
      status.textContent = "Image duplicated.";
    },
    async assign(stem, collection) {
      try {
        const result = await fetchManagementJson("/docs/image-catalogue/metadata", "POST", { stem, collection }, client);
        return result.image;
      } catch (error) {
        status.textContent = error.message;
      }
    }
  };
  const list = mountImageList(editor, catalogue, { client, actions }, show);
  list.render(options.stem);
  function updateRecord(result, reveal = false) {
    const { previous_stem: previous, stem } = result;
    if (previous) delete catalogue.images[previous];
    if (result.deleted) delete catalogue.images[stem];
    else catalogue.images[stem] = result.image;
    if (reveal || (previous && selected === previous)) return list.reveal(stem);
    list.render();
  }

  async function finish(result, message, reveal = true) {
    for (const use of result.image_use_changes || []) applyImageUses(catalogue, use);
    updateRecord(result, reveal);
    const count = result.updated_documents?.length;
    const effect = count ? count + (count === 1 ? " document updated." : " documents updated.") : "";
    status.textContent = [message, effect, ...(result.warnings || [])].filter(Boolean).join(" ");
    await options.refreshUpdated(result.updated_documents);
  }

  async function importFile(restoreFocus, stem, attach = false) {
    const choice = await chooseCatalogueImageImport(catalogue, { root, client, restoreFocus, stem, attach, collection: list.collection });
    if (!choice.confirmed) return;
    await finish(choice.result, attach ? "Original attached." : choice.replaced ? "Image replaced." : "Image imported.");
  }
  importButton.addEventListener("click", () => importFile(importButton));
  folderButton.addEventListener("click", () => folderInput.click());
  folderInput.addEventListener("change", async () => {
    const review = chooseCatalogueFolderImport(catalogue, folderInput.files, {
      root, client, restoreFocus: folderButton, collection: list.collection
    });
    folderInput.value = "";
    const choice = await review;
    if (!choice.confirmed) return;
    if (choice.first) {
      Object.assign(catalogue.images, choice.batch.additions);
      announceCatalogueAdditions(choice.batch);
      list.reveal(choice.first);
    }
    status.textContent = choice.message;
    for (const message of choice.details) {
      const line = document.createElement("div");
      line.textContent = message;
      status.append(line);
    }
  });

  const unsubscribe = listenForImageChanges(change => {
    const affected = change.uses.flatMap(use => applyImageUses(catalogue, use));
    if (change.stem) {
      updateRecord(change);
      return;
    }
    if (affected.includes(selected)) showUses();
    if (affected.length) list.updateUses();
    if (change.additions) {
      Object.assign(catalogue.images, change.additions);
      list.render();
    }
  });
  function close() {
    unsubscribe();
    document.removeEventListener("keydown", escape);
    delete root.dataset.imageCatalogue;
    header.remove();
    editor.remove();
    for (const panel of background) panel.inert = false;
    window.scrollTo(scroll);
    restoreFocus.focus({ preventScroll: true });
  }
  function escape(event) {
    if (event.key === "Escape" && !event.defaultPrevented && !root.querySelector('[data-role="docs-viewer-management-modal"]')) close();
  }
  document.addEventListener("keydown", escape);
  back.addEventListener("click", close);
  back.focus({ preventScroll: true });
}
