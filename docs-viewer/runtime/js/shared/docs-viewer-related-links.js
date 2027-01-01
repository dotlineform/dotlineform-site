import { createDocsViewerToolbarIcon } from "./docs-viewer-toolbar-icon.js";
import { catalogueWorkThumbnail } from "./docs-viewer-catalogue-media.js";
import { routeFromAnchorHref } from "./docs-viewer-router.js";

// The generated list is already deduplicated and in title order. Move its
// Work anchors intact so navigation and any disambiguating labels survive.
function groupRelatedWorks(list) {
  const doc = list.ownerDocument;
  const candidates = list.querySelectorAll(':scope > li > a[data-docs-related-link][href*="collection=catalogue"]');
  if (!candidates.length) return false;
  const strip = doc.createElement("li");
  strip.className = "docsViewer__relatedWorks";
  for (const link of candidates) {
    const target = routeFromAnchorHref(link.href, { viewerPathname: doc.location.pathname })?.target;
    if (target?.collection !== "catalogue") continue;
    const image = doc.createElement("img");
    link.dataset.docsRelatedWork = target.doc_id;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    link.title = link.textContent;
    if (!link.hasAttribute("aria-label")) link.setAttribute("aria-label", link.title);
    link.replaceChildren(image);
    link.parentElement.remove();
    strip.append(link);
  }
  if (!strip.childElementCount) return false;
  list.insertBefore(strip, list.querySelector(":scope > li:not(:has(> .docsViewer__titleSymbol))"));
  return true;
}

// An early pin shares the pending policy read. Later pins already have the URLs.
function mountRelatedWorks(list, thumbnailSettings) {
  if (!thumbnailSettings) return;
  const strip = list.querySelector(".docsViewer__relatedWorks");
  const showTitle = image => image.replaceWith(image.parentElement.title);
  strip.addEventListener("error", event => showTitle(event.target), true);
  const pending = strip.querySelectorAll("img:not([src])");
  if (!pending.length) return;
  thumbnailSettings.then(settings => {
    if (!strip.isConnected) return;
    for (const image of pending) {
      if (settings) image.src = catalogueWorkThumbnail(image.parentElement.dataset.docsRelatedWork, image.parentElement.title, settings).src;
      else showTitle(image);
    }
  });
}

/**
 * @typedef {Object} RelatedLinksCapture
 * @property {{collection: string, doc_id: string}} target Exact loaded document identity.
 * @property {string} title Captured payload title, used by the panel shell.
 * @property {string} [summaryHtml] Optional builder-rendered Summary paragraphs.
 * @property {HTMLElement} [list] Detached copy of the generated list, with resolved routes and icons.
 * @property {Promise<Object|null>} [thumbnailSettings] Shared Work thumbnail policy for this document.
 */

/**
 * Add pins only to generated, non-empty lists mounted in a reader.
 * Each activation copies the loaded document context; exports/Review keep their
 * static content, and the capture survives disposal of this document mount.
 * @param {Object} options Loaded content, payload, exact target and capture callback.
 * @param {HTMLElement} options.content Mounted rendered document body.
 * @param {Object} options.payload Already loaded by-ID document payload.
 * @param {{collection?: string, doc_id: string}} options.documentTarget Exact mount owner.
 * @param {function(RelatedLinksCapture): void} options.onPin Panel-owned capture action.
 * @param {function(): Promise<Object>} options.readCatalogueThumbnailSettings Active route's Work thumbnail settings.
 * @param {function(): boolean} [options.isCurrentDocument] Reject stale collection detail mounts.
 */
export function mountDocsViewerRelatedLinks(options) {
  var settings = options || {};
  var content = settings.content;
  var payload = settings.payload || {};
  var target = settings.documentTarget || {};
  if (!content || typeof settings.onPin !== "function") return;
  if (!target.doc_id || target.doc_id !== payload.doc_id) {
    throw new Error("Related-links pin requires the exact loaded document target.");
  }
  let settingsRead;
  content.querySelectorAll("section[data-docs-related-links]").forEach(function (section) {
    var list = section.querySelector(":scope > ul");
    if (!list || !list.querySelector("[data-docs-related-link]") || section.querySelector("[data-docs-related-pin]")) return;
    let thumbnailSettings;
    if (groupRelatedWorks(list)) {
      settingsRead ??= settings.readCatalogueThumbnailSettings().catch(error => {
        console.warn("docs_viewer: related Work thumbnails unavailable", error);
        return null;
      });
      thumbnailSettings = settingsRead;
      mountRelatedWorks(list, thumbnailSettings);
    }
    // Capture the generated controls before Media View adds per-mount feedback and busy state.
    var galleryList = list.querySelector("[data-docs-media-open]") ? list.cloneNode(true) : null;
    var documentRef = content.ownerDocument;
    var heading = section.querySelector(":scope > h2, :scope > h3");
    var header = documentRef.createElement("div");
    header.className = "docsViewer__relatedLinksHeader";
    var button = documentRef.createElement("button");
    button.type = "button";
    button.className = "docsViewer__toolbarIconButton";
    button.setAttribute("data-docs-related-pin", "true");
    button.setAttribute("aria-label", "Pin related links");
    button.title = "Pin related links";
    button.appendChild(createDocsViewerToolbarIcon(documentRef, "docsViewer__icon--pin"));
    button.addEventListener("click", function () {
      if (!section.isConnected || (settings.isCurrentDocument && !settings.isCurrentDocument())) return;
      settings.onPin(Object.freeze({
        target: Object.freeze({ collection: target.collection || "", doc_id: target.doc_id }),
        title: String(payload.title || ""),
        summaryHtml: payload.summary_html,
        list: galleryList || list.cloneNode(true),
        thumbnailSettings
      }));
    });
    if (heading) header.appendChild(heading);
    header.appendChild(button);
    section.insertBefore(header, list);
  });
}

/** Render the captured summary and list, binding Work and Gallery links to this panel mount. */
export function createDocsViewerRelatedLinksView() {
  var releaseMediaLinks;
  function unmount(context) {
    if (releaseMediaLinks) releaseMediaLinks();
    releaseMediaLinks = null;
    context.mount.replaceChildren();
  }

  function render(context) {
    var mount = context.mount;
    var capture = context.capture;
    unmount(context);
    if (!capture) return;
    var body = mount.ownerDocument.createElement("div");
    body.className = "docsViewer__relatedLinksBody";
    if (capture.summaryHtml) body.innerHTML = capture.summaryHtml;
    var list = capture.list && capture.list.cloneNode(true);
    if (list) {
      mountRelatedWorks(list, capture.thumbnailSettings);
      body.appendChild(list);
    }
    if (body.childNodes.length) mount.appendChild(body);
    if (list?.querySelector("[data-docs-media-open], [data-docs-related-work]")) {
      releaseMediaLinks = context.mountMediaLinks?.(list);
    }
  }
  return {
    mount: render,
    unmount: unmount,
    dispose: unmount
  };
}
