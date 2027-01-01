import {
  normalizeSearchText
} from "./docs-viewer-search.js";
import {
  initDocsViewerConfigController
} from "./docs-viewer-config-controller.js";
import {
  initDocsViewerDocumentController
} from "./docs-viewer-document-controller.js";
import {
  createDocsViewerSearchRouteCommands,
  initDocsViewerSearchController
} from "./docs-viewer-search-controller.js";
import {
  initDocsViewerRouteWorkflow
} from "./docs-viewer-route-workflow.js";
import { documentTargetKey } from "./docs-viewer-document-target.js";
import {
  escapeHtml
} from "./docs-viewer-render.js";
import {
  initDocsViewerSidebarRenderer
} from "./docs-viewer-sidebar.js";
import {
  updateDocsViewerRouteContext
} from "./docs-viewer-app-context.js";
import {
  createDocsViewerDocumentViewCoordinator
} from "./docs-viewer-document-view-coordinator.js";
import {
  createDocsViewerManagementRuntimeAdapter
} from "./docs-viewer-runtime-lazy-controller.js";
import {
  DOCS_VIEWER_RUNTIME_DEFAULTS,
  createDocsViewerAppComposition,
  startDocsViewerStartupPhases
} from "./docs-viewer-app-composition.js";
import {
  docsViewerRouteFeatureEnabled
} from "./docs-viewer-route-features.js";
import {
  createDocsViewerStatusController
} from "./docs-viewer-status-controller.js";
import {
  createDocsViewerSharedControlRenderers
} from "./docs-viewer-app-control-renderers.js";
import {
  createDocsViewerControlSurfaceHost
} from "./docs-viewer-control-surface-host.js";
import {
  initDocsViewerFocusMode
} from "./docs-viewer-focus-mode.js";

export function startDocsViewerRuntime(options) {
  var settings = options || {};
  var contentDetailBackControlId = String(settings.contentDetailBackControlId || "").trim();
  var root = settings.root;
  var document = settings.document;
  var window = settings.window;
  var assetVersion = settings.assetVersion || "";
  var routeContext = settings.routeContext;
  var appShellReady = settings.appShellReady || Promise.resolve(null);
  var appShellRefs = settings.appShellRefs || {};
  if (!root || !document || !window || !routeContext) return null;

  initDocsViewerFocusMode(root, document);

  var indexPanelRefs = appShellRefs.indexPanel;
  var nav = indexPanelRefs.nav;
  var controlSurfaceRefs = appShellRefs.controlSurfaces || {};
  var mainViewRefs = appShellRefs.mainView;
  var infoPanelRefs = appShellRefs.infoPanel;
  var mainViewToolbar = mainViewRefs.toolbar;
  var content = mainViewRefs.content;
  var indexDisclosure = settings.appShellResult?.indexPanel.disclosure;
  var compactViewport = indexDisclosure ? window.matchMedia("(width <= 820px), (width <= 960px) and (height < 35rem)") : null;
  var toolbarHeaderMount = mainViewToolbar?.parentElement;
  var searchInput = null;
  var resultsStatus = indexPanelRefs.resultsStatus;
  var results = indexPanelRefs.results;
  var more = indexPanelRefs.more;

  var appContext = routeContext.appContext || {};
  var routeAccess = appContext.routeAccess || {};
  var featurePolicy = appContext.featurePolicy || {};
  var managementEnabled = docsViewerRouteFeatureEnabled(featurePolicy, "management");
  var recentEnabled = docsViewerRouteFeatureEnabled(featurePolicy, "recent");
  var searchEnabled = docsViewerRouteFeatureEnabled(featurePolicy, "search");
  var sourceEditingEnabled = docsViewerRouteFeatureEnabled(featurePolicy, "source-editing");
  var docsViewerConfigUrl = routeContext.docsViewerConfigUrl;
  var routeViewerBaseUrl = routeContext.routeViewerBaseUrl;
  var viewerBaseUrl = routeContext.viewerBaseUrl;

  var preserveQueryParams = routeContext.preserveQueryParams || [];
  var defaultRouteDocId = routeContext.defaultRouteDocId;
  var viewerPathname = routeContext.viewerPathname;
  var runtimeDefaults = DOCS_VIEWER_RUNTIME_DEFAULTS;
  var SEARCH_BATCH_SIZE = runtimeDefaults.searchBatchSize;
  var SEARCH_DEBOUNCE_MS = runtimeDefaults.searchDebounceMs;
  var MANAGEMENT_CAPABILITY_RETRY_ATTEMPTS = runtimeDefaults.managementCapabilityRetryAttempts;
  var MANAGEMENT_CAPABILITY_RETRY_DELAY_MS = runtimeDefaults.managementCapabilityRetryDelayMs;
  var latestIndexProjection = null;
  var composition = createDocsViewerAppComposition({
    root: root,
    window: window,
    routeContext: routeContext,
    appShellRefs: appShellRefs,
    assetVersion: assetVersion,
    createCollectionProvider: settings.createCollectionProvider,
    createSourceAdapter: settings.createSourceAdapter,
    viewRegistry: settings.viewRegistry,
    onIndexProjection: function (projection) {
      latestIndexProjection = projection || null;
      var controller = managementRuntime ? managementRuntime.controller() : null;
      if (controller && typeof controller.handleIndexViewChange === "function") {
        controller.handleIndexViewChange(latestIndexProjection && latestIndexProjection.activeViewId);
      }
      renderIndexListControls();
      renderIndexViewControls();
    },
    onTreeVisible: function () {
      if (sidebarRenderer) sidebarRenderer.trackLocation();
    }
  });
  var viewRegistry = composition.viewRegistry;
  var serviceContext = composition.serviceContext;
  var managementService = serviceContext.management;
  var sourceService = serviceContext.source;
  var managementUiEnabled = Boolean(managementEnabled && routeAccess.managementUi && managementService);
  var managementBaseUrl = managementService ? managementService.baseUrl : "";
  var panelLayout = composition.panelLayout;
  var managementRuntime = null;
  var searchController = null;
  var savedResultsModalOpen = false;
  var documentController = null;
  var routeWorkflow = null;
  var documentIndex = null;
  var documentViewCoordinator = null;
  var activeSourceEditorContextAdapter = null;
  var latestCollectionReportState = {
    state: "inactive",
    reason: "startup",
    parentTarget: null,
    collectionTarget: null,
    collectionLabel: "",
    documentTarget: null,
    documentRecord: null,
    refreshDocument: null,
    refreshCollection: null
  };
  var appViewerControlHost;
  var indexListControlHost = null;
  var appManagementControlHost = null;
  var indexViewControlStates = new Map();
  var indexViewControlHost = null;
  var mainViewControlOwners = new Map();
  var mainViewControlStates = new Map();
  var mainViewControlHost = null;

  function publishCollectionReportState(value) {
    latestCollectionReportState = value && typeof value === "object"
      ? Object.assign({}, value)
      : {
          state: "inactive",
          reason: "invalid-report-state",
          parentTarget: null,
          collectionTarget: null,
          collectionLabel: "",
          documentTarget: null,
          documentRecord: null,
          refreshDocument: null,
          refreshCollection: null
        };
    var controller = managementRuntime ? managementRuntime.controller() : null;
    if (controller && typeof controller.publishCollectionReportState === "function") {
      controller.publishCollectionReportState(latestCollectionReportState);
    }
    renderMainViewControls();
    if (searchController) searchController.syncSelection();
  }

  function documentActionContext() { return documentController ? documentController.actionContext() : {}; }

  function revealIndex() {
    if (!indexDisclosure || indexDisclosure.isExpanded()) return false;
    indexDisclosure.setExpanded(true);
    return compactViewport.matches;
  }

  function collapseIndexAfterOpeningDocument(hash) {
    if (!compactViewport?.matches || !indexDisclosure.isExpanded()) return;
    var focusWasInIndex = indexPanelRefs.sidebar.contains(document.activeElement);
    indexDisclosure.setExpanded(false);
    if (hash) documentController.scrollToHash(hash);
    if (focusWasInIndex) {
      var heading = content.querySelector("h1") || mainViewRefs.main;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function placeCollectionToolbar() {
    if (!compactViewport || !mainViewRefs.collectionIndex) return;
    var mount = compactViewport.matches && !mainViewRefs.collectionIndex.hidden ? mainViewRefs.main : toolbarHeaderMount;
    if (mainViewToolbar.parentElement !== mount) mount.prepend(mainViewToolbar);
  }

  compactViewport?.addEventListener("change", placeCollectionToolbar);

  function openSourceFromLink(target, options) {
    if (!sourceEditingEnabled || !sourceService || !managementUiEnabled) return false;
    return managementRuntime?.controller()?.openSourceFromLink(target, options) || false;
  }

  var appSession = composition.appSession;
  var state = appSession.state;
  appViewerControlHost = createDocsViewerControlSurfaceHost({
    mount: controlSurfaceRefs.appViewer,
    registry: viewRegistry,
    renderers: Object.assign(
      {},
      createDocsViewerSharedControlRenderers(),
      settings.controlRendererContributions || {}
    ),
    surfaceId: "app-viewer"
  });
  indexListControlHost = createDocsViewerControlSurfaceHost({
    mount: controlSurfaceRefs.indexLists,
    registry: viewRegistry,
    renderers: Object.assign({}, createDocsViewerSharedControlRenderers(), settings.controlRendererContributions || {}),
    surfaceId: "index-lists",
    onDispatch: function (detail) {
      if (!searchController) return;
      if (detail.controlId === "recent" && detail.eventType === "click") searchController.handleRecentControl();
      if (detail.controlId === "portfolio-search" && detail.eventType === "click") searchController.togglePortfolio();
      if (detail.controlId === "saved-results" && detail.eventType === "click") openSavedResults(detail.target);
      if (detail.controlId === "search" && detail.eventType === "input") {
        searchController.handleSearchInput(detail.event.target.value);
      }
    }
  });
  appManagementControlHost = createDocsViewerControlSurfaceHost({
    mount: controlSurfaceRefs.appManagement,
    registry: viewRegistry,
    renderers: settings.controlRendererContributions || {},
    surfaceId: "app-management",
    onDispatch: function (detail) {
      var controller = managementRuntime ? managementRuntime.controller() : null;
      if (controller && typeof controller.handleAppManagementControl === "function") {
        controller.handleAppManagementControl(detail);
      }
    }
  });
  indexViewControlHost = createDocsViewerControlSurfaceHost({
    mount: controlSurfaceRefs.indexView,
    registry: viewRegistry,
    renderers: Object.assign(
      {},
      createDocsViewerSharedControlRenderers(),
      settings.controlRendererContributions || {}
    ),
    surfaceId: "index-view",
    onDispatch: function (detail) {
      var controller = managementRuntime ? managementRuntime.controller() : null;
      if (controller && typeof controller.handleIndexViewControl === "function") {
        controller.handleIndexViewControl(detail);
      }
    }
  });
  mainViewControlHost = createDocsViewerControlSurfaceHost({
    mount: controlSurfaceRefs.mainView,
    registry: viewRegistry,
    renderers: Object.assign(
      {},
      createDocsViewerSharedControlRenderers(),
      settings.controlRendererContributions || {}
    ),
    surfaceId: "main-view",
    onDispatch: function (detail) {
      var owner = mainViewControlOwners.get(detail.controlId);
      if (typeof owner === "function") {
        owner(detail);
        return;
      }
      var controller = managementRuntime ? managementRuntime.controller() : null;
      if (controller && typeof controller.handleMainViewControl === "function") {
        controller.handleMainViewControl(detail);
      }
    }
  });
  if (contentDetailBackControlId) {
    mainViewControlOwners.set(contentDetailBackControlId, function () {
      if (!documentViewCoordinator) return;
      routeWorkflowCommands.returnToDocument().catch(function (error) { statusController.setStatus(error.message, true); });
    });
  }
  function openCollectionIndex(options) {
    routeWorkflowCommands.openCollectionIndex(options).catch(function (error) { statusController.setStatus(error.message, true); });
  }
  mainViewControlOwners.set("return-to-collection", function (detail) {
    if (detail.eventType === "click" && !detail.target.hidden && !detail.target.disabled) {
      openCollectionIndex({ returnToMatchingCaller: true });
    }
  });
  if (mainViewRefs.collectionIndex) {
    mainViewRefs.collectionIndex.addEventListener("click", function () {
      if (mainViewRefs.collectionIndex.hidden || mainViewRefs.collectionIndex.disabled) return;
      if (latestCollectionReportState.indexAction) latestCollectionReportState.indexAction();
      else openCollectionIndex();
    });
  }
  appViewerControlHost.render();
  renderIndexListControls();
  renderAppManagementControls();
  renderIndexViewControls();
  renderMainViewControls();
  searchInput = controlSurfaceElement("indexLists", "search", "#docsViewerSearchInput");
  documentIndex = composition.documentIndex;
  var generatedDataRuntime = composition.generatedDataRuntime;
  var collectionProvider = composition.collectionProvider;
  var checkGeneratedDataReadCapability = generatedDataRuntime.checkGeneratedDataReadCapability;
  var statusController = createDocsViewerStatusController({
    root: root,
    state: appSession.domains.busyStatus,
    status: appShellRefs.status
  });
  var sidebarRenderer = initDocsViewerSidebarRenderer({
    documentIndex: appSession.domains.documentIndex,
    toolbar: mainViewToolbar,
    nav: nav,
    workspaceConfig: appSession.domains.workspaceConfig,
    selectedDocument: appSession.domains.selectedDocument,
    statusForIndexDoc: documentIndex.statusForIndexDoc,
    viewerUrl: viewerUrl
  });
  documentViewCoordinator = createDocsViewerDocumentViewCoordinator({
    appContext: function () { return appContext; },
    buildTrail: buildTrail,
    collectionProvider: collectionProvider,
    documentIndex: appSession.domains.documentIndex,
    infoPanelRefs: infoPanelRefs,
    managedDocumentContext: documentActionContext,
    mediaDetailAdapter: settings.mediaDetailAdapter,
    mount: function () { return documentController ? documentController.activeMount() : content; },
    panelLayout: panelLayout,
    panelView: appSession.domains.panelView,
    projectMainView: panelLayout.projectMainView,
    projectMainViewControlState: function (controlId, controlState) {
      projectMainViewControlStates("content-detail", { [controlId]: controlState });
    },
    projectControlStates: function () {
      renderManagementUi();
      renderMainViewControls();
    },
    projectControlState: function (controlId, controlState) {
      projectMainViewControlStates("info-panel", { [controlId]: controlState });
    },
    root: root,
    workspaceConfig: appSession.domains.workspaceConfig,
    selectedDocument: appSession.domains.selectedDocument,
    sourceEditorServices: function () {
      return sourceEditingEnabled && sourceService ? sourceEditorServices() : null;
    },
    showWarning: statusController.setStatus,
    viewRegistry: viewRegistry,
    viewerUrl: viewerUrl
  });
  var managementDocumentActions = {
    openDocument: function (target, options) { return routeWorkflowCommands.loadDoc(target, options); },
    displayedDocumentTarget: function () { return appSession.domains.selectedDocument.documentTarget; },
    confirmDocumentNavigation: documentViewCoordinator.confirmDocumentNavigation,
    commitDisplayedDelete: async function (target) {
      await documentViewCoordinator.prepareDocumentNavigation();
      await routeWorkflowCommands.commitDeletedDocument(target);
    },
    openSourceFromLink: openSourceFromLink,
    newDoc: function (target, options) { return managementRuntime.controller().newDoc(target, options); },
    importDoc: function (target, options) { return managementRuntime.controller().importDoc(target, options); },
    importDocs: function (target, options) { return managementRuntime.controller().importDocs(target, options); },
    startBusyOperation: function () { return managementRuntime.controller().startBusyOperation(); },
    resolveAction: function (actionId, target) {
      var controller = managementRuntime ? managementRuntime.controller() : null;
      return controller ? controller.resolveAction(actionId, target)
        : { hidden: false, disabled: true, enabled: false, disabledReason: "Docs management is unavailable." };
    },
    regenerateCatalogue: function (collection, options) {
      return loadManagementController().then(function (controller) {
        if (!controller || typeof controller.regenerateCatalogue !== "function") {
          throw new Error("Catalogue regeneration is unavailable.");
        }
        return controller.regenerateCatalogue(collection, options);
      });
    }
  };
  async function openPanelMedia(mediaTarget, button, panel) {
    // The pane remains interactive while the selected note is loading.
    // Bind Media View to the completed document, never its loading element.
    var opening = routeWorkflow.pendingDocumentOpen();
    if (opening && !await opening) return false;
    return settings.mediaDetailAdapter.openPanelTarget({
      mediaTarget: mediaTarget, invocationControl: button,
      isCurrentDocument: function () { return panel.isConnected; }
    }, panel, documentController.activeMount);
  }
  var projectDocumentSidePane = settings.createDocumentSidePane?.({
    main: mainViewRefs.main,
    studioBaseUrl: routeContext.studioBaseUrl,
    root: root,
    window: window,
    isActive: function () { return routeWorkflow?.managementUiEnabled(); },
    workspaceConfigState: appSession.domains.workspaceConfig,
    managementService: managementService,
    managementDocumentActions: managementDocumentActions,
    openPanelGallery: function (id, button, panel) {
      return openPanelMedia({ kind: "catalogue-gallery", id: id }, button, panel);
    },
    collectionProvider: collectionProvider,
    viewerUrlForDocument: viewerUrlForDocument,
    setStatus: statusController.setStatus
  });
  documentController = initDocsViewerDocumentController({
    appContext: appContext,
    hasIndexDocument: function (docId) { return appSession.domains.documentIndex.docsById.has(docId); },
    checkGeneratedDataReadCapability: checkGeneratedDataReadCapability,
    content: content,
    readingNavigation: mainViewRefs.readingNavigation,
    collectionProvider: collectionProvider,
    imageDetailAdapter: settings.imageDetailAdapter,
    mediaDetailAdapter: settings.mediaDetailAdapter,
    managementService: managementService,
    managementDocumentActions: managementDocumentActions,
    projectDocumentSidePane: projectDocumentSidePane,
    mountDocumentExtras: settings.mountDocumentExtras,
    replaceCatalogueSearch: function (query) { routeWorkflowCommands.replaceCatalogueSearch(query); },
    openDocument: async function (target, response) {
      var projectionErrors = response && response.record
        ? collectionProvider.commitDocumentChange({ target: target, record: response.record }) : [];
      var loaded;
      if (response && response.record && appSession.domains.selectedDocument.documentTarget
        && documentTargetKey(target) === documentTargetKey(appSession.domains.selectedDocument.documentTarget)) {
        await routeWorkflowCommands.refreshDocument(target);
        loaded = target;
      } else loaded = await routeWorkflowCommands.loadDoc(target);
      if (projectionErrors.length) throw new Error("Document updated, but a retained list could not be updated: " + projectionErrors.map(function (error) { return error.message; }).join("; "));
      return loaded;
    },
    commitDeletedDocument: function (target) { return routeWorkflowCommands.commitDeletedDocument(target); },
    mountRelatedLinks: documentViewCoordinator.mountRelatedLinks,
    reportPresentationAdapter: settings.reportPresentationAdapter,
    projectDocumentLayout: function (layout) {
      if (layout) root.dataset.documentLayout = layout;
      else delete root.dataset.documentLayout;
    },
    projectDocumentShell: panelLayout.projectMainView,
    projectIndexLocation: function () {
      sidebarRenderer.trackLocation();
      renderIndexListControls();
    },
    renderManagementUi: renderManagementUi,
    renderMeta: renderMeta,
    publishCollectionReportState: publishCollectionReportState,
    requestContentDetail: function (targetContext) {
      if (!routeWorkflow) return false;
      routeWorkflowCommands.openPresentation(targetContext).catch(function (error) { statusController.setStatus(error.message, true); });
      return true;
    },
    routeContext: function () { return routeContext; },
    routeSession: appSession.domains.routeSession,
    workspaceConfig: appSession.domains.workspaceConfig,
    selectedDocument: appSession.domains.selectedDocument,
    statusCommands: {
      setStatus: statusController.setStatus
    },
    tableDetailAdapter: settings.tableDetailAdapter,
    toolbar: mainViewToolbar,
    replaceReadingPage: function () { routeWorkflowCommands.replaceReadingPage(); },
    viewerUrlForDocument: viewerUrlForDocument
  });
  routeWorkflow = initDocsViewerRouteWorkflow({
    activeMount: documentController.activeMount,
    captureDocument: documentController.capture,
    restoreDocument: documentController.restore,
    restoreRetainedDocument: documentController.restoreRetained,
    retainedDocumentAvailable: documentController.hasRetained,
    retainDocuments: documentController.retainDocuments,
    projectActiveCollectionNavigation: documentController.projectActiveCollectionNavigation,
    scrollToHash: documentController.scrollToHash,
    setReadingPage: documentController.setReadingPage,
    readingPageForUrl: documentController.readingPageForUrl,
    prepareDocumentNavigation: documentViewCoordinator.prepareDocumentNavigation,
    returnToDocument: documentViewCoordinator.returnToDocument,
    openPresentation: documentViewCoordinator.openPresentation,
    openSourceFromLink: managementUiEnabled && sourceEditingEnabled && sourceService ? openSourceFromLink : null,
    onNavigationChange: renderMainViewControls,
    collectionConfig: function (collectionId) {
      var config = appSession.domains.workspaceConfig.activeConfig;
      return config && config.collectionsById.get(collectionId);
    },
    syncIndexRoute: function (query, scope, target) {
      if (searchController) searchController.applyRoute(query, scope, target);
    },
    selectIndexTarget: function (target) { searchController?.selectIndexTarget(target); },
    indexDisclosure: indexDisclosure,
    onIndexDocumentOpened: collapseIndexAfterOpeningDocument,
    confirmDocumentNavigation: documentViewCoordinator.confirmDocumentNavigation,
    activeViewState: documentViewCoordinator.activeViewState,
    managedDocumentContext: function () { return latestCollectionReportState; },
    refreshRenderedPayload: function (doc, payload) {
      return documentController.renderPayload(doc, payload, "", { preservePosition: true });
    },
    managementUiEnabled: function () { return managementUiEnabled; },
    updateDocumentIndex: documentIndex.updateDocumentIndex,
    cancelSearchDebounce: cancelSearchDebounce,
    clearManagementMessageForDocChange: clearManagementMessageForDocChange,
    content: content,
    defaultDocId: documentIndex.defaultDocId,
    defaultRouteDocId: function () { return defaultRouteDocId; },
    handleManagementRootClick: function (event) {
      var controller = managementRuntime ? managementRuntime.controller() : null;
      return Boolean(controller && controller.handleRootClick(event));
    },
    handleMissingDoc: handleMissingDoc,
    handlePayloadError: handlePayloadError,
    showUnavailableDocument: documentController.showUnavailableDocument,
    hideContextMenu: hideContextMenu,
    hideDocPane: hideDocPane,
    collectionProvider: collectionProvider,
    preserveQueryParams: function () { return preserveQueryParams; },
    renderDocLoadingState: documentController.renderDocLoadingState,
    renderManagementUi: renderManagementUi,
    renderPayload: renderPayload,
    renderSidebar: renderSidebar,
    toggleSidebarBranch: sidebarRenderer.toggleBranch,
    root: root,
    routeSession: appSession.domains.routeSession,
    documentIndex: appSession.domains.documentIndex,
    selectedDocument: appSession.domains.selectedDocument,
    searchRecent: appSession.domains.searchRecent,
    statusCommands: {
      setStatus: statusController.setStatus,
      startBusy: statusController.startBusy
    },
    viewerBaseUrl: function () { return viewerBaseUrl; },
    viewerPathname: function () { return viewerPathname; },
    window: window
  });
  var routeWorkflowCommands = routeWorkflow.commands;
  var searchRouteCommands = createDocsViewerSearchRouteCommands({
    routeCommands: routeWorkflowCommands
  });
  searchController = searchEnabled || recentEnabled ? initDocsViewerSearchController({
    searchInput: searchInput,
    setSearchInput: function (query) {
      if (searchInput) searchInput.value = query;
    },
    collectionProvider: collectionProvider,
    hideContextMenu: hideContextMenu,
    openMedia: function (target, button) { return openPanelMedia(target, button, results); },
    renderControls: renderIndexListControls,
    hasActiveQuery: hasActiveQuery,
    currentDocumentTarget: currentDocumentTarget,
    workspaceConfig: appSession.domains.workspaceConfig,
    more: more,
    setIndexView: panelLayout.setActiveIndexView,
    revealIndex: revealIndex,
    refreshActiveCollectionNavigation: documentController.refreshActiveCollectionNavigation,
    resultsView: indexPanelRefs.resultsView,
    resultsStatus: resultsStatus,
    results: results,
    routeCommands: searchRouteCommands,
    searchBatchSize: SEARCH_BATCH_SIZE,
    searchDebounceMs: SEARCH_DEBOUNCE_MS,
    searchEnabled: searchEnabled,
    searchRecent: appSession.domains.searchRecent,
    recentEnabled: recentEnabled,
    activeIndexViewId: function () { return panelLayout.projectViewState().index.activeViewId; },
    startBusy: statusController.startBusy
  }) : null;
  if (collectionProvider.subscribeDocumentChanges) collectionProvider.subscribeDocumentChanges(function (change) {
    if (change.target.collection) return;
    var index = appSession.domains.documentIndex;
    if (change.deleted) index.docs = index.docs.filter(function (doc) { return doc.doc_id !== change.target.doc_id; });
    else {
      var existing = index.docs.find(function (doc) { return doc.doc_id === change.target.doc_id; });
      if (existing) index.docs = index.docs.map(function (doc) { return doc === existing ? Object.assign({}, doc, change.record) : doc; });
      else index.docs.push(change.record);
    }
    documentIndex.updateDocumentIndex();
    renderSidebar();
  });
  var configController = initDocsViewerConfigController({
    activeIndexViewId: function () { return panelLayout.projectViewState().index.activeViewId; },
    configService: composition.configService,
    featurePolicy: featurePolicy,
    documentIndex: appSession.domains.documentIndex,
    managementController: function () {
      return managementRuntime ? managementRuntime.controller() : null;
    },
    renderRecentMode: renderRecentMode,
    renderSidebar: renderSidebar,
    root: root,
    routeCommands: {
      applyRouteGlobals: applyRouteGlobals
    },
    routeViewerBaseUrl: routeViewerBaseUrl,
    routeSession: appSession.domains.routeSession,
    workspaceConfig: appSession.domains.workspaceConfig,
    viewerBaseUrl: function () { return viewerBaseUrl; },
  });

  managementRuntime = managementEnabled ? createDocsViewerManagementRuntimeAdapter({
    managementUi: managementUiEnabled,
    appShellReady: appShellReady,
    constants: {
      MANAGEMENT_CAPABILITY_RETRY_ATTEMPTS: MANAGEMENT_CAPABILITY_RETRY_ATTEMPTS,
      MANAGEMENT_CAPABILITY_RETRY_DELAY_MS: MANAGEMENT_CAPABILITY_RETRY_DELAY_MS,
      SEARCH_BATCH_SIZE: SEARCH_BATCH_SIZE
    },
    context: {
      activeIndexViewId: function () {
        return latestIndexProjection && latestIndexProjection.activeViewId
          ? latestIndexProjection.activeViewId
          : panelLayout.projectViewState().index.activeViewId;
      },
      cancelSearchDebounce: cancelSearchDebounce,
      cssEscape: cssEscape,
      currentViewerConfig: function () { return appSession.domains.workspaceConfig.viewerConfig || {}; },
      defaultDocId: documentIndex.defaultDocId,
      defaultRouteDocId: function () { return defaultRouteDocId; },
      docsViewerConfigUrl: docsViewerConfigUrl,
      escapeHtml: escapeHtml,
      isManagementContext: function () { return routeWorkflow.managementUiEnabled(); },
      serviceClient: {
        docsViewerConfigUrl: docsViewerConfigUrl,
        managementBaseUrl: managementBaseUrl
      },
      managementState: {
        domains: {
          documentIndex: appSession.domains.documentIndex,
          management: appSession.domains.management,
          routeSession: appSession.domains.routeSession,
          workspaceConfig: appSession.domains.workspaceConfig,
          searchRecent: appSession.domains.searchRecent,
          selectedDocument: appSession.domains.selectedDocument
        }
      },
      managementShellRefs: appShellRefs.managementShell || {},
      mainViewControlHandlerContributions: settings.mainViewControlHandlerContributions || {},
      documentActionContext: documentActionContext,
      activeDocumentMount: documentController.activeMount,
      readCatalogueThumbnailSettings: collectionProvider.readCatalogueThumbnailSettings,
      sourceEditorServices: sourceEditorServices,
      commitDocumentChange: collectionProvider.commitDocumentChange,
      commitBookToc: collectionProvider.commitBookToc,
      commitDocumentStar: collectionProvider.commitDocumentStar,
      commitDeletedDocument: function (target) { return routeWorkflowCommands.commitDeletedDocument(target); },
      viewRegistry: viewRegistry,
      activeViewState: documentViewCoordinator.activeViewState,
      projectAppManagementControlStates: renderAppManagementControls,
      projectIndexViewControlState: projectIndexViewControlState,
      projectMainViewControlStates: function (states) {
        projectMainViewControlStates("management", states);
      },
      nav: nav,
      renderRecentMode: renderRecentMode,
      refreshRecent: refreshRecent,
      refreshSearch: function () { return searchController ? searchController.refreshSearch() : Promise.resolve(); },
      renderSearchMode: renderSearchMode,
      renderSidebar: renderSidebar,
      root: root,
      routeReload: {
        reloadViewerConfiguration: function () { return configController.reloadViewerConfiguration(); },
        routeCommands: routeWorkflowCommands
      },
      searchInput: searchInput,
      resetIndexLists: function () { if (searchController) searchController.resetForReload(); },
      setStatus: statusController.setStatus,
      requestMainView: documentViewCoordinator.requestMainView,
      requestDocumentMode: documentViewCoordinator.requestDocumentMode,
      markdownDocLink: markdownDocLink,
    },
    logger: window.console || console,
    onLoaded: function () {
      var controller = managementRuntime ? managementRuntime.controller() : null;
      if (controller && typeof controller.publishCollectionReportState === "function") {
        controller.publishCollectionReportState(latestCollectionReportState);
      }
      renderSidebar();
    }
  }) : null;

  function loadManagementController() {
    return managementRuntime ? managementRuntime.load() : Promise.resolve(null);
  }

  function applyRouteGlobals(values) {
    routeContext = updateDocsViewerRouteContext(routeContext, values, { window: window });
    appSession.domains.routeSession.updateRouteContext(routeContext);

    defaultRouteDocId = routeContext.defaultRouteDocId;
    viewerBaseUrl = routeContext.viewerBaseUrl;
    preserveQueryParams = routeContext.preserveQueryParams || preserveQueryParams;
    viewerPathname = routeContext.viewerPathname;
  }

  function loadWorkspaceConfiguration() {
    return configController.loadWorkspaceConfiguration();
  }

  function hasActiveQuery(query) {
    if (!searchEnabled) return false;
    var searchRecent = appSession.domains.searchRecent;
    return Boolean(normalizeSearchText(typeof query === "string" ? query : searchRecent.searchQuery));
  }

  function controlSurfaceElement(surfaceKey, controlId, selector) {
    var mount = controlSurfaceRefs[surfaceKey] || null;
    if (!mount) return null;
    var controlRoot = Array.from(mount.children).find(function (child) {
      return child.dataset && child.dataset.docsViewerControl === controlId;
    }) || null;
    return controlRoot && selector ? controlRoot.querySelector(selector) : controlRoot;
  }

  function renderIndexListControls() {
    if (!indexListControlHost) return [];
    var scope = searchController?.controls();
    return indexListControlHost.render({
      controlStateById: {
        "recent": {
          pressed: latestIndexProjection && latestIndexProjection.activeViewId === "recent-results"
        },
        "portfolio-search": scope?.scopeButton || { hidden: true },
        "saved-results": { hidden: !managementUiEnabled || !settings.openSavedResults },
        "search": { label: scope?.label || "Search" }
      }
    });
  }

  async function openSavedResults(button) {
    if (savedResultsModalOpen || !managementUiEnabled || !settings.openSavedResults) return;
    savedResultsModalOpen = true;
    try {
      var result = await settings.openSavedResults({
        root: root,
        baseUrl: managementBaseUrl,
        restoreFocus: button,
        documents: searchController.currentSearchDocuments(),
        loadedName: searchController.loadedSavedResultsName()
      });
      if (result.action === "load") searchController.showSavedResults(result.list);
      if (result.action === "saved") statusController.setStatus("Saved results: " + result.name + ".");
      if (result.action === "deleted") {
        if (searchController.loadedSavedResultsName() === result.name) searchController.closeSavedResults();
        statusController.setStatus("Deleted saved results: " + result.name + ".");
      }
    } catch (error) {
      statusController.setStatus(error.message || "Could not open saved results.", true);
    } finally {
      savedResultsModalOpen = false;
    }
  }

  function renderAppManagementControls(controlStateById) {
    if (!appManagementControlHost) return [];
    // Mount the controls hidden until Manage supplies the complete toolbar state.
    if (!controlStateById) {
      controlStateById = {};
      viewRegistry.listControls({ surfaceId: "app-management" }).forEach(function (control) {
        controlStateById[control.id] = { hidden: true };
      });
    }
    return appManagementControlHost.render({ controlStateById: controlStateById });
  }

  function projectIndexViewControlState(controlId, controlState) {
    var id = String(controlId || "").trim();
    if (!id) return;
    indexViewControlStates.set(id, controlState || {});
    renderIndexViewControls();
  }

  function renderIndexViewControls() {
    if (!indexViewControlHost) return [];
    var activeViewId = latestIndexProjection && latestIndexProjection.activeViewId
      ? latestIndexProjection.activeViewId
      : panelLayout.projectViewState().index.activeViewId;
    var controlStateById = {};
    viewRegistry.listControls({ surfaceId: "index-view" }).forEach(function (control) {
      controlStateById[control.id] = indexViewControlStates.has(control.id)
        ? indexViewControlStates.get(control.id)
        : { hidden: true };
    });
    return indexViewControlHost.render({
      activeViewId: activeViewId,
      controlStateById: controlStateById
    });
  }

  // Apply one owner's complete set of changes before rendering the toolbar once.
  function projectMainViewControlStates(ownerId, states) {
    for (const [id, state] of Object.entries(states)) {
      const statesByOwner = mainViewControlStates.get(id) || new Map();
      statesByOwner.set(ownerId, state);
      mainViewControlStates.set(id, statesByOwner);
    }
    renderMainViewControls();
  }

  function mergedMainViewControlState(controlId) {
    var statesByOwner = mainViewControlStates.get(controlId);
    if (!statesByOwner || !statesByOwner.size) return { hidden: true };
    var merged = {};
    statesByOwner.forEach(function (state) {
      var current = state || {};
      ["hidden", "disabled", "busy"].forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(current, key)) {
          merged[key] = Boolean(merged[key]) || Boolean(current[key]);
        }
      });
      ["pressed", "expanded", "label", "href", "count"].forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(current, key)) merged[key] = current[key];
      });
    });
    return merged;
  }

  function renderMainViewControls() {
    if (!mainViewControlHost) return [];
    var activeState = documentViewCoordinator ? documentViewCoordinator.activeViewState() : {
      activeViewId: "rendered-document",
      activeModeId: "rendered-document"
    };
    var controlStateById = {};
    viewRegistry.listControls({ surfaceId: "main-view" }).forEach(function (control) {
      controlStateById[control.id] = mergedMainViewControlState(control.id);
    });
    var rendered = activeState.activeViewId === "rendered-document"
      && activeState.activeModeId === "rendered-document";
    var collectionIndexTarget = routeWorkflow?.commands.collectionIndexTarget();
    var documentCollection = appSession.domains.selectedDocument.documentTarget?.collection;
    var bookChapter = appSession.domains.workspaceConfig.activeConfig?.collectionsById.get(documentCollection)?.collectionType === "curated-book";
    var managementBusy = root.dataset.managementBusy === "true";
    if (controlStateById["return-to-collection"]) {
      var sourceBack = controlStateById["return-to-doc"];
      controlStateById["return-to-collection"] = {
        hidden: !collectionIndexTarget || Boolean(sourceBack?.hidden),
        disabled: managementBusy || Boolean(sourceBack?.disabled),
        busy: Boolean(sourceBack?.busy),
        ...(bookChapter ? { label: "Table of contents" } : {})
      };
    }
    var report = latestCollectionReportState;
    if (mainViewRefs.collectionIndex) {
      mainViewRefs.collectionIndex.hidden = !rendered || !(report.indexAction || collectionIndexTarget);
      mainViewRefs.collectionIndex.disabled = managementBusy;
      var indexLabel = bookChapter ? "Table of contents" : "index";
      mainViewRefs.collectionIndex.title = indexLabel;
      mainViewRefs.collectionIndex.setAttribute("aria-label", indexLabel);
      placeCollectionToolbar();
    }
    documentController?.projectReadingNavigation(rendered);
    var mount = mainViewRefs.collectionActions;
    if (mount) {
      var host = appContext.kind === "manage" && report.state === "detail" && rendered
        ? report.toolbarActionHost || null : report.actionHost || null;
      if (mount.firstChild !== host) mount.replaceChildren(...(host ? [host] : []));
      mount.hidden = !rendered;
    }
    return mainViewControlHost.render({
      activeViewId: activeState.activeViewId,
      activeModeId: activeState.activeModeId,
      controlStateById: controlStateById
    });
  }

  function renderIndexPanelState() {
    panelLayout.renderIndexPanelState();
  }

  function loadViewerSettings() {
    return configController.loadViewerSettings();
  }

  function sourceEditorServices() {
    return {
      commitDocumentChange: collectionProvider.commitDocumentChange,
      refreshDocument: function (target) { return routeWorkflowCommands.refreshDocument(target, { sourceSaved: true }); },
      localFolderLinksCapability: function () {
        var capabilities = appSession.domains.management.managementCapabilities;
        return capabilities ? capabilities.local_folder_links || null : null;
      },
      clearActiveSourceEditorContextAdapter: function (adapter) {
        if (adapter && activeSourceEditorContextAdapter !== adapter) return;
        activeSourceEditorContextAdapter = null;
      },
      getActiveSourceEditorContextAdapter: function () {
        return activeSourceEditorContextAdapter;
      },
      projectMainViewControlStates: function (states) {
        projectMainViewControlStates("source-editor", states);
      },
      publicPreviewBase: routeContext.publicPreviewBase || "",
      studioBaseUrl: routeContext.studioBaseUrl || "",
      setActiveSourceEditorContextAdapter: function (adapter) {
        activeSourceEditorContextAdapter = adapter || null;
        if (documentViewCoordinator) documentViewCoordinator.closeInfoIfOpen();
      },
      setStatus: statusController.setStatus,
      startBusy: statusController.startBusy
    };
  }

  function viewerUrl(docId, hash, query, options) {
    return routeWorkflowCommands.viewerUrl(docId, hash, query, options);
  }

  function viewerUrlForDocument(docId, options) {
    return routeWorkflowCommands.viewerUrlForDocument(docId, options);
  }

  function escapeMarkdownLinkText(value) {
    return String(value || "")
      .replace(/\\/g, "\\\\")
      .replace(/\[/g, "\\[")
      .replace(/\]/g, "\\]");
  }

  function markdownDocLink(target, title) {
    var label = escapeMarkdownLinkText(String(title || "").trim() || target.doc_id);
    var url = viewerUrlForDocument(target.doc_id, { collection: target.collection });
    return "[" + label + "](" + url + ")";
  }

  function buildTrail(docId) {
    return sidebarRenderer.buildTrail(docId);
  }

  function renderSidebar() {
    sidebarRenderer.renderSidebar();
  }

  function currentDocumentTarget() { return appSession.domains.selectedDocument.documentTarget; }

  function renderMeta() {
    sidebarRenderer.renderMeta();
  }

  function hideContextMenu() {
    var controller = managementRuntime ? managementRuntime.controller() : null;
    if (controller) {
      controller.hideContextMenu();
    }
  }

  function renderManagementUi() {
    var controller = managementRuntime ? managementRuntime.controller() : null;
    if (controller) {
      controller.render();
    }
  }

  function clearManagementMessageForDocChange(target) {
    if (!state.managementMessage || !target || documentTargetKey(target) === documentTargetKey(currentDocumentTarget())) return;
    state.managementMessage = "";
    state.managementMessageIsError = false;
  }

  function initializeManagement() {
    if (!managementUiEnabled) return;
    state.managementContext = routeWorkflow.managementUiEnabled();
    if (!state.managementContext) return;
    loadManagementController().then(function (controller) {
      if (controller) controller.initialize();
    });
  }

  function hideDocPane() {
    documentViewCoordinator.showRenderedDocument(documentController.hideDocPane, {
      reason: "document-navigation"
    });
  }

  function renderPayload(doc, payload, hash, options) { return documentController.renderPayload(doc, payload, hash, options); }

  function cancelSearchDebounce() {
    var searchRecent = appSession.domains.searchRecent;
    if (searchRecent.searchDebounceId == null) return;
    window.clearTimeout(searchRecent.searchDebounceId);
    searchRecent.searchDebounceId = null;
  }

  function handleMissingDoc() { return documentController.handleMissingDoc(); }

  function handlePayloadError(error) { return documentController.handlePayloadError(error); }

  function bindLinkInterception() {
    routeWorkflow.bindRouteLinks();

    documentViewCoordinator.bind();

    document.addEventListener("keydown", function (event) {
      var controller = managementRuntime ? managementRuntime.controller() : null;
      if (controller && controller.handleDocumentKeydown(event)) {
        return;
      }
      if (event.key === "Escape") {
        documentViewCoordinator.closeInfoIfOpen();
      }
    });

    if (searchController) searchController.bind();
  }

  function renderRecentMode() {
    if (searchController) searchController.renderRecentMode();
  }

  function refreshRecent() {
    return searchController ? searchController.refreshRecent() : Promise.resolve();
  }

  function renderSearchMode() {
    if (searchController) searchController.renderSearchMode();
  }

  routeWorkflow.bindPopstate();

  window.addEventListener("scroll", hideContextMenu, { passive: true });
  window.addEventListener("resize", hideContextMenu);
  window.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      hideContextMenu();
    }
  });

  var initialLoadPromise = startDocsViewerStartupPhases({
    composition: composition,
    bindEvents: bindLinkInterception,
    startBusy: statusController.startBusy,
    loadWorkspaceConfiguration: loadWorkspaceConfiguration,
    renderIndexPanelState: renderIndexPanelState,
    loadViewerSettings: loadViewerSettings,
    initializeManagement: initializeManagement,
    loadIndex: routeWorkflowCommands.loadIndex,
    setStatus: statusController.setStatus,
    hideDocPane: hideDocPane,
    content: content,
    results: results,
    more: more
  });

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === "function") {
      return window.CSS.escape(String(value || ""));
    }
    return String(value || "").replace(/["\\]/g, "\\$&");
  }

  return {
    root: root,
    routeContext: function () { return routeContext; },
    appShellRefs: appShellRefs,
    initialLoadPromise: initialLoadPromise
  };
}
