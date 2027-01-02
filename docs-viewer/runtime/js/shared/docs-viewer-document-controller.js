import { documentTarget, documentTargetKey } from "./docs-viewer-document-target.js";
import { mountDocsContentHtml } from "./docs-viewer-asset-url.js";
import { createCollectionNavigation, registerBookTocLinks } from "./docs-viewer-collection-navigation.js";
import { mountDocsViewerReadingPages } from "./docs-viewer-reading-pages.js";
import { groupDocumentImages } from "./docs-viewer-image-rows.js";
import { mountMarginalia } from "./docs-viewer-marginalia.js";
import { pauseCatalogueEntryPlayback } from "./docs-viewer-catalogue-rendering.js";

export function initDocsViewerDocumentController(context) {
  var routeSession = context.routeSession;
  var workspaceConfigState = context.workspaceConfig;
  var selectedDocument = context.selectedDocument;
  var statusCommands = context.statusCommands || {};
  var outerContent = context.content;
  var content = outerContent;
  var retained = new Map();
  var activeRecord = null;
  var transientContent = null;
  var document = outerContent.ownerDocument;
  var window = document.defaultView;

  function actionContext() { return activeRecord && activeRecord.actionContext || {}; }
  function projectReadingNavigation(rendered) {
    var host = context.readingNavigation;
    if (!host) return;
    var toolbar = rendered ? activeRecord?.readingPages?.toolbar : null;
    if (host.firstChild !== (toolbar || null)) host.replaceChildren(...(toolbar ? [toolbar] : []));
    host.hidden = !toolbar;
  }

  function capture() {
    return {
      record: activeRecord,
      readingPage: activeRecord?.readingPages?.position(),
      collectionSequence: activeRecord?.invokingSequence,
      paneOrigin: activeRecord?.paneOrigin,
      owners: (activeRecord && activeRecord.viewOwners || []).map(function (owner) { return { id: owner.id, state: owner.capture() }; })
    };
  }

  function projectCollectionNavigation(record, sequence) {
    // A retained snapshot can outlive the Search results that supplied its order.
    if (sequence?.isActive && !sequence.isActive()) sequence = undefined;
    record.invokingSequence = sequence;
    var returnedToBookToc = !record.target.collection && sequence?.bookHostId === record.target.doc_id;
    if (!sequence || returnedToBookToc) sequence = record.bookSequence;
    if (record.collectionSequence === sequence) return;
    record.collectionSequence = sequence;
    record.collectionNavigation?.remove();
    record.collectionNavigation = sequence ? createCollectionNavigation(document, sequence) : null;
    if (record.collectionNavigation) record.root.append(record.collectionNavigation);
  }

  function waitsForCatalogueLayout(payload) {
    return context.appContext.kind === "manage" && (payload.catalogue && payload.catalogue.references || []).some(function (reference) {
      return reference.presentation === "image" || reference.presentation === "entry";
    });
  }

  async function revealCatalogueLayout(record, mediaMount, mountGeneration) {
    if (!mediaMount) throw new Error("Catalogue image rendering is unavailable.");
    if (!await mediaMount.ready || activeRecord !== record || documentMountGeneration !== mountGeneration) return false;
    record.root.hidden = false;
    return true;
  }

  function hideActiveDocument() {
    if (!activeRecord?.root) return;
    const work = activeRecord.payload?.catalogue?.work;
    if (work?.audio || work?.video) pauseCatalogueEntryPlayback(activeRecord.root);
    activeRecord.root.hidden = true;
  }

  async function activate(record) {
    var waitForLayout = waitsForCatalogueLayout(record.payload);
    if (transientContent) { transientContent.remove(); transientContent = null; }
    if (activeRecord !== record) hideActiveDocument();
    if (content === outerContent) outerContent.replaceChildren();
    content = record.root;
    activeRecord = record;
    documentMountGeneration = record.generation;
    selectedDocument.documentTarget = record.target;
    selectedDocument.selectedDocId = record.target.doc_id;
    selectedDocument.displayedDocId = record.target.doc_id;
    selectedDocument.displayedRecord = record.doc;
    selectedDocument.displayedPayload = record.payload;
    content.hidden = waitForLayout;
    showDocPane(record.target, record.paneOrigin);
    context.publishCollectionReportState(record.actionContext);
    document.title = (record.doc.title || record.target.doc_id) + " | dotlineform";
    context.renderManagementUi();
    var mediaMount = mountMediaDetails(record.doc, record.payload, record.generation);
    if (waitForLayout && !await revealCatalogueLayout(record, mediaMount, record.generation)) return false;
    context.projectIndexLocation();
    return true;
  }
  async function restore(snapshot) {
    var record = snapshot && snapshot.record;
    if (record) selectedDocument.documentTarget = record.target;
    if (record?.status) renderDocumentStatus(record.status);
    else if (record && retained.get(documentTargetKey(record.target)) === record) {
      record.readingPages?.setPage(snapshot.readingPage);
      record.paneOrigin = snapshot.paneOrigin;
      projectCollectionNavigation(record, snapshot.collectionSequence);
      if (!await activate(record)) return;
      record.restorationStates = new Map((snapshot.owners || []).map(function (saved) { return [saved.id, saved.state]; }));
      record.viewOwners.forEach(function (owner) {
        if (record.restorationStates.has(owner.id)) owner.restore(record.restorationStates.get(owner.id));
      });
    } else handleMissingDoc();
  }
  async function restoreRetained(target, hash, { catalogueRoute, collectionSequence, paneOrigin, focusCatalogueSearch, page } = {}) {
    var record = retained.get(documentTargetKey(target));
    if (!record) return false;
    record.readingPages?.setPage(page);
    record.paneOrigin = paneOrigin;
    projectCollectionNavigation(record, collectionSequence);
    if (!await activate(record)) return false;
    // A list owner may resume its last visible state independently of this entry.
    var resumed = false;
    record.viewOwners.forEach(function (owner) { if (owner.resume) { owner.resume(catalogueRoute, focusCatalogueSearch); resumed = true; } });
    if (hash || record.readingPages) scrollToHash(hash);
    else if (!resumed || catalogueRoute?.query !== undefined) window.scrollTo(0, 0);
    return true;
  }

  function releaseRecordViews(record) {
    var lifetime = record.lifetime;
    if (lifetime) {
      lifetime.active = false;
      lifetime.unsubscribers.forEach(function (unsubscribe) { unsubscribe(); });
      lifetime.unsubscribers = [];
    }
    record.viewOwners.forEach(function (owner) { if (owner.dispose) owner.dispose(); });
    record.viewOwners = [];
    record.restorationStates = null;
    releaseReportPresentation(record.root);
    releaseMediaDetails(record.root);
    releaseTableDetails(record.root);
    releaseImageDetails(record.root);
  }

  function releaseRecord(record) {
    releaseRecordViews(record);
    record.root.remove();
    var key = documentTargetKey(record.target);
    retained.delete(key);
    selectedDocument.payloadCache.delete(key);
  }

  function retainDocuments(snapshots) {
    var keep = new Set(snapshots.map(function (snapshot) { return snapshot.record; }));
    retained.forEach(function (record) { if (!keep.has(record)) releaseRecord(record); });
    selectedDocument.payloadCache.forEach(function (_, key) {
      if (!retained.has(key)) selectedDocument.payloadCache.delete(key);
    });
  }
  var toolbar = context.toolbar;
  var documentMountGeneration = 0;
  var generationSequence = 0;

  function managementContextActive() {
    return Boolean(routeSession && routeSession.managementContext);
  }

  function nextDocumentMountGeneration() {
    documentMountGeneration = ++generationSequence;
    return documentMountGeneration;
  }

  function clearCollectionReportState(reason, mountGeneration) {
    if (typeof context.publishCollectionReportState !== "function") return;
    context.publishCollectionReportState({
      state: "inactive",
      reason: String(reason || "document-navigation"),
      documentMountGeneration: mountGeneration,
      parentTarget: null,
      documentTarget: null
    });
  }

  function setStatus(message, isError) {
    if (typeof statusCommands.setStatus === "function") {
      statusCommands.setStatus(message, isError);
    } else if (typeof context.setStatus === "function") {
      context.setStatus(message, isError);
    }
  }

  function mountDocumentExtras(doc, payload, mountGeneration, { catalogueRoute, focusCatalogueSearch }) {
    var mountContent = content;
    var mountedRecord = activeRecord;
    var lifetime = mountedRecord.lifetime;
    // Preserve route capabilities while bounding report listeners to this mount.
    var collectionProvider = Object.assign({}, context.collectionProvider);
    for (const subscribe of ["subscribeDocumentChanges", "subscribeDocumentStars"]) {
      if (!context.collectionProvider[subscribe]) continue;
      collectionProvider[subscribe] = function (listener) {
        if (!lifetime.active) return function () {};
        var unsubscribe = context.collectionProvider[subscribe](function (change) {
          if (lifetime.active) listener(change);
        });
        lifetime.unsubscribers.push(unsubscribe);
        return unsubscribe;
      };
    }
    if (typeof context.mountDocumentExtras !== "function") return;
    if (payload.report && payload.report.id === "docs_collection") {
      context.publishCollectionReportState({
        state: "loading",
        documentMountGeneration: mountGeneration,
        parentTarget: {  doc_id: doc.doc_id },
        collectionTarget: {  collection: payload.report.collection },
        collectionLabel: payload.report.collection,
        documentTarget: null
      });
    }
    Promise.resolve(context.mountDocumentExtras({
      appContext: context.appContext || {},
      checkGeneratedDataReadCapability: context.checkGeneratedDataReadCapability,
      content: mountContent,
      doc: doc,
      documentTarget: mountedRecord.target,
      documentActionContext: mountedRecord.actionContext,
      registerRetainedView: function (owner) {
        if (!lifetime.active) { if (owner.dispose) owner.dispose(); return; }
        mountedRecord.viewOwners.push(owner);
        if (mountedRecord.restorationStates && mountedRecord.restorationStates.has(owner.id)) owner.restore(mountedRecord.restorationStates.get(owner.id));
      },
      onDocumentActionState: function (state) {
        if (!lifetime.active) return;
        mountedRecord.actionContext = state;
        if (state.documentRecord) mountedRecord.doc = Object.assign({}, state.documentRecord, mountedRecord.target);
        if (activeRecord === mountedRecord) selectedDocument.displayedRecord = mountedRecord.doc;
        if (activeRecord === mountedRecord) context.publishCollectionReportState(state);
      },
      openDocument: context.openDocument,
      catalogueRoute: payload.report?.id === "docs_collection" && payload.report.collection === "catalogue" ? {
        destination: catalogueRoute,
        focusOnEntry: focusCatalogueSearch,
        replace: function (route) {
          if (lifetime.active && activeRecord === mountedRecord) context.replaceCatalogueRoute(route);
        }
      } : null,
      commitDeletedDocument: context.commitDeletedDocument,
      collectionProvider: collectionProvider,
      managementDocumentActions: context.managementDocumentActions || null,
      managementService: context.managementService || null,
      managementContext: managementContextActive(),
      mountRelatedLinks: context.mountRelatedLinks,
      payload: payload,
      mediaRoot: workspaceConfigState.activeConfig && workspaceConfigState.activeConfig.mediaRoot,
      viewerBaseUrl: workspaceConfigState.activeConfig && workspaceConfigState.activeConfig.viewerBaseUrl,
      documentMountGeneration: mountGeneration,
      reportPresentationAdapter: context.reportPresentationAdapter,
      loadMediaTarget: function (request) {
        var adapter = context.mediaDetailAdapter;
        if (!lifetime.active || !mountContent.isConnected || !adapter) return null;
        return adapter.loadTarget(Object.assign({}, request, {
          content: mountContent, documentMountGeneration: mountGeneration
        }));
      },
      openMediaTarget: function (request) {
        var adapter = context.mediaDetailAdapter;
        if (!lifetime.active || !mountContent.isConnected || !adapter) return false;
        return adapter.openTarget(Object.assign({}, request, {
          content: mountContent, documentMountGeneration: mountGeneration
        }));
      },
      openMediaPresentation: function (request) {
        var adapter = context.mediaDetailAdapter;
        if (!lifetime.active || !mountContent.isConnected || !adapter) return false;
        return adapter.openPresentation(Object.assign({}, request, {
          content: mountContent,
          documentMountGeneration: mountGeneration
        }));
      },
      requestContentDetail: context.requestContentDetail,
      setDocumentLayout: function (layout) {
        // Keep the layout with this mount so reactivating it can project the same width.
        if (!lifetime.active || mountedRecord.documentLayout === layout) return;
        mountedRecord.documentLayout = layout;
        if (activeRecord === mountedRecord && !outerContent.hidden) context.projectDocumentLayout(layout);
      },
      onCollectionDocumentState: function (state) {
        if (!lifetime.active || !mountContent.isConnected) return;
        mountedRecord.actionContext = Object.assign({}, state, { documentMountGeneration: mountGeneration });
        if (activeRecord === mountedRecord) context.publishCollectionReportState(mountedRecord.actionContext);
      },
      routeContext: typeof context.routeContext === "function" ? context.routeContext() : context.routeContext,
      workspaceConfigState: workspaceConfigState,
      setStatus: setStatus,
      viewerUrlForDocument: context.viewerUrlForDocument
    })).catch(function (error) {
      console.warn("docs_viewer: document extras unavailable", error);
    });
  }

  function mountImageDetails(doc, payload, mountGeneration) {
    var adapter = context.imageDetailAdapter;
    if (!adapter || typeof adapter.mountDocument !== "function") return;
    try {
      adapter.mountDocument({
        content: content,
        doc: doc,
        documentTarget: activeRecord.target,
        document: content ? content.ownerDocument : null,
        documentMountGeneration: mountGeneration,
        payload: payload,
        requestContentDetail: context.requestContentDetail,
        window: content && content.ownerDocument ? content.ownerDocument.defaultView : null
      });
    } catch (error) {
      console.warn("docs_viewer: image detail adapter unavailable", error);
    }
  }

  function mountTableDetails(doc, payload, mountGeneration) {
    var adapter = context.tableDetailAdapter;
    if (!adapter || typeof adapter.mountDocument !== "function") return;
    try {
      adapter.mountDocument({
        content: content,
        doc: doc,
        document: content ? content.ownerDocument : null,
        documentMountGeneration: mountGeneration,
        payload: payload,
        requestContentDetail: context.requestContentDetail,
        window: content && content.ownerDocument ? content.ownerDocument.defaultView : null
      });
    } catch (error) {
      console.warn("docs_viewer: table detail adapter unavailable", error);
    }
  }

  function mountMediaDetails(doc, payload, mountGeneration) {
    var adapter = context.mediaDetailAdapter;
    if (!adapter || typeof adapter.mountDocument !== "function") return;
    try {
      return adapter.mountDocument({
        collectionProvider: context.collectionProvider,
        documentTarget: activeRecord.target,
        content: content,
        doc: doc,
        document: content ? content.ownerDocument : null,
        documentMountGeneration: mountGeneration,
        payload: payload,
        requestContentDetail: context.requestContentDetail,
        hasIndexDocument: context.hasIndexDocument,
        viewerConfig: workspaceConfigState.activeConfig,
        window: content && content.ownerDocument ? content.ownerDocument.defaultView : null
      });
    } catch (error) {
      console.warn("docs_viewer: media detail adapter unavailable", error);
    }
  }

  function releaseTableDetails(mount = content) {
    var adapter = context.tableDetailAdapter;
    if (!adapter || typeof adapter.releaseDocument !== "function") return;
    try {
      adapter.releaseDocument({
        content: mount,
        document: mount ? mount.ownerDocument : null,
        window: mount && mount.ownerDocument ? mount.ownerDocument.defaultView : null
      });
    } catch (error) {
      console.warn("docs_viewer: table detail cleanup unavailable", error);
    }
  }

  function releaseMediaDetails(mount = content) {
    var adapter = context.mediaDetailAdapter;
    if (!adapter || typeof adapter.releaseDocument !== "function") return;
    try {
      adapter.releaseDocument({
        content: mount,
        document: mount ? mount.ownerDocument : null,
        window: mount && mount.ownerDocument ? mount.ownerDocument.defaultView : null
      });
    } catch (error) {
      console.warn("docs_viewer: media detail cleanup unavailable", error);
    }
  }

  function releaseReportPresentation(mount = content) {
    var adapter = context.reportPresentationAdapter;
    if (!adapter || typeof adapter.releaseDocument !== "function") return;
    try {
      adapter.releaseDocument({
        content: mount,
        document: mount ? mount.ownerDocument : null,
        window: mount && mount.ownerDocument ? mount.ownerDocument.defaultView : null
      });
    } catch (error) {
      console.warn("docs_viewer: report presentation cleanup unavailable", error);
    }
  }

  function releaseImageDetails(mount = content) {
    var adapter = context.imageDetailAdapter;
    if (!adapter || typeof adapter.releaseDocument !== "function") return;
    try {
      adapter.releaseDocument({
        content: mount,
        document: mount ? mount.ownerDocument : null,
        window: mount && mount.ownerDocument ? mount.ownerDocument.defaultView : null
      });
    } catch (error) {
      console.warn("docs_viewer: image detail resource cleanup unavailable", error);
    }
  }

  function scrollToHash(hash) {
    if (!hash) {
      if (activeRecord?.readingPages) activeRecord.readingPages.scrollToStart();
      else window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    var target = Array.from(content.querySelectorAll("[id]")).find(function (node) { return node.id === hash; });
    if (!target) return;

    activeRecord?.readingPages?.reveal(target);
    target.scrollIntoView({ block: "start", behavior: "auto" });
  }

  function clearDisplayedDocument() {
    selectedDocument.displayedRecord = null;
    selectedDocument.displayedPayload = null;
    context.projectIndexLocation();
  }

  function hideDocPane() {
    var mountGeneration = nextDocumentMountGeneration();
    clearDisplayedDocument();
    clearCollectionReportState("document-pane-hidden", mountGeneration);
    context.projectDocumentLayout();
    releaseReportPresentation();
    releaseMediaDetails();
    releaseTableDetails();
    context.projectDocumentSidePane?.(null);
    projectDocumentShell({
      toolbarHidden: true,
      contentHidden: true
    });
  }

  function showDocPane(target = activeRecord?.target, paneOrigin) {
    projectDocumentShell({
      toolbarHidden: false,
      contentHidden: false
    });
    context.projectDocumentLayout(activeRecord?.documentLayout);
    context.projectDocumentSidePane?.(target, paneOrigin);
  }

  function renderDocumentStatus(status) {
    var mountGeneration = nextDocumentMountGeneration();
    hideActiveDocument();
    activeRecord = { target: selectedDocument.documentTarget, status, root: null };
    clearDisplayedDocument();
    if (transientContent) transientContent.remove();
    content = document.createElement("div");
    transientContent = content;
    outerContent.appendChild(content);
    clearCollectionReportState("document-status", mountGeneration);
    showDocPane();
    activeRecord.root = content;
    if (status.error) {
      const error = document.createElement("p");
      error.className = "docsViewer__panelStatus muted small is-error";
      error.textContent = status.error;
      content.append(error);
      return;
    }
    content.className = "docsViewer__documentMount";
    const heading = document.createElement("h1");
    heading.textContent = status.title || "Document unavailable";
    document.title = heading.textContent + " | dotlineform";
    const message = document.createElement("p");
    message.setAttribute("role", "status");
    message.textContent = "This document is part of an ongoing project and may be published at a later date.";
    const link = document.createElement(status.hasPreviousEntry ? "button" : "a");
    if (status.hasPreviousEntry) {
      link.type = "button";
      link.className = "docsViewer__backLink";
      link.textContent = "← Back to previous document";
      link.addEventListener("click", () => window.history.back());
    } else {
      link.href = workspaceConfigState.activeConfig.viewerBaseUrl;
      link.textContent = "Go to dotlineform home";
    }
    content.append(heading, message, link);
    scrollToHash("");
  }

  async function renderPayload(doc, payload, hash, options = {}) {
    var waitForLayout = waitsForCatalogueLayout(payload);
    var scrollPositions = [];
    for (var node = content; options.preservePosition && node; node = node.parentElement) {
      scrollPositions.push({ node: node, top: node.scrollTop, left: node.scrollLeft });
    }
    var scrollX = window.scrollX;
    var scrollY = window.scrollY;
    if (transientContent) { transientContent.remove(); transientContent = null; }
    var target = documentTarget(doc, { review: context.appContext.kind === "review" });
    var key = documentTargetKey(target);
    var previous = retained.get(key);
    var readingPage = options.preservePosition ? previous?.readingPages?.position() : options.page;
    var collectionSequence = options.preservePosition ? previous?.invokingSequence : options.collectionSequence;
    var paneOrigin = options.preservePosition ? previous?.paneOrigin : options.paneOrigin;
    var committedRecord = previous && previous.committedRecord && JSON.stringify(payload) === JSON.stringify(previous.payload) ? previous.committedRecord : null;
    if (committedRecord) doc = Object.assign({}, doc, committedRecord, target);
    var mountGeneration = nextDocumentMountGeneration();
    hideActiveDocument();
    if (previous) {
      content = previous.root;
      releaseRecordViews(previous);
    } else {
      if (content === outerContent) outerContent.replaceChildren();
      content = document.createElement("div");
      content.className = "docsViewer__documentMount";
      if (target.collection) content.dataset.docsCollection = target.collection;
      outerContent.appendChild(content);
    }
    content.hidden = waitForLayout;
    var record = Object.assign(previous || {}, { target: target, doc: doc, payload: payload, root: content, generation: mountGeneration, viewOwners: [], restorationStates: null, readingPages: null,
      collectionSequence: undefined, collectionNavigation: null, paneOrigin: paneOrigin, documentLayout: undefined,
      lifetime: { active: true, unsubscribers: [] },
      committedRecord: committedRecord,
      actionContext: { state: target.collection ? "detail" : "document", documentTarget: target, documentRecord: doc,
        collectionTarget: target.collection ? { collection: target.collection } : null,
        collectionLabel: target.collection || "",
        refreshDocument: context.openDocument,
        commitDeletedDocument: context.commitDeletedDocument } });
    activeRecord = record;
    retained.set(key, record);
    selectedDocument.documentTarget = target;
    selectedDocument.displayedRecord = doc;
    context.publishCollectionReportState(record.actionContext);
    selectedDocument.selectedDocId = doc.doc_id;
    selectedDocument.displayedDocId = doc.doc_id;
    selectedDocument.displayedPayload = payload;
    selectedDocument.payloadCache.set(documentTargetKey(target), payload);
    context.renderManagementUi();

    showDocPane(target, paneOrigin);
    context.renderMeta(doc);
    releaseReportPresentation();
    releaseMediaDetails();
    releaseTableDetails();
    releaseImageDetails();
    const mountResponsiveImages = mountDocumentContent(content, payload);
    record.readingPages = mountDocsViewerReadingPages(content, context.replaceReadingPage);
    const releaseMargins = mountMarginalia(content);
    if (releaseMargins) record.lifetime.unsubscribers.push(releaseMargins);
    groupDocumentImages(content, payload.catalogue?.references || []);
    record.readingPages?.setPage(readingPage);
    projectReadingNavigation(true);
    if (!target.collection) {
      content.querySelectorAll("[data-docs-book-toc]").forEach(function (toc) {
        record.bookSequence = registerBookTocLinks(toc);
      });
    }
    projectCollectionNavigation(record, collectionSequence);
    if (typeof context.mountRelatedLinks === "function") {
      context.mountRelatedLinks({
        content: content,
        payload: payload,
        documentTarget: target,
        isCurrentDocument: function () { return mountGeneration === documentMountGeneration; }
      });
    }
    mountTableDetails(doc, payload, mountGeneration);
    var mediaMount = mountMediaDetails(doc, payload, mountGeneration);
    if (waitForLayout && !await revealCatalogueLayout(record, mediaMount, mountGeneration)) return;
    mountImageDetails(doc, payload, mountGeneration);
    record.lifetime.unsubscribers.push(...mountResponsiveImages());
    mountDocumentExtras(doc, payload, mountGeneration, options);
    document.title = (payload.title || target.doc_id) + " | dotlineform";
    setStatus("", false);
    context.renderManagementUi();
    context.projectIndexLocation();

    if (options.preservePosition) {
      scrollPositions.forEach(function (position) {
        position.node.scrollTop = position.top;
        position.node.scrollLeft = position.left;
      });
      window.scrollTo(scrollX, scrollY);
    } else if (record.readingPages) {
      scrollToHash(hash);
    } else {
      window.requestAnimationFrame(function () { scrollToHash(hash); });
    }
  }

  function handleMissingDoc() {
    renderDocumentStatus({ error: "Document not found." });
    context.renderManagementUi();
  }

  function renderDocLoadingState(target, paneOrigin) {
    hideActiveDocument();
    activeRecord = null;
    clearDisplayedDocument();
    if (content === outerContent) outerContent.replaceChildren();
    content = document.createElement("div");
    content.className = "docsViewer__documentMount";
    if (transientContent) transientContent.remove();
    transientContent = content;
    outerContent.appendChild(content);
    showDocPane(target, paneOrigin);
    clearCollectionReportState("navigation-start", nextDocumentMountGeneration());
  }

  function handlePayloadError(error) {
    renderDocumentStatus({ error: error.message || "Failed to load document." });
  }

  function mountDocumentContent(node, payload) {
    return mountDocsContentHtml(node, payload.content_html, {
      mediaRoot: workspaceConfigState.activeConfig?.mediaRoot,
      viewerBaseUrl: workspaceConfigState.activeConfig?.viewerBaseUrl
    });
  }

  context.collectionProvider.subscribeBookToc?.(function (payload) {
    var key = documentTargetKey(documentTarget({ doc_id: payload.doc_id }));
    var record = retained.get(key);
    if (!record) return;
    var body = document.createElement("div");
    mountDocumentContent(body, payload);
    var contents = body.querySelectorAll("[data-docs-book-toc]");
    record.root.querySelectorAll("[data-docs-book-toc]").forEach(function (current, index) {
      var toc = contents[index];
      if (toc) {
        current.replaceWith(toc);
        record.bookSequence = registerBookTocLinks(toc);
      }
    });
    projectCollectionNavigation(record, record.invokingSequence);
    record.payload = payload;
    selectedDocument.payloadCache.set(key, payload);
    if (record === activeRecord) selectedDocument.displayedPayload = payload;
  });

  function projectDocumentShell(projection) {
    if (typeof context.projectDocumentShell === "function") {
      context.projectDocumentShell(projection || {});
      return;
    }
    if (toolbar && Object.prototype.hasOwnProperty.call(projection || {}, "toolbarHidden")) {
      toolbar.hidden = Boolean(projection.toolbarHidden);
    }
    if (content && Object.prototype.hasOwnProperty.call(projection || {}, "contentHidden")) {
      outerContent.hidden = Boolean(projection.contentHidden);
    }
  }

  if (context.collectionProvider.subscribeDocumentChanges) context.collectionProvider.subscribeDocumentChanges(function (change) {
    var key = documentTargetKey(change.target);
    var record = retained.get(key);
    if (change.deleted) { if (record) releaseRecord(record); return; }
    if (!record) return;
    record.committedRecord = change.record;
    record.doc = Object.assign({}, change.record, record.target);
    record.actionContext = Object.assign({}, record.actionContext, { documentRecord: record.doc });
    if (activeRecord === record) {
      selectedDocument.displayedRecord = record.doc;
      context.publishCollectionReportState(record.actionContext);
      context.renderManagementUi();
    }
  });
  return {
    activeMount: function () { return content; },
    actionContext: actionContext,
    capture: capture,
    hasRetained: function (target) { return retained.has(documentTargetKey(target)); },
    restore: restore,
    restoreRetained: restoreRetained,
    retainDocuments: retainDocuments,
    projectActiveCollectionNavigation: function ({ collectionSequence, paneOrigin }) {
      if (!activeRecord?.root || activeRecord.status) return;
      projectCollectionNavigation(activeRecord, collectionSequence);
      // Two rows can open the same document without changing its URL.
      if (paneOrigin || activeRecord.paneOrigin) {
        activeRecord.paneOrigin = paneOrigin;
        context.projectDocumentSidePane?.(activeRecord.target, paneOrigin);
      }
    },
    refreshActiveCollectionNavigation: function () {
      if (activeRecord?.invokingSequence) projectCollectionNavigation(activeRecord, activeRecord.invokingSequence);
    },
    scrollToHash: scrollToHash,
    projectReadingNavigation: projectReadingNavigation,
    setReadingPage: function (page) { activeRecord?.readingPages?.setPage(page); },
    readingPageForUrl: function () { return activeRecord?.readingPages?.position() ?? undefined; },
    handleMissingDoc: handleMissingDoc,
    showUnavailableDocument: function (title, hasPreviousEntry) { renderDocumentStatus({ title, hasPreviousEntry }); },
    handlePayloadError: handlePayloadError,
    hideDocPane: hideDocPane,
    renderDocLoadingState: renderDocLoadingState,
    renderPayload: renderPayload,
    showDocPane: showDocPane
  };
}
