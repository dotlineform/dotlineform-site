import {
  docsViewerMediaPresentationForTarget,
  normalizeDocsViewerMediaPresentation,
  normalizeDocsViewerCatalogueGroupTarget
} from "./docs-viewer-media-presentation.js";
import { CATALOGUE_MEDIA_BACKLINK_COLLECTIONS, catalogueMediaTarget, catalogueMediaTargetWorkId } from "./docs-viewer-catalogue-media.js";
import { catalogueCreditMarkup, catalogueResourceUrl, mountCatalogueAudio, mountCatalogueDocument, pauseCatalogueEntryPlayback } from "./docs-viewer-catalogue-rendering.js";
import { mountCatalogueVideo } from "./docs-viewer-catalogue-video.js";
import { mountDocsViewerResponsiveImage } from "./docs-viewer-responsive-image.js";
import { createDocsViewerToolbarIcon } from "./docs-viewer-toolbar-icon.js";
import { buildViewerUrl, SEARCH_SCOPE_PARAM } from "./docs-viewer-router.js";
import {
  DOCS_VIEWER_MEDIA_GALLERY_LAYOUT,
  docsViewerMediaGalleryPage,
  docsViewerMediaGalleryPosition
} from "./docs-viewer-media-gallery.js";

const MEDIA_DETAIL_SELECTOR = '[data-docs-content-detail="media"]';
const MEDIA_OPEN_SELECTOR = "[data-docs-media-open]";
const GALLERY_ICON_URL = new URL("../../../static/icons/images.svg", import.meta.url).href;
const LINK_ICON_URL = new URL("../../../static/icons/link.svg", import.meta.url).href;
const MEDIA_PRESENTATION_SELECTOR = [
  'script[type="application/json"]',
  "[data-docs-media-presentation]"
].join("");
function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function groupTarget(target) {
  return target && target.kind === "catalogue-gallery";
}

function groupLabel(target) {
  return target?.kind === "catalogue-discovery" ? "selection" : "Gallery";
}

function positiveInteger(value) {
  var number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
}

function sameDocumentTarget(left, right) {
  var first = left || {};
  var second = right || {};
  return cleanString(first.collection) === cleanString(second.collection)
    && cleanString(first.docId) === cleanString(second.docId);
}

function markedPresentation(marker) {
  var control = marker.querySelector(MEDIA_OPEN_SELECTOR);
  var payload = marker.querySelector(MEDIA_PRESENTATION_SELECTOR);
  if (!control || !payload) return null;
  try {
    var source = JSON.parse(payload.textContent || "");
    var presentation = normalizeDocsViewerMediaPresentation(source);
    if (presentation.gallery) {
      if (control.tagName !== "BUTTON" || control.getAttribute("type") !== "button") return null;
    } else if (cleanString(control.getAttribute("href")) !== presentation.newTabTarget) return null;
    return { openControl: control, presentation: presentation, source: source };
  } catch (_error) {
    return null;
  }
}

/** Bind child document markers to the existing outer Media View host with explicit identity. */
export function mountDocsViewerMediaLinks(context) {
  mountCatalogueReferences(context);
  if (typeof context.openMediaPresentation !== "function") return;
  var documentTarget = Object.freeze(Object.assign({}, context.documentTarget));
  context.content.querySelectorAll(MEDIA_DETAIL_SELECTOR).forEach(function (marker) {
    var record = markedPresentation(marker);
    if (!record) return;
    record.openControl.addEventListener("click", function (event) {
      if (!context.isCurrentDocument()) return;
      if (context.openMediaPresentation({
        presentation: record.source,
        invocationControl: record.openControl,
        documentTarget: documentTarget,
        isCurrentDocument: context.isCurrentDocument
      }) === true) event.preventDefault();
    });
  });
}

// A Related Links row supplies neighbours, without a Gallery identity or grid.
// Keep the real Catalogue href available for modified clicks and the link menu.
function mountRelatedWorkStrip(context, strip) {
  const links = Array.from(strip.querySelectorAll("a[data-docs-related-work]"));
  const members = links.map(link => ({ target: catalogueMediaTarget(link.dataset.docsRelatedWork) }));
  const relatedWorks = members.length > 1 ? { members } : null;
  const status = strip.ownerDocument.createElement("span");
  status.setAttribute("role", "status");
  // Keep feedback outside the list copied by Pin.
  strip.parentElement.after(status);
  let active = true;
  const isCurrent = () => active && context.content.contains(strip) && context.isCurrentDocument();
  async function open(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest("a[data-docs-related-work]");
    if (!link || !isCurrent()) return;
    event.preventDefault();
    status.textContent = "";
    try {
      await context.openMediaTarget({
        mediaTarget: members[links.indexOf(link)].target, relatedWorks,
        invocationControl: link, documentTarget: context.documentTarget, isCurrentDocument: isCurrent
      });
    } catch (error) {
      if (isCurrent()) status.textContent = (error.message || "Work unavailable.") + " Try again.";
    }
  }
  strip.addEventListener("click", open);
  return () => {
    active = false;
    strip.removeEventListener("click", open);
    status.remove();
  };
}

function mountCatalogueReferences(context) {
  var cleanups = [];
  context.content.querySelectorAll(".docsViewer__relatedWorks").forEach(strip => {
    cleanups.push(mountRelatedWorkStrip(context, strip));
  });
  context.content.querySelectorAll(MEDIA_DETAIL_SELECTOR).forEach(function (marker) {
    var slot = marker.closest("[data-docs-catalogue-ref]");
    if (slot && slot !== context.content) return;
    var kind = marker.getAttribute("data-docs-media-kind");
    var id = marker.getAttribute("data-docs-media-id");
    var target = { kind: kind, id: id };
    var control = marker.querySelector(MEDIA_OPEN_SELECTOR);
    if (!control || control.tagName !== "BUTTON" || control.getAttribute("type") !== "button") return;
    try {
      if (groupTarget(target)) normalizeDocsViewerCatalogueGroupTarget(target);
      else catalogueMediaTargetWorkId(target);
    } catch (_error) { return; }
    var inlineImage = control.querySelector("[data-docs-media-image]");
    var preparedImage = inlineImage && context.preparedImage;
    var placeholder = control.querySelector("[data-docs-media-placeholder]");
    var status = marker.ownerDocument.createElement("span");
    status.setAttribute("role", "status");
    status.hidden = true;
    marker.appendChild(status);
    var released = false;
    var releaseImage = function () {};
    function isCurrent() {
      return !released && context.content.contains(control) && context.isCurrentDocument();
    }
    function message(text) {
      status.textContent = text;
      status.hidden = !text;
    }
    function projectInlineImage(data) {
      if (!inlineImage || !isCurrent()) return;
      releaseImage();
      inlineImage.alt = data.alt;
      inlineImage.hidden = false;
      if (placeholder) placeholder.hidden = true;
      releaseImage = mountDocsViewerResponsiveImage(inlineImage, data);
    }
    function imageFailed() {
      if (!isCurrent()) return;
      inlineImage.hidden = true;
      if (placeholder) placeholder.hidden = false;
      message(" Image unavailable. Select it to retry.");
    }
    function request() {
      return { mediaTarget: target, invocationControl: control,
        documentTarget: context.documentTarget, isCurrentDocument: isCurrent };
    }
    async function initialImage() {
      control.disabled = true;
      control.setAttribute("aria-busy", "true");
      message("");
      try {
        if (typeof context.loadMediaTarget !== "function") throw new Error("Catalogue media is unavailable in this view.");
        var presentation = await context.loadMediaTarget(request());
        if (presentation && isCurrent()) { projectInlineImage(normalizeDocsViewerMediaPresentation(presentation).image); message(""); }
      } catch (error) {
        if (isCurrent()) message(" " + (error.message || "Image unavailable.") + " Select the image to retry.");
      } finally {
        if (!released) { control.disabled = false; control.removeAttribute("aria-busy"); }
      }
    }
    async function handleClick(event) {
      event.preventDefault();
      if (control.disabled || !isCurrent()) return;
      control.disabled = true;
      control.setAttribute("aria-busy", "true");
      message("");
      try {
        if (typeof context.openMediaTarget !== "function") throw new Error("Catalogue media is unavailable in this view.");
        var selection = request();
        if (inlineImage && !preparedImage) {
          selection.onPresentation = function (presentation) { projectInlineImage(presentation.image); };
        }
        await context.openMediaTarget(selection);
        if (preparedImage && inlineImage.hidden) projectInlineImage(preparedImage);
        if (isCurrent()) message("");
      } catch (error) {
        if (isCurrent()) {
          if (inlineImage && !preparedImage) imageFailed();
          message(" " + (error.message || "Catalogue media is unavailable.") + " Try again.");
        }
      } finally {
        if (!released) {
          control.disabled = false;
          control.removeAttribute("aria-busy");
        }
      }
    }
    control.addEventListener("click", handleClick);
    if (inlineImage) {
      inlineImage.addEventListener("error", imageFailed);
      if (preparedImage) projectInlineImage(preparedImage);
      else initialImage();
    }
    cleanups.push(function () {
      released = true;
      releaseImage();
      control.removeEventListener("click", handleClick);
      if (inlineImage) inlineImage.removeEventListener("error", imageFailed);
      control.disabled = false;
      control.removeAttribute("aria-busy");
      status.remove();
    });
  });
  return cleanups;
}

function sameMediaTarget(left, right) {
  var first = left || {};
  var second = right || {};
  return cleanString(first.kind) === cleanString(second.kind)
    && cleanString(first.id) === cleanString(second.id)
    && cleanString(first.workId) === cleanString(second.workId);
}

function immutableTargetContext(state, record) {
  return Object.freeze({
    documentTarget: Object.freeze(Object.assign({}, record.documentTarget)),
    documentMountGeneration: state.documentMountGeneration,
    kind: "media",
    adapterTargetId: record.id,
    occurrence: record.occurrence,
    mediaTarget: Object.freeze(Object.assign({}, record.presentation.target))
  });
}

/** Own exact marked Media View presentations for one rendered-document mount. */
export function createDocsViewerMediaDetailAdapter() {
  var stateByRoot = new WeakMap();

  function releaseState(root, state) {
    if (!state) return { released: 0 };
    state.workReads.clear();
    state.referenceCleanups.forEach(function (cleanup) { cleanup(); });
    Array.from(state.presentations).forEach(function (presentation) {
      presentation.release();
    });
    state.records.forEach(function (record) {
      if (record.handleClick) record.openControl.removeEventListener("click", record.handleClick);
    });
    var released = state.records.size;
    state.records.clear();
    stateByRoot.delete(root);
    return { released: released };
  }

  function releaseDocument(releaseContext) {
    var context = releaseContext || {};
    var root = context.content;
    if (!root || typeof root !== "object") return { released: 0 };
    return releaseState(root, stateByRoot.get(root));
  }

  function resolveRecord(root, targetContext) {
    var target = targetContext || {};
    var state = root ? stateByRoot.get(root) : null;
    if (
      !state
      || cleanString(target.kind) !== "media"
      || positiveInteger(target.documentMountGeneration) !== state.documentMountGeneration
    ) {
      return null;
    }
    var record = state.records.get(cleanString(target.adapterTargetId)) || null;
    var invocationRoot = record && (record.invocationRoot || root);
    if (
      !record
      || !sameDocumentTarget(target.documentTarget, record.documentTarget)
      || (record.isCurrentDocument && !record.isCurrentDocument())
      || positiveInteger(target.occurrence) !== record.occurrence
      || !sameMediaTarget(target.mediaTarget, record.presentation.target)
      || !invocationRoot.contains(record.marker)
      || !invocationRoot.contains(record.openControl)
    ) {
      return null;
    }
    return { record: record, state: state };
  }

  function readRecord(marker, index) {
    var record = markedPresentation(marker);
    if (!record) return null;
    return {
      handleClick: null,
      id: "media-" + index,
      marker: marker,
      occurrence: index + 1,
      openControl: record.openControl,
      presentation: record.presentation
    };
  }

  function mountDocument(mountContext) {
    var context = mountContext || {};
    var root = context.content;
    if (!root || typeof root.querySelectorAll !== "function") {
      return { found: 0, decorated: 0, skipped: 0 };
    }
    releaseState(root, stateByRoot.get(root));

    var markers = Array.from(root.querySelectorAll(MEDIA_DETAIL_SELECTOR));
    var documentMountGeneration = positiveInteger(context.documentMountGeneration);
    var documentTarget = {
      collection: cleanString(context.documentTarget && context.documentTarget.collection),
      docId: cleanString(context.documentTarget && context.documentTarget.doc_id || context.doc && context.doc.doc_id)
    };
    if (!documentMountGeneration || !documentTarget.docId) {
      return { found: markers.length, decorated: 0, skipped: markers.length };
    }

    var state = {
      documentMountGeneration: documentMountGeneration,
      documentTarget: documentTarget,
      presentations: new Set(),
      records: new Map(),
      nextDynamicRecord: 0,
      mediaRequestGeneration: 0,
      collectionProvider: context.collectionProvider,
      hasIndexDocument: context.hasIndexDocument,
      payload: context.payload,
      viewerConfig: context.viewerConfig,
      workReads: new Map(),
      referenceCleanups: [],
      requestContentDetail: typeof context.requestContentDetail === "function"
        ? context.requestContentDetail
        : function () { return false; }
    };
    markers.forEach(function (marker, index) {
      var record = readRecord(marker, index);
      if (!record) return;
      record.documentTarget = Object.freeze(Object.assign({}, documentTarget));
      record.handleClick = function (event) {
        var targetContext = immutableTargetContext(state, record);
        if (!resolveRecord(root, targetContext)) return;
        state.mediaRequestGeneration += 1;
        if (state.requestContentDetail(targetContext) === true && event) event.preventDefault();
      };
      record.openControl.addEventListener("click", record.handleClick);
      state.records.set(record.id, record);
    });
    stateByRoot.set(root, state);
    function bindReferences(content, preparedImage) {
      state.referenceCleanups.push(...mountCatalogueReferences({
        content: content, documentTarget: Object.freeze(Object.assign({}, documentTarget)),
        isCurrentDocument: function () { return stateByRoot.get(root) === state; },
        preparedImage: preparedImage,
        loadMediaTarget: function (request) {
          return loadTarget(Object.assign({}, request, { content: root, documentMountGeneration: documentMountGeneration }));
        },
        openMediaTarget: function (request) {
          return openTarget(Object.assign({}, request, { content: root, documentMountGeneration: documentMountGeneration }));
        }
      }));
    }
    bindReferences(root, null);
    if (context.payload && context.payload.catalogue && context.collectionProvider.catalogueImage) {
      state.referenceCleanups.push(...mountCatalogueDocument({
        content: root, payload: context.payload,
        image: context.collectionProvider.catalogueImage,
        downloadUrl: context.collectionProvider.catalogueDownloadUrl,
        videoUrl: context.collectionProvider.catalogueVideoUrl,
        audioUrl: context.collectionProvider.catalogueAudioUrl,
        documentHref: function (target) {
          return buildViewerUrl({ viewerBaseUrl: state.viewerConfig.viewerBaseUrl, docId: target.id, collection: target.collection });
        },
        bind: bindReferences
      }));
    }
    return {
      ready: Promise.resolve(true),
      found: markers.length,
      decorated: state.records.size + state.referenceCleanups.length,
      skipped: markers.length - state.records.size - state.referenceCleanups.length
    };
  }

  /** Bind pinned Catalogue links to the document displayed when clicked. */
  function mountPanelLinks(list, activeDocumentMount) {
    var cleanups = mountCatalogueReferences({
      content: list,
      isCurrentDocument: function () { return list.isConnected; },
      openMediaTarget: function (request) {
        return openPanelTarget(request, list, activeDocumentMount);
      }
    });
    return function () { cleanups.forEach(function (cleanup) { cleanup(); }); };
  }

  async function openPanelTarget(request, list, activeDocumentMount) {
    var root = activeDocumentMount();
    var state = root && stateByRoot.get(root);
    if (!state) throw new Error("Catalogue media is unavailable in this view.");
    return openTarget(Object.assign({}, request, {
      content: root,
      invocationRoot: list,
      documentMountGeneration: state.documentMountGeneration,
      documentTarget: state.documentTarget,
      isCurrentDocument: function () { return activeDocumentMount() === root && request.isCurrentDocument(); }
    }));
  }

  /** Open a supplied runtime presentation within the existing document-owned host. */
  function openPresentation(context) {
    var root = context.content;
    var state = root && stateByRoot.get(root);
    var control = context.invocationControl;
    var target = context.documentTarget;
    if (!state || state.documentMountGeneration !== context.documentMountGeneration
      || !control || !(context.invocationRoot || root).contains(control)
      || !target || !cleanString(target.docId)
      || (context.isCurrentDocument && !context.isCurrentDocument())) return false;

    var presentation = normalizeDocsViewerMediaPresentation(context.presentation, { allowDiscovery: true });
    if (typeof context.onPresentation === "function") context.onPresentation(presentation);
    state.mediaRequestGeneration += 1;

    var index = ++state.nextDynamicRecord;
    var record = {
      id: "runtime-media-" + index,
      occurrence: index,
      marker: control,
      openControl: control,
      invocationRoot: context.invocationRoot,
      documentTarget: Object.freeze({
        collection: cleanString(target.collection), docId: cleanString(target.docId)
      }),
      isCurrentDocument: context.isCurrentDocument,
      onRelease: context.onRelease,
      relatedWorks: context.relatedWorks,
      presentation: presentation,
      dynamic: true
    };
    state.records.set(record.id, record);
    if (state.requestContentDetail(immutableTargetContext(state, record)) === true) return true;
    state.records.delete(record.id);
    return false;
  }

  function currentTargetState(context) {
    var root = context.content;
    var state = root && stateByRoot.get(root);
    return state && state.documentMountGeneration === context.documentMountGeneration
      && (context.invocationRoot || root).contains(context.invocationControl) && context.documentTarget
      && Boolean(cleanString(context.documentTarget.docId))
      && (!context.isCurrentDocument || context.isCurrentDocument()) ? state : null;
  }

  /** Reuse the mounted Catalogue page and Works selected during this mount. */
  function readWork(state, workId, reads = state.workReads) {
    if (!reads.has(workId)) {
      var provider = state.collectionProvider;
      if (!provider || typeof provider.readCatalogueWorkPresentation !== "function") {
        throw new Error("Catalogue media is unavailable in this view.");
      }
      var ownPage = state.documentTarget.collection === "catalogue" && state.documentTarget.docId === workId;
      var read = provider.readCatalogueWorkPresentation(workId, ownPage ? state.payload : null)
        .catch(function (error) { reads.delete(workId); throw error; });
      reads.set(workId, read);
    }
    return reads.get(workId);
  }

  async function readGroup(state, target) {
    normalizeDocsViewerCatalogueGroupTarget(target);
    var provider = state.collectionProvider;
    if (!provider || typeof provider.readCatalogueGalleryPresentation !== "function") {
      throw new Error("Catalogue " + groupLabel(target) + " data is unavailable in this view.");
    }
    var payload = await provider.readCatalogueGalleryPresentation(target.id);
    return payload;
  }

  /** Resolve one exact Work or Gallery; Gallery entry reads no Works. */
  async function loadTarget(context) {
    context = Object.assign({}, context, {
      documentTarget: Object.freeze(Object.assign({}, context.documentTarget)),
      mediaTarget: Object.freeze(Object.assign({}, context.mediaTarget))
    });
    var state = currentTargetState(context);
    if (!state) return null;
    if (groupTarget(context.mediaTarget)) {
      var group = await readGroup(state, context.mediaTarget);
      if (currentTargetState(context) !== state) return null;
      return group;
    }
    var workId = catalogueMediaTargetWorkId(context.mediaTarget);
    var work = await readWork(state, workId);
    if (currentTargetState(context) !== state) return null;
    return work;
  }

  /** Resolve current Catalogue data only for the latest request in this document mount. */
  async function openTarget(context) {
    context = Object.assign({}, context, {
      documentTarget: Object.freeze(Object.assign({}, context.documentTarget)),
      mediaTarget: Object.freeze(Object.assign({}, context.mediaTarget))
    });
    var state = currentTargetState(context);
    function isCurrent() {
      return state && currentTargetState(context) === state;
    }
    if (!isCurrent()) return false;
    var requestGeneration = ++state.mediaRequestGeneration;
    try {
      var presentation = await loadTarget(context);
      if (!isCurrent() || requestGeneration !== state.mediaRequestGeneration) return false;
      if (!presentation) return false;
      if (!openPresentation(Object.assign({}, context, { presentation: presentation }))) {
        throw new Error("Media View could not open this Catalogue target.");
      }
      return true;
    } catch (error) {
      if (!isCurrent() || requestGeneration !== state.mediaRequestGeneration) return false;
      throw error;
    }
  }

  function mountPresentation(presentationContext) {
    var context = presentationContext || {};
    var root = context.content;
    var resolved = resolveRecord(root, context.targetContext);
    if (!resolved) throw new Error("Media View target is stale or unavailable.");

    var record = resolved.record;
    var state = resolved.state;
    var supplied = record.presentation;
    var discoveryWorkReads = supplied.target.kind === "catalogue-discovery" ? new Map() : undefined;
    var documentRef = context.document || root.ownerDocument;
    var section = documentRef.createElement("section");
    section.className = "docsViewer__contentDetail docsViewer__contentDetail--media";
    section.setAttribute("data-docs-content-detail-view", "media");
    var layout = DOCS_VIEWER_MEDIA_GALLERY_LAYOUT;
    section.style.setProperty("--docs-media-gallery-size", layout.thumbnailSize + "px");
    section.style.setProperty("--docs-media-gallery-gap", layout.gap + "px");

    var viewport = documentRef.createElement("div");
    viewport.className = "docsViewer__mediaDetailViewport";
    viewport.tabIndex = 0;
    viewport.setAttribute("role", "region");
    section.appendChild(viewport);

    var released = false;
    var controls = null;
    var current = null;
    var selectionRequest = 0;
    var galleryPage = 0;
    var failedImage = null;
    var mediaCleanups = [];
    var backlinkManifestReads;
    var backlinkMatches = new WeakMap();
    var feedback = documentRef.createElement("p");
    feedback.setAttribute("role", "status");
    feedback.hidden = true;
    section.appendChild(feedback);

    function message(text, retry) {
      failedImage = null;
      feedback.replaceChildren();
      feedback.textContent = text;
      feedback.hidden = !text;
      if (retry) {
        var button = documentRef.createElement("button");
        button.type = "button";
        button.textContent = "Retry";
        button.addEventListener("click", function () { if (isCurrent() && feedback.contains(button)) retry(); });
        feedback.appendChild(button);
      }
    }

    function isCurrent() {
      // Once open, the presentation belongs to the document even if Info closes.
      return !released && (record.invocationRoot ? stateByRoot.get(root) === state
        : Boolean(resolveRecord(root, context.targetContext)));
    }

    function setMediaSize(element, data) {
      element.style.setProperty("--docs-media-natural-width", data.widthPx + "px");
      element.style.setProperty("--docs-media-aspect-ratio", String(data.widthPx / data.heightPx));
    }

    function imageElement(data, className, loading) {
      var image = documentRef.createElement("img");
      image.className = className;
      image.alt = data.alt;
      if (loading) image.loading = loading;
      setMediaSize(image, data);
      mediaCleanups.push(mountDocsViewerResponsiveImage(image, data));
      image.addEventListener("error", function () {
        if (!isCurrent() || !viewport.contains(image)) return;
        message("Image unavailable. ", function () {
          if (viewport.contains(image)) image.src = data.src;
        });
        failedImage = image;
      });
      image.addEventListener("load", function () {
        if (isCurrent() && failedImage === image && viewport.contains(image)) message("");
      });
      return image;
    }

    function appendWorkVideo(pane, work) {
      var video = documentRef.createElement("video");
      video.className = "docsViewer__mediaDetailVideo";
      video.controls = true;
      video.playsInline = true;
      video.crossOrigin = "anonymous";
      video.preload = "metadata";
      video.poster = work.image.src;
      video.setAttribute("aria-label", work.label);
      setMediaSize(video, work.image);

      var status = documentRef.createElement("p");
      status.setAttribute("role", "status");
      status.hidden = true;
      pane.append(video, status);
      mediaCleanups.push(mountCatalogueVideo(video, status, work.videoUrl));
    }

    function titleElement(label) {
      var title = documentRef.createElement("h2");
      title.className = "docsViewer__mediaDetailTitle";
      title.textContent = label;
      return title;
    }

    function targetButton(label, className, target) {
      var button = documentRef.createElement("button");
      button.type = "button";
      button.className = className;
      button.setAttribute("aria-label", label);
      button.addEventListener("click", function () {
        if (released || !viewport.contains(button)) return;
        selectTarget(target);
      });
      return button;
    }

    function navigationControls(label, index, total, previous, next) {
      var navigation = documentRef.createElement("nav");
      navigation.className = "docsViewer__mediaDetailPagination";
      navigation.setAttribute("aria-label", label + " " + index + " of " + total);
      var position = documentRef.createElement("p");
      position.className = "docsViewer__mediaDetailPosition";
      position.textContent = index + "/" + total;
      var buttons = [["Previous", previous, "docsViewer__icon--chevron-left"],
        ["Next", next, "docsViewer__icon--chevron-right"]].map(function (entry) {
        var button = documentRef.createElement("button");
        button.type = "button";
        button.className = "docsViewer__toolbarIconButton docsViewer__mediaDetail" + entry[0];
        button.appendChild(createDocsViewerToolbarIcon(documentRef, entry[2]));
        button.setAttribute("aria-label", entry[0] + " " + label);
        button.title = entry[0] + " " + label;
        button.disabled = !entry[1];
        button.addEventListener("click", function () {
          if (button.disabled || !isCurrent() || !viewport.contains(button)) return;
          entry[1]();
        });
        return button;
      });
      navigation.append(buttons[0], position, buttons[1]);
      return navigation;
    }

    function appendLinkRow(list, link, iconUrl) {
      var row = documentRef.createElement("li");
      var icon = documentRef.createElement("span");
      icon.className = "docsViewer__listIcon";
      icon.setAttribute("aria-hidden", "true");
      icon.style.maskImage = 'url("' + iconUrl + '")';
      row.append(icon, link);
      list.appendChild(row);
    }

    function appendGalleryLinks(parent, entries) {
      if (!entries.length) return;
      var list = documentRef.createElement("ul");
      list.className = "docsViewer__mediaDetailGalleryLinks";
      entries.forEach(function (entry) {
        var link = targetButton(
          "Open " + groupLabel(entry.target) + ": " + entry.label,
          "docsViewer__mediaDetailGroupLink",
          entry.target
        );
        link.textContent = entry.label;
        appendLinkRow(list, link, GALLERY_ICON_URL);
      });
      parent.appendChild(list);
    }

    function renderWork(work) {
      var figure = documentRef.createElement("figure");
      figure.className = "docsViewer__mediaDetailFigure";
      var mediaPane = documentRef.createElement("div");
      mediaPane.className = "docsViewer__mediaDetailWorkPane";
      var caption = documentRef.createElement("figcaption");
      caption.className = "docsViewer__mediaDetailCaption docsViewer__mediaDetailCaption--simple";
      caption.appendChild(titleElement(work.label));
      var links = documentRef.createElement("div");
      links.className = "docsViewer__mediaDetailLinks";
      caption.appendChild(links);
      var groups = work.galleries.slice();
      if (supplied.gallery && !groups.some(function (entry) { return sameMediaTarget(entry.target, supplied.gallery.target); })) {
        var firstSeriesLink = groups.findIndex(function (entry) { return entry.relation === "series"; });
        groups.splice(firstSeriesLink < 0 ? groups.length : firstSeriesLink, 0,
          { target: supplied.gallery.target, label: supplied.gallery.label, relation: "context" });
      }
      appendGalleryLinks(links, groups.filter(function (entry) { return entry.relation !== "series"; })
        .concat(groups.filter(function (entry) { return entry.relation === "series"; })));
      if (work.links.length) {
        const list = documentRef.createElement("ul");
        list.className = "docsViewer__mediaDetailGalleryLinks";
        for (const resource of work.links) {
          const link = documentRef.createElement("a");
          link.href = catalogueResourceUrl(resource.url);
          link.textContent = resource.label;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          appendLinkRow(list, link, LINK_ICON_URL);
        }
        links.appendChild(list);
      }
      if (work.credit?.length) {
        var credit = documentRef.createElement("p");
        credit.innerHTML = catalogueCreditMarkup(work.credit);
        caption.appendChild(credit);
      }
      var catalogueNumber = documentRef.createElement("p");
      catalogueNumber.className = "docsViewer__mediaDetailCatalogueNumber";
      var viewerConfig = state.viewerConfig || {};
      var catalogue = viewerConfig.collectionsById && viewerConfig.collectionsById.get("catalogue");
      if (!catalogue || !/^d-\d{8}-\d{6}-[0-9a-f]{6}$/.test(catalogue.reportHostDocId)
        || !viewerConfig.viewerBaseUrl) throw new Error("Catalogue document host is not configured.");
      var catalogueLink = documentRef.createElement("a");
      var readerUrl = new URL(documentRef.URL);
      catalogueLink.href = buildViewerUrl({
        viewerBaseUrl: viewerConfig.viewerBaseUrl,
        origin: readerUrl.origin,
        docId: work.target.id, collection: "catalogue",
        query: readerUrl.searchParams.get("q"),
        searchScope: readerUrl.searchParams.get(SEARCH_SCOPE_PARAM)
      });
      catalogueLink.setAttribute("aria-label", "Open Catalogue document " + work.target.id);
      catalogueLink.textContent = work.target.id;
      catalogueNumber.append("cat. ", catalogueLink);
      caption.appendChild(catalogueNumber);
      appendDocumentBacklinks(links, work);
      if (work.videoUrl) appendWorkVideo(mediaPane, work);
      else {
        mediaPane.appendChild(imageElement(work.image, "docsViewer__mediaDetailImage"));
        if (work.audioUrl) mediaCleanups.push(mountCatalogueAudio(mediaPane, work.audioUrl, work.label));
      }
      const sequence = supplied.gallery || record.relatedWorks;
      if (sequence) {
        var position = docsViewerMediaGalleryPosition(sequence, work.target);
        if (supplied.gallery) galleryPage = position.pageIndex;
        mediaPane.appendChild(navigationControls("Work", position.index + 1, position.total,
          position.previous ? function () { selectTarget(position.previous); } : null,
          position.next ? function () { selectTarget(position.next); } : null));
      }
      figure.append(mediaPane, caption);
      return figure;
    }

    function renderGallery(gallery) {
      var page = docsViewerMediaGalleryPage(gallery, galleryPage);
      galleryPage = page.pageIndex;
      var container = documentRef.createElement("div");
      container.className = "docsViewer__mediaDetailFigure";
      var canvas = documentRef.createElement("div");
      canvas.className = "docsViewer__mediaDetailGalleryPane";
      var list = documentRef.createElement("ul");
      list.className = "docsViewer__mediaDetailGallery";
      list.style.setProperty("--docs-media-gallery-page-columns", String(Math.min(layout.columns, page.members.length) || 1));
      page.members.forEach(function (member) {
        var item = documentRef.createElement("li");
        var button = targetButton(
          "Open " + member.label + " (" + member.target.id + ")",
          "docsViewer__mediaDetailThumbnail",
          member.target
        );
        var image = imageElement(member.thumbnail, "docsViewer__mediaDetailThumbnailImage", "lazy");
        button.appendChild(image);
        button.title = member.label + " (" + member.target.id + ")";
        item.appendChild(button);
        list.appendChild(item);
      });
      canvas.appendChild(list);
      if (!gallery.members.length) {
        var empty = documentRef.createElement("p");
        empty.textContent = "This " + groupLabel(gallery.target) + " has no Works.";
        canvas.appendChild(empty);
      }
      container.appendChild(canvas);
      var information = documentRef.createElement("div");
      information.className = "docsViewer__mediaDetailCaption docsViewer__mediaDetailCaption--simple";
      information.appendChild(titleElement(gallery.label));
      if (groupTarget(gallery.target)) appendDocumentBacklinks(information, gallery);
      if (page.pageCount > 1) {
        var pagination = navigationControls("page", page.pageIndex + 1, page.pageCount,
          function () { selectGalleryPage(page.pageIndex - 1); },
          function () { selectGalleryPage(page.pageIndex + 1); });
        canvas.appendChild(pagination);
      }
      container.appendChild(information);
      return container;
    }

    function matchingBacklinkDocuments(collections, selection) {
      if (backlinkMatches.has(selection)) return backlinkMatches.get(selection);
      var gallery = groupTarget(selection.target);
      var workIds = new Set(gallery ? selection.members.map(function (member) { return member.target.id; })
        : [selection.target.id]);
      var matches = collections.flatMap(function ({ collection, manifest }) {
        if (!manifest) return [];
        return manifest.docs.filter(function (doc) {
          var targets = doc.catalogue_targets;
          if (!targets) return false;
          if (collection.collection === "concepts") {
            return (gallery ? targets.gallery_ids : targets.work_ids).includes(selection.target.id);
          }
          return ((gallery && targets.gallery_ids.includes(selection.target.id))
            || targets.work_ids.some(function (id) { return workIds.has(id); }));
        }).map(function (doc) { return { collection, doc }; });
      });
      backlinkMatches.set(selection, matches);
      return matches;
    }

    async function appendDocumentBacklinks(information, selection) {
      if (!backlinkManifestReads) {
        // A draft host is present only in Manage. Its public manifest may not exist yet.
        var configuredCollections = CATALOGUE_MEDIA_BACKLINK_COLLECTIONS.map(function (id) {
          return state.viewerConfig.collectionsById.get(id);
        }).filter(function (collection) {
          return collection && state.hasIndexDocument(collection.reportHostDocId);
        });
        backlinkManifestReads = Promise.all(configuredCollections.map(async function (collection) {
          var manifest = await state.collectionProvider.readCollectionManifest(collection).catch(function () { return null; });
          return { collection, manifest };
        }));
      }
      var collections = await backlinkManifestReads;
      if (!isCurrent() || !viewport.contains(information)) return;
      var unavailable = collections.filter(function ({ manifest }) { return !manifest; });
      if (unavailable.length) {
        var status = documentRef.createElement("p");
        status.setAttribute("role", "status");
        status.textContent = unavailable.map(function ({ collection }) { return collection.title; }).join(" and ")
          + " links are unavailable.";
        information.appendChild(status);
      }
      var matches = matchingBacklinkDocuments(collections, selection);
      if (!matches.length) return;
      var links = documentRef.createElement("ul");
      links.className = "docsViewer__mediaDetailGalleryLinks";
      var tiles = documentRef.createElement("div");
      tiles.className = "docsViewer__relatedLinksWithTiles docsViewer__mediaConcepts";
      matches.forEach(function ({ collection, doc }) {
        var link = documentRef.createElement("a");
        link.href = state.collectionProvider.documentHref({ collection: collection.collection, doc_id: doc.doc_id });
        if (collection.collection === "concepts" && doc.concept_symbol != null) {
          link.className = "docsViewer__titleSymbol";
          link.title = doc.title;
          link.setAttribute("aria-label", doc.title || "Untitled Concept " + doc.doc_id);
          link.textContent = doc.concept_symbol;
          tiles.appendChild(link);
        } else {
          link.textContent = doc.title;
          appendLinkRow(links, link, collection.iconUrl);
        }
      });
      if (tiles.childElementCount) {
        information.insertBefore(tiles, information.querySelector(".docsViewer__mediaDetailGalleryLinks"));
      }
      if (links.childElementCount) information.appendChild(links);
    }

    function projectControls() {
      if (!controls) return;
      controls.projectNewTabTarget(current.newTabTarget);
    }

    function renderPresentation(next) {
      current = next;
      mediaCleanups.forEach(function (cleanup) { cleanup(); });
      mediaCleanups = [];
      var grid = current === supplied.gallery;
      viewport.replaceChildren(grid
        ? renderGallery(current)
        : renderWork(current));
      viewport.setAttribute("aria-label", current.label + (grid && current.members.length
        ? ", page " + (galleryPage + 1) : ""));
      section.setAttribute("data-docs-media-kind", current.target.kind);
      section.setAttribute("data-docs-media-id", current.target.id);
      presentation.label = current.label;
      presentation.newTabTarget = current.newTabTarget;
      projectControls();
    }

    function selectGalleryPage(pageIndex) {
      if (!isCurrent() || current !== supplied.gallery) return;
      galleryPage = pageIndex;
      selectTarget(current.target);
    }

    async function selectTarget(target) {
      if (!isCurrent()) return;
      var request = ++selectionRequest;
      message("");
      section.removeAttribute("aria-busy");
      var ready = docsViewerMediaPresentationForTarget(supplied, target);
      if (ready) {
        renderPresentation(ready);
        viewport.focus({ preventScroll: true });
        return;
      }
      const sequence = supplied.gallery || record.relatedWorks;
      var member = sequence && sequence.members.find(function (entry) {
        return sameMediaTarget(entry.target, target);
      });
      var groups = current.galleries || [];
      var groupLink = groups.find(function (entry) { return sameMediaTarget(entry.target, target); });
      if (!member && !groupLink) throw new Error("Media View target is not a supplied member or group link.");
      section.setAttribute("aria-busy", "true");
      try {
        if (groupLink) {
          var group = normalizeDocsViewerMediaPresentation(await readGroup(state, groupLink.target));
          if (!isCurrent() || request !== selectionRequest) return;
          supplied = group;
          galleryPage = 0;
          renderPresentation(group.gallery);
        } else {
          var presentation = await readWork(state, member.target.id, discoveryWorkReads);
          if (!isCurrent() || request !== selectionRequest) return;
          var work = normalizeDocsViewerMediaPresentation(presentation);
          renderPresentation(work);
        }
        message("");
        viewport.focus({ preventScroll: true });
      } catch (error) {
        if (isCurrent() && request === selectionRequest) {
          message((error.message || "Catalogue media is unavailable.") + " ", function () { selectTarget(target); });
        }
      } finally {
        if (isCurrent() && request === selectionRequest) section.removeAttribute("aria-busy");
      }
    }

    var presentation = {
      focusTarget: viewport,
      invocationControl: record.openControl,
      label: supplied.label,
      newTabTarget: supplied.newTabTarget,
      root: section,
      activate: function (activationContext) {
        if (released) return;
        pauseCatalogueEntryPlayback(root);
        controls = activationContext;
        projectControls();
      },
      release: function () {
        if (released) return;
        released = true;
        selectionRequest += 1;
        mediaCleanups.forEach(function (cleanup) { cleanup(); });
        mediaCleanups = [];
        discoveryWorkReads?.clear();
        controls = null;
        viewport.replaceChildren();
        section.remove();
        state.presentations.delete(presentation);
        if (record.dynamic) state.records.delete(record.id);
        record.onRelease?.();
      }
    };
    var initial = docsViewerMediaPresentationForTarget(supplied, supplied.target);
    if (!initial) throw new Error("Media View entry presentation is unavailable.");
    renderPresentation(initial);
    state.presentations.add(presentation);
    return presentation;
  }

  return {
    mountDocument: mountDocument,
    mountPanelLinks: mountPanelLinks,
    openPresentation: openPresentation,
    openTarget: openTarget,
    openPanelTarget: openPanelTarget,
    loadTarget: loadTarget,
    mountPresentation: mountPresentation,
    releaseDocument: releaseDocument
  };
}

export const docsViewerMediaDetailAdapter = createDocsViewerMediaDetailAdapter();
