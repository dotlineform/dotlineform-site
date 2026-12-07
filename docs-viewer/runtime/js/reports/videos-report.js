import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";
import { createStudioWorkEditorLinks } from "./studio-work-editor-links.js";

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function countLabel(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** Join the two saved inputs by exact Projects-relative path. Empty folders count but have no row. */
function renderReport(table, report, studioLinks) {
  const document = table.ownerDocument;
  const worksBySource = new Map();
  for (const [workId, source] of Object.entries(report.video_sources)) {
    if (!worksBySource.has(source)) worksBySource.set(source, []);
    worksBySource.get(source).push(workId);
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
    folderCell.rowSpan = files.length;
    folderCell.textContent = folder;
    fileCount += files.length;
    for (const filename of files.sort(collator.compare)) {
      const row = body.insertRow();
      if (row.sectionRowIndex === 0) row.append(folderCell);
      row.insertCell().textContent = filename;
      const workCell = row.insertCell();
      const workIds = worksBySource.get(`${folder}/video/${filename}`) || [];
      workCount += workIds.length;
      for (const id of workIds) {
        const link = document.createElement("a");
        link.href = studioLinks.forWork(id);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = id;
        if (workCell.firstChild) workCell.append(", ");
        workCell.append(link);
      }
    }
    bodies.append(body);
  }
  table.replaceChildren(table.tHead, bodies);
  const refreshedAt = report.refreshed_at.slice(0, 16).replace("T", " ");
  return `Last refreshed ${refreshedAt} UTC · ${countLabel(folders.length, "folder")} · ${countLabel(fileCount, "file")} · ${countLabel(workCount, "work")}`;
}

export function mountVideosReport(context) {
  const root = context.reportRoot;
  const service = context.reportService;
  root.innerHTML = [
    '<div class="docsViewerReport__toolbar"><button type="button" class="docsViewer__toolbarIconButton" title="Refresh" aria-label="Refresh Videos"></button></div>',
    '<p class="docsViewerReport__status" role="status"></p>',
    '<div class="docsViewerTable" tabindex="0" role="region" aria-label="Project video files" hidden>',
    '<table><thead><tr><th scope="col">Folder</th><th scope="col">File</th><th scope="col">Work</th></tr></thead></table></div>'
  ].join("");
  const refresh = root.querySelector("button");
  const status = root.querySelector("[role=status]");
  const region = root.querySelector(".docsViewerTable");
  const table = region.querySelector("table");
  refresh.append(createDocsViewerToolbarIcon(root.ownerDocument, "docsViewer__icon--refresh-cw"));
  if (!service) {
    refresh.disabled = true;
    status.textContent = "Videos requires the local Docs Viewer management service.";
    return;
  }
  const studioLinks = createStudioWorkEditorLinks(context.studioBaseUrl);
  let disposed = false;

  async function load(request) {
    refresh.disabled = true;
    root.setAttribute("aria-busy", "true");
    try {
      const { report } = await request();
      if (disposed) return;
      status.textContent = report ? renderReport(table, report, studioLinks) : "Select Refresh to list project videos.";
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

  refresh.addEventListener("click", () => load(service.refreshVideosReport));
  context.registerRetainedView?.({
    id: "videos",
    capture: () => null,
    restore: () => {},
    dispose: () => { disposed = true; }
  });
  return load(service.readVideosReport);
}
