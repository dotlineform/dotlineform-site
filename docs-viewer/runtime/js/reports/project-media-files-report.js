import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";
import { createStudioWorkEditorLinks } from "./studio-work-editor-links.js";
import { workLinkHref } from "./work-link-url.js";

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function countLabel(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function linkTo(document, label, href) {
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;
  return link;
}

function appendWorkCells(row, work, studioLinks) {
  const document = row.ownerDocument;
  const workCell = row.insertCell();
  const hostCell = row.insertCell();
  if (!work) return;
  workCell.append(linkTo(document, work.id, studioLinks.forWork(work.id)), " ", work.title);
  for (const { label, url } of work.hosts) {
    const line = document.createElement("div");
    const text = label && label !== url ? label : "External link";
    line.append(linkTo(document, text, workLinkHref(url)));
    hostCell.append(line);
  }
}

/** Join the two saved inputs by exact Projects-relative path. Empty folders count but have no row. */
function renderReport(table, report, studioLinks) {
  const document = table.ownerDocument;
  const worksBySource = new Map();
  for (const [id, work] of Object.entries(report.works)) {
    if (!worksBySource.has(work.source)) worksBySource.set(work.source, []);
    worksBySource.get(work.source).push({ id, ...work });
  }

  const folders = Object.keys(report.folders).sort(collator.compare);
  const bodies = document.createDocumentFragment();
  let fileCount = 0;
  let workCount = 0;
  for (const folder of folders) {
    const files = report.folders[folder];
    if (!files.length) continue;
    const body = document.createElement("tbody");
    const folderCell = document.createElement("th");
    folderCell.scope = "rowgroup";
    folderCell.rowSpan = 0; // Span the entire folder's tbody, including shared-file rows.
    folderCell.textContent = folder;
    fileCount += files.length;
    for (const filename of files.sort(collator.compare)) {
      const row = body.insertRow();
      if (row.sectionRowIndex === 0) row.append(folderCell);
      const works = worksBySource.get(`${folder}/${report.subfolder}/${filename}`) || [];
      const fileCell = row.insertCell();
      fileCell.textContent = filename;
      fileCell.rowSpan = Math.max(1, works.length);
      workCount += works.length;
      appendWorkCells(row, works[0], studioLinks);
      for (const work of works.slice(1)) appendWorkCells(body.insertRow(), work, studioLinks);
    }
    bodies.append(body);
  }
  table.replaceChildren(table.tHead, bodies);
  const refreshedAt = report.refreshed_at.slice(0, 16).replace("T", " ");
  return `Last refreshed ${refreshedAt} UTC · ${countLabel(folders.length, "folder")} · ${countLabel(fileCount, "file")} · ${countLabel(workCount, "work")}`;
}

export function mountProjectMediaFilesReport(context) {
  const root = context.reportRoot;
  const service = context.reportService;
  const { reportId, title } = context.reportMeta.registryEntry;
  root.innerHTML = [
    '<div class="docsViewerReport__toolbar"><button type="button" class="docsViewer__toolbarIconButton" title="Refresh"></button></div>',
    '<p class="docsViewerReport__status" role="status"></p>',
    '<div class="docsViewerTable" tabindex="0" role="region" hidden>',
    '<table><thead><tr><th scope="col">Folder</th><th scope="col">File</th><th scope="col">Work</th><th scope="col">External link</th></tr></thead></table></div>'
  ].join("");
  const refresh = root.querySelector("button");
  const status = root.querySelector("[role=status]");
  const region = root.querySelector(".docsViewerTable");
  const table = region.querySelector("table");
  refresh.setAttribute("aria-label", `Refresh ${title}`);
  region.setAttribute("aria-label", `${title} files and hosting links`);
  refresh.append(createDocsViewerToolbarIcon(root.ownerDocument, "docsViewer__icon--refresh-cw"));
  if (!service) {
    refresh.disabled = true;
    status.textContent = `${title} requires the local Docs Viewer management service.`;
    return;
  }
  const studioLinks = createStudioWorkEditorLinks(context.studioBaseUrl);
  let disposed = false;

  async function load(request) {
    refresh.disabled = true;
    root.setAttribute("aria-busy", "true");
    try {
      const { report } = await request(reportId);
      if (disposed) return;
      status.textContent = report ? renderReport(table, report, studioLinks) : `Select Refresh to list files for ${title}.`;
      region.hidden = !report || !table.tBodies.length;
    } catch (error) {
      if (!disposed) status.textContent = error.message;
    } finally {
      if (!disposed) {
        root.removeAttribute("aria-busy");
        refresh.disabled = false;
      }
    }
  }

  refresh.addEventListener("click", () => load(service.refreshProjectMediaReport));
  context.registerRetainedView?.({
    id: reportId,
    capture: () => null,
    restore: () => {},
    dispose: () => { disposed = true; }
  });
  return load(service.readProjectMediaReport);
}
