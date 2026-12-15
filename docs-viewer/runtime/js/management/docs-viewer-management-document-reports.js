import {
  createDocsViewerReportService
} from "../reports/docs-viewer-report-service.js";
import {
  mountDocsViewerReport
} from "../reports/docs-viewer-reports.js";
import {
  normalizeManagedDocumentTarget
} from "./docs-viewer-management-document-target.js";
import { DOCS_VIEWER_ACTION_IDS } from "./docs-viewer-action-definitions.js";
import { openCollectionExportWorkflow } from "./docs-viewer-collection-export-workflow.js";

function cleanString(value) {
  return String(value || "").trim();
}

function reportServiceOptions(baseUrl) {
  return {
    baseUrl: baseUrl
  };
}

function payloadHasReport(payload) {
  return Boolean(payload && payload.report && cleanString(payload.report.id));
}

function reportCollection(payload) {
  var report = payload && payload.report;
  if (cleanString(report && report.id) !== "docs_collection") return "";
  return cleanString(report && report.collection).toLowerCase();
}

function managementClientOptions(settings) {
  var managementService = settings.managementService || null;
  return {
    baseUrl: cleanString(managementService && managementService.baseUrl)
  };
}

function managementModalRoot(settings) {
  var content = settings && settings.content;
  return content && typeof content.closest === "function"
    ? content.closest(".docsViewer")
    : null;
}

function configuredCollection(settings,  collection) {
  return settings.workspaceConfigState.activeConfig.collectionsById.get(collection);
}

function loadDocsViewerCollectionContribution(settings, collectionConfig, options) {
  var contributionOptions = options || {};
  var clientOptions = managementClientOptions(settings);
  if (!collectionConfig) {
    return Promise.reject(new Error("Docs collection is not configured."));
  }
  var collection = collectionConfig.collection;
  var isBook = collectionConfig.collectionType === "curated-book";
  return Promise.all([
    import("./docs-viewer-management-collection-default-contribution.js"),
    import("./docs-viewer-management-collection-composition.js")
  ]).then(async function (modules) {
    var bookTools;
    var bookManifest = isBook && settings.managementContext && clientOptions.baseUrl
      ? await settings.collectionProvider.readBookManifest(collectionConfig) : null;
    if (contributionOptions.bookList && settings.managementContext && clientOptions.baseUrl
      && (collection === "library" || isBook)) {
      var bookModule = await import("./docs-viewer-book-tools.js");
      bookTools = await bookModule.createBookReportTools({
        collectionConfig: collectionConfig,
        bookManifest: bookManifest,
        books: settings.workspaceConfigState.activeConfig.collections.filter(item => item.collectionType === "curated-book"),
        clientOptions: clientOptions, root: managementModalRoot(settings),
        expandControl: contributionOptions.bookExpandControl,
        openDocument: settings.managementDocumentActions.openDocument,
        openSourceFromLink: settings.managementDocumentActions.openSourceFromLink,
        readBookManifest: settings.collectionProvider.readBookManifest,
        startBusyOperation: settings.managementDocumentActions.startBusyOperation,
        commitDocumentChange: settings.collectionProvider.commitDocumentChange,
        commitBookToc: settings.collectionProvider.commitBookToc,
        setStatus: settings.setStatus
      });
      if (isBook) contributionOptions.onBookSelectionReady?.(bookTools.rowSelection.restore);
    }
    var defaultContribution = modules[0].createDocsViewerManagementCollectionDefaultContribution({
      bookTools: bookTools,
      bookConfig: isBook ? collectionConfig : null,
      bookManifest: bookManifest,
      readBookManifest: settings.collectionProvider.readBookManifest,
      clientOptions: clientOptions,
      managementContext: Boolean(settings.managementContext),
      catalogueSearchHostId: settings.managementContext && collection === "catalogue" ? collectionConfig.reportHostDocId : "",
      paginationToggle: collectionConfig.collectionType === "book-collection",
      resolveAction: settings.managementDocumentActions.resolveAction,
      selectedProjectFolder: contributionOptions.selectedProjectFolder,
      startBusyOperation: settings.managementDocumentActions.startBusyOperation,
      commitDocumentChange: settings.collectionProvider.commitDocumentChange,
      commitBookToc: settings.collectionProvider.commitBookToc,
      onRegenerateCatalogue: settings.managementContext
        && collection === "catalogue" && cleanString(clientOptions.baseUrl)
        ? settings.managementDocumentActions?.regenerateCatalogue
        : null,
      onPreparePackage: contributionOptions.onPreparePackage,
      onNewDoc: settings.managementContext && clientOptions.baseUrl
        ? function (target, context) {
            return settings.managementDocumentActions.newDoc(target, {
              ...context, bookHeadingId: bookTools?.newDocumentHeading?.(),
              projectFolder: contributionOptions.selectedProjectFolder?.()
            });
          }
        : null,
      onImportDoc: settings.managementContext && clientOptions.baseUrl
        ? settings.managementDocumentActions.importDoc : null,
      onImport: settings.managementContext && clientOptions.baseUrl
        ? settings.managementDocumentActions.importDocs : null,
      onDeleteSelection: isBook && bookTools
        ? async function (target, context) {
            var module = await import("./docs-viewer-management-collection-delete-workflow.js");
            return module.openBookSelectionDeleteWorkflow({
              target: target, root: managementModalRoot(settings), restoreFocus: context.restoreFocus,
              clientOptions: clientOptions, startBusyOperation: settings.managementDocumentActions.startBusyOperation,
              displayedDocumentTarget: settings.managementDocumentActions.displayedDocumentTarget,
              confirmDocumentNavigation: settings.managementDocumentActions.confirmDocumentNavigation,
              commitDisplayedDelete: settings.managementDocumentActions.commitDisplayedDelete,
              commitDocumentChange: settings.collectionProvider.commitDocumentChange,
              commitBookToc: settings.collectionProvider.commitBookToc, setStatus: settings.setStatus
            });
          }
        : null,
      onExport: settings.managementContext && clientOptions.baseUrl
        ? function (target, context) {
            return openCollectionExportWorkflow({
              target: target, root: managementModalRoot(settings), restoreFocus: context.restoreFocus,
              clientOptions: clientOptions,
              startBusyOperation: settings.managementDocumentActions.startBusyOperation,
              setStatus: settings.setStatus
            });
          }
        : null,
      root: managementModalRoot(settings),
      setStatus: settings.setStatus
    });
    return modules[1].createDocsViewerManagementCollectionContribution({
      defaultContribution: defaultContribution
    });
  });
}

/** Collection actions and checkbox selection also serve the folder-based Project Notes index. */
export function loadManagedCollectionControls(settings, collectionConfig, options) {
  return loadDocsViewerCollectionContribution(settings, collectionConfig, {
    ...options,
    onPreparePackage: settings.managementContext && managementClientOptions(settings).baseUrl
      ? (request, actionContext) => openCollectionPreparePackage(settings, request, actionContext)
      : null
  });
}

export async function loadManagedCollectionReportContribution(settings, collectionConfig, options = {}) {
  const [contribution, list] = await Promise.all([
    loadManagedCollectionControls(settings, collectionConfig, { ...options, bookList: true }),
    import("./docs-viewer-management-collection-list.js")
  ]);
  contribution.createListManagement = list.createDocsViewerManagementCollectionList;
  return contribution;
}

function openCollectionPreparePackage(settings, request, context) {
  var actionContext = context || {};
  var resolution = settings.managementDocumentActions.resolveAction(DOCS_VIEWER_ACTION_IDS.PREPARE_DOCUMENT_PACKAGE, request);
  if (resolution.disabled) return Promise.reject(new Error(resolution.disabledReason));
  return import("../packages/document-package-prepare-workflow.js").then(function (module) {
    return module.openDocumentPackagePrepareWorkflow({
      root: managementModalRoot(settings),
      collection: cleanString(request && request.collection).toLowerCase(),
      docIds: Array.isArray(request && request.doc_ids)
        ? request.doc_ids.slice()
        : [],
      restoreFocus: actionContext.restoreFocus,
      callbacks: {
        setMessage: settings.setStatus
      }
    });
  });
}

/** Collection documents use the shared reader mount and exact action target. */
function mountCollectionDocumentActions(settings) {
  var target = normalizeManagedDocumentTarget(settings.documentTarget);
  return loadDocsViewerCollectionContribution(settings, configuredCollection(settings, target.collection)).then(async function (contribution) {
    var metadata = settings.collectionProvider.readMetadata
      ? await settings.collectionProvider.readMetadata(target) : null;
    var record = metadata && metadata.record ? metadata.record : settings.doc;
    var host = settings.content.ownerDocument.createElement("div");
    host.className = "docsViewer__collectionActions";
    var toolbarActionHost = settings.managementContext ? host.cloneNode() : null;
    function project() {
      var actionContext = Object.assign({}, settings.documentActionContext, {
        documentRecord: record, actionHost: host, toolbarActionHost: toolbarActionHost
      });
      host.replaceChildren();
      toolbarActionHost?.replaceChildren();
      if (contribution.renderDetailToolbar) contribution.renderDetailToolbar({
        actionContext: actionContext, collection: { collection: target.collection }, target: target,
        document: record, data: {}, host: host, toolbarActionHost: toolbarActionHost,
        commitDeletedDocument: settings.commitDeletedDocument,
        refreshAndOpenDocument: settings.openDocument, refreshCollection: actionContext.refreshCollection
      });
      settings.onDocumentActionState(actionContext);
    }
    project();
    settings.collectionProvider.subscribeDocumentChanges(function (change) {
      if (!change.deleted && change.target.collection === target.collection && change.target.doc_id === target.doc_id && settings.content.isConnected) {
        record = change.record;
        project();
      }
    });
    return true;
  });
}

export function showProjectNotesHost(host, folder = "") {
  host.dataset.projectNotesHost = folder;
  host.textContent = "Select a folder to read its Project Note.";
  if (folder) {
    const heading = host.ownerDocument.createElement("h2");
    heading.textContent = folder;
    const message = host.ownerDocument.createElement("p");
    message.textContent = "no Project Note for this folder";
    host.replaceChildren(heading, message);
  }
}

export function mountDocsViewerManageDocumentExtras(context) {
  var settings = context || {};
  var payload = settings.payload || {};
  var routeContext = settings.routeContext || {};
  if (settings.documentTarget && settings.documentTarget.collection) {
    return mountCollectionDocumentActions(settings).then(function () {
      if (!payloadHasReport(payload)) return true;
      return mountDocsViewerReport(Object.assign({}, settings, { workspaceConfig: settings.workspaceConfigState.activeConfig, reportRegistryUrl: settings.routeContext.reportRegistryUrl }));
    });
  }
  if (!payloadHasReport(payload)) return Promise.resolve(false);

  var managementService = settings.managementService || null;
  var reportManagementBaseUrl = cleanString(managementService && managementService.baseUrl);
  var collection = reportCollection(payload);
  if (!collection) {
    return mountDocsViewerReport({
      appContext: settings.appContext,
      workspaceConfig: settings.workspaceConfigState.activeConfig,
      checkGeneratedDataReadCapability: settings.checkGeneratedDataReadCapability,
      content: settings.content,
      registerRetainedView: settings.registerRetainedView,
      doc: settings.doc,
      mediaRoot: settings.mediaRoot,
      viewerBaseUrl: settings.viewerBaseUrl,
      documentMountGeneration: settings.documentMountGeneration,
      managementContext: Boolean(settings.managementContext),
      managementService: managementService,
      payload: payload,
      collectionProvider: settings.collectionProvider,
      openDocument: settings.openDocument,
      mountRelatedLinks: settings.mountRelatedLinks,
      reportPresentationAdapter: settings.reportPresentationAdapter,
      openMediaPresentation: settings.openMediaPresentation,
      openMediaTarget: settings.openMediaTarget,
      loadMediaTarget: settings.loadMediaTarget,
      onCollectionDocumentState: settings.onCollectionDocumentState,
      routeContext: routeContext,
      publicPreviewBase: cleanString(routeContext.publicPreviewBase),
      selectedUrl: settings.workspaceConfigState.activeConfig.selectedUrl,
      studioBaseUrl: cleanString(routeContext.studioBaseUrl),
      reportRegistryUrl: cleanString(routeContext.reportRegistryUrl),
      reportService: reportManagementBaseUrl
        ? createDocsViewerReportService(reportServiceOptions(reportManagementBaseUrl))
        : null,
      requestContentDetail: settings.requestContentDetail,
      setStatus: settings.setStatus,
      viewerUrlForDocument: settings.viewerUrlForDocument
    });
  }

  var collectionConfig = configuredCollection(settings, collection);
  if (collection === "project-notes" && settings.doc.doc_id === collectionConfig.reportHostDocId) {
    // The collection pane owns the list. Keep the host as the real navigation
    // target when there is no note, including when returning from Source.
    const host = settings.content.querySelector("[data-docs-viewer-report-host]");
    host.setAttribute("role", "status");
    showProjectNotesHost(host);
    settings.onCollectionDocumentState({
      state: "list", parentTarget: settings.documentTarget, collectionTarget: { collection },
      collectionLabel: collectionConfig.title, documentTarget: settings.documentTarget,
      documentRecord: settings.doc, refreshDocument: settings.openDocument
    });
    return true;
  }
  var contribution = loadManagedCollectionReportContribution(settings, collectionConfig);
  return mountDocsViewerReport({
    appContext: settings.appContext,
    workspaceConfig: settings.workspaceConfigState.activeConfig,
    checkGeneratedDataReadCapability: settings.checkGeneratedDataReadCapability,
    content: settings.content,
    registerRetainedView: settings.registerRetainedView,
    doc: settings.doc,
    mediaRoot: settings.mediaRoot,
    viewerBaseUrl: settings.viewerBaseUrl,
    documentMountGeneration: settings.documentMountGeneration,
    managementContext: Boolean(settings.managementContext),
    managementService: managementService,
    payload: payload,
    mountRelatedLinks: settings.mountRelatedLinks,
    reportPresentationAdapter: settings.reportPresentationAdapter,
    openMediaPresentation: settings.openMediaPresentation,
    openMediaTarget: settings.openMediaTarget,
    loadMediaTarget: settings.loadMediaTarget,
    setDocumentLayout: settings.setDocumentLayout,
    onCollectionDocumentState: settings.onCollectionDocumentState,
    publicPreviewBase: cleanString(routeContext.publicPreviewBase),
    selectedUrl: settings.workspaceConfigState.activeConfig.selectedUrl,
    studioBaseUrl: cleanString(routeContext.studioBaseUrl),
    reportRegistryUrl: cleanString(routeContext.reportRegistryUrl),
    reportService: reportManagementBaseUrl
      ? createDocsViewerReportService(reportServiceOptions(reportManagementBaseUrl))
      : null,
    requestContentDetail: settings.requestContentDetail,
    setStatus: settings.setStatus,
    collectionReportContributionPromise: contribution,
    collectionConfig: collectionConfig,
    catalogueSearchRoute: settings.catalogueSearchRoute,
    collectionProvider: settings.collectionProvider,
    openDocument: settings.openDocument,
    routeContext: routeContext,
    viewerUrlForDocument: settings.viewerUrlForDocument
  });
}
