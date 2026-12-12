import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";
import { INDEX_COLLECTION } from "./workspace-links-data.js";

const titleOrder = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function byTitle(left, right) {
  return titleOrder.compare(left.title, right.title) || left.doc_id.localeCompare(right.doc_id);
}

/** Keep only the two row collections. Each saved record already contains both directions. */
function indexHubRecords(payload) {
  const records = { concepts: new Map(), context: new Map() };
  for (const record of payload.documents) {
    const collection = record.self.collection;
    if (collection === "concepts" || collection === "context") records[collection].set(record.self.doc_id, record);
  }
  return records;
}

function buildTableBody(documentRef, collection, docs, records, collectionsById, viewerUrlForDocument) {
  const body = documentRef.createElement("tbody");

  function titleLink(doc, collectionId) {
    const link = documentRef.createElement("a");
    link.className = "docsViewerReport__cellLink";
    link.href = viewerUrlForDocument(doc.doc_id, { collection: collectionId });
    link.textContent = doc.title;
    return link;
  }

  function fillLinks(cell, summaries) {
    if (!summaries?.length) {
      cell.textContent = "—";
      return;
    }
    const entries = summaries.map(doc => ({
      doc, owner: doc.collection ? collectionsById.get(doc.collection) : INDEX_COLLECTION
    }));
    entries.sort((a, b) => titleOrder.compare(a.owner.title, b.owner.title) || byTitle(a.doc, b.doc));
    for (const { doc, owner } of entries) {
      const link = titleLink(doc, doc.collection);
      link.classList.add("docsViewerReport__linkedDocument");
      link.title = owner.title;
      const icon = documentRef.createElement("span");
      icon.className = "docsViewer__listIcon";
      icon.style.maskImage = `url("${owner.iconUrl}")`;
      icon.setAttribute("role", "img");
      icon.setAttribute("aria-label", owner.title);
      link.prepend(icon);
      cell.appendChild(link);
    }
  }

  for (const doc of docs.slice().sort(byTitle)) {
    const row = body.insertRow();
    row.insertCell().appendChild(titleLink(doc, collection));
    const record = records.get(doc.doc_id);
    fillLinks(row.insertCell(), record?.incoming);
    fillLinks(row.insertCell(), record?.outgoing);
  }
  return body;
}

/** Mount the Manage report. Each visited collection reuses its table until an explicit Links refresh. */
export function mountConceptContextLinksReport(context) {
  const { reportRoot: root, reportService, workspaceConfig, collectionProvider } = context;
  if (!context.managementContext || !reportService) throw new Error("Concept and Context Links requires Working Manage.");
  const documentRef = root.ownerDocument;
  root.innerHTML = `
    <div class="docsViewerReport__toolbar">
      <div class="docsViewerReport__collectionFilters" role="group" aria-label="Report collection">
        <button type="button" class="docsViewerReport__filter" data-collection="concepts">Concepts</button>
        <button type="button" class="docsViewerReport__filter" data-collection="context">Context</button>
      </div>
      <button type="button" class="docsViewer__toolbarIconButton" title="Refresh links" aria-label="Refresh links"></button>
      <span class="docsViewerReport__status" role="status"></span>
    </div>
    <table hidden><thead><tr><th scope="col">Concept</th><th scope="col">Linked from</th><th scope="col">Links to</th></tr></thead></table>`;
  const switches = root.querySelectorAll("button[data-collection]");
  const refresh = root.querySelector(".docsViewer__toolbarIconButton");
  refresh.appendChild(createDocsViewerToolbarIcon(documentRef, "docsViewer__icon--refresh-cw"));
  const status = root.querySelector('[role="status"]');
  const table = root.querySelector("table");
  const heading = table.tHead.rows[0].cells[0];
  const views = new Map();
  let selected = "concepts";
  let linksRead;
  let activeView;
  let disposed = false;

  async function show(rebuild = false) {
    if (rebuild || !linksRead) {
      views.clear();
      linksRead = (rebuild ? reportService.refreshWorkspaceLinks() : reportService.readWorkspaceLinks()).then(indexHubRecords);
    }
    const collection = workspaceConfig.collectionsById.get(selected);
    let view = views.get(selected);
    if (!view) {
      view = Promise.all([linksRead, collectionProvider.readCollectionManifest(collection)]).then(([records, manifest]) => {
        if (!disposed) return buildTableBody(documentRef, collection.collection, manifest.docs, records[collection.collection],
          workspaceConfig.collectionsById, context.viewerUrlForDocument);
      });
      views.set(selected, view);
    }
    activeView = view;
    switches.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.collection === selected)));
    refresh.disabled = true;
    table.hidden = true;
    status.textContent = rebuild ? "Refreshing links…" : "Loading…";
    try {
      const body = await view;
      if (activeView !== view) return;
      heading.textContent = selected === "concepts" ? "Concept" : "Context";
      table.tBodies[0]?.remove();
      table.appendChild(body);
      table.hidden = false;
      status.textContent = `${body.rows.length} ${body.rows.length === 1 ? "document" : "documents"}`;
    } catch (error) {
      if (activeView === view) status.textContent = `${error.message} Use Refresh to reload the report.`;
    } finally {
      if (activeView === view) refresh.disabled = false;
    }
  }

  function select(collection) {
    if (selected === collection) return;
    selected = collection;
    if (activeView) return show();
  }
  switches.forEach(button => button.addEventListener("click", () => select(button.dataset.collection)));
  refresh.addEventListener("click", () => show(true));
  context.registerRetainedView({
    id: "concept-context-links",
    capture: () => selected,
    restore: select,
    dispose() { disposed = true; activeView = null; linksRead = null; views.clear(); }
  });
  if (!disposed) return show();
}
