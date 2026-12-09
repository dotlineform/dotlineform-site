import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";

const CATEGORIES = ["images", "video", "audio", "other"];
const BYTES_PER_MB = 1_000_000;
const numberFormat = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });

function formatMegabytes(bytes) {
  const megabytes = bytes / BYTES_PER_MB;
  return megabytes > 0 && megabytes < 0.01 ? "<0.01" : numberFormat.format(megabytes);
}

function usageRow(document, title, sizes) {
  const row = document.createElement("tr");
  const label = document.createElement("th");
  label.scope = "row";
  label.textContent = title;
  row.append(label);
  const total = sizes.reduce((sum, bytes) => sum + bytes, 0);
  for (const bytes of [...sizes, total]) {
    row.insertCell().textContent = formatMegabytes(bytes);
  }
  return row;
}

export function mountR2StorageUsageReport(context) {
  const root = context.reportRoot;
  const document = root.ownerDocument;
  const service = context.reportService;
  root.innerHTML = [
    '<div class="docsViewerReport__toolbar">',
    '  <button class="docsViewer__toolbarIconButton" type="button" aria-label="Refresh R2 storage usage" title="Refresh R2 storage usage"></button>',
    '</div>',
    '<p class="docsViewerReport__status" role="status"></p>',
    '<div class="docsViewerTable" tabindex="0" role="region" aria-label="R2 storage usage" hidden>',
    '  <table>',
    '    <thead><tr><th scope="col">Collection</th><th scope="col">Images (MB)</th><th scope="col">Video (MB)</th><th scope="col">Audio (MB)</th><th scope="col">Other (MB)</th><th scope="col">Total (MB)</th></tr></thead>',
    '    <tbody></tbody>',
    '    <tfoot></tfoot>',
    '  </table>',
    '</div>'
  ].join("");
  const refresh = root.querySelector("button");
  const status = root.querySelector("[role=status]");
  const table = root.querySelector(".docsViewerTable");
  const body = table.querySelector("tbody");
  const footer = table.querySelector("tfoot");
  refresh.append(createDocsViewerToolbarIcon(document, "docsViewer__icon--refresh-cw"));
  if (!context.managementContext || !service) {
    refresh.disabled = true;
    status.textContent = "R2 Storage Usage requires the local Docs Viewer management service.";
    return;
  }

  let disposed = false;

  function render(snapshot) {
    if (!snapshot) {
      status.textContent = "Select Refresh to measure current bucket storage.";
      return;
    }
    const totals = CATEGORIES.map(category => snapshot.rows.reduce((sum, row) => sum + row.bytes[category], 0));
    body.replaceChildren(...snapshot.rows.map(row => usageRow(document, row.title, CATEGORIES.map(category => row.bytes[category]))));
    footer.replaceChildren(usageRow(document, "Total", totals));
    table.hidden = false;
    status.textContent = `Last refreshed ${new Date(snapshot.refreshed_at).toLocaleString("en-GB")} · 1 MB = 1,000,000 bytes`;
  }

  async function load(requestReport, failureMessage) {
    if (disposed) return;
    refresh.disabled = true;
    root.setAttribute("aria-busy", "true");
    status.textContent = "";
    try {
      const { report } = await requestReport();
      if (!disposed) render(report);
    } catch (error) {
      if (!disposed) {
        const message = error.message || failureMessage;
        status.textContent = table.hidden ? message : `${message} Showing the previous refresh.`;
      }
    } finally {
      if (!disposed) {
        refresh.disabled = false;
        root.removeAttribute("aria-busy");
      }
    }
  }

  refresh.addEventListener("click", () => load(service.refreshR2StorageUsage, "Could not refresh R2 storage usage."));
  context.registerRetainedView?.({
    id: "r2-storage-usage",
    capture: () => null,
    restore: () => {},
    dispose: () => { disposed = true; }
  });
  return load(service.readR2StorageUsage, "Could not read the saved R2 storage report.");
}
