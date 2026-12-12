import { createDocsViewerImportDocWorkflow } from "./docs-viewer-import-doc-workflow.js";
import { listenForImageChanges } from "./docs-viewer-management-client.js";
import { openImageCatalogue } from "./docs-viewer-image-catalogue.js";
import { createDocsViewerEditMenuController } from "./docs-viewer-management-edit-menu.js";
import { createDocsViewerManagementContextActions } from "./docs-viewer-management-context-actions.js";
import { projectDocsViewerManagementActionMenuItem } from "./docs-viewer-management-actions-renderer.js";
import {
  createDocsViewerManagementCapabilityController,
  publishSupported
} from "./docs-viewer-management-capabilities.js";
import {
  createDocsViewerManagementEventRouter
} from "./docs-viewer-management-event-router.js";
import {
  createDocsViewerManagementInteractionController
} from "./docs-viewer-management-interactions.js";
import {
  createDocsViewerManagementImportController
} from "./docs-viewer-management-import-controller.js";
import {
  createDocsViewerManagementIndexController
} from "./docs-viewer-management-index-controller.js";
import {
  createDocsViewerManagementModalComposition
} from "./docs-viewer-management-modal-composition.js";
import {
  createDocsViewerManagementActionController,
  requestCommittedDocumentSource
} from "./docs-viewer-management-actions.js";
import {
  managedDocumentTargetsEqual,
  normalizeManagedDocumentTarget
} from "./docs-viewer-management-document-target.js";
import {
  projectDocsViewerReportControlState
} from "./docs-viewer-management-report-controls.js";
import {
  DOCS_VIEWER_ACTION_IDS,
  DOCS_VIEWER_ACTION_TARGETS,
  createDocsViewerActionContext,
  getDocsViewerActionDefinition,
  resolveDocsViewerAction
} from "./docs-viewer-action-definitions.js";
import { SOURCE_BOLD_CONTROL_ID } from "./source-editor/source-editor-bold.js";
import { SOURCE_TITLE_CONTROL_ID } from "./source-editor/directive-actions.js";

const SOURCE_ACTION_CONTROL_IDS = ["source-directives", SOURCE_BOLD_CONTROL_ID, "source-add-date", SOURCE_TITLE_CONTROL_ID];

export function createDocsViewerManagementActionContext(options = {}) {
  var selectedDocument = options.selectedDocument || {};
  var documentIndex = options.documentIndex || {};
  var documentTarget = Object.prototype.hasOwnProperty.call(options, "documentTarget")
    ? options.documentTarget : selectedDocument.documentTarget || { doc_id: selectedDocument.selectedDocId };
  var invocationDocId = Object.prototype.hasOwnProperty.call(options, "documentTarget")
    ? String(documentTarget && documentTarget.doc_id || "").trim() : "";
  var subtreeDocIds = [];
  if (
    options.includeSubtree && documentTarget && !documentTarget.collection
    && invocationDocId && documentIndex.docsById.has(invocationDocId)
  ) {
    var pending = [invocationDocId];
    var seen = new Set();
    while (pending.length) {
      var docId = pending.pop();
      if (seen.has(docId)) continue;
      seen.add(docId);
      subtreeDocIds.push(docId);
      var children = documentIndex.childrenByParent.get(docId) || [];
      for (var i = children.length - 1; i >= 0; i -= 1) pending.push(children[i].doc_id);
    }
  }
  var collection = options.collectionFor?.(documentTarget);
  var contextOptions = {
    documentTarget: documentTarget,
    subtreeDocIds: subtreeDocIds,
    collectionId: collection?.collection,
    collectionType: collection?.collectionType
  };
  return createDocsViewerActionContext(contextOptions);
}

export function createDocsViewerManagementActionResolver(options = {}) {
  var selectedDocument = options.selectedDocument || {};

  return function resolveAction(actionId, target) {
    var definition = getDocsViewerActionDefinition(actionId);
    var contextOptions = {
      documentIndex: options.documentIndex,
      includeSubtree: definition && definition.target === DOCS_VIEWER_ACTION_TARGETS.DOCUMENT_SUBTREE,
      selectedDocument: selectedDocument,
      collectionFor: options.collectionFor
    };
    if (arguments.length > 1) {
      contextOptions.documentTarget = typeof target === "string" ? { doc_id: target } : target;
    }
    return resolveDocsViewerAction(
      actionId,
      createDocsViewerManagementActionContext(contextOptions)
    );
  };
}

export function initDocsViewerManagement(context) {
  var root = context.root;
  var nav = context.nav;
  var managementState = context.managementState || {};
  var domains = managementState.domains || {};
  var documentIndex = domains.documentIndex || {};
  var management = domains.management || {};
  var routeSession = domains.routeSession || {};
  var searchRecent = domains.searchRecent || {};
  var selectedDocument = domains.selectedDocument || {};
  var serviceClient = context.serviceClient || {};
  var routeReload = context.routeReload || {};
  context = Object.assign({}, context, {
    docsViewerConfigUrl: serviceClient.docsViewerConfigUrl || context.docsViewerConfigUrl,
    managementBaseUrl: serviceClient.managementBaseUrl || context.managementBaseUrl,
    routeCommands: routeReload.routeCommands || context.routeCommands
  });
  var shellRefs = context.managementShellRefs || {};
  function shellRef(name, id) {
    return shellRefs[name] || document.getElementById(id);
  }
  var manageRow = document.getElementById("docsViewerManageRow");
  var manageActions = manageRow ? manageRow.querySelector(".docsViewer__manageActions") : null;
  var manageActionsButton = document.getElementById("docsViewerManageActionsButton");
  var manageActionsMenu = document.getElementById("docsViewerManageActionsMenu");
  var manageImageCatalogueButton = document.getElementById("docsViewerManageImageCatalogueButton");
  var manageRefreshDiscoveryButton = document.getElementById("docsViewerManageRefreshDiscoveryButton");
  var managePublishButton = document.getElementById("docsViewerManagePublishButton");
  var manageNewButton = document.getElementById("docsViewerManageNewButton");
  var importRoot = shellRef("importRoot", "docsHtmlImportRoot");
  var importBootStatus = shellRef("importBootStatus", "docsHtmlImportBootStatus");
  var capabilityController = null;
  var eventRouter = null;
  var importController = null;
  var importDocWorkflow = null;
  var interactionController = null;
  var modalController = null;
  var actionController = null;
  var resolveAction = null;
  var projectedReportControls = null;
  var contextActions = null;
  var editMenuController = null;
  var indexController = createDocsViewerManagementIndexController({
    management: management,
    callbacks: {
      sourceEditingActive: function () {
        return selectedDocument.displayMode === "markdown-source";
      },
      handlePositionDoc: function (docId, restoreFocus) {
        if (actionController) return actionController.handlePositionDoc(docId, restoreFocus);
      },
      handleSortChildren: function (docId, restoreFocus) {
        if (actionController) return actionController.handleSortChildren(docId, restoreFocus);
      },
      activeIndexViewId: function () {
        return typeof context.activeIndexViewId === "function"
          ? context.activeIndexViewId()
          : "index-tree";
      },
      handleDeleteDoc: function (docId, restoreFocus) {
        if (actionController) return actionController.handleDeleteDoc(docId, restoreFocus);
      },
      managementClientOptions: managementClientOptions,
      indexDocument: function (docId) {
        return documentIndex.docsById.get(docId) || null;
      },
      indexChildren: function (docId) {
        return documentIndex.childrenByParent.get(docId) || [];
      },
      renderManagementUi: renderManagementUi,
      resolveAction: function (actionId, docId) {
        return resolveAction ? resolveAction(actionId, docId) : null;
      },
      setManagementBusy: setManagementBusy,
      setManagementMessage: setManagementMessage,
    }
  });
  resolveAction = createDocsViewerManagementActionResolver({
    documentIndex: documentIndex,
    selectedDocument: selectedDocument,
    collectionFor: target => {
      const config = domains.workspaceConfig.activeConfig;
      return target?.collection ? config?.collectionsById.get(target.collection)
        : config?.collectionsByReportHostId.get(target?.doc_id);
    }
  });

  function openCollectionImport(destination, options = {}) {
    if (management.managementBusy || !management.managementAvailable || resolveAction(DOCS_VIEWER_ACTION_IDS.IMPORT, destination).disabled) return;
    return importController.open({
      destination: destination,
      destinationLabel: domains.workspaceConfig.activeConfig.collectionsById.get(destination.collection).title,
      restoreFocus: options.restoreFocus
    });
  }

  function openCollectionImportDoc(destination, options = {}) {
    if (management.managementBusy || !management.managementAvailable || resolveAction(DOCS_VIEWER_ACTION_IDS.IMPORT_DOC, destination).disabled) return;
    hideContextMenu();
    eventRouter.hideManageActionsMenu();
    importDocWorkflow.open({
      destination: destination,
      restoreFocus: options.restoreFocus
    });
  }

  function openCollectionNewDoc(destination, options = {}) {
    if (management.managementBusy || !management.managementAvailable || resolveAction(DOCS_VIEWER_ACTION_IDS.NEW_COLLECTION_DOC, destination).disabled) return;
    return actionController.handleCreateCollectionDocument(destination, {
      bookHeadingId: options.bookHeadingId,
      refreshAndSelect: options.refreshDocument,
      restoreFocus: options.restoreFocus
    });
  }

  async function refreshChangedImageDocument(updates) {
    const target = selectedDocument.documentTarget;
    if (!target || !updates?.some(use => use.doc_id === target.doc_id && use.collection === (target.collection || "workspace"))) return;
    if (selectedDocument.displayMode === "markdown-source") {
      setManagementMessage("The saved document’s images changed. Review the open Source references before saving.", true);
      return;
    }
    try {
      await context.routeCommands.refreshDocument(target);
    } catch (error) {
      setManagementMessage("Image updated. Document display failed: " + error.message, true);
    }
  }
  listenForImageChanges(change => refreshChangedImageDocument(change.updated_documents));

  function showImageCatalogue(stem) {
    return openImageCatalogue({
      root, stem, client: managementClientOptions(), restoreFocus: manageActionsButton,
      docsBasePath: management.managementCapabilities.local_folder_links.docs_base_path,
      documentIndex, collections: domains.workspaceConfig.activeConfig.collectionsById,
      refreshUpdated: refreshChangedImageDocument,
      setMessage: setManagementMessage
    });
  }

  function managementClientOptions() {
    return {
      baseUrl: serviceClient.managementBaseUrl || context.managementBaseUrl,
      fetch: function (url, options) {
        return window.fetch(url, options);
      }
    };
  }

  function sourceTargetForDoc(doc) {
    if (!doc || !doc.doc_id) return null;
    return normalizeManagedDocumentTarget({
      doc_id: doc.doc_id
    });
  }

  function publishCollectionReportState() {
    renderManagementUi();
  }

  function activeSourceTarget() {
    var services = typeof context.sourceEditorServices === "function"
      ? context.sourceEditorServices()
      : context.sourceEditorServices;
    var adapter = services && typeof services.getActiveSourceEditorContextAdapter === "function"
      ? services.getActiveSourceEditorContextAdapter()
      : null;
    return adapter && typeof adapter.getDocumentTarget === "function"
      ? adapter.getDocumentTarget()
      : null;
  }

  function openCreatedDocumentSource(target) {
    return requestCommittedDocumentSource(target, function (modeId, options) {
      return context.requestDocumentMode(modeId, options);
    });
  }

  async function openDocumentEditor(target, options) {
    try {
      var sourceTarget = normalizeManagedDocumentTarget(target);
      if (resolveAction(DOCS_VIEWER_ACTION_IDS.EDIT_DOCUMENT, sourceTarget).disabled) return;
      hideContextMenu();
      var services = typeof context.sourceEditorServices === "function" ? context.sourceEditorServices() : context.sourceEditorServices;
      var activeTarget = activeSourceTarget();
      if (activeTarget && managedDocumentTargetsEqual(activeTarget, sourceTarget)) {
        services.getActiveSourceEditorContextAdapter().focus();
        return;
      }
      if (!selectedDocument.documentTarget || !managedDocumentTargetsEqual(selectedDocument.documentTarget, sourceTarget) || !selectedDocument.displayedPayload) {
        var payload = await context.routeCommands.loadDoc(sourceTarget, options);
        if (!payload) return;
        if (payload.doc_id !== sourceTarget.doc_id) throw new Error("The document opened did not match the metadata target.");
      }
      await requestCommittedDocumentSource(sourceTarget, context.requestDocumentMode);
    } catch (error) {
      setManagementMessage(error.message || "Document source could not be opened.", true);
      renderManagementUi();
    }
  }

  function openSourceFromLink(target, options) {
    if (!management.managementAvailable || management.managementBusy
      || !resolveAction(DOCS_VIEWER_ACTION_IDS.EDIT_DOCUMENT, target).enabled) return false;
    openDocumentEditor(target, options);
    return true;
  }

  function hideContextMenu(options) {
    if (interactionController) interactionController.hideContextMenu(options);
  }

  function setManagementBusy(busy) {
    management.managementBusy = Boolean(busy);
    if (root) {
      root.dataset.managementBusy = management.managementBusy ? "true" : "false";
    }
  }

  function syncManagementStatus(noteText, isError) {
    var text = String(noteText || "");
    var hasManagementStatus = Boolean(text);
    if (hasManagementStatus || management.managementStatusOwnsViewerStatus) {
      context.setStatus(text, Boolean(isError));
    }
    management.managementStatusOwnsViewerStatus = hasManagementStatus;
  }

  function projectDocumentActionButtons(hidden, disabled) {
    var actionsHidden = Boolean(hidden);
    var actionsDisabled = Boolean(disabled);
    var documentMode = root && root.dataset ? String(root.dataset.documentDisplayMode || "") : "";
    var markdownMode = documentMode === "markdown-source";
    var actionContext = context.documentActionContext();
    projectedReportControls = projectDocsViewerReportControlState({
      disabled: actionsDisabled,
      documentMode: documentMode,
      hidden: actionsHidden,
      actionContext: actionContext
    });
    if (typeof context.projectMainViewControlState === "function") {
      context.projectMainViewControlState("edit", projectedReportControls.editDocument.state);
      var sourceAction = resolveAction(DOCS_VIEWER_ACTION_IDS.EDIT_DOCUMENT, actionContext.documentTarget);
      context.projectMainViewControlState("collection-open-source", {
        hidden: actionsHidden || !actionContext.documentTarget?.collection || sourceAction.hidden,
        disabled: actionsDisabled || sourceAction.disabled
      });
      context.projectMainViewControlState("return-to-doc", projectedReportControls.returnToDoc.state);
      context.projectMainViewControlState("save-markdown-source", {
        hidden: actionsHidden,
        disabled: actionsDisabled
      });
      SOURCE_ACTION_CONTROL_IDS.forEach(function (controlId) {
        context.projectMainViewControlState(controlId, {
          hidden: actionsHidden || !markdownMode,
          disabled: actionsDisabled
        });
      });
    }
    if (editMenuController) editMenuController.render();
    if (contextActions) contextActions.render();
  }

  function projectAppControl(controlId, controlState) {
    if (typeof context.projectAppManagementControlState === "function") {
      context.projectAppManagementControlState(controlId, controlState);
    }
  }

  function hideAppManagementControls() {
    projectAppControl("manage-actions", { hidden: true, disabled: true });
  }

  function handleMainViewControl(detail) {
    var controlId = String(detail && detail.controlId || "").trim();
    var actionId = String(detail && detail.actionId || "").trim();
    if (controlId === "edit") return editMenuController.handleControl(detail);
    var reportControlOwners = new Map([
      ["return-to-doc", {
        projection: "returnToDoc",
        run: function () {
          actionController.handleReturnToDoc();
        }
      }]
    ]);
    var reportOwner = reportControlOwners.get(controlId);
    if (reportOwner) {
      var projected = projectedReportControls
        ? projectedReportControls[reportOwner.projection]
        : null;
      if (
        !projected
        || projected.state.hidden
        || projected.state.disabled
        || (
          reportOwner.projection !== "returnToDoc"
          && !projected.target
        )
      ) {
        return false;
      }
      reportOwner.run(projected.target);
      return true;
    }

    var resolution = actionId ? resolveAction(actionId) : null;
    if (actionId && (!resolution || !resolution.enabled)) return false;
    if (controlId === "collection-open-source") {
      if (detail.eventType !== "click" || detail.target.hidden || detail.target.disabled) return false;
      openDocumentEditor(context.documentActionContext().documentTarget);
      return true;
    }
    if (controlId === "save-markdown-source") {
      actionController.handleMarkdownSave();
      return true;
    }
    if (management.managementBusy && SOURCE_ACTION_CONTROL_IDS.includes(controlId)) return false;
    var contributions = context.mainViewControlHandlerContributions || {};
    var contribution = typeof contributions[controlId] === "function"
      ? contributions[controlId]
      : null;
    if (!contribution) return false;
    contribution({
      detail: detail,
      resolution: resolution,
      root: root,
      setStatus: context.setStatus,
      openSourceInVsCode: function (target) { return actionController.handleOpenSource("vscode", target); },
      sourceEditorServices: typeof context.sourceEditorServices === "function"
        ? context.sourceEditorServices()
        : context.sourceEditorServices
    });
    return true;
  }

  function handleAppManagementControl(detail) {
    var actionId = String(detail && detail.actionId || "").trim();
    if (detail.eventType === "click") editMenuController.close(false);
    if (actionId === DOCS_VIEWER_ACTION_IDS.NEW) {
      if (detail.eventType !== "click") return false;
      hideContextMenu();
      eventRouter.hideManageActionsMenu();
      contextActions.invoke(actionId);
      return true;
    }
    if (actionId && !resolveAction(actionId).enabled) return false;
    return eventRouter.handleAppManagementControl(detail);
  }

  function renderManagementUi() {
    if (!manageRow) return;

    routeSession.managementContext = typeof context.isManagementContext === "function" && context.isManagementContext();
    if (interactionController) interactionController.render();
    if (!routeSession.managementContext) {
      syncManagementStatus("", false);
      hideAppManagementControls();
      context.projectIndexViewControlState("open-recent-exclusions", { hidden: true });
      projectDocumentActionButtons(true, true);
      eventRouter.hideManageActionsMenu();
      return;
    }

    manageRow.hidden = false;
    var managementActionsHidden = !management.managementChecked || !management.managementAvailable;
    if (manageActions) {
      manageActions.hidden = !management.managementChecked || !management.managementAvailable;
      if (manageActions.hidden) {
        eventRouter.hideManageActionsMenu();
      }
    }

    var noteText;
    var noteIsError = false;
    if (!management.managementChecked) {
      noteText = "";
    } else if (!management.managementAvailable) {
      noteText = management.managementCapabilityError || "Docs management service unavailable.";
      noteIsError = true;
    } else {
      noteText = management.managementMessage || "";
      noteIsError = management.managementMessageIsError;
    }
    syncManagementStatus(noteText, noteIsError);

    context.projectIndexViewControlState("open-recent-exclusions", {
      hidden: managementActionsHidden,
      disabled: management.managementBusy || !management.managementAvailable
    });

    if (!manageRefreshDiscoveryButton || !manageNewButton) return;

    var editDisabled = (
      management.managementBusy ||
      !context.documentActionContext().documentTarget
    );
    var publishAvailable = management.managementAvailable && publishSupported(
      management.managementCapabilities
    );

    projectAppControl("manage-actions", {
      hidden: managementActionsHidden,
      disabled: management.managementBusy || !management.managementAvailable
    });

    manageImageCatalogueButton.disabled = management.managementBusy || !management.managementAvailable;
    if (root.hasAttribute("data-open-image-catalogue") && !manageImageCatalogueButton.disabled) {
      const stem = root.dataset.openImageCatalogue;
      delete root.dataset.openImageCatalogue;
      showImageCatalogue(stem);
    }
    manageRefreshDiscoveryButton.disabled = management.managementBusy || !management.managementAvailable;
    if (manageActionsButton) {
      manageActionsButton.disabled = management.managementBusy || !management.managementAvailable;
      if (manageActionsButton.disabled) {
        eventRouter.hideManageActionsMenu();
      }
    }
    if (managePublishButton) {
      managePublishButton.disabled = management.managementBusy || !publishAvailable;
      managePublishButton.title = publishAvailable ? "Publish" : "Publish is unavailable for this workspace.";
    }
    var authoringAvailable = management.managementAvailable;
    projectDocumentActionButtons(!management.managementChecked || !authoringAvailable, !authoringAvailable || editDisabled);
  }

  function initializeManagement() {
    if (capabilityController) capabilityController.initialize();
  }

  function routeCommand(name) {
    var routeCommands = routeReload.routeCommands || context.routeCommands || {};
    return typeof routeCommands[name] === "function" ? routeCommands[name] : null;
  }

  function loadRouteIndex(options) {
    var command = routeCommand("loadIndex");
    return command ? command(options) : Promise.resolve(null);
  }

  function refreshIndexTree() {
    return loadRouteIndex({ preserveDocument: true }).then(function () {
      renderManagementUi();
    });
  }

  async function adoptImportResult(result) {
    if (result.dry_run || result.preview_only || !result.target || !result.record) return;
    var projectionErrors = context.commitDocumentChange({
      target: result.target, record: result.record, book_heading_id: result.book_heading_id,
      book_toc: result.rebuild?.book_toc
    }) || [];
    if (selectedDocument.documentTarget && managedDocumentTargetsEqual(result.target, selectedDocument.documentTarget)) {
      try {
        await context.routeCommands.refreshDocument(result.target);
      } catch (error) {
        throw new Error("Document imported, but reader refresh failed: " + error.message, { cause: error });
      }
    }
    if (projectionErrors.length) throw new Error("Document imported, but a retained list could not be updated: " + projectionErrors.map(function (error) { return error.message; }).join("; "));
  }

  async function displayImportedDocument(detail) {
    var results = Array.isArray(detail.results) ? detail.results : [detail.result];
    var displayedChanged = false;
    var projectionErrors = [];
    results.filter(Boolean).forEach(function (result) {
      if (result.dry_run || result.preview_only) return;
      if (result.collection === true) {
        projectionErrors.push(...context.commitBookToc(result.generation?.rebuild?.book_toc));
        (result.records || []).forEach(function (item) {
          if (["created", "overwritten"].includes(item.status) && item.committed_document) {
            projectionErrors.push(...(context.commitDocumentChange(item.committed_document) || []));
            if (selectedDocument.documentTarget && managedDocumentTargetsEqual(item.committed_document.target, selectedDocument.documentTarget)) displayedChanged = true;
          }
        });
      }
    });
    var result = detail.result;
    var loaded;
    if (result && result.collection !== true && result.target) {
      loaded = selectedDocument.documentTarget && managedDocumentTargetsEqual(result.target, selectedDocument.documentTarget)
        ? result.target : await context.routeCommands.loadDoc(result.target, { force: true });
      if (!loaded) throw new Error("Imported document could not be displayed.");
    } else if (displayedChanged) {
      await context.routeCommands.refreshDocument(selectedDocument.documentTarget);
    } else {
      var report = context.documentActionContext();
      if (result && result.collection === true && report && report.state === "list"
        && (report.collectionTarget?.collection || "") === (result.target?.collection || "")) {
        await report.refreshCollection(result.target);
      }
    }
    if (projectionErrors.length) throw new Error("Documents imported, but a retained list could not be updated: " + projectionErrors.map(function (error) { return error.message; }).join("; "));
    return loaded;
  }

  function setManagementMessage(message, isError) {
    management.managementMessage = String(message || "");
    management.managementMessageIsError = Boolean(isError);
    renderManagementUi();
  }

  function applyConfig() {
  }

  capabilityController = createDocsViewerManagementCapabilityController({
    management: management,
    routeSession: routeSession,
    context: context,
    callbacks: {
      managementClientOptions: managementClientOptions,
      renderManagementUi: renderManagementUi,
      renderSidebar: context.renderSidebar,
    }
  });

  interactionController = createDocsViewerManagementInteractionController({
    nav: nav,
    documentIndex: documentIndex,
    management: management,
    routeSession: routeSession,
    searchRecent: searchRecent,
    selectedDocument: selectedDocument,
    context: context,
    refs: {
      contextMenu: shellRefs.contextMenu
    },
    callbacks: {
      contextActionStates: indexController.actionStates,
      resolveAction: resolveAction,
      onContextAction: function (actionId, targetDocId, restoreFocus) {
        if (!actionController) return;
        if (resolveAction(actionId, { doc_id: targetDocId }).disabled) return;
        if (indexController.handleAction(actionId, targetDocId, restoreFocus)) return;
        if (actionId === DOCS_VIEWER_ACTION_IDS.NEW_SIBLING) {
          actionController.handleCreateRelatedDoc("sibling", targetDocId);
          return;
        }
        if (actionId === DOCS_VIEWER_ACTION_IDS.NEW_CHILD) {
          actionController.handleCreateRelatedDoc("child", targetDocId);
          return;
        }
        if (actionId === DOCS_VIEWER_ACTION_IDS.COPY_LINK) {
          actionController.handleCopyLink({ doc_id: targetDocId }, documentIndex.docsById.get(targetDocId));
          return;
        }
        if (actionId === DOCS_VIEWER_ACTION_IDS.OPEN_VSCODE) {
          var vscodeDoc = documentIndex.docsById.get(targetDocId);
          if (vscodeDoc) {
            actionController.handleOpenSource(
              "vscode",
              sourceTargetForDoc(vscodeDoc)
            );
          }
          return;
        }
        if (actionId === DOCS_VIEWER_ACTION_IDS.OPEN) {
          var defaultDoc = documentIndex.docsById.get(targetDocId);
          if (defaultDoc) {
            actionController.handleOpenSource(
              "default",
              sourceTargetForDoc(defaultDoc)
            );
          }
        }
      },
      onEditDoc: function (docId) {
        if (!actionController) return;
        eventRouter.hideManageActionsMenu();
        var doc = documentIndex.docsById.get(docId) || null;
        var target = sourceTargetForDoc(doc);
        if (target) openDocumentEditor(target);
      },
    }
  });

  actionController = createDocsViewerManagementActionController({
    root: root,
    collectionHostDocIds: function () { return domains.workspaceConfig.activeConfig.collections.map(function (collection) { return collection.reportHostDocId; }); },
    documentIndex: documentIndex,
    management: management,
    searchRecent: searchRecent,
    selectedDocument: selectedDocument,
    context: context,
    refs: {},
    resolveAction: resolveAction,
    callbacks: {
      hideContextMenu: hideContextMenu,
      managementClientOptions: managementClientOptions,
      openCreatedDocumentSource: openCreatedDocumentSource,
      refreshIndexTree: refreshIndexTree,
      renderManagementUi: renderManagementUi,
      setManagementBusy: setManagementBusy,
      setManagementMessage: setManagementMessage,
    }
  });

  contextActions = createDocsViewerManagementContextActions({
    root: root,
    mediaRoot: function () { return domains.workspaceConfig.activeConfig.mediaRoot; },
    activeDocumentMount: context.activeDocumentMount,
    management: management,
    selectedDocument: selectedDocument,
    documentIndex: documentIndex,
    actions: actionController,
    commitDocumentChange: context.commitDocumentChange,
    commitDocumentStar: context.commitDocumentStar,
    resolveAction: resolveAction,
    documentActionContext: context.documentActionContext,
    activeViewState: context.activeViewState,
    isManagementContext: context.isManagementContext,
    clientOptions: managementClientOptions,
    project: function (actionId, state) {
      var menu = actionId === DOCS_VIEWER_ACTION_IDS.NEW
        ? manageActionsMenu : root.querySelector("#docsViewerManageEditMenu");
      projectDocsViewerManagementActionMenuItem(menu, actionId, state);
    },
    render: renderManagementUi,
    renderSidebar: context.renderSidebar,
    setBusy: setManagementBusy,
    setMessage: setManagementMessage
  });

  editMenuController = createDocsViewerEditMenuController({
    root: root,
    contextActions: contextActions,
    resolveAction: resolveAction,
    documentActionContext: context.documentActionContext,
    activeViewState: context.activeViewState,
    editControl: function () { return projectedReportControls?.editDocument; },
    openSource: openDocumentEditor,
    rebuildDocument: actionController.handleRebuildDocument,
    copyLink: actionController.handleCopyLink,
    closeOtherMenus: function () { hideContextMenu(); eventRouter.hideManageActionsMenu(); }
  });

  eventRouter = createDocsViewerManagementEventRouter({
    refs: {
      manageActionsButton: manageActionsButton,
      manageActionsMenu: manageActionsMenu
    },
    commands: {
      imageCatalogue: function () { showImageCatalogue(); },
      publish: function () { actionController.handlePublish(); },
      refreshDiscovery: function () { actionController.handleRefreshDiscovery(); }
    },
    controllers: {
      interaction: function () { return interactionController; },
      modal: function () { return modalController; }
    }
  });

  importController = createDocsViewerManagementImportController({
    refs: {
      root: importRoot,
      bootStatus: importBootStatus
    },
    context: {
      root: root,
      docsViewerConfigUrl: serviceClient.docsViewerConfigUrl || context.docsViewerConfigUrl,
      managementBaseUrl: serviceClient.managementBaseUrl || context.managementBaseUrl
    },
    callbacks: {
      getImportCapability: () => management.managementCapabilities?.docs_import,
      getModalController: function () {
        return modalController;
      },
      hideContextMenu: hideContextMenu,
      hideManageActionsMenu: eventRouter.hideManageActionsMenu,
      onCommittedResult: adoptImportResult,
      onImportComplete: displayImportedDocument,
    }
  });

  importDocWorkflow = createDocsViewerImportDocWorkflow({
    root: root,
    clientOptions: managementClientOptions,
    setBusy: setManagementBusy,
    setMessage: setManagementMessage,
    render: renderManagementUi,
    onCommittedResult: adoptImportResult,
    onComplete: function (result) { return displayImportedDocument({ result: result }); }
  });

  var modalComposition = createDocsViewerManagementModalComposition({
    shellRefs: shellRefs,
    manageActionsButton: manageActionsButton,
    callbacks: {
      hideContextMenu: hideContextMenu,
      hideManageActionsMenu: eventRouter.hideManageActionsMenu,
      onImportOpen: importController.initialize,
    }
  });
  modalController = modalComposition.modalController;

  eventRouter.wireEvents();
  applyConfig(context.currentViewerConfig());

  return {
    applyConfig: applyConfig,
    resolveAction: resolveAction,
    regenerateCatalogue: actionController.handleRegenerateCatalogue,
    startBusyOperation: function () {
      setManagementBusy(true);
      renderManagementUi();
      return function () { setManagementBusy(false); renderManagementUi(); };
    },
    handleDocumentKeydown: function (event) {
      return editMenuController.handleKeydown(event) || eventRouter.handleDocumentKeydown(event);
    },
    handleAppManagementControl: handleAppManagementControl,
    handleIndexViewControl: indexController.handleIndexViewControl,
    handleIndexViewChange: function (viewId) {
      if (viewId !== "index-tree") hideContextMenu();
    },
    handleMainViewControl: handleMainViewControl,
    handleRootClick: function (event) {
      editMenuController.handleRootClick(event);
      return eventRouter.handleRootClick(event);
    },
    hideContextMenu: hideContextMenu,
    initialize: initializeManagement,
    importDocs: openCollectionImport,
    importDoc: openCollectionImportDoc,
    newDoc: openCollectionNewDoc,
    openSourceFromLink: openSourceFromLink,
    publishCollectionReportState: publishCollectionReportState,
    render: renderManagementUi,
  };
}
