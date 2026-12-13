function cleanString(value) {
  return String(value == null ? "" : value).trim();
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

function immutableTargetContext(state, record) {
  return Object.freeze({
    documentTarget: Object.freeze(Object.assign({}, state.documentTarget)),
    documentMountGeneration: state.documentMountGeneration,
    kind: "image",
    adapterTargetId: record.id,
    occurrence: record.occurrence
  });
}

function defaultWarning(message, error) {
  if (typeof console !== "undefined" && typeof console.warn === "function") {
    console.warn(message, error);
  }
}

function imageTarget(image) {
  return cleanString(image.dataset.docsImageTarget || image.currentSrc || image.getAttribute("src"));
}

/** Bind the document’s opted-in raster and SVG images for one mount. */
export function createDocsViewerImageDetailAdapter(options) {
  var settings = options || {};
  var warn = typeof settings.warn === "function" ? settings.warn : defaultWarning;
  var stateByRoot = new WeakMap();

  function createState(root, context) {
    var state = {
      documentMountGeneration: context.documentMountGeneration,
      documentTarget: {
        collection: context.documentTarget.collection,
        docId: context.documentTarget.doc_id
      },
      nextOccurrence: 0,
      presentations: new Set(),
      records: new Map(),
      requestContentDetail: context.requestContentDetail
    };
    stateByRoot.set(root, state);
    return state;
  }

  function stateFor(root, context) {
    return stateByRoot.get(root) || createState(root, context || {});
  }

  function projectPresentationTarget(presentation, target) {
    presentation.newTabTarget = target;
    if (typeof presentation.projectNewTabTarget !== "function") return;
    try {
      presentation.projectNewTabTarget(target);
    } catch (error) {
      warn("docs_viewer: image detail toolbar target refresh unavailable", error);
    }
  }

  function resolveRecord(root, targetContext) {
    var target = targetContext || {};
    var state = root ? stateByRoot.get(root) : null;
    if (
      !state
      || !state.documentMountGeneration
      || !state.documentTarget.docId
      || cleanString(target.kind) !== "image"
      || positiveInteger(target.documentMountGeneration) !== state.documentMountGeneration
      || !sameDocumentTarget(target.documentTarget, state.documentTarget)
    ) {
      return null;
    }
    var record = state.records.get(cleanString(target.adapterTargetId)) || null;
    return record && root.contains(record.surface) ? { record: record, state: state } : null;
  }

  function registerRecord(state, surface, documentRef, target) {
    const occurrence = ++state.nextOccurrence;
    const control = documentRef.createElement("button");
    control.type = "button";
    control.className = "docsViewer__mediaImageLink docsViewerFigure__imageLink";
    control.setAttribute("aria-label", "Open image: " + surface.alt);
    surface.before(control);
    control.appendChild(surface);

    const record = {
      control,
      id: "image-" + (occurrence - 1),
      label: surface.alt,
      occurrence,
      presentations: new Set(),
      surface,
      target
    };
    const targetContext = immutableTargetContext(state, record);
    record.handleClick = () => state.requestContentDetail(targetContext);
    control.addEventListener("click", record.handleClick);
    state.records.set(record.id, record);
  }

  function releaseState(root, state) {
    if (!state) return { released: 0 };
    Array.from(state.presentations).forEach(function (presentation) {
      presentation.release();
    });
    var released = 0;
    state.records.forEach(function (record) {
      record.control.removeEventListener("click", record.handleClick);
      record.control.replaceWith(record.surface);
      released += 1;
    });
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

  function mountDocument(mountContext) {
    var context = mountContext || {};
    var root = context.content;
    if (!root) {
      return { found: 0, decorated: 0, skipped: 0 };
    }

    var documentRef = context.document || root.ownerDocument;
    if (!documentRef || typeof documentRef.createElement !== "function") {
      return { found: 0, decorated: 0, skipped: 0 };
    }

    var state = stateFor(root, context);
    var images = Array.from(root.querySelectorAll(".docsViewerFigure__picture > img[data-docs-image-detail]"));
    var decorated = images.reduce(function (count, image) {
      var target = imageTarget(image);
      if (!target) return count;
      registerRecord(state, image, documentRef, target);
      return count + 1;
    }, 0);
    return {
      found: images.length,
      decorated: decorated,
      skipped: images.length - decorated
    };
  }

  function mountPresentation(presentationContext) {
    var context = presentationContext || {};
    var root = context.content;
    var resolved = resolveRecord(root, context.targetContext);
    if (!resolved) throw new Error("Image detail target is stale or unavailable.");

    var record = resolved.record;
    var state = resolved.state;
    if (record.presentations.size || record.surface.parentElement !== record.control) {
      throw new Error("Image detail target is already active or unavailable.");
    }
    var documentRef = context.document || root.ownerDocument;
    var section = documentRef.createElement("section");
    section.className = "docsViewer__contentDetail docsViewer__contentDetail--image";
    section.setAttribute("data-docs-content-detail-view", "image");

    var viewport = documentRef.createElement("div");
    viewport.className = "docsViewer__imageDetailViewport";
    viewport.tabIndex = 0;
    viewport.setAttribute("role", "region");
    viewport.setAttribute("aria-label", record.label);
    var detailImage = record.surface;
    if (record.surface.dataset.docsImageTarget) {
      detailImage = documentRef.createElement("img");
      detailImage.alt = record.label;
      detailImage.src = record.target;
    }
    viewport.appendChild(detailImage);
    section.appendChild(viewport);

    var themed = record.surface.hasAttribute("data-docs-theme-src");
    function refreshThemeTarget() {
      projectPresentationTarget(presentation, record.surface.src);
    }

    var released = false;
    var presentation = {
      activate: function (activationContext) {
        presentation.projectNewTabTarget = activationContext
          && typeof activationContext.projectNewTabTarget === "function"
          ? activationContext.projectNewTabTarget
          : null;
        if (themed) {
          documentRef.addEventListener("dlf:theme-applied", refreshThemeTarget);
          refreshThemeTarget();
        } else {
          projectPresentationTarget(presentation, record.target);
        }
      },
      focusTarget: viewport,
      invocationControl: record.control,
      label: record.label,
      newTabTarget: themed ? record.surface.src : record.target,
      projectNewTabTarget: null,
      root: section,
      release: function () {
        if (released) return;
        released = true;
        if (themed) documentRef.removeEventListener("dlf:theme-applied", refreshThemeTarget);
        presentation.projectNewTabTarget = null;
        if (detailImage === record.surface) record.control.appendChild(record.surface);
        section.remove();
        record.presentations.delete(presentation);
        state.presentations.delete(presentation);
      }
    };
    record.presentations.add(presentation);
    state.presentations.add(presentation);
    return presentation;
  }

  return {
    mountDocument: mountDocument,
    mountPresentation: mountPresentation,
    releaseDocument: releaseDocument
  };
}

export const docsViewerImageDetailAdapter = createDocsViewerImageDetailAdapter();
