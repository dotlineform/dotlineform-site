import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";
import { loadManagedCollectionReportContribution } from "./docs-viewer-management-document-reports.js";

/** Keep each collection index mounted across document changes and Source edits. */
export function createDocsViewerCollectionPane(options) {
  const { root, main, window, workspaceConfigState, collectionProvider, managementDocumentActions } = options;
  if (!options.managementService?.baseUrl) return;
  const document = main.ownerDocument;
  const desktop = window.matchMedia("(width > 55rem)");
  const indexPanel = root.querySelector(".docsViewer__sidebar");
  const toolbarPosition = new window.ResizeObserver(() => {
    const start = main.getBoundingClientRect().left - root.getBoundingClientRect().left;
    root.style.setProperty("--docs-viewer-pane-document-start", start + "px");
  });
  const panes = new Map();
  let collection = null;
  let target = null;
  let selection;
  let shown = null;

  function createPane(config) {
    const pane = document.createElement("aside");
    const projects = config.collection === "project-notes";
    const paneName = projects ? config.title : "Book";
    pane.className = "docsViewerCollectionPane";
    pane.setAttribute("aria-label", config.title + " documents");
    const expand = document.createElement("button");
    expand.type = "button";
    expand.className = "docsViewer__toolbarIconButton";
    const reportRoot = document.createElement("section");
    reportRoot.className = "docsViewerReport";
    const body = document.createElement("div");
    body.className = "docsViewerCollectionPane__body";
    if (projects) {
      pane.append(reportRoot);
      reportRoot.append(body);
    } else {
      pane.append(body);
      body.append(reportRoot);
    }
    main.before(pane);

    const entry = { pane, expanded: false, selectDocument: null };
    function renderExpand() {
      const label = entry.expanded ? "Restore " + paneName + " pane width" : "Expand " + paneName + " pane";
      expand.title = label;
      expand.setAttribute("aria-label", label);
      expand.setAttribute("aria-expanded", String(entry.expanded));
      expand.replaceChildren(createDocsViewerToolbarIcon(document, entry.expanded
        ? "docsViewer__icon--chevron-left" : "docsViewer__icon--chevron-right"));
    }
    expand.addEventListener("click", () => {
      // Anchor to a row present at both widths. At the top, reveal the
      // first expanded rows even when they have no corresponding folder.
      const top = body.getBoundingClientRect().top;
      const selector = projects ? "[data-project-row]:not(.docsViewerProjects__association)" : "[data-report-subdoc-id]";
      const anchor = projects && !body.scrollTop ? null : Array.from(body.querySelectorAll(selector))
        .find(row => projects ? row.getBoundingClientRect().top >= top : row.getBoundingClientRect().bottom > top);
      const offset = anchor?.getBoundingClientRect().top;
      entry.expanded = !entry.expanded;
      root.dataset.collectionPaneExpanded = String(entry.expanded);
      renderExpand();
      entry.setExpanded?.(entry.expanded);
      if (anchor) body.scrollTop += anchor.getBoundingClientRect().top - offset;
    });
    renderExpand();

    const settings = { ...options, content: pane, managementContext: true };
    function ready(selectDocument) {
      entry.selectDocument = selectDocument;
      if (collection === config) selectDocument(target.doc_id, selection);
    }
    if (projects) {
      import("./docs-viewer-project-notes.js").then(module => module.mountProjectNotesIndex({
        settings, config, reportRoot, scrollBody: body, expand
      })).then(index => {
        entry.setExpanded = index.setExpanded;
        ready(index.selectDocument);
      }).catch(error => options.setStatus(error.message, true));
      return entry;
    }

    const host = { doc_id: config.reportHostDocId, title: config.title };
    const contribution = loadManagedCollectionReportContribution(settings, config, {
      bookExpandControl: expand,
      onBookSelectionReady: ready
    });
    import("../shared/docs-collection-report.js").then(({ mountDocsCollectionReport }) => mountDocsCollectionReport({
      reportRoot,
      reportMeta: { collection: config.collection },
      doc: host,
      collectionConfig: config,
      collectionProvider,
      collectionReportContributionPromise: contribution,
      managementContext: true,
      openDocument: managementDocumentActions.openDocument,
      viewerUrlForDocument: options.viewerUrlForDocument
    })).catch(error => options.setStatus(error.message, true));
    return entry;
  }

  function render() {
    const isVisible = collection && (desktop.matches ||
      (collection.collection === "project-notes" && !target.collection));
    let next = isVisible ? panes.get(collection.collection) : null;
    if (isVisible && !next) {
      next = createPane(collection);
      panes.set(collection.collection, next);
    }
    if (shown !== next) {
      if (shown) shown.pane.hidden = true;
      toolbarPosition.disconnect();
      if (next) {
        toolbarPosition.observe(next.pane, { box: "border-box" });
        if (indexPanel) toolbarPosition.observe(indexPanel, { box: "border-box" });
      } else {
        root.style.removeProperty("--docs-viewer-pane-document-start");
      }
    }
    if (next) root.dataset.collectionPane = collection.collection;
    else delete root.dataset.collectionPane;
    root.dataset.collectionPaneExpanded = String(Boolean(next?.expanded));
    if (next) {
      next.pane.hidden = false;
      next.selectDocument?.(target.doc_id, selection);
    }
    shown = next;
  }
  desktop.addEventListener("change", render);

  return function project(documentTarget, paneOrigin) {
    target = documentTarget;
    selection = paneOrigin?.selection;
    const config = workspaceConfigState.activeConfig;
    const paneCollection = paneOrigin?.collection ?? target?.collection;
    const owner = target && options.isActive() && (paneCollection
      ? config.collectionsById.get(paneCollection)
      : config.collectionsByReportHostId.get(target.doc_id));
    collection = owner?.collectionType === "curated-book" || owner?.collection === "project-notes" ? owner : null;
    render();
  };
}
