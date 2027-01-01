import { appendCollectionThumbnail } from "./docs-collection-browsing.js";
import { conceptPalaceTile } from "./docs-concept-palaces.js";
import { catalogueWorkThumbnail } from "./docs-viewer-catalogue-media.js";
import { createDocsViewerToolbarIcon } from "./docs-viewer-toolbar-icon.js";

function element(tag, name, text) {
  const node = document.createElement(tag);
  node.className = "docsViewerReport__theme" + name;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(name, click) {
  const control = element("button", name);
  control.type = "button";
  if (click) control.addEventListener("click", click);
  return control;
}

// The saved bits run from the top line to the bottom. Draw the same figure
// at either cover size without depending on the reader's hexagram font.
function hexagramCover(number, bits) {
  const { fill, ink } = conceptPalaceTile(number);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("docsViewerReport__documentThumbnail");
  svg.style.backgroundColor = fill;
  const lines = document.createElementNS(svg.namespaceURI, "path");
  lines.setAttribute("stroke", ink);
  lines.setAttribute("stroke-width", "4");
  lines.setAttribute("d", Array.from(bits, (bit, i) =>
    "M14 " + (17 + 6 * i) + (bit === "1" ? "h36" : "h15m6 0h15")
  ).join(" "));
  svg.append(lines);
  return svg;
}

/**
 * One retained Themes report. The edition fixes the order of the pictures and
 * the memberships of each Work. Essay titles, covers and actions stay live.
 * Only the selected essay IDs cross the session boundary. No picks means
 * essays, one shows its Works and two show their intersection.
 * @param {Object} options
 * @param {HTMLElement} options.rows Existing essay list, also used for Manage selection.
 * @param {Object} options.settings Resolved Catalogue thumbnail settings.
 * @param {Object} options.concepts Reader-visible Concept rows and their shared hexagram table.
 * @param {function(HTMLButtonElement, string): void} options.bindWork Register a Media View opener.
 * @param {function(Function|null): void} options.setIndexAction Offer the toolbar a return to the essay columns while browsing.
 * @param {{save: Function, resetPosition: Function}} options.remembered Collection controls and reading position.
 */
export function createThemeIndex({ rows, settings, concepts, bindWork, setIndexAction, remembered }) {
  const numbers = new Map(concepts.docs.map(doc => [doc.title, doc.hexagram_number]));
  const sheet = element("div", "Sheet");
  const filters = element("div", "Filters");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Filter by Theme");
  const result = element("strong", "Result");
  result.setAttribute("role", "status");
  const grid = element("div", "Grid");
  sheet.append(filters, grid, result);
  const caption = element("div", "Caption");
  rows.after(sheet, caption);

  let columns;
  let works;
  let picks = [];
  let selecting = false;
  const headings = new Map();
  const pictures = new Map();

  function setEdition(selection) {
    columns = new Map(selection.essays.map(e => [e.doc_id, { ids: e.work_ids, count: 0 }]));
    works = new Map(selection.works.map(w => [w.work_id, w]));
    for (const work of works.values()) {
      for (const id of work.theme_ids) columns.get(id).count++;
    }
    pictures.clear();
  }

  function highlight(control, inEssay) {
    if (!inEssay) {
      caption.textContent = control ? works.get(control.dataset.workId).title : "";
      return;
    }
    caption.textContent = control?.title || "";
    for (const other of rows.querySelectorAll("[data-work-id]")) {
      other.classList.toggle("is-related", other.dataset.workId === control?.dataset.workId);
    }
  }

  function picture(id, inEssay) {
    const title = works.get(id)?.title;
    const label = title ? id + " · " + title : id;
    const control = button("Picture");
    control.dataset.workId = id;
    control.setAttribute("aria-label", "Open " + label + " in Media View");
    if (inEssay && title) control.title = title;
    const img = document.createElement("img");
    img.alt = "";
    img.width = img.height = settings.size;
    img.loading = "lazy";
    img.decoding = "async";
    img.src = catalogueWorkThumbnail(id, label, settings).src;
    control.append(img);
    const container = inEssay ? rows : grid;
    const show = () => highlight(control, inEssay);
    control.addEventListener("mouseenter", show);
    control.addEventListener("focus", show);
    control.addEventListener("mouseleave", () => highlight(container.querySelector("[data-work-id]:focus-visible"), inEssay));
    control.addEventListener("blur", () => highlight(container.querySelector("[data-work-id]:hover"), inEssay));
    bindWork(control, id);
    return control;
  }

  // Keep new, unassigned drafts reachable in Manage after the ordered essays.
  function order(records) {
    const byId = new Map(records.map(row => [row.docId, row]));
    const ordered = [];
    for (const id of columns.keys()) {
      if (byId.has(id)) ordered.push(byId.get(id));
      byId.delete(id);
    }
    return [...ordered, ...byId.values()];
  }

  function appendCover(control, doc) {
    const number = columns.has(doc.docId) && numbers.get(doc.title);
    if (!number) {
      appendCollectionThumbnail(control, doc.thumbnailSrc);
      return;
    }
    const figure = concepts.hexagrams[number];
    control.setAttribute("aria-description", figure.name + " · Hexagram " + number);
    control.append(hexagramCover(number, figure.bits));
  }

  function appendColumn({ row, link }, { docId: id, title }) {
    const column = columns.get(id);
    if (!column) return;
    column.link = link;
    const stack = element("div", "Works");
    for (const workId of column.ids) stack.append(picture(workId, true));
    const more = button("More", () => toggle(id));
    more.classList.add("docsViewer__actionButton");
    more.title = "Browse all " + column.count + " works in " + title;
    more.setAttribute("aria-label", more.title);
    more.append(createDocsViewerToolbarIcon(document, "docsViewer__icon--dlf-intersection"));
    row.append(stack, more);
  }

  function toggle(id) {
    if (picks.includes(id)) setPicks(picks.filter(other => other !== id));
    else setPicks(picks.length === 2 ? [id] : [...picks, id]);
  }

  function showEssays() {
    setPicks([]);
  }

  function setPicks(next) {
    const [first] = picks;
    picks = next;
    display();
    if (!first) {
      headings.get(picks[0]).control.focus({ preventScroll: true });
      // The compact toolbar sits above the filters. Reveal both on entry.
      remembered.resetPosition();
      return;
    }
    if (!picks.length) columns.get(first).link.focus();
    remembered.save();
  }

  function showSheet() {
    const matches = [];
    for (const work of works.values()) {
      if (!picks.every(id => work.theme_ids.includes(id))) continue;
      const id = work.work_id;
      if (!pictures.has(id)) pictures.set(id, picture(id, false));
      matches.push(pictures.get(id));
    }
    for (const [id, heading] of headings) {
      heading.control.setAttribute("aria-pressed", picks.includes(id));
    }
    grid.replaceChildren(...matches);
    result.textContent = picks.map(id => headings.get(id).title).join(" + ");
  }

  function display() {
    const browsing = picks.length > 0 && !selecting;
    rows.hidden = browsing;
    sheet.hidden = !browsing;
    caption.textContent = "";
    for (const more of rows.querySelectorAll(".docsViewerReport__themeMore")) more.disabled = selecting;
    if (browsing) showSheet();
    setIndexAction(browsing ? showEssays : null);
  }

  function render(records, active) {
    selecting = active;
    headings.clear();
    filters.replaceChildren();
    for (const row of records) {
      const id = row.docId;
      if (!columns.has(id)) continue;
      const control = button("Filter", () => toggle(id));
      appendCover(control, row);
      control.append(element("span", "Name", row.title));
      filters.append(control);
      headings.set(id, { control, title: row.title });
    }
    picks = picks.filter(id => headings.has(id));
    display();
  }

  return {
    setEdition, order, appendCover, appendColumn, render,
    capture: () => picks,
    restore(saved) { picks = Array.isArray(saved) ? saved : []; },
    setSelecting(active) {
      selecting = active;
      display();
    }
  };
}
