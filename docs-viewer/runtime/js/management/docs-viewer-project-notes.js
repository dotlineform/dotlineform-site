import { mountSearchField } from "/shared/frontend/js/search-field.js";
import { createStudioWorkEditorLinks } from "../reports/studio-work-editor-links.js";
import { appendCollectionThumbnail } from "../shared/docs-collection-browsing.js";
import { catalogueWorkThumbnail } from "../shared/docs-viewer-catalogue-media.js";
import { registerCollectionNavigationLink, registerCollectionPaneLink } from "../shared/docs-viewer-collection-navigation.js";
import { fetchSelectedDocumentRows } from "../shared/docs-viewer-data.js";
import { createDocsViewerToolbarIcon } from "../shared/docs-viewer-toolbar-icon.js";
import { readProjectNotesMetadata, refreshProjectNotesMetadata } from "./docs-viewer-management-client.js";
import { loadManagedCollectionControls, showProjectNotesHost } from "./docs-viewer-management-document-reports.js";
import { buildProjectFolders } from "./docs-viewer-project-folders.js";
import { mountRowMenu, rowMenuAction } from "./docs-viewer-row-menu.js";
import { mountLocalFolderLinkActivation } from "./source-editor/local-folder-links.js";
import { defaultWorkImageSource } from "./source-editor/reference-draft.js";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const columns = {
  project: "Project", series: "Series", notes: "Notes", galleries: "Galleries", context: "Context", concepts: "Concepts"
};
const conceptLimit = 3;

// Compare equivalent Unicode spellings (e.g. decomposed Finder names). Only
// the scanned folder supplies a Finder target, never a note's authored text.
function projectRows(projects, notes) {
  const rows = projects.map(project => ({ ...project, notes: [] }));
  const byName = new Map();
  for (const row of rows) if (row.folder) byName.set(row.folder.label.normalize(), row);
  for (const note of notes.values()) {
    const row = byName.get(note.project_folder?.normalize());
    if (row) row.notes.push(note);
    else rows.push({ notes: [note], documents: [], galleries: [], concepts: [] });
  }
  for (const row of rows) {
    row.notes.sort((a, b) => collator.compare(a.title, b.title));
    row.text = {
      project: row.folder?.label ?? "",
      series: row.series?.title ?? "",
      notes: row.notes.map(note => note.title).join(" "),
      galleries: row.galleries.map(gallery => gallery.title).join(" "),
      context: row.documents.map(doc => doc.title).join(" "),
      concepts: row.concepts.map(doc => doc.title).join(" ")
    };
    row.search = Object.values(row.text).join(" ").normalize().toLocaleLowerCase();
  }
  return rows;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function indexControls(root, scrollBody, expand, noteIcon) {
  const toolbar = element("div", "docsViewerReport__toolbar");
  const refresh = element("button", "docsViewer__toolbarIconButton");
  refresh.type = "button";
  refresh.title = "Refresh projects";
  refresh.setAttribute("aria-label", refresh.title);
  refresh.append(createDocsViewerToolbarIcon(document, "docsViewer__icon--refresh-cw"));
  const search = element("input", "docsViewerReport__searchInput");
  search.type = "search";
  search.placeholder = "Filter projects";
  search.setAttribute("aria-label", search.placeholder);
  const actions = element("div");
  toolbar.append(refresh, search, actions, expand);
  const field = mountSearchField(search);
  const status = element("div", "docsViewerReport__status");
  status.setAttribute("role", "status");
  const table = element("table", "docsViewerProjects__index");
  table.setAttribute("aria-label", "Project Notes");
  const header = table.createTHead().insertRow();
  const thumbnail = element("th");
  thumbnail.scope = "col";
  thumbnail.setAttribute("aria-label", "Starred Work");
  header.append(thumbnail);
  const icons = {
    notes: noteIcon,
    series: createDocsViewerToolbarIcon(document, "docsViewer__icon--dlf-series"),
    concepts: createDocsViewerToolbarIcon(document, "docsViewer__icon--dlf-concept")
  };
  const headings = Object.entries(columns).map(([key, label]) => {
    const column = element("th");
    column.scope = "col";
    const button = element("button", "docsViewerReport__sortButton");
    button.type = "button";
    button.dataset.reportSort = key;
    if (icons[key]) {
      button.append(icons[key]);
      button.title = key === "concepts" ? "Concepts · sort by number of Concepts" : label;
    } else button.textContent = label;
    const indicator = element("span", "docsViewerReport__sortIndicator");
    indicator.setAttribute("aria-hidden", "true");
    button.append(indicator);
    column.append(button);
    header.append(column);
    return { key, label, column, button, indicator };
  });
  const finder = element("button", "docsViewer__toolbarIconButton docsViewerProjects__finder");
  finder.type = "button";
  finder.disabled = true;
  finder.append(createDocsViewerToolbarIcon(document, "docsViewer__icon--folder-open"));
  headings[0].column.prepend(finder);
  const body = table.createTBody();
  root.dataset.reportCollection = "project-notes";
  root.prepend(toolbar, status);
  scrollBody.append(table);
  return { actions, refresh, search, field, status, table, body, finder, headings };
}

function mountStarredWorkMenu(table, starredWorks, setStatus) {
  const menu = element("div");
  menu.setAttribute("aria-label", "Project actions");
  return mountRowMenu(table, "tr[data-series-id]", menu, row => {
    const ids = starredWorks.get(row.dataset.seriesId);
    if (!ids?.size) return;
    const works = ids.size === 1 ? "starred Work" : ids.size + " starred Works";
    menu.replaceChildren(rowMenuAction("copy", "Copy " + works));
    return async () => {
      const source = defaultWorkImageSource(ids);
      if (!source) return setStatus("Could not create the Work image tokens.", true);
      try {
        await navigator.clipboard.writeText(source);
      } catch (error) {
        setStatus("Could not copy the Work image tokens. " + error.message, true);
      }
    };
  });
}

/** Keep one editor for the lifetime of this pane. The first Series travels
 * in the URL. During startup only the latest subsequent choice matters.
 * Saved stars return on the same port as ordinary Docs star changes. */
function bindStudioSeriesLinks(body, setStatus, commitDocumentStar) {
  let editor;
  window.addEventListener("message", event => {
    if (!editor || event.source !== editor.tab || event.origin !== editor.origin
      || event.data !== "studio-series-browser" || !event.ports[0]) return;
    editor.port = event.ports[0];
    editor.port.onmessage = ({ data: change }) => commitDocumentStar(change);
    if (editor.pendingSeries) {
      editor.port.postMessage(editor.pendingSeries);
      editor.pendingSeries = null;
    }
  });
  body.addEventListener("click", event => {
    const link = event.target.closest("a[data-studio-series]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey
      || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!editor || editor.tab.closed) {
      const tab = window.open(link.href, "_blank");
      if (tab) editor = { tab, origin: link.origin };
      else setStatus("The Studio tab was blocked. Allow popups and retry.", true);
      return;
    }
    if (editor.port) editor.port.postMessage(link.dataset.studioSeries);
    else editor.pendingSeries = link.dataset.studioSeries;
    editor.tab.focus();
  });
}

function appendCatalogueLinks(row, studio, seriesCell, galleryCell) {
  if (row.series) {
    const link = element("a", "docsViewerReport__cellLink");
    link.href = studio.forSeries(row.series.seriesId);
    link.dataset.studioSeries = row.series.seriesId;
    link.title = "Open " + row.series.title + " in Studio";
    link.setAttribute("aria-label", link.title);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(createDocsViewerToolbarIcon(document, "docsViewer__icon--dlf-series"));
    seriesCell.append(link);
  }
  for (const gallery of row.galleries) {
    const button = element("button", "docsViewerReport__collectionButton docsViewerReport__cellLink", gallery.title);
    button.type = "button";
    button.dataset.galleryId = gallery.gallery_id;
    button.append(element("span", "docsViewerReport__subtext", "\u00a0(" + gallery.work_count + ")"));
    galleryCell.append(button);
  }
}

/** One retained index per Manage session. Note saves update the inventory in
 * memory. Only explicit Refresh replaces the folder and Catalogue snapshot. */
export async function mountProjectNotesIndex({ settings, config, reportRoot, scrollBody, expand }) {
  const { collectionProvider, managementDocumentActions, viewerUrlForDocument, main } = settings;
  const collection = { collection: config.collection };
  const hostTarget = { doc_id: config.reportHostDocId };
  const studio = createStudioWorkEditorLinks(settings.studioBaseUrl);
  const noteIcon = createDocsViewerToolbarIcon(document, "docsViewerProjects__noteIcon");
  noteIcon.style.maskImage = 'url("' + config.iconUrl + '")';
  const controls = indexControls(reportRoot, scrollBody, expand, noteIcon);
  const { body, search, refresh, status, finder } = controls;
  bindStudioSeriesLinks(body, settings.setStatus, collectionProvider.commitDocumentStar);
  mountLocalFolderLinkActivation(settings);
  let projects = [];
  let seriesIdByWork;
  let thumbnailSettings;
  const starredWorks = new Map();
  const closeStarredWorkMenu = mountStarredWorkMenu(controls.table, starredWorks, settings.setStatus);
  let rows = [];
  let sortKey = "project";
  let sortDir = "asc";
  let currentId;
  let currentLink;
  let selection;
  let sequence;
  let selected;
  let refreshed;
  const noteEntries = new Map();
  const emptyEntries = new Map();
  const paneLinks = new Map();
  const [contribution, manifest, initial] = await Promise.all([
    loadManagedCollectionControls(settings, config, { selectedProjectFolder: () => selected?.row.folder?.label }),
    collectionProvider.readCollectionManifest(config),
    readProjectNotesMetadata(settings.managementService).catch(error => ({ error }))
  ]);
  let expanded = expand.getAttribute("aria-expanded") === "true";
  const notes = new Map(manifest.docs.map(note => [note.doc_id, note]));

  function updateFinder() {
    const folder = selected && !selected.row.node.hidden ? selected.row.folder : null;
    finder.disabled = !folder;
    finder.title = folder ? "Open " + folder.label + " in Finder" : "Select a folder to open in Finder";
    finder.setAttribute("aria-label", finder.title);
    if (folder) finder.dataset.docsViewerLocalTarget = folder.localTarget;
    else delete finder.dataset.docsViewerLocalTarget;
  }

  function selectDocument(id, linkKey, reveal = true) {
    currentId = id;
    currentLink = linkKey;
    const host = id === hostTarget.doc_id ? main.querySelector("[data-project-notes-host]") : null;
    selected?.control.removeAttribute("aria-current");
    selected = linkKey ? paneLinks.get(linkKey)
      : noteEntries.get(id) || emptyEntries.get(host?.dataset.projectNotesHost);
    if (host?.dataset.projectNotesHost && !selected) showProjectNotesHost(host);
    if (selected) {
      const { control, row } = selected;
      control.setAttribute("aria-current", "true");
      if (row.choice && !expanded) row.choice.open = true;
      if (reveal && row.node.hidden) {
        search.value = "";
        filterRows();
      }
      if (reveal) {
        const visibleTarget = linkKey && !expanded ? row.node : control;
        visibleTarget.scrollIntoView({ block: "nearest", container: "nearest" });
      }
    }
    updateFinder();
  }

  async function selectEmpty(folder) {
    const opened = await managementDocumentActions.openDocument(hostTarget);
    if (!opened) return;
    const host = main.querySelector("[data-project-notes-host]");
    showProjectNotesHost(host, folder.label);
    selectDocument(hostTarget.doc_id);
  }

  function noteLink(note, label) {
    const link = element("a", "docsViewerReport__cellLink", label);
    link.href = viewerUrlForDocument(note.doc_id, collection);
    registerCollectionNavigationLink(link, () => sequence.length > 1
      ? { rows: sequence, position: sequence.findIndex(item => item.docId === note.doc_id) } : undefined);
    return link;
  }

  function paneLink(row, doc, collectionId) {
    // The same Context or Concept can occur against several projects. Keep
    // the clicked occurrence across sorting, Refresh and browser Back.
    const link = element("a", "docsViewerReport__cellLink");
    link.href = viewerUrlForDocument(doc.docId, { collection: collectionId });
    const key = doc.docId + (row.folder ? "/folder/" + row.folder.label : "/series/" + row.series.seriesId);
    paneLinks.set(key, { control: link, row });
    registerCollectionPaneLink(link, { collection: config.collection, selection: key });
    return link;
  }

  function appendDocumentLinks(row, contextCell, conceptCell) {
    contextCell.className = "docsViewerProjects__context";
    for (const doc of row.documents) {
      const link = paneLink(row, doc, "context");
      link.textContent = doc.title;
      contextCell.append(link);
    }
    for (const doc of row.concepts.slice(0, conceptLimit)) {
      const link = paneLink(row, doc, "concepts");
      link.title = doc.title || "Untitled Concept " + doc.docId;
      link.setAttribute("aria-label", link.title);
      link.append(doc.glyph || createDocsViewerToolbarIcon(document, "docsViewer__icon--dlf-concept"));
      conceptCell.append(link);
    }
    if (row.concepts.length > conceptLimit) {
      const more = element("span", "", "…");
      more.title = row.concepts.length + " Concepts in total";
      conceptCell.append(more);
    }
  }

  function showThumbnail(row) {
    if (!row.folder) return;
    const workId = starredWorks.get(row.series.seriesId)?.values().next().value;
    if (row.thumbnailWorkId === workId) return;
    row.thumbnailWorkId = workId;
    row.thumbnailCell.replaceChildren();
    if (!workId) return;
    const button = element("button");
    button.type = "button";
    button.title = row.folder.label + " · Starred Work " + workId;
    button.setAttribute("aria-label", "Select project " + row.folder.label);
    const thumbnail = catalogueWorkThumbnail(workId, row.folder.label, thumbnailSettings);
    appendCollectionThumbnail(button, thumbnail.src);
    button.addEventListener("click", event => {
      event.stopPropagation();
      row.projectControl.click();
    });
    row.thumbnailCell.append(button);
  }

  // Move the same note links and selection checkboxes between columns. The
  // folder's Finder target and the open document never change on resize.
  function placeNotes(row) {
    if (!row.notes.length) return;
    const { stack, choice, compact, noteCell, name, folder } = row;
    name.hidden = !expanded;
    row.projectControl = expanded ? name : row.summary ?? noteEntries.get(row.notes[0].doc_id).control;
    if (choice) choice.hidden = expanded;
    for (const note of row.notes) {
      const { label } = noteEntries.get(note.doc_id);
      label.classList.toggle("visually-hidden", expanded);
      if (folder && row.notes.length === 1) label.textContent = expanded ? note.title : folder.label;
    }
    if (expanded) noteCell.append(stack);
    else {
      (choice || compact).append(stack);
      if (choice && (search.disabled || selected?.row === row)) choice.open = true;
    }
  }

  function setExpanded(value) {
    expanded = value;
    rows.forEach(placeNotes);
  }

  function renderRow(row) {
    const tr = body.insertRow();
    tr.dataset.projectRow = row.folder?.label ?? "";
    if (row.series) tr.dataset.seriesId = row.series.seriesId;
    row.thumbnailCell = tr.insertCell();
    if (row.series && thumbnailSettings) showThumbnail(row);
    const folderCell = tr.insertCell();
    folderCell.className = "docsViewerProjects__project";
    const seriesCell = tr.insertCell();
    row.noteCell = tr.insertCell();
    appendCatalogueLinks(row, studio, seriesCell, tr.insertCell());
    appendDocumentLinks(row, tr.insertCell(), tr.insertCell());
    row.compact = folderCell;
    row.navigation = [];
    if (!row.folder && !row.notes.length) {
      tr.className = "docsViewerProjects__association";
      return tr;
    }
    if (!row.notes.length) {
      const button = element("button", "docsViewerProjects__empty", row.folder.label);
      button.type = "button";
      button.title = "Select " + row.folder.label + " (no Project Note)";
      button.setAttribute("aria-label", button.title);
      folderCell.append(button);
      row.projectControl = button;
      emptyEntries.set(row.folder.label, { control: button, row });
      tr.addEventListener("click", event => {
        if (!event.target.closest("a, [data-gallery-id]")) {
          selectEmpty(row.folder).catch(error => settings.setStatus(error.message, true));
        }
      });
      return tr;
    }
    row.stack = element("div", "docsViewerProjects__titles");
    if (row.notes.length > 1) {
      row.name = element("button", "", row.folder.label);
      row.name.type = "button";
      row.name.addEventListener("click", () => {
        if (currentLink || selected?.row !== row) noteEntries.get(row.notes[0].doc_id).control.click();
      });
      row.choice = element("details");
      row.summary = element("summary", "", row.folder.label + " (" + row.notes.length + ")");
      row.choice.append(row.summary);
      folderCell.append(row.name, row.choice);
    } else {
      row.name = noteLink(row.notes[0], row.folder?.label);
      if (!row.folder) {
        row.name.setAttribute("aria-label", row.notes[0].title);
        row.stack.append(element("span", "docsViewerProjects__unmatched", "No folder"));
      }
      folderCell.append(row.name);
    }
    for (const note of row.notes) {
      const item = element("div", "docsViewerProjects__note");
      const link = noteLink(note);
      const label = element("span", "", note.title);
      link.append(label, noteIcon.cloneNode());
      link.title = note.title;
      link.dataset.reportSubdocId = note.doc_id;
      noteEntries.set(note.doc_id, { control: link, row, label });
      row.navigation.push({ docId: note.doc_id, title: note.title, href: link.href });
      const leadingHost = element("span");
      const titlePrefixHost = element("span");
      const result = contribution.renderRow({
        document: note, link, leadingHost, titlePrefixHost, trailingHost: element("span")
      });
      if (result.accessibleLabels.length) {
        link.append(element("span", "visually-hidden", ", " + result.accessibleLabels.join(", ")));
      }
      link.prepend(titlePrefixHost);
      item.append(leadingHost, link);
      row.stack.append(item);
    }
    placeNotes(row);
    return tr;
  }

  function updateSequence() {
    sequence = rows.flatMap(row => row.node.hidden ? [] : row.navigation);
    selection.setVisibleDocIds(sequence.map(item => item.docId));
  }

  function filterRows() {
    const query = search.value.trim().normalize().toLocaleLowerCase();
    let count = 0;
    const galleryIds = new Set();
    for (const row of rows) {
      row.node.hidden = !row.search.includes(query);
      if (row.node.hidden) continue;
      if (row.folder) count++;
      for (const gallery of row.galleries) galleryIds.add(gallery.gallery_id);
    }
    updateSequence();
    status.textContent = refreshed
      ? count + (count === 1 ? " folder" : " folders") + " · " + sequence.length + (sequence.length === 1 ? " note" : " notes")
      : "Use Refresh projects to load the folders.";
    if (refreshed) status.append(element("span", "docsViewerProjects__galleryCount",
      " · " + galleryIds.size + (galleryIds.size === 1 ? " gallery" : " galleries")));
  }

  function sortRows() {
    const direction = sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => direction * (sortKey === "concepts"
      ? a.concepts.length - b.concepts.length
      : collator.compare(a.text[sortKey], b.text[sortKey]))
      || collator.compare(a.text.project, b.text.project)
      || collator.compare(a.text.notes, b.text.notes)
      || collator.compare(a.text.galleries, b.text.galleries)
      || collator.compare(a.text.series, b.text.series));
  }

  function updateHeadings() {
    for (const { key, label, column, button, indicator } of controls.headings) {
      const ascending = key === sortKey && sortDir === "asc";
      const field = key === "concepts" ? "number of Concepts" : label;
      button.setAttribute("aria-label", "Sort by " + field + (ascending ? " descending" : " ascending"));
      if (key === sortKey) {
        column.setAttribute("aria-sort", ascending ? "ascending" : "descending");
        button.dataset.state = "active";
        indicator.textContent = ascending ? "▲" : "▼";
      } else {
        column.removeAttribute("aria-sort");
        delete button.dataset.state;
        indicator.textContent = "";
      }
    }
  }

  function join() {
    closeStarredWorkMenu();
    rows = projectRows(projects, notes);
    sortRows();
    const docIds = rows.flatMap(row => row.notes.map(note => note.doc_id));
    contribution.notify({ type: "refresh", collection, docIds, membershipChanged: true });
    controls.actions.replaceChildren();
    selection = contribution.renderListToolbar({
      collection, reportRoot, actionContext: { collectionTarget: collection },
      host: controls.actions, actionHost: element("div"), docIds, selectionReady: true,
      refreshAndOpenDocument: target => managementDocumentActions.openDocument(target),
      selectionChanged(active) {
        search.disabled = active;
        controls.field.clearButton.disabled = active;
        if (active && !expanded) {
          for (const row of rows) if (row.choice) row.choice.open = true;
        }
      }
    });
    noteEntries.clear();
    emptyEntries.clear();
    paneLinks.clear();
    body.replaceChildren();
    for (const row of rows) row.node = renderRow(row);
    filterRows();
    selectDocument(currentId, currentLink, false);
  }

  // Keep Selected order within a Series so removing its first star reveals
  // the next one without fetching individual Works or reading the list again.
  function setStar(workId, selected) {
    const seriesId = seriesIdByWork.get(workId);
    if (!seriesId) return;
    if (selected) {
      if (!starredWorks.has(seriesId)) starredWorks.set(seriesId, new Set());
      starredWorks.get(seriesId).add(workId);
    } else {
      starredWorks.get(seriesId)?.delete(workId);
    }
    return seriesId;
  }

  async function showSnapshot({ metadata, error }) {
    if (metadata) {
      const snapshot = buildProjectFolders(metadata, collator);
      projects = snapshot.rows;
      seriesIdByWork = snapshot.seriesIdByWork;
      starredWorks.clear();
      try {
        const selected = await fetchSelectedDocumentRows(settings.workspaceConfigState.activeConfig.selectedUrl);
        for (const doc of selected) if (doc.collection === "catalogue") setStar(doc.doc_id, true);
        if (starredWorks.size) thumbnailSettings ??= await collectionProvider.readCatalogueThumbnailSettings();
      } catch (cause) {
        starredWorks.clear();
        settings.setStatus(cause.message, true);
      }
      refreshed = metadata.generated_at;
      status.title = "Projects refreshed " + refreshed;
    }
    join();
    if (error) status.textContent = error.message;
  }

  collectionProvider.subscribeDocumentStars(async change => {
    if (change.target.collection !== "catalogue" || !seriesIdByWork) return;
    const seriesId = setStar(change.target.doc_id, change.selected);
    if (!seriesId) return;
    try {
      if (change.selected) thumbnailSettings ??= await collectionProvider.readCatalogueThumbnailSettings();
      for (const row of rows) if (row.series?.seriesId === seriesId) showThumbnail(row);
    } catch (error) {
      settings.setStatus(error.message, true);
    }
  });
  collectionProvider.subscribeDocumentChanges(change => {
    if (change.target.collection !== collection.collection) return;
    const previous = notes.get(change.target.doc_id);
    if (previous && !change.deleted && previous.title === change.record.title
      && previous.draft === change.record.draft && previous.project_folder === change.record.project_folder) return;
    if (change.deleted) notes.delete(change.target.doc_id);
    else notes.set(change.target.doc_id, change.record);
    join();
  });
  updateHeadings();
  body.addEventListener("click", event => {
    const button = event.target.closest("[data-gallery-id]");
    if (button) settings.openPanelGallery(button.dataset.galleryId, button, body)
      .catch(error => settings.setStatus(error.message, true));
  });
  for (const { key, button } of controls.headings) {
    button.addEventListener("click", () => {
      sortDir = sortKey === key && sortDir === "asc" ? "desc" : "asc";
      sortKey = key;
      updateHeadings();
      sortRows();
      body.replaceChildren(...rows.map(row => row.node));
      updateSequence();
      scrollBody.scrollTop = 0;
    });
  }
  search.addEventListener("input", () => {
    scrollBody.scrollTop = 0;
    filterRows();
    updateFinder();
  });
  refresh.addEventListener("click", async () => {
    refresh.disabled = true;
    status.textContent = "Refreshing projects…";
    try {
      await showSnapshot(await refreshProjectNotesMetadata(settings.managementService));
    } catch (error) {
      status.textContent = error.message;
    } finally {
      refresh.disabled = false;
    }
  });
  await showSnapshot(initial);
  return { selectDocument, setExpanded };
}
