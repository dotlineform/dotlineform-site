import {
  openDocsViewerManagementModal
} from "../docs-viewer-management-modal-shell.js";
import {
  managedDocumentTargetsEqual,
  normalizeManagedDocumentTarget
} from "../docs-viewer-management-document-target.js";
import { localFolderPasteReplacement } from "./local-folder-links.js";
import { sourceBodyStart, sourceTitleError } from "./source-buffer.js";
import { SOURCE_ACTIONS } from "./source-toolbar.js";
import { createSourceTokenLookup } from "./source-token-lookup.js";
import { createPendingSourceMedia } from "./source-editor-pending-media.js";

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function normalizeSource(value) {
  return String(value == null ? "" : value).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function responseMatchesTarget(payload, target) {
  var returned = { doc_id: payload && payload.doc_id };
  if (payload && Object.prototype.hasOwnProperty.call(payload, "collection")) returned.collection = payload.collection;
  return managedDocumentTargetsEqual(returned, target);
}

function setHidden(node, hidden) {
  if (node) node.hidden = Boolean(hidden);
}

function openLeavePrompt(root) {
  return openDocsViewerManagementModal({
    root: root,
    title: "Return to doc?",
    size: "compact",
    bodyHtml: '<p class="docsViewer__modalNote muted small">Unsaved document changes will be discarded if you leave without saving.</p>',
    actions: [
      { role: "modal-primary", label: "Return to doc" },
      { role: "modal-cancel", label: "Cancel" }
    ]
  }).then(function (result) {
    return Boolean(result && result.confirmed);
  });
}

function renderEditorShell(context, state) {
  var mount = context.mount;
  if (!mount) return;

  var root = document.createElement("section");
  root.className = "docsViewerSourceEditor";
  root.setAttribute("data-docs-viewer-source-editor", "");

  var dirty = document.createElement("span");
  dirty.className = "docsViewerSourceEditor__dirty muted small";
  dirty.textContent = "Unsaved changes";
  dirty.hidden = true;

  var status = document.createElement("p");
  status.className = "docsViewerSourceEditor__status muted small";
  status.hidden = true;

  var editor = document.createElement("div");
  editor.className = "docsViewerSourceEditor__editor";

  var textarea = document.createElement("textarea");
  textarea.className = "docsViewerSourceEditor__textarea";
  textarea.spellcheck = false;
  textarea.wrap = "soft";
  textarea.setAttribute("aria-label", "Complete Markdown source");

  editor.append(textarea);
  root.append(dirty, status, editor);
  // CSS hides rendered elements, but direct text nodes need their own session state.
  mount.childNodes.forEach(function (node) {
    if (node.nodeType !== Node.TEXT_NODE) return;
    state.renderedTextNodes.push({ node: node, text: node.data });
    node.data = "";
  });
  mount.appendChild(root);

  state.root = root;
  state.status = status;
  state.dirty = dirty;
  state.textarea = textarea;
}

function setStatus(state, message, isError) {
  if (!state.status) return;
  state.status.textContent = message || "";
  state.status.hidden = !message;
  state.status.classList.toggle("is-error", Boolean(isError));
}

function dirtyNow(state) {
  var source = normalizeSource(state.textarea ? state.textarea.value : "");
  return source !== state.lastCleanSource || state.pendingMedia.selected(source).length > 0;
}

function projectSourceControls(state) {
  if (!state.projectMainViewControlStates) return;
  const { busy, loaded, dirtyValue, textarea, sourceEditorAdapter: adapter } = state;
  const selection = { start: textarea.selectionStart, end: textarea.selectionEnd };
  const hasSelection = selection.start !== selection.end;
  const token = loaded ? adapter.tokenAtSelection(selection) : null;
  const editingPanel = loaded && Boolean(adapter.panelAtSelection(selection)?.opening);
  const previous = state.toolbarState;
  if (previous && previous.busy === busy && previous.loaded === loaded && previous.dirtyValue === dirtyValue
    && previous.hasSelection === hasSelection && previous.token === token && previous.editingPanel === editingPanel) return;
  state.toolbarState = { busy, loaded, dirtyValue, hasSelection, token, editingPanel };
  const controls = {
    "save-markdown-source": { busy, disabled: busy || !loaded || !dirtyValue },
    "return-to-doc": { busy, disabled: busy }
  };
  for (const button of SOURCE_ACTIONS) {
    controls[button.id] = {
      busy,
      disabled: busy || !loaded || Boolean(button.requiresSelection && !hasSelection),
      hidden: Boolean(button.capability && !adapter[button.capability])
    };
    if (token && button.edits?.(token)) controls[button.id].label = button.editLabel;
    if (button.id === "source-panel") controls[button.id].label = editingPanel ? button.editLabel : button.label;
  }
  state.projectMainViewControlStates(controls);
}

function projectDirty(state) {
  state.dirtyValue = dirtyNow(state);
  setHidden(state.dirty, !state.dirtyValue);
  projectSourceControls(state);
}

function setBusy(state, busy) {
  state.busy = Boolean(busy);
  if (state.textarea) state.textarea.readOnly = state.busy;
  projectDirty(state);
}

function sourceSelection(state) {
  if (!state.textarea) return { start: 0, end: 0, text: "" };
  var start = state.textarea.selectionStart || 0;
  var end = state.textarea.selectionEnd || 0;
  return {
    start: start,
    end: end,
    text: state.textarea.value.slice(start, end)
  };
}

function capturedRangeIsCurrent(state, capture) {
  if (!state.textarea || !capture || typeof capture !== "object") return false;
  var start = Number(capture.start);
  var end = Number(capture.end);
  if (
    !Number.isInteger(start)
    || !Number.isInteger(end)
    || start < 0
    || end < start
    || end > state.textarea.value.length
    || Number(capture.revision) !== state.bufferRevision
    || state.textarea.value.slice(start, end) !== String(capture.text || "")
  ) {
    return false;
  }
  return { start: start, end: end };
}

function replaceCapturedRange(state, capture, value, selection = "end") {
  if (state.saving || !state.loaded) return false;
  const range = capturedRangeIsCurrent(state, capture);
  if (!range) return false;
  const { textarea } = state;
  const { value: previous, scrollTop } = textarea;
  // The toolbar and the browser should see only the final caret or placeholder.
  const explicit = typeof selection === "object";
  textarea.setRangeText(value, range.start, range.end, explicit ? "preserve" : selection);
  if (explicit) textarea.setSelectionRange(selection.start, selection.end);
  if (textarea.value !== previous) textarea.dispatchEvent(new Event("input", { bubbles: true }));
  // Restore the viewport before focus so the browser can reveal a caret pushed below it.
  textarea.scrollTop = scrollTop;
  textarea.focus();
  return true;
}

function createSourceEditorContextAdapter(context, state) {
  const lookup = createSourceTokenLookup();
  state.sourceSession = new AbortController();
  let conceptTargets;
  function isCurrent() { return state.sourceEditorAdapter === adapter && state.loaded && Boolean(state.textarea); }
  var adapter = {
    signal: state.sourceSession.signal,
    isCurrent: isCurrent,
    supportsPageBreaks: false,
    supportsTitleDirective: false,
    captureSelection: function () {
      return Object.assign(sourceSelection(state), { revision: state.bufferRevision });
    },
    tokenAtSelection: function (selection) {
      return lookup.tokenAtSelection(adapter.getBufferSnapshot(), selection);
    },
    panelAtSelection(selection) {
      return lookup.panelAtSelection(adapter.getBufferSnapshot(), selection);
    },
    imageOptions: function () {
      return state.mediaOptions.image;
    },
    addSourceFile: function (capture) {
      if (!isCurrent() || !capturedRangeIsCurrent(state, capture)) return Promise.resolve(null);
      return addSourceFile(context, state, capture);
    },
    focus: function () {
      if (!isCurrent() || state.textarea.ownerDocument.activeElement === state.textarea) return;
      state.textarea.focus({ preventScroll: true });
    },
    getBufferSnapshot: function () {
      return {
        revision: state.bufferRevision,
        value: state.textarea ? state.textarea.value : ""
      };
    },
    getDocumentTarget: function () {
      return state.target ? Object.assign({}, state.target) : null;
    },
    readCatalogueMediaTargets: function () {
      return state.collectionProvider.readCatalogueMediaTargets();
    },
    readCatalogueThumbnailSettings: function () {
      return state.collectionProvider.readCatalogueThumbnailSettings();
    },
    readDocumentLinkTargets: function () {
      return state.collectionProvider.readDocumentLinkTargets();
    },
    readConceptLinkTargets: async function () {
      // This adapter lives for one mounted Source session.
      return conceptTargets ??= await state.collectionProvider.readConceptLinkTargets();
    },
    getSelection: function () {
      return sourceSelection(state);
    },
    insertSourceMedia: function (capture, payload, pending) {
      if (pending) state.pendingMedia.check(pending, pending.editedPath);
      if (!isCurrent() || !replaceCapturedRange(state, capture, payload.markdown)) return false;
      if (pending) state.pendingMedia.add(pending);
      projectDirty(state);
      return true;
    },
    replaceCapturedRange: function (capture, value, selection) {
      return isCurrent() && replaceCapturedRange(state, capture, value, selection);
    },
    setStatus: function (message, isError) {
      setStatus(state, message, isError);
    }
  };
  return adapter;
}

function loadSource(context, state) {
  var adapter = state.sourceEditorAdapter;
  var provider = context.collectionProvider || {};
  if (typeof provider.readSource !== "function") {
    setStatus(state, "Markdown source editing is unavailable on this route.", true);
    return Promise.resolve(null);
  }

  setBusy(state, true);
  setStatus(state, "", false);
  return provider.readSource(state.target)
    .then(function (payload) {
      if (state.sourceEditorAdapter !== adapter) return null;
      var responseTarget = {
        doc_id: cleanString(payload && payload.doc_id)
      };
      if (payload && Object.prototype.hasOwnProperty.call(payload, "collection")) {
        responseTarget.collection = cleanString(payload.collection);
      }
      if (!managedDocumentTargetsEqual(responseTarget, state.target)) {
        throw new Error("Source service returned a different managed document target.");
      }
      if (typeof payload.source_text !== "string") {
        throw new Error("Source service did not return the complete document.");
      }
      state.lastCleanSource = normalizeSource(payload.source_text);
      state.mediaOptions = payload.media_options;
      adapter.supportsPageBreaks = payload.supports_page_breaks;
      adapter.supportsTitleDirective = payload.supports_title_directive;
      state.loaded = true;
      if (state.textarea) {
        state.textarea.value = state.lastCleanSource;
        state.textarea.setSelectionRange(0, 0);
        state.textarea.focus();
      }
      state.bufferRevision = 0;
      setStatus(state, "", false);
      projectDirty(state);
      return payload;
    })
    .catch(function (error) {
      if (state.sourceEditorAdapter !== adapter) return;
      setStatus(state, error && error.message ? error.message : "Failed to load source.", true);
    })
    .finally(function () {
      if (state.sourceEditorAdapter === adapter) setBusy(state, false);
    });
}

function saveSource(context, state) {
  var provider = context.collectionProvider || {};
  var services = context.sourceEditorServices || {};
  if (!state.loaded || state.busy || !state.dirtyValue || typeof provider.writeSource !== "function") return Promise.resolve(false);
  var titleError = sourceTitleError(state.textarea.value, state.target.collection);
  if (titleError) {
    setStatus(state, titleError, true);
    return Promise.resolve(false);
  }
  setBusy(state, true);
  state.saving = true;
  var stopBusy = typeof services.startBusy === "function" ? services.startBusy() : null;
  setStatus(state, "", false);
  var adapter = state.sourceEditorAdapter;
  var saved = false;
  var generated = false;
  function acceptSavedSource(payload) {
    if (!responseMatchesTarget(payload, state.target) || typeof payload.source_text !== "string") {
      throw new Error("Source service did not return the saved document.");
    }
    state.lastCleanSource = normalizeSource(payload.source_text);
    if (payload.media_complete === true) state.pendingMedia.clear();
    if (state.textarea && state.textarea.value !== state.lastCleanSource) {
      state.textarea.value = state.lastCleanSource;
      state.bufferRevision += 1;
    }
    saved = true;
    projectDirty(state);
  }
  var source = normalizeSource(state.textarea.value);
  return provider.writeSource(state.target, {
    source_text: source, media: state.pendingMedia.selected(source)
  }, { mediaLimits: state.mediaOptions.file })
    .then(async function (payload) {
      if (state.sourceEditorAdapter !== adapter) return true;
      if (payload.source_saved !== true) throw new Error("Source service did not confirm persistence.");
      acceptSavedSource(payload);
      if (payload.generation_complete !== true) throw new Error("Source saved, but document generation did not complete.");
      generated = true;
      if (typeof services.refreshDocument !== "function") throw new Error("Fresh document display is unavailable.");
      await services.refreshDocument(state.target);
      if (services.setStatus) {
        var projectionErrors = payload.projection_errors || [];
        services.setStatus(projectionErrors.length
          ? "Source saved. A retained list could not be updated: " + projectionErrors.join("; ") : "", projectionErrors.length > 0);
      }
      return true;
    })
    .catch(function (error) {
      if (state.sourceEditorAdapter === adapter && error.payload && error.payload.source_saved === true) {
        try { acceptSavedSource(error.payload); }
        catch (validationError) { error = validationError; }
      }
      var message = error && error.message ? error.message : "Save failed.";
      if (saved && generated) message = "Source saved and document rebuilt, but display failed: " + message;
      setStatus(state, message, true);
      if (services.setStatus) services.setStatus(message, true);
      return false;
    })
    .finally(function () {
      if (stopBusy) stopBusy();
      if (state.sourceEditorAdapter === adapter) {
        state.saving = false;
        setBusy(state, false);
      }
    });
}

function returnToRendered(context) {
  context.documentView.requestMode("rendered-document", { force: true, warn: false });
  return Promise.resolve(true);
}

function leaveSource(context, state) {
  return confirmNavigation(context, state).then(function (confirmed) {
    return confirmed ? returnToRendered(context) : false;
  });
}

async function confirmNavigation(context, state) {
  if (state.busy) return false;
  if (!dirtyNow(state)) return true;
  var confirmed = await openLeavePrompt(context.root || document.body);
  if (!confirmed) return false;
  state.lastCleanSource = normalizeSource(state.textarea.value);
  state.pendingMedia.clear();
  projectDirty(state);
  return true;
}

function addSourceFile(context, state, capture) {
  if (state.busy || !state.loaded) return Promise.resolve(null);
  var provider = context.collectionProvider || {};
  setBusy(state, true);
  setStatus(state, "", false);
  return import("./source-editor-media.js")
    .then(function (module) {
      return module.prepareAndInsertSourceFile({
        adapter: state.sourceEditorAdapter,
        capture,
        source: state.textarea.value,
        mediaOptions: state.mediaOptions.file,
        provider: provider,
        target: Object.assign({}, state.target),
        root: context.root || document.body
      });
    })
    .then(function (payload) {
      setStatus(state, payload ? payload.summary_text || "Media reference inserted." : "", false);
      return payload;
    })
    .catch(function (error) {
      setStatus(state, error && error.message ? error.message : "Failed to add media.", true);
      return null;
    })
    .finally(function () {
      setBusy(state, false);
    });
}

function bindEvents(context, state) {
  var root = context.root || document;
  var services = context.sourceEditorServices || {};
  state.projectMainViewControlStates = services.projectMainViewControlStates;
  state.onInput = function () {
    state.bufferRevision += 1;
    projectDirty(state);
  };
  state.onSelectionChange = function () { projectSourceControls(state); };
  state.onPaste = function (event) {
    var capability = typeof services.localFolderLinksCapability === "function" ? services.localFolderLinksCapability() : null;
    if (!state.loaded || state.busy || !capability || capability.authoring !== true) return;
    var selection = sourceSelection(state);
    if (selection.start < sourceBodyStart(state.textarea.value)) return;
    var replacement = localFolderPasteReplacement({
      text: event.clipboardData ? event.clipboardData.getData("text/plain") : "",
      basePath: capability.base_path,
      docsBasePath: capability.docs_base_path,
      markdown: state.textarea.value,
      start: selection.start,
      end: selection.end
    });
    if (!replacement) return;
    event.preventDefault();
    state.textarea.setRangeText(replacement, selection.start, selection.end, "end");
    state.textarea.dispatchEvent(new Event("input", { bubbles: true }));
  };
  state.onClick = function (event) {
    var action = event.target.closest("[data-source-editor-action]");
    if (!action || action.disabled) return;
    if (action.dataset.sourceEditorAction === "back") {
      leaveSource(context, state);
    }
  };
  state.onToolbarSave = function () {
    saveSource(context, state);
  };
  state.onBeforeUnload = function (event) {
    if (!dirtyNow(state)) return;
    event.preventDefault();
    event.returnValue = "";
  };

  if (state.textarea) {
    state.textarea.addEventListener("input", state.onInput);
    state.textarea.addEventListener("selectionchange", state.onSelectionChange);
    state.textarea.addEventListener("paste", state.onPaste);
  }
  if (state.root) state.root.addEventListener("click", state.onClick);
  if (root && state.onToolbarSave) root.addEventListener("docs-viewer-source-editor-save", state.onToolbarSave);
  window.addEventListener("beforeunload", state.onBeforeUnload);
}

function unbindEvents(context, state) {
  var root = context && context.root ? context.root : document;
  if (state.textarea && state.onInput) state.textarea.removeEventListener("input", state.onInput);
  if (state.textarea && state.onSelectionChange) state.textarea.removeEventListener("selectionchange", state.onSelectionChange);
  if (state.textarea && state.onPaste) state.textarea.removeEventListener("paste", state.onPaste);
  if (state.root && state.onClick) state.root.removeEventListener("click", state.onClick);
  if (root && state.onToolbarSave) root.removeEventListener("docs-viewer-source-editor-save", state.onToolbarSave);
  if (state.onBeforeUnload) window.removeEventListener("beforeunload", state.onBeforeUnload);
  state.projectMainViewControlStates = null;
  state.toolbarState = null;
}

function restoreRenderedContent(context, state) {
  if (!context.mount || !state.root) return;
  state.root.remove();
  state.renderedTextNodes.forEach(function (saved) { saved.node.data = saved.text; });
  state.renderedTextNodes = [];
  context.mount.scrollTop = state.renderedScrollTop;
  state.root = null;
  state.textarea = null;
  state.loaded = false;
  state.sourceSession.abort();
  state.mediaOptions = null;
  state.pendingMedia.clear();
  state.sourceEditorAdapter = null;
}

export function createDocsViewerSourceEditorMode() {
  var state = {
    toolbarState: null,
    busy: false,
    saving: false,
    bufferRevision: 0,
    dirtyValue: false,
    lastCleanSource: "",
    loaded: false,
    mediaOptions: null,
    pendingMedia: createPendingSourceMedia(),
    collectionProvider: null,
    root: null,
    renderedScrollTop: 0,
    renderedTextNodes: [],
    status: null,
    target: null,
    textarea: null,
    projectMainViewControlStates: null
  };

  return {
    mount: function (context) {
      state.target = normalizeManagedDocumentTarget(context.sourceTarget);
      state.busy = false;
      state.saving = false;
      state.bufferRevision = 0;
      state.dirtyValue = false;
      state.lastCleanSource = "";
      state.loaded = false;
      state.mediaOptions = null;
      state.pendingMedia.clear();
      state.collectionProvider = context.collectionProvider || null;
      state.renderedScrollTop = context.mount.scrollTop;
      // Keep the rendered report mounted so its collection target survives Source.
      // Source-mode CSS hides it until this editor is removed on return.
      context.documentView.projectToolbar({
        toolbarHidden: false,
        metaHidden: true,
        contentHidden: false,
        resultsHidden: true,
        moreHidden: true,
        clearMore: true
      });
      renderEditorShell(context, state);
      state.sourceEditorAdapter = createSourceEditorContextAdapter(context, state);
      bindEvents(context, state);
      var services = context.sourceEditorServices || {};
      if (typeof services.setActiveSourceEditorContextAdapter === "function") {
        services.setActiveSourceEditorContextAdapter(state.sourceEditorAdapter);
      }
      return loadSource(context, state);
    },
    beforeLeave: function (context) {
      if (state.busy) return false;
      if (cleanString(context.requestedModeId) === "markdown-source") return true;
      if (!dirtyNow(state)) return true;
      leaveSource(context, state);
      return false;
    },
    confirmNavigation: function (context) { return confirmNavigation(context, state); },
    update: function (_context) {
      return Promise.resolve(null);
    },
    unmount: function (context) {
      var services = context.sourceEditorServices || {};
      if (typeof services.clearActiveSourceEditorContextAdapter === "function") {
        services.clearActiveSourceEditorContextAdapter(state.sourceEditorAdapter);
      }
      unbindEvents(context, state);
      restoreRenderedContent(context, state);
    },
    dispose: function (context) {
      var services = context.sourceEditorServices || {};
      if (typeof services.clearActiveSourceEditorContextAdapter === "function") {
        services.clearActiveSourceEditorContextAdapter(state.sourceEditorAdapter);
      }
      unbindEvents(context, state);
      restoreRenderedContent(context, state);
    }
  };
}
