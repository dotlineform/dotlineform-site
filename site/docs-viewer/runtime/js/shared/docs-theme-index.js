import { appendCollectionThumbnail } from "./docs-collection-browsing.js";
import { catalogueWorkThumbnail } from "./docs-viewer-catalogue-media.js";

function element(tag, name, text) {
  const node = document.createElement(tag);
  node.className = "docsViewerReport__theme" + name;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(name, text, click) {
  const control = element("button", name, text);
  control.type = "button";
  if (click) control.addEventListener("click", click);
  return control;
}

/**
 * One retained Themes report. The edition fixes the order of the pictures and
 * the memberships of each Work. Essay titles, covers and actions stay live.
 * Only the selected essay IDs cross the session boundary. Null means essays,
 * an empty array means the entire contact sheet.
 * @param {Object} options
 * @param {HTMLElement} options.rows Existing essay list, also used for Manage selection.
 * @param {Object} options.settings Resolved Catalogue thumbnail settings.
 * @param {function(HTMLButtonElement, string): void} options.bindWork Register a Media View opener.
 * @param {function(): void} options.save Remember controls with this collection report.
 */
export function createThemeIndex({ rows, settings, bindWork, save }) {
  const switcher = element("div", "Switch");
  switcher.setAttribute("role", "group");
  switcher.setAttribute("aria-label", "Themes view");
  const essays = button("View", "In the essays", () => choose(null));
  const all = button("View", "", () => choose([]));
  switcher.append(essays, all);
  const sheet = element("div", "Sheet");
  const filters = element("div", "Filters");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Filter by Theme");
  const band = element("div", "Band");
  const result = element("strong", "Result");
  result.setAttribute("role", "status");
  const hint = element("span", "Hint");
  const reset = button("Reset", "Show all", () => {
    choose([]);
    all.focus({ preventScroll: true });
  });
  band.append(result, hint, reset);
  const grid = element("div", "Grid");
  sheet.append(filters, band, grid);
  const caption = element("div", "Caption");
  rows.before(switcher);
  rows.after(sheet, caption);

  let columns;
  let works;
  let picks = null;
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

  function highlight(control) {
    caption.textContent = control?.title || "";
    for (const other of rows.querySelectorAll("[data-work-id]")) {
      other.classList.toggle("is-related", other.dataset.workId === control?.dataset.workId);
    }
  }

  function picture(id, inEssay) {
    const label = works.has(id) ? id + " · " + works.get(id).title : id;
    const control = button("Picture");
    control.dataset.workId = id;
    control.setAttribute("aria-label", "Open " + label + " in Media View");
    control.title = label;
    const img = document.createElement("img");
    img.alt = "";
    img.width = img.height = settings.size;
    img.loading = "lazy";
    img.decoding = "async";
    img.src = catalogueWorkThumbnail(id, label, settings).src;
    control.append(img);
    if (inEssay) {
      control.addEventListener("mouseenter", () => highlight(control));
      control.addEventListener("mouseleave", () => highlight(rows.querySelector("[data-work-id]:focus-visible")));
      control.addEventListener("focus", () => highlight(control));
      control.addEventListener("blur", () => highlight(rows.querySelector("[data-work-id]:hover")));
    }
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

  function appendColumn(row, { docId: id, title }) {
    const column = columns.get(id);
    if (!column) return;
    const stack = element("div", "Works");
    for (const workId of column.ids) stack.append(picture(workId, true));
    const more = button("More", "All " + column.count, () => {
      choose([id]);
      headings.get(id).control.focus({ preventScroll: true });
      switcher.scrollIntoView({ block: "nearest" });
    });
    more.setAttribute("aria-label", "All " + column.count + " works in " + title);
    row.append(stack, more);
  }

  function toggle(id) {
    if (picks.includes(id)) choose(picks.filter(other => other !== id));
    else choose(picks.length === 2 ? [id] : [...picks, id]);
  }

  function showSheet() {
    const matches = [];
    const counts = new Map();
    for (const work of works.values()) {
      if (!picks.every(id => work.theme_ids.includes(id))) continue;
      matches.push(work.work_id);
      if (picks.length === 1) {
        for (const id of work.theme_ids) counts.set(id, (counts.get(id) || 0) + 1);
      }
    }
    for (const [id, heading] of headings) {
      const count = picks.length === 1 ? counts.get(id) || 0 : heading.count;
      heading.number.textContent = count;
      heading.control.setAttribute("aria-pressed", picks.includes(id));
    }
    const names = picks.map(id => headings.get(id).title);
    result.textContent = (names.join(" + ") || "All") + " · " + matches.length
      + (matches.length === 1 ? " work" : " works");
    reset.hidden = !picks.length;
    hint.textContent = !matches.length ? "No shared works. Choose another Theme."
      : picks.length === 1 ? "Counts show works shared with " + names[0]
        : picks.length === 2 ? "Choose another Theme to start again" : "Choose one or two Themes";
    grid.replaceChildren(...matches.map(id => {
      if (!pictures.has(id)) pictures.set(id, picture(id, false));
      return pictures.get(id);
    }));
  }

  function display() {
    const wide = picks !== null && !selecting;
    rows.hidden = wide;
    sheet.hidden = !wide;
    caption.hidden = wide;
    essays.setAttribute("aria-pressed", !wide);
    all.setAttribute("aria-pressed", wide);
    essays.disabled = selecting;
    all.disabled = selecting;
    for (const more of rows.querySelectorAll(".docsViewerReport__themeMore")) more.disabled = selecting;
    if (wide) showSheet();
  }

  function choose(next) {
    picks = next;
    display();
    save();
  }

  function render(records, active) {
    selecting = active;
    headings.clear();
    filters.replaceChildren();
    caption.textContent = "";
    for (const row of records) {
      const id = row.docId;
      if (!columns.has(id)) continue;
      const control = button("Filter", "", () => toggle(id));
      appendCollectionThumbnail(control, row.thumbnailSrc);
      const number = element("span", "Count");
      control.append(element("span", "Name", row.title), number);
      filters.append(control);
      headings.set(id, { control, number, title: row.title, count: columns.get(id).count });
    }
    if (picks) picks = picks.filter(id => headings.has(id));
    all.textContent = "All " + works.size + " works";
    switcher.hidden = !headings.size;
    display();
  }

  return {
    setEdition, order, appendColumn, render,
    capture: () => picks,
    restore(saved) { picks = Array.isArray(saved) ? saved : null; },
    setSelecting(active) {
      selecting = active;
      display();
    }
  };
}
