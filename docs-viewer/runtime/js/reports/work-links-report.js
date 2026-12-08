import { mountWorkResourcesReport } from "./work-resources-report.js";
import { workLinkHref } from "./work-link-url.js";

/** Consume saved labels literally; retain URL safety at the navigation boundary. */
export function buildWorkLinkRows(report) {
  return report.rows.map(row => ({
    work: row.work, label: row.link.label, href: workLinkHref(row.link.url), identity: row.link.url, external: true
  }));
}

export function mountWorkLinksReport(context) {
  const service = context.reportService;
  if (!service || typeof service.runWorkLinks !== "function") {
    throw new Error("Local docs-management server is not configured.");
  }
  return mountWorkResourcesReport(context, {
    reportId: "work_links",
    title: "Work Links",
    resourceHeading: "Links",
    emptyText: "No Work links were found.",
    readRows: async () => buildWorkLinkRows((await service.runWorkLinks()).report)
  });
}
