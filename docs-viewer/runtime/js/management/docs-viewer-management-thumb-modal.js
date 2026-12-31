import { mountSearchField } from "/shared/frontend/js/search-field.js";
import { showThumbnailCrop } from "/shared/frontend/js/thumbnail-crop.js";
import { escapeHtml, openDocsViewerManagementModal } from "./docs-viewer-management-modal-shell.js";
import { imagePreviewUrl, readCatalogueMediaTargets, readManagedThumbWork, setManagedDocThumbnail } from "./docs-viewer-management-client.js";
import { createCatalogueTargetPickerList } from "./source-editor/catalogue-target-picker.js";
import { collectCatalogueMediaTargetMatches, loadCatalogueMediaTargets } from "./source-editor/catalogue-media-targets.js";
import { requestUrl } from "../shared/docs-viewer-asset-url.js";
import { catalogueWorkThumbnail } from "../shared/docs-viewer-catalogue-media.js";
import { imageListHtml, loadImageCatalogue, mountImageList } from "./docs-viewer-image-picker.js";

const THUMBNAIL_MAX_SHORT_EDGE = 128;
const THUMBNAIL_MAX_LONG_EDGE = 800;
const THUMBNAIL_FILE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const DOCUMENT_IMAGE_PATH = /^(?:workspace|collections\/[^/]+)\/(?:img|svg)\//;
const CATALOGUE_SELECTION_HINT = "Choose a Work to copy its current thumbnail.";

function documentImages(mount, mediaRoot) {
  const mediaPrefix = mediaRoot.replace(/\/+$/, "") + "/";
  return Array.from(mount.querySelectorAll("img[src], img[data-docs-image-primary]")).filter((image) => {
    const src = image.dataset.docsImagePrimary || image.getAttribute("src");
    return (src.startsWith(mediaPrefix) && DOCUMENT_IMAGE_PATH.test(src.slice(mediaPrefix.length)))
      || image.matches("[data-docs-catalogue-ref] img[data-docs-media-image]");
  });
}

function imageChoices(images) {
  if (!images.length) return '<p class="muted small">This document has no images.</p>';
  return '<fieldset class="docsViewer__fieldGroup docsViewerThumb__images"><legend>Document images</legend>'
    + images.map((image, index) => {
      const label = image.alt.trim() || "Image " + (index + 1);
      return '<label class="docsViewerThumb__image">'
        + '<input type="radio" name="thumb-image">'
        + '<img data-primary="' + escapeHtml(image.dataset.docsImagePrimary || "") + '" src="' + escapeHtml(image.currentSrc || image.getAttribute("src") || image.dataset.docsImagePrimary) + '" alt="" loading="lazy">'
        + '<span>' + escapeHtml(label) + '</span></label>';
    }).join("") + '</fieldset>';
}

async function thumbnailPixels(image, svg = null) {
  try {
    image.loading = "eager";
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const canvas = image.ownerDocument.createElement("canvas");
    if (svg) {
      // Size and position the whole vector under the canvas, like the editor's frame.
      // A viewBox-only SVG has no fixed pixel grid for a drawImage source rectangle.
      canvas.width = canvas.height = 96;
      const { x, y, side } = svg.thumbnail_crop ?? { x: 0.5, y: 0.5, side: 1 };
      const scale = canvas.width / (Math.min(width, height) * side);
      canvas.getContext("2d").drawImage(image, (canvas.width - width * scale) * x,
        (canvas.height - height * scale) * y, width * scale, height * scale);
    } else {
      const scale = Math.min(1, THUMBNAIL_MAX_SHORT_EDGE / Math.min(width, height),
        THUMBNAIL_MAX_LONG_EDGE / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
    return canvas.toDataURL("image/png").split(",")[1];
  } catch (error) {
    throw new Error("Could not prepare the selected image: " + error.message, { cause: error });
  }
}

async function thumbnailFilePixels(file, document) {
  if (file.type && !THUMBNAIL_FILE_TYPES.includes(file.type)) {
    throw new Error("Choose a PNG, JPEG or WebP image.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = document.createElement("img");
    image.src = url;
    return await thumbnailPixels(image);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Choose independent artwork from the rendered document, a local file or either catalogue.
 * @param {Object} options
 * @param {HTMLElement} options.root Management modal owner.
 * @param {{collection: string, doc_id: string}} options.target Exact authored document.
 * @param {{has_thumbnail?: boolean}} options.record Current committed metadata.
 * @param {HTMLElement} options.documentMount Current document's mounted body.
 * @param {string} options.mediaRoot Configured document-media URL owner.
 * @param {function(): Promise<Object>} options.readCatalogueThumbnailSettings Work preview settings for this route.
 * @param {Object} options.clientOptions Local management transport.
 * @param {function(Object): Error[]} options.commitDocumentChange Retained-view projection.
 */
export function openDocumentThumbModal(options) {
  const target = options.target;
  const images = documentImages(options.documentMount, options.mediaRoot);
  const showDocument = images.length > 0;
  const state = { disposed: false, list: null, works: null, work: null, filePixels: null };
  const src = options.record.has_thumbnail
    ? requestUrl(options.mediaRoot.replace(/\/+$/, "") + "/collections/" + encodeURIComponent(target.collection)
      + "/thumbs/" + encodeURIComponent(target.doc_id + "-thumb.webp"), { reloadNonce: Date.now() }) : "";
  async function save(selection) {
    const response = await setManagedDocThumbnail(target, selection, options.clientOptions);
    const failures = options.commitDocumentChange({ target, record: response.record }) || [];
    if (failures.length) throw new Error("Thumbnail saved, but a retained list could not be updated: "
      + failures.map((error) => error.message).join("; "));
    return { confirmed: true };
  }
  return openDocsViewerManagementModal({
    root: options.root, title: "Thumb", size: "document",
    bodyHtml: '<div class="docsViewer__field"><span class="docsViewer__fieldLabel">Current thumbnail</span>'
      + (src ? '<div class="docsViewerThumb__current">'
        + '<img src="' + escapeHtml(src) + '" alt="Current document thumbnail" width="96" height="96">'
        + '<span data-role="thumb-work"></span></div>'
        : '<p class="muted small">No thumbnail.</p>') + '</div>'
      + '<label class="docsViewer__field"><span class="docsViewer__fieldLabel">Image source</span>'
      + '<select class="docsViewer__fieldInput" data-role="thumb-source">'
      + '<option value="document"' + (showDocument ? ' selected' : '') + '>From this document</option>'
      + '<option value="file">From file</option>'
      + '<option value="catalogue"' + (showDocument ? '' : ' selected') + '>Catalogue Works</option>'
      + '<option value="images">Image Catalogue</option></select></label>'
      + '<div data-role="thumb-images" hidden><div class="docsViewerThumb__current">'
      + '<span class="imageCatalogue__square" hidden><img alt="Selected thumbnail"></span>'
      + '<p class="muted small" role="status"></p></div>'
      + '<div class="imageCatalogue__rail imageCatalogue__picker">' + imageListHtml + '</div></div>'
      + '<div data-role="thumb-document"' + (showDocument ? '' : ' hidden') + '>' + imageChoices(images) + '</div>'
      + '<div data-role="thumb-file" hidden>'
      + '<label class="docsViewer__field"><span class="docsViewer__fieldLabel">Image file</span>'
      + '<input class="docsViewer__fieldInput" data-role="thumb-file-input" type="file" accept="'
      + THUMBNAIL_FILE_TYPES.join(",") + ',.png,.jpg,.jpeg,.webp"></label>'
      + '<div class="docsViewer__field" data-role="thumb-file-preview" hidden><span class="docsViewer__fieldLabel">List preview</span>'
      + '<img class="docsViewerThumb__filePreview" alt="" width="64" height="64"></div>'
      + '<p class="muted small" data-role="thumb-file-status" role="status" hidden></p></div>'
      + '<div data-role="thumb-catalogue"' + (showDocument ? ' hidden' : '') + '>'
      + '<label class="docsViewer__field"><span class="docsViewer__fieldLabel">Search Catalogue Works</span>'
      + '<input class="docsViewer__fieldInput" data-role="thumb-search" type="search" role="combobox" aria-autocomplete="list"'
      + ' aria-controls="docsViewerThumbResults" aria-expanded="false" autocomplete="off" disabled></label>'
      + '<p class="docsViewer__modalNote muted small" role="status" data-count hidden></p>'
      + '<div class="docsViewerCatalogueTargetPicker__results docsViewerCatalogueTokenModal__results" id="docsViewerThumbResults"'
      + ' role="listbox" aria-label="Catalogue Works" data-role="thumb-results" tabindex="0" hidden></div>'
      + '<button type="button" class="docsViewer__actionButton docsViewer__actionButton--defaultWidth" data-more hidden>Show more</button>'
      + '<p class="muted small" data-role="thumb-selection" aria-live="polite">' + CATALOGUE_SELECTION_HINT + '</p></div>',
    focusSelector: '[data-role="thumb-source"]',
    actions: [
      { role: "modal-delete", label: "Delete thumbnail", disabled: !options.record.has_thumbnail },
      { role: "modal-primary", label: "Apply", disabled: true },
      { role: "modal-cancel", label: "Cancel" }
    ],
    onOpen(api) {
      const form = api.host.querySelector('[data-role="modal-form"]');
      const source = api.host.querySelector('[data-role="thumb-source"]');
      const documentChoices = api.host.querySelector('[data-role="thumb-document"]');
      const fileChoices = api.host.querySelector('[data-role="thumb-file"]');
      const fileInput = fileChoices.querySelector('[data-role="thumb-file-input"]');
      const filePreview = fileChoices.querySelector('[data-role="thumb-file-preview"]');
      const previewImage = filePreview.querySelector("img");
      const fileStatus = fileChoices.querySelector('[data-role="thumb-file-status"]');
      const catalogueChoices = api.host.querySelector('[data-role="thumb-catalogue"]');
      const imageChoicesPanel = api.host.querySelector('[data-role="thumb-images"]');
      const search = api.host.querySelector('[data-role="thumb-search"]');
      const results = api.host.querySelector('[data-role="thumb-results"]');
      const count = catalogueChoices.querySelector("[data-count]");
      const more = catalogueChoices.querySelector("[data-more]");
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      const selection = api.host.querySelector('[data-role="thumb-selection"]');
      if (src) {
        const currentWork = api.host.querySelector('[data-role="thumb-work"]');
        readManagedThumbWork(target, options.clientOptions).then(({ work_id, title }) => {
          if (!state.disposed && work_id) currentWork.textContent = title ? work_id + " · " + title : work_id;
        }).catch(error => {
          if (!state.disposed) currentWork.textContent = error.message;
        });
      }
      let catalogueRequested = false;
      let catalogueHint = CATALOGUE_SELECTION_HINT;
      let fileRequest = 0;
      const { clearButton } = mountSearchField(search);
      function projectSelection() {
        if (form.dataset.busy) return;
        if (source.value === "document") primary.disabled = !documentChoices.querySelector('input:checked');
        else if (source.value === "images") primary.disabled = !state.imageStem;
        else if (source.value === "file") primary.disabled = !state.filePixels;
        else primary.disabled = !state.work;
      }
      async function loadImages() {
        if (state.imagesRequested) return;
        state.imagesRequested = true;
        const message = imageChoicesPanel.querySelector("p");
        const frame = imageChoicesPanel.querySelector(".imageCatalogue__square");
        const preview = frame.querySelector("img");
        message.textContent = "Loading thumbnails…";
        try {
          const catalogue = await loadImageCatalogue(options.clientOptions);
          if (state.disposed) return;
          const list = mountImageList(imageChoicesPanel, catalogue, { client: options.clientOptions, covers: true }, stem => {
            state.imageStem = stem;
            const image = catalogue.images[stem];
            state.svg = image?.filename.endsWith(".svg") ? image : null;
            frame.hidden = !stem;
            if (stem) {
              preview.src = imagePreviewUrl(options.clientOptions, image.thumbnail);
              showThumbnailCrop(preview, state.svg?.thumbnail_crop);
            }
            message.textContent = stem ? "Copy thumbnail · " + image.display_name : "No matching images.";
            projectSelection();
          });
          list.render();
        } catch (error) {
          if (state.disposed) return;
          state.imagesRequested = false;
          message.textContent = error.message;
        }
      }
      source.addEventListener("change", () => {
        documentChoices.hidden = source.value !== "document";
        fileChoices.hidden = source.value !== "file";
        catalogueChoices.hidden = source.value !== "catalogue";
        imageChoicesPanel.hidden = source.value !== "images";
        projectSelection();
        if (source.value === "catalogue") loadCatalogue();
        if (source.value === "images") loadImages();
      });
      documentChoices.addEventListener("change", projectSelection);
      fileInput.addEventListener("change", async () => {
        const request = ++fileRequest;
        const file = fileInput.files[0];
        state.filePixels = null;
        filePreview.hidden = true;
        previewImage.removeAttribute("src");
        fileStatus.textContent = file ? "Preparing preview…" : "";
        fileStatus.hidden = !file;
        projectSelection();
        if (!file) return;
        try {
          const pixels = await thumbnailFilePixels(file, fileInput.ownerDocument);
          if (state.disposed || request !== fileRequest) return;
          state.filePixels = pixels;
          previewImage.src = "data:image/png;base64," + pixels;
          filePreview.hidden = false;
          fileStatus.hidden = true;
          projectSelection();
        } catch (error) {
          if (state.disposed || request !== fileRequest) return;
          fileStatus.textContent = error.message;
        }
      });
      form.addEventListener("docs-viewer-modal-busy-change", (event) => {
        catalogueChoices.inert = event.detail.busy;
        imageChoicesPanel.inert = event.detail.busy;
        clearButton.disabled = event.detail.busy;
        if (!event.detail.busy) {
          if (state.works) search.disabled = false;
          projectSelection();
        }
      });
      function showResults(matches) {
        state.list.setTargets(matches);
        count.hidden = !matches.length;
      }
      const workRows = {
        search, more, count,
        layout: "id-title", kind: (work) => work.targetType,
        id: (work) => work.targetId, title: (work) => work.title,
        onSelect(work) {
          state.work = work;
          search.value = work.title;
          selection.textContent = work.targetId + " · " + work.title;
          projectSelection();
          showResults([]);
        }
      };
      async function loadCatalogue() {
        if (catalogueRequested) return;
        catalogueRequested = true;
        try {
          const [{ targets }, settings] = await Promise.all([
            loadCatalogueMediaTargets(() => readCatalogueMediaTargets(options.clientOptions)),
            options.readCatalogueThumbnailSettings().catch(() => null)
          ]);
          if (state.disposed) return;
          if (settings) {
            workRows.thumbnailSrc = work => catalogueWorkThumbnail(work.targetId, work.title, settings).src;
          } else {
            catalogueHint = "Work previews are unavailable. Choose a Work by title or ID.";
            selection.textContent = catalogueHint;
          }
          state.list = createCatalogueTargetPickerList(results, workRows);
          // Keep the scroll position on click. Keyboard users continue at the first new row.
          more.addEventListener("click", event => state.list.showMore({ focusFirst: event.detail === 0 }));
          [search, results].forEach((node) => node.addEventListener("keydown", (event) => state.list.handleKeydown(event)));
          state.works = targets.filter((work) => work.targetType === "work");
          if (!form.dataset.busy) search.disabled = false;
        } catch (error) {
          if (!state.disposed) selection.textContent = error.message;
        }
      }
      search.addEventListener("input", () => {
        if (!state.works) return;
        state.work = null;
        projectSelection();
        const matches = collectCatalogueMediaTargetMatches(state.works, search.value);
        showResults(matches);
        selection.textContent = matches.length ? catalogueHint : "No matching Works.";
      });
      api.host.querySelector('[data-role="modal-delete"]').addEventListener("click", async () => {
        api.setBusy(true);
        api.setStatus("");
        try {
          const result = await save({ work_id: null });
          api.close(result);
        } catch (error) {
          api.setStatus(error.message);
        } finally {
          if (!state.disposed) api.setBusy(false);
        }
      });
      if (!showDocument) loadCatalogue();
    },
    async onSubmit(api) {
      const source = api.host.querySelector('[data-role="thumb-source"]').value;
      if (source === "images") {
        if (!state.svg) return save({ image_stem: state.imageStem });
        const preview = api.host.querySelector('[data-role="thumb-images"] .docsViewerThumb__current img');
        return save({ image_png: await thumbnailPixels(preview, state.svg) });
      }
      if (source === "catalogue") {
        return save({ work_id: state.work.targetId });
      }
      if (source === "file") return save({ image_png: state.filePixels });
      const selected = api.host.querySelector('input[name="thumb-image"]:checked');
      const preview = selected.closest("label").querySelector("img");
      const image = preview.dataset.primary ? preview.ownerDocument.createElement("img") : preview;
      if (image !== preview) image.src = preview.dataset.primary;
      return save({ image_png: await thumbnailPixels(image) });
    }
  }).finally(() => {
    state.disposed = true;
    state.list?.destroy();
    state.works = null;
    state.filePixels = null;
  });
}
