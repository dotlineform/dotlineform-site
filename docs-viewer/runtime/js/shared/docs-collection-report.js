import { mountSearchField } from "/shared/frontend/js/search-field.js";
import { createDocsViewerToolbarIcon } from "./docs-viewer-toolbar-icon.js";
import { CATALOGUE_VIEWS } from "./docs-viewer-router.js";
import { mountDocsViewerPaginationControl } from "./docs-viewer-pagination-control.js";
import { registerCollectionNavigationLink } from "./docs-viewer-collection-navigation.js";
import { createDocsCollectionReportState } from "./docs-collection-report-state.js";
import { fetchDocsCollectionManifest, fetchSelectedDocumentRows } from "./docs-viewer-data.js";
import { normalizeDocsCollectionFilterValue } from "./docs-collection-report-filter.js";
import { renderDocumentLabel } from "./docs-viewer-render.js";
import {
  CATALOGUE_DISCOVERY_SIZE,
  COLLECTION_ADDED_SORT,
  COLLECTION_PAGE_SIZE,
  COLLECTION_PALACE_SORT,
  COLLECTION_RANDOM_SORT,
  COLLECTION_SEARCH_DELAY_MS,
  COLLECTION_TITLE_SORT,
  appendCollectionThumbnail,
  catalogueDiscoveryRows,
  catalogueRandomIndex,
  catalogueShuffleFileOrder,
  createCatalogueGallerySearch,
  createCollectionBrowsingData,
  createCollectionPager,
  loadCatalogueCollectionThumbnailSettings,
  savedCatalogueDiscovery,
  shuffleCatalogueWorks,
  usesContextList
} from "./docs-collection-browsing.js";
import { catalogueDiscoveryMediaPresentation } from "./docs-viewer-catalogue-media.js";

const CATALOGUE_LIST_SIZE = 64;
const CATALOGUE_DISCOVERY_COLUMNS = 8;
const CATALOGUE_GALLERY_WIDTH = CATALOGUE_DISCOVERY_COLUMNS * 64 + (CATALOGUE_DISCOVERY_COLUMNS - 1) * 8;

const alternateSortActions = {
  [COLLECTION_PALACE_SORT]: { icon: "castle", label: "Sort by Palace", returnLabel: "Sort A–Z" },
  [COLLECTION_RANDOM_SORT]: { icon: "dices", label: "Shuffle", returnLabel: "Sorted randomly. Switch to title A–Z." },
  [COLLECTION_ADDED_SORT]: { icon: "clock-3", label: "Sorted by title A–Z. Switch to Last added.", returnLabel: "Sorted by last added. Switch to title A–Z." }
};

/**
 * Controls for the current Manage toolbar and its row contributions.
 * @typedef {Object} DocsCollectionReportListControls
 * @property {function(boolean): void} setReady
 * @property {function(): void} project
 */

/**
 * Optional caller-owned composition for one shared collection report.
 *
 * Render callbacks receive detached hosts that enter the document only when
 * populated. `notify` receives explicit collection-scoped mount, state,
 * complete-inventory IDs and unmount events.
 * Manage supplies its local list controller; public browsing has no edit or
 * selection bookkeeping. Document navigation belongs to the shared reader.
 *
 * @typedef {Object} DocsCollectionReportContribution
 * @property {function(Object): void} [notify]
 * @property {function(Object): (Object|void)} [renderRow]
 * @property {function(Object): (DocsCollectionReportListControls|void)} [renderListToolbar]
 * @property {function(): *} [captureListState] Optional JSON-safe list restoration state.
 * @property {function(*): void} [restoreListState] Restore a previously captured caller state.
 * @property {function(Object): Object} createListManagement Manage-owned data, updates and refresh.
 * @property {boolean} [paginationDefault] Opt into the pagination toggle with this initial mode.
 * @property {function(Object): Object} [mountCatalogueLinkCopy] Manage-only menu for Catalogue searches and shortcuts.
 */

var filterIdSequence = 0;

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function contributionCallback(contribution, name) {
  return contribution && typeof contribution[name] === "function"
    ? contribution[name]
    : null;
}

function collectionId(record) {
  return record.collection;
}

function collectionTitle(record) {
  return record.title;
}

/** Select shared capabilities independently of the current page-display choice. */
function collectionBrowsingFeatures(collection, managementContext, publicReader) {
  var contextList = collection.collection === "context";
  var publicPaginationToggle = publicReader && (contextList || collection.collection === "library");
  var boundedBrowsing = publicPaginationToggle || contextList || collection.collection === "catalogue"
    || collection.collectionType === "book-collection";
  var sortControl = !["themes", "moments"].includes(collection.collection) && (managementContext || collection.collection !== "texts");
  return { pagination: boundedBrowsing, publicPaginationToggle, sortControl };
}

function collectionItemsLabel(collection) {
  return usesContextList(collectionId(collection)) ? "documents" : collectionTitle(collection);
}

function collectionTarget(collection) {
  return {
    collection: collection
  };
}

function contributionEvent(context, collectionIdValue, detail) {
  var contribution = context && context.resolvedCollectionReportContribution;
  var notify = contributionCallback(contribution, "notify");
  if (!notify) return;
  notify(Object.assign({
    access: context && context.managementContext ? "manage" : "public",
    collection: collectionTarget(collectionIdValue)
  }, detail || {}));
}

function notifyContribution(state, detail) {
  var notify = contributionCallback(state.contribution, "notify");
  if (!notify) return;
  notify(Object.assign({
    access: state.managementContext ? "manage" : "public",
    collection: collectionTarget(state.collectionId)
  }, detail || {}));
}

function collectionSequenceForRow(state, docId) {
  if (!state.readingRows) {
    var rows = state.sectionNavigation ? state.sectionNavigation.readingRows() : state.documentMatches;
    state.readingRows = rows ? rows.map(({ docId, href, title }) => ({ docId, href, title })) : [];
  }
  if (state.readingRows.length < 2) return;
  var position = state.readingRows.findIndex(row => row.docId === docId);
  if (position >= 0) return { rows: state.readingRows, position: position };
}

function appendDocRow(state, doc, reserveThumbnailSpace, rowsNode, thumbnailLoading, index) {
  var item = createDocRow(doc, reserveThumbnailSpace, thumbnailLoading,
    state.collection.collectionType !== "curated-book", state.themeIndex?.appendCover);
  if (state.momentsToggle) {
    // Follow A–Z position on the 8 × 8 sheet, independent of the visible column count.
    item.link.style.setProperty("--form-column", index % 8);
    item.link.style.setProperty("--form-row", Math.floor(index / 8) % 8);
    item.link.title = item.titleText.textContent;
    item.link.setAttribute("aria-label", item.link.title);
  }
  if (doc.workId && doc.record.work_marker) {
    const medium = doc.record.work_marker;
    const label = document.createElement("span");
    label.className = "visually-hidden";
    label.textContent = ", " + medium;
    item.titleText.append(catalogueMarker(medium), label);
  }
  registerCollectionNavigationLink(item.link, function () { return collectionSequenceForRow(state, doc.docId); });
  if (state.momentsToggle || catalogueDiscoveryActive(state) || state.starFilterReturn) rememberCollectionLinkFocus(item.link);
  contributeDocRow(state, item, doc);
  state.themeIndex?.appendColumn(item, doc);
  rowsNode.appendChild(item.row);
  return item;
}

function rememberCollectionLinkFocus(link) {
  link.addEventListener("click", event => {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      link.focus({ preventScroll: true });
    }
  });
}

function createRowContributionHosts() {
  var leadingHost = document.createElement("span");
  leadingHost.className = "docsViewerReport__rowContribution docsViewerReport__rowContribution--leading";
  leadingHost.dataset.reportContributionHost = "row-leading";

  var titlePrefixHost = document.createElement("span");
  titlePrefixHost.className = "docsViewerReport__rowContribution docsViewerReport__rowContribution--titlePrefix";
  titlePrefixHost.dataset.reportContributionHost = "title-prefix";

  var trailingHost = document.createElement("span");
  trailingHost.className = "docsViewerReport__rowContribution docsViewerReport__rowContribution--trailing";
  trailingHost.dataset.reportContributionHost = "row-trailing";
  return { leadingHost, titlePrefixHost, trailingHost };
}

function createDocRow(doc, reserveThumbnailSpace, thumbnailLoading, showSubtitle, appendCover) {
  var row = document.createElement("li");
  row.className = "docsViewerReport__row";
  row.dataset.reportSubdocId = doc.docId;

  var title = document.createElement("a");
  title.className = "docsViewerReport__cellLink docsViewerReport__collectionButton";
  title.href = doc.href;
  if (appendCover) appendCover(title, doc);
  else if (reserveThumbnailSpace) appendCollectionThumbnail(title, doc.workThumbnail?.src || doc.thumbnailSrc || undefined,
    thumbnailLoading);

  var titleText = document.createElement("span");
  titleText.className = "docsViewerReport__title";
  if (showSubtitle && doc.record.subtitle) {
    titleText.innerHTML = renderDocumentLabel(doc.title, doc.record.subtitle, doc.record.subtitle_list_style);
  } else {
    titleText.textContent = doc.title;
  }

  title.appendChild(titleText);
  row.append(title);
  return { row, link: title, titleText, ...createRowContributionHosts(), hasLeadingContent: false };
}

function contributeDocRow(state, item, doc) {
  var { row, link, titleText, accessibleTitle = titleText.textContent, leadingHost, titlePrefixHost, trailingHost } = item;
  leadingHost.replaceChildren();
  titlePrefixHost.replaceChildren();
  trailingHost.replaceChildren();
  var renderRow = contributionCallback(state.contribution, "renderRow");
  var rowResult = renderRow ? renderRow({
    collection: collectionTarget(state.collectionId),
    document: doc.record,
    link: link,
    leadingHost: leadingHost,
    titlePrefixHost: titlePrefixHost,
    trailingHost: trailingHost
  }) : null;
  if (titlePrefixHost.childNodes.length) link.insertBefore(titlePrefixHost, titleText);
  var accessibleLabels = rowResult && Array.isArray(rowResult.accessibleLabels)
    ? rowResult.accessibleLabels.map(cleanString).filter(Boolean)
    : [];
  if (accessibleLabels.length) {
    link.setAttribute("aria-label", [accessibleTitle].concat(accessibleLabels).join(", "));
  }
  item.hasLeadingContent = leadingHost.childNodes.length > 0;
  if (item.hasLeadingContent) row.prepend(leadingHost);
  if (trailingHost.childNodes.length) row.appendChild(trailingHost);
}

function bindMediaOpen(state, button, mediaTarget, view) {
  function releaseGallery() {
    if (state.galleryView !== view) return;
    state.galleryView = undefined;
    syncCatalogueRoute(state);
  }
  async function open() {
    var isCurrent = function () { return state.mounted && state.root.contains(button); };
    state.statusNode.textContent = "";
    state.statusNode.hidden = true;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    let opened = false;
    try {
      opened = await state.openMediaTarget({
        mediaTarget,
        onRelease: view ? releaseGallery : undefined,
        invocationControl: button,
        documentTarget: { docId: state.parentDocId },
        isCurrentDocument: isCurrent
      });
    } catch (error) {
      if (isCurrent()) {
        state.statusNode.textContent = error.message || "Media View could not open.";
        state.statusNode.hidden = false;
      }
    } finally {
      if (view) {
        if (opened) {
          state.galleryView = view;
          syncCatalogueRoute(state);
        } else releaseGallery();
      }
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }
  button.addEventListener("click", open);
  return open;
}

function catalogueMarker(name) {
  const icon = createDocsViewerToolbarIcon(document, "docsViewerReport__catalogueMarker");
  icon.dataset.marker = name;
  return icon;
}

function appendGalleryRow(state, gallery, list = state.rowsNode) {
  var row = document.createElement("li");
  row.className = "docsViewerReport__row docsViewerReport__galleryRow";
  var button = document.createElement("button");
  button.type = "button";
  button.className = "docsViewerReport__collectionButton docsViewerReport__galleryButton";
  var title = document.createElement("strong");
  title.textContent = gallery.title;
  button.append(createDocsViewerToolbarIcon(document, "docsViewerReport__galleryIcon"), title);
  var label = "Open Gallery " + gallery.title;
  if (gallery.marker) {
    button.appendChild(catalogueMarker(gallery.marker));
  }
  if (gallery.description) {
    var description = document.createElement("span");
    description.className = "docsViewerReport__galleryDescription";
    description.textContent = gallery.description;
    button.appendChild(description);
    label += ", " + gallery.description;
  }
  if (gallery.matchCount) {
    var count = document.createElement("span");
    count.className = "docsViewerReport__galleryMatchCount";
    count.textContent = gallery.matchCount + (gallery.matchCount === 1 ? " matching work" : " matching works");
    button.appendChild(count);
    label += ", " + count.textContent;
  }
  button.setAttribute("aria-label", label);
  bindMediaOpen(state, button, { kind: "catalogue-gallery", id: gallery.galleryId });
  row.appendChild(button);
  list.appendChild(row);
}

function renderAlbumList(state) {
  const list = state.albumList;
  const search = state.gallerySearch;
  list.replaceChildren();
  if (search?.albums?.length) {
    for (const album of search.albums) appendGalleryRow(state, album, list);
  } else {
    const status = document.createElement("li");
    status.textContent = search?.error || (search?.albums ? "No albums." : "Loading albums…");
    list.appendChild(status);
  }
}

function albumsActive(state) {
  return Boolean(state.albumList && !state.albumList.hidden);
}

function syncCatalogueRoute(state) {
  if (!state.catalogueRoute) return;
  const view = state.galleryView || (albumsActive(state) ? "albums" : undefined);
  state.catalogueRoute.replace(view ? { view } : { query: catalogueSearchQuery(state).trim() });
}

function setAlbumsOpen(state, open) {
  state.albumButton.setAttribute("aria-expanded", String(open));
  state.albumButton.classList.toggle("is-active", open);
  state.albumList.hidden = !open;
  state.tableNode.hidden = open;
  if (open && state.gallerySearch) {
    renderAlbumList(state);
    loadGallerySearch(state, state.gallerySearch);
  }
  setIndexAction(state, open ? state.toggleAlbums : null);
}

function mountAlbumList(state, albums, remembered) {
  albums.setAttribute("aria-expanded", "false");
  const list = document.createElement("ul");
  list.className = "docsViewerReport__rows docsViewerReport__albumList";
  list.id = state.filterInputNode.id + "-albums";
  list.setAttribute("aria-label", "Albums");
  list.hidden = true;
  albums.setAttribute("aria-controls", list.id);
  state.toggleAlbums = function () {
    const entering = list.hidden;
    if (entering) state.albumPosition = remembered.capturePosition();
    setAlbumsOpen(state, entering);
    updateCollectionControls(state);
    syncCatalogueRoute(state);
    albums.focus({ preventScroll: true });
    remembered.applyPosition(entering ? null : state.albumPosition);
    remembered.save();
  };
  albums.addEventListener("click", state.toggleAlbums);
  state.albumButton = albums;
  state.albumList = list;
  state.filterToolbarNode.after(list);
}

function mountCatalogueGalleryShortcuts(state, hasAlbumList, remembered) {
  var shortcuts = document.createElement("fieldset");
  shortcuts.className = "docsViewerReport__galleryShortcuts";
  shortcuts.disabled = true;
  var legend = document.createElement("legend");
  legend.className = "visually-hidden";
  legend.textContent = "Catalogue Galleries";
  shortcuts.appendChild(legend);
  state.galleryOpeners = new Map();
  for (const { view, galleryId, label, marker } of CATALOGUE_VIEWS) {
    if (!galleryId && !hasAlbumList) continue;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "docsViewer__toolbarIconButton";
    button.title = galleryId ? "Open " + label + " Gallery" : label;
    button.setAttribute("aria-label", button.title);
    button.appendChild(catalogueMarker(marker));
    if (galleryId) {
      const open = bindMediaOpen(state, button, { kind: "catalogue-gallery", id: galleryId }, view);
      state.galleryOpeners.set(view, open);
    } else {
      mountAlbumList(state, button, remembered);
    }
    shortcuts.appendChild(button);
  }
  state.filterToolbarNode.appendChild(shortcuts);
  return shortcuts;
}

function renderFilterShell(collection) {
  var toolbar = document.createElement("div");
  toolbar.className = "docsViewerReport__toolbar docsViewerReport__collectionFilterToolbar";
  toolbar.dataset.docsCollectionFilters = "true";
  var catalogue = collectionId(collection) === "catalogue";
  if (!catalogue && collectionId(collection) !== "concepts") {
    return { toolbarNode: toolbar, inputNode: null, clearNode: null };
  }
  filterIdSequence += 1;
  var searchId = "docs-collection-title-filter-" + collectionId(collection) + "-" + filterIdSequence;
  var searchLabel = document.createElement("label");
  searchLabel.className = "docsViewerReport__selectLabel visually-hidden";
  searchLabel.htmlFor = searchId;
  if (!catalogue) searchLabel.textContent = "Filter Concepts";

  var search = document.createElement("span");
  search.className = "docsViewerReport__search";
  var input = document.createElement("input");
  input.className = "docsViewerReport__searchInput";
  input.id = searchId;
  input.type = "search";
  input.autocomplete = "off";
  input.spellcheck = false;
  if (!catalogue) input.placeholder = "Filter Concepts";

  search.appendChild(input);
  var clear = mountSearchField(input).clearButton;
  if (!catalogue) {
    clear.title = "Clear Concepts filter";
    clear.setAttribute("aria-label", clear.title);
  }

  toolbar.appendChild(searchLabel);
  toolbar.appendChild(search);
  return {
    clearNode: clear,
    inputNode: input,
    toolbarNode: toolbar
  };
}

function appendToolbarToggle(toolbar, iconClass) {
  var button = document.createElement("button");
  button.type = "button";
  button.className = "docsViewer__toolbarIconButton";
  button.appendChild(createDocsViewerToolbarIcon(document, iconClass));
  toolbar.appendChild(button);
  return button;
}

function updateGridToggle(button, gridActive, gridName) {
  button.title = gridActive ? "Switch to List view" : "Switch to " + gridName + " view";
  button.setAttribute("aria-label", button.title);
  button.firstElementChild.classList.toggle("docsViewer__icon--list", gridActive);
  button.firstElementChild.classList.toggle("docsViewer__icon--layout-grid", !gridActive);
}

function renderShell(context, collection, features) {
  var root = context.reportRoot;
  clearNode(root);
  root.dataset.reportColumns = "1";
  root.dataset.reportCollection = collectionId(collection);

  var filters = renderFilterShell(collection);
  var status = document.createElement("p");
  status.className = "docsViewerReport__status visually-hidden";
  status.setAttribute("aria-live", "polite");
  status.setAttribute("role", "status");
  status.hidden = Boolean(context.managementContext);

  var table = document.createElement("div");
  table.className = "docsViewerReport__table";

  var rows = document.createElement("ul");
  rows.className = "docsViewerReport__rows";
  rows.setAttribute("aria-label", collectionItemsLabel(collection));
  if (["concepts", "moments"].includes(collectionId(collection))) rows.setAttribute("role", "list");

  table.appendChild(rows);
  var momentsToggle = null;
  if (collectionId(collection) === "moments") {
    filters.toolbarNode.classList.add("docsViewer__momentsToolbar");
    momentsToggle = appendToolbarToggle(filters.toolbarNode, "docsViewer__icon--list");
  } else {
    root.appendChild(filters.toolbarNode);
  }
  root.appendChild(status);
  root.appendChild(table);

  var shuffle = null;
  var discoveryMedia = null;
  var resetDiscoveryList = null;
  var discoveryGrid = null;
  var galleryToggle = null;
  var starFilterToggle = null;
  if (["library", "catalogue"].includes(collectionId(collection))) {
    starFilterToggle = appendToolbarToggle(filters.toolbarNode, "docsViewer__icon--star");
    starFilterToggle.title = collectionId(collection) === "library" ? "Selected Documents" : "Selected Works";
    starFilterToggle.setAttribute("aria-label", starFilterToggle.title);
  }
  if (collectionId(collection) === "catalogue") {
    status.classList.remove("visually-hidden");
    shuffle = document.createElement("button");
    shuffle.type = "button";
    shuffle.className = "docsViewer__toolbarIconButton";
    shuffle.title = "Shuffle";
    shuffle.setAttribute("aria-label", shuffle.title);
    shuffle.appendChild(createDocsViewerToolbarIcon(shuffle.ownerDocument, "docsViewer__icon--dices"));
    filters.toolbarNode.appendChild(shuffle);
    galleryToggle = appendToolbarToggle(filters.toolbarNode, "docsViewer__icon--layout-grid");
    resetDiscoveryList = document.createElement("button");
    resetDiscoveryList.type = "button";
    resetDiscoveryList.className = "docsViewer__toolbarIconButton";
    resetDiscoveryList.title = "Reset to default order";
    resetDiscoveryList.setAttribute("aria-label", resetDiscoveryList.title);
    resetDiscoveryList.appendChild(createDocsViewerToolbarIcon(document, "docsViewer__icon--clock-3"));
    filters.toolbarNode.appendChild(resetDiscoveryList);
    discoveryGrid = document.createElement("div");
    discoveryGrid.className = "docsViewerReport__discoveryGrid";
    discoveryGrid.setAttribute("role", "group");
    discoveryGrid.hidden = true;
    table.appendChild(discoveryGrid);
    if (typeof context.openMediaPresentation === "function") {
      discoveryMedia = document.createElement("button");
      discoveryMedia.type = "button";
      discoveryMedia.className = "docsViewer__toolbarIconButton";
      discoveryMedia.title = "Open selection in Media View";
      discoveryMedia.setAttribute("aria-label", discoveryMedia.title);
      discoveryMedia.appendChild(createDocsViewerToolbarIcon(document, "docsViewer__icon--images"));
      filters.toolbarNode.appendChild(discoveryMedia);
    }
  }
  var hexagramToggle = null;
  var tintToggle = null;
  var collectionSort = null;
  if (features.sortControl) {
    collectionSort = document.createElement("button");
    collectionSort.type = "button";
    collectionSort.className = "docsViewer__toolbarIconButton docsViewerReport__collectionSortButton";
  }
  if (collectionId(collection) === "concepts") {
    hexagramToggle = appendToolbarToggle(filters.toolbarNode, "docsViewer__icon--dlf-hexagram-62");
    tintToggle = appendToolbarToggle(filters.toolbarNode, "docsViewer__icon--swatch-book");
    var infoLink = document.createElement("a");
    infoLink.className = "docsViewer__toolbarIconButton";
    infoLink.href = context.collectionProvider.documentHref({ collection: "context", doc_id: "d-20261130-215408-c3ede8" });
    infoLink.title = "About concept hexagrams";
    infoLink.setAttribute("aria-label", infoLink.title);
    infoLink.appendChild(createDocsViewerToolbarIcon(document, "docsViewer__icon--info"));
    var palaceControls = document.createElement("span");
    palaceControls.className = "docsViewerReport__palaceControls";
    palaceControls.append(collectionSort, infoLink);
    filters.toolbarNode.appendChild(palaceControls);
  } else if (collectionSort) {
    filters.toolbarNode.appendChild(collectionSort);
  }

  return {
    shuffleNode: shuffle,
    discoveryMediaNode: discoveryMedia,
    resetDiscoveryList,
    discoveryGrid,
    galleryToggle,
    starFilterToggle,
    momentsToggle,
    hexagramToggle,
    tintToggle,
    collectionSortNode: collectionSort,
    filterClearNode: filters.clearNode,
    filterInputNode: filters.inputNode,
    filterToolbarNode: filters.toolbarNode,
    rowsNode: rows,
    statusNode: status,
    tableNode: table
  };
}

function updateFilterControls(state) {
  if (!state.filterInputNode) return;
  if (state.filterInputNode.value !== state.query) state.filterInputNode.value = state.query;
  state.linkCopy?.update(catalogueSearchQuery(state));
}

// Selected Works searches only the Work list. A normal Catalogue link would also return Galleries.
function catalogueSearchQuery(state) {
  return state.starFilterReturn ? "" : state.query;
}

function catalogueDiscoveryActive(state) {
  return state.collectionId === "catalogue" && !state.starFilterReturn && !normalizeDocsCollectionFilterValue(state.query);
}

function catalogueGalleryActive(state) {
  return state.galleryPreferred && state.galleryFits && !state.selectionActive && catalogueDiscoveryActive(state);
}

function visibleDocuments(state, discoveryActive) {
  if (state.themeIndex) return state.themeIndex.order(state.browsingData.rows);
  if (discoveryActive) {
    if (catalogueGalleryActive(state)) return [];
    return state.listDiscovery.selection ??= state.browsingData.project("", COLLECTION_ADDED_SORT).slice(0, CATALOGUE_LIST_SIZE);
  }
  var rows = state.browsingData.project(state.query, state.sortMode);
  if (state.starFilterReturn) return rows.filter(row => state.starredDocIds.has(row.docId));
  return state.sectionNavigation ? state.sectionNavigation.project(rows) : rows;
}

async function loadCataloguePass(state, discovery, controls) {
  state.shufflePending = controls;
  updateCollectionControls(state);
  try {
    var source = state.browsingData.project("", COLLECTION_ADDED_SORT);
    var rows = await shuffleCatalogueWorks(source, controls.files[controls.fileIndex]);
    if (!state.mounted || state.shufflePending !== controls) return;
    var start = controls.start ?? catalogueRandomIndex(rows.length);
    discovery.pass = { controls: { ...controls, start }, rows };
    discovery.error = "";
    return true;
  } catch (error) {
    if (!state.mounted || state.shufflePending !== controls) return;
    discovery.error = error.message;
    return false;
  } finally {
    if (state.shufflePending === controls) state.shufflePending = null;
  }
}

async function shuffleCatalogueList(state, remembered) {
  if (state.shuffleNode.disabled) return;
  var gallery = catalogueGalleryActive(state);
  var discovery = gallery ? state.galleryDiscovery : state.listDiscovery;
  var pass = discovery.pass;
  var controls = pass?.controls;
  var count = state.browsingData.rows.length;
  var size = gallery ? CATALOGUE_DISCOVERY_SIZE : CATALOGUE_LIST_SIZE;
  var offset = controls ? controls.offset + size : 0;
  var withinPass = controls && (gallery ? offset + size <= count : offset < count);
  var next = withinPass ? { ...controls, offset } : discovery.pendingPass;
  if (!next) {
    next = controls && controls.fileIndex + 1 < controls.files.length
      ? { files: controls.files, fileIndex: controls.fileIndex + 1, offset: 0 }
      : { files: catalogueShuffleFileOrder(), fileIndex: 0, offset: 0 };
  }
  if (withinPass && pass.rows) {
    pass.controls = next;
  } else {
    var loaded = await loadCataloguePass(state, discovery, next);
    if (loaded === undefined) return;
    if (!loaded) {
      if (!withinPass) discovery.pendingPass = next;
      updateReportStatus(state);
      updateCollectionControls(state);
      return;
    }
    discovery.pendingPass = null;
  }
  if (!state.mounted) return;
  var remaining = discovery.pass.rows.length - discovery.pass.controls.offset;
  var selection = catalogueDiscoveryRows(discovery.pass.rows, discovery.pass.controls, Math.min(size, remaining));
  if (gallery) discovery.columns = [selection, ...discovery.columns.slice(0, CATALOGUE_DISCOVERY_COLUMNS - 1)];
  else discovery.selection = selection;
  state.listNeedsRender = true;
  if (catalogueDiscoveryActive(state) && state.root.dataset.reportState === "list") {
    renderListProjectionContained(state, "catalogue-shuffle");
  } else {
    updateCollectionControls(state);
  }
  remembered.save();
}

function discoverySequenceForCell(state, column, cellIndex) {
  var columns = state.galleryDiscovery.columns;
  var rows = [];
  var position = -1;
  for (const current of columns) {
    current.forEach(({ docId, href, title }, index) => {
      if (rows.at(-1)?.docId !== docId) rows.push({ docId, href, title });
      if (current === column && index === cellIndex) position = rows.length - 1;
    });
  }
  if (rows.length > 1 && position >= 0) return { rows, position };
}

function renderDiscoveryColumns(state) {
  var grid = state.discoveryGrid;
  var columns = state.galleryDiscovery.columns;
  var rendered = state.renderedDiscoveryColumns;
  for (const [column, root] of rendered) {
    if (columns.includes(column)) continue;
    root.remove();
    rendered.delete(column);
  }
  var next = grid.firstElementChild;
  for (const column of columns) {
    var root = rendered.get(column);
    if (!root) {
      root = grid.ownerDocument.createElement("ul");
      root.className = "docsViewerReport__discoveryColumn docsViewerReport__rows";
      column.forEach((doc, index) => {
        var item = createDocRow(doc, true);
        item.link.setAttribute("aria-label", doc.title || doc.docId);
        registerCollectionNavigationLink(item.link, () => discoverySequenceForCell(state, column, index));
        rememberCollectionLinkFocus(item.link);
        root.appendChild(item.row);
      });
      rendered.set(column, root);
    }
    if (root !== next) grid.insertBefore(root, next);
    next = root.nextElementSibling;
  }
}

function loadGallerySearch(state, search) {
  if (search.pending || search.project || search.error) return;
  search.pending = true;
  function finish() {
    search.pending = false;
    if (!state.mounted || state.gallerySearch !== search) return;
    if (albumsActive(state)) renderAlbumList(state);
    if (!state.selectionActive && state.root.dataset.reportState === "list"
      && state.searchTimer === null && normalizeDocsCollectionFilterValue(catalogueSearchQuery(state))) {
      var focused = state.rowsNode.contains(document.activeElement) && document.activeElement;
      var workId = focused && focused.closest("[data-report-subdoc-id]")?.dataset.reportSubdocId;
      if (renderListProjectionContained(state, "gallery-search-loaded") && workId) {
        var row = state.rowsNode.querySelector('[data-report-subdoc-id="' + CSS.escape(workId) + '"]');
        (row?.querySelector(".docsViewerReport__collectionButton") || state.filterInputNode).focus({ preventScroll: true });
      }
    }
  }
  Promise.resolve().then(search.read).then(createCatalogueGallerySearch).then(function (result) {
    Object.assign(search, result);
    finish();
  }, function (error) {
    search.error = error.message ? "Gallery search could not load. " + error.message : "Gallery search could not load.";
    finish();
  });
}

function gallerySearchPending(state) {
  return Boolean(state.gallerySearch?.pending && normalizeDocsCollectionFilterValue(catalogueSearchQuery(state)));
}

function bindFilterControls(state) {
  state.filterInputNode?.addEventListener("input", function () {
    if (!state.mounted || state.selectionActive) return;
    if (albumsActive(state)) setAlbumsOpen(state, false);
    state.query = state.filterInputNode.value;
    state.linkCopy?.update(catalogueSearchQuery(state));
    cancelCollectionSearch(state);
    state.listNeedsRender = true;
    if (!normalizeDocsCollectionFilterValue(state.query)) {
      if (state.collectionId === "catalogue" && !state.starFilterReturn) state.sortMode = COLLECTION_TITLE_SORT;
      state.pageIndex = 0;
      renderListProjectionContained(state, "collection-search-clear");
      return;
    }
    state.searchTimer = setTimeout(function () {
      state.searchTimer = null;
      if (!state.mounted) return;
      state.pageIndex = 0;
      if (state.root.dataset.reportState === "list") {
        renderListProjectionContained(state, "collection-search");
      }
    }, COLLECTION_SEARCH_DELAY_MS);
    updateCollectionControls(state);
  });
}

/** Navigate rendered results without changing management selection. */
function bindCollectionKeyboardNavigation(state) {
  function onKeyDown(event) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      || !state.mounted || !state.manifestLoaded || state.root.dataset.reportState !== "list") return;
    if (!["ArrowDown", "ArrowUp", "Escape"].includes(event.key)) return;

    if (event.target === state.filterInputNode) {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      event.stopPropagation();
      if (state.searchTimer !== null) {
        cancelCollectionSearch(state);
        if (!renderListProjectionContained(state, "collection-keyboard-search")) return;
      }
      if (albumsActive(state)) {
        state.albumList.querySelector("button")?.focus();
        return;
      }
      var rows = state.discoveryGrid && !state.discoveryGrid.hidden ? state.discoveryGrid : state.tableNode;
      rows.querySelector(".docsViewerReport__rows:not([hidden]) .docsViewerReport__collectionButton")?.focus();
      return;
    }

    var link = event.target.closest(".docsViewerReport__collectionButton");
    if (!link || !(state.tableNode.contains(link) || state.albumList?.contains(link)) || (event.key === "Escape" && !state.filterInputNode)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      state.filterInputNode?.focus();
      return;
    }
    if (state.sectionNavigation?.usesTreeRows()) {
      var links = Array.from(state.rowsNode.querySelectorAll(".docsViewerReport__collectionButton"));
      var next = links[links.indexOf(link) + (event.key === "ArrowUp" ? -1 : 1)];
      if (next) next.focus();
      else if (event.key === "ArrowUp") state.filterInputNode?.focus();
      return;
    }
    var row = link.parentElement;
    var up = event.key === "ArrowUp";
    var adjacent = up ? row.previousElementSibling : row.nextElementSibling;
    if (!adjacent && catalogueGalleryActive(state) && state.discoveryGrid.contains(row)) {
      var column = row.parentElement;
      adjacent = up ? column.previousElementSibling?.lastElementChild : column.nextElementSibling?.firstElementChild;
    }
    if (adjacent) {
      adjacent.querySelector(".docsViewerReport__collectionButton")?.focus();
    } else if (up) {
      state.filterInputNode?.focus();
    }
  }

  state.root.addEventListener("keydown", onKeyDown);
  return function () { state.root.removeEventListener("keydown", onKeyDown); };
}

function cancelCollectionSearch(state) {
  if (state.searchTimer !== null) {
    clearTimeout(state.searchTimer);
    state.searchTimer = null;
    state.pageIndex = 0;
  }
}

function selectionReady(state) {
  return state.manifestLoaded && state.searchTimer === null && !state.shufflePending && !state.starsPending && !gallerySearchPending(state)
    && !catalogueGalleryActive(state);
}

function updateCollectionControls(state, pageIndex = state.pageIndex) {
  var pending = state.searchTimer !== null || !state.manifestLoaded || state.starsPending;
  var locked = state.selectionActive;
  var discoveryActive = catalogueDiscoveryActive(state);
  var gallery = catalogueGalleryActive(state);
  var albums = albumsActive(state);
  if (state.listToolbarNode) state.listToolbarNode.hidden = albums;
  if (state.filterInputNode) {
    state.filterInputNode.disabled = !state.manifestLoaded || locked || state.starsPending;
    state.filterClearNode.disabled = state.filterInputNode.disabled;
  }
  if (state.galleryShortcuts) state.galleryShortcuts.disabled = !state.manifestLoaded || locked;
  if (state.albumList) state.albumList.inert = !state.manifestLoaded || locked;
  if (state.momentsToggle) state.momentsToggle.disabled = !state.manifestLoaded || locked;
  if (state.hexagramToggle) state.hexagramToggle.disabled = !state.hexagrams;
  if (state.tintToggle) state.tintToggle.disabled = !state.manifestLoaded;
  state.selectionControls?.setReady(selectionReady(state));
  if (state.paginationControl) {
    state.paginationControl.update(state.pagedBrowsing);
    var paginationButton = state.paginationControl.button;
    paginationButton.hidden = state.features.publicPaginationToggle && state.matches.length <= COLLECTION_PAGE_SIZE;
    paginationButton.disabled = locked || paginationButton.hidden;
  }
  state.sectionNavigation?.setBrowsingLocked(locked);
  var selected = Boolean(state.starFilterReturn);
  if (state.starFilterToggle) {
    var star = state.starFilterToggle;
    star.hidden = albums;
    star.disabled = locked || pending || Boolean(state.shufflePending);
    star.setAttribute("aria-busy", String(state.starsPending));
    if (star.getAttribute("aria-pressed") !== String(selected)) {
      star.setAttribute("aria-pressed", String(selected));
      star.firstElementChild.classList.toggle("docsViewer__icon--star", !selected);
      star.firstElementChild.classList.toggle("docsViewer__icon--star-filled", selected);
      if (state.filterInputNode) {
        state.filterInputNode.placeholder = selected ? "selected works" : "work or gallery";
        var scope = selected ? "Selected Works" : "Works and Galleries";
        state.filterInputNode.labels[0].textContent = "Filter " + scope + " by title or Work ID";
        state.filterClearNode.title = "Clear " + scope + " search";
        state.filterClearNode.setAttribute("aria-label", state.filterClearNode.title);
      }
    }
  }
  if (state.shuffleNode) {
    if (state.galleryShortcuts) state.galleryShortcuts.hidden = selected && !albums;
    state.shuffleNode.hidden = selected || albums;
    state.shuffleNode.disabled = locked || pending || state.shufflePending || state.browsingData.rows.length < CATALOGUE_DISCOVERY_SIZE
      || !discoveryActive;
    state.shuffleNode.setAttribute("aria-busy", String(Boolean(state.shufflePending)));
    state.shuffleNode.classList.toggle("is-active", gallery);
  }
  if (state.galleryToggle) {
    state.galleryToggle.hidden = albums || !discoveryActive || !state.galleryFits;
    state.galleryToggle.disabled = locked || pending || Boolean(state.shufflePending);
    updateGridToggle(state.galleryToggle, gallery, "Gallery");
  }
  if (state.resetDiscoveryList) {
    state.resetDiscoveryList.hidden = albums || !discoveryActive || gallery;
    state.resetDiscoveryList.disabled = locked || pending || Boolean(state.shufflePending)
      || !(state.listDiscovery.pass || state.listDiscovery.pendingPass);
  }
  if (state.discoveryMediaNode) {
    state.discoveryMediaNode.hidden = albums || (!discoveryActive && !state.starFilterReturn) || gallery;
    state.discoveryMediaNode.disabled = gallery || pending || state.shufflePending || !state.documentMatches.length;
  }
  var button = state.collectionSortNode;
  if (button) {
    button.hidden = albums || discoveryActive || Boolean(state.sectionNavigation?.usesTreeRows());
    button.disabled = button.hidden || locked || pending || Boolean(state.shufflePending);
    if (button.dataset.docsCollectionSort !== state.sortMode) {
      var alternateMode = state.sortMode === state.alternateSort;
      var action = alternateSortActions[state.alternateSort];
      var icon = alternateMode ? "arrow-down-a-z" : action.icon;
      button.dataset.docsCollectionSort = state.sortMode;
      button.replaceChildren(createDocsViewerToolbarIcon(button.ownerDocument, "docsViewer__icon--" + icon));
      button.title = alternateMode ? action.returnLabel : action.label;
      button.setAttribute("aria-label", button.title);
    }
  }
  if (state.pager) {
    state.pager.update(state.matches.length, pageIndex, locked || pending || gallerySearchPending(state),
      state.pagedBrowsing && !discoveryActive && !albums);
  }
}

function renderListToolbar(state, docIds) {
  var renderToolbar = contributionCallback(state.contribution, "renderListToolbar");
  if (!renderToolbar) return;
  state.listActionHost.replaceChildren();
  state.selectionControls = null;
  if (state.listToolbarNode) {
    state.listToolbarNode.remove();
    state.listToolbarNode = null;
  }
  var host = document.createElement("div");
  host.className = "docsViewerReport__contributionToolbar docsViewerReport__contributionToolbar--list";
  host.dataset.reportContributionHost = "list-toolbar";
  state.selectionControls = renderToolbar({
    actionContext: state.actionContext,
    reportRoot: state.root,
    collection: state.actionContext.collectionTarget,
    docIds: docIds,
    selectionReady: selectionReady(state),
    host: host,
    actionHost: state.listActionHost,
    refreshAndOpenDocument: function (target) {
      return state.openDocument(target);
    },
    refreshCollection: state.management.refreshCollection,
    completeCatalogueRegenerate: state.collectionId === "catalogue" ? state.completeCatalogueRegenerate : undefined,
    selectionChanged: function (active) {
      if (state.selectionActive === active) return;
      var wasGallery = catalogueGalleryActive(state);
      state.selectionActive = active;
      state.themeIndex?.setSelecting(active);
      if (wasGallery !== catalogueGalleryActive(state) && !state.listNeedsRender) {
        renderListProjectionContained(state, "catalogue-gallery-selection");
        if (!active) {
          state.discoveryPositionChanged?.(true);
          state.galleryToggle?.focus({ preventScroll: true });
        }
        return;
      }
      updateCollectionControls(state);
    },
    renderList: function () {
      if (state.mounted) renderListProjectionContained(state, "collection-controls-changed");
    }
  });
  if (!host.childNodes.length) return;
  state.filterToolbarNode.insertBefore(host, state.galleryShortcuts ?? null);
  state.listToolbarNode = host;
}

function updateReportStatus(state) {
  var searchError = state.gallerySearch?.error && normalizeDocsCollectionFilterValue(catalogueSearchQuery(state))
    ? state.gallerySearch.error : "";
  var discovery = catalogueGalleryActive(state) ? state.galleryDiscovery : state.listDiscovery;
  var shuffleError = catalogueDiscoveryActive(state) ? discovery?.error : "";
  var message = state.starLoadError || searchError || shuffleError;
  state.statusNode.textContent = message;
  state.statusNode.hidden = !message;
}

/** Both symbols share one grid cell so switching them preserves the title position. */
function setConceptSymbolMode(state, showHexagrams) {
  state.showHexagrams = showHexagrams;
  var button = state.hexagramToggle;
  button.title = showHexagrams ? "Show symbols" : "Show hexagrams";
  button.setAttribute("aria-label", button.title);
  var icon = button.firstElementChild;
  icon.classList.toggle("docsViewer__icon--dlf-hexagram-62", !showHexagrams);
  icon.classList.toggle("docsViewer__icon--dlf-symbol-qu", showHexagrams);
  state.rowsNode.classList.toggle("docsViewerReport__conceptTiles--hexagrams", showHexagrams);
  for (const { link, description } of state.conceptTiles) {
    if (showHexagrams) link.setAttribute("aria-description", description);
    else link.removeAttribute("aria-description");
  }
}

function setConceptTints(state, show) {
  state.showPalaceTints = show;
  state.rowsNode.classList.toggle("docsViewerReport__conceptTiles--tinted", show);
  var button = state.tintToggle;
  button.title = show ? "Hide palace tints" : "Show palace tints";
  button.setAttribute("aria-label", button.title);
  button.firstElementChild.classList.toggle("docsViewer__icon--swatch-book", show);
  button.firstElementChild.classList.toggle("docsViewer__icon--swatch-book-colour", !show);
}

function appendConceptSymbol(link, className, text) {
  var symbol = document.createElement("span");
  symbol.className = className;
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = text;
  link.appendChild(symbol);
}

function renderConceptTiles(state, matches) {
  var alphabetical = state.sortMode === COLLECTION_TITLE_SORT;
  state.rowsNode.classList.toggle("docsViewerReport__conceptTiles--alphabetical", alphabetical);
  if (alphabetical) {
    var wideRows = Math.min(matches.length, Math.max(8, Math.ceil(matches.length / 8)));
    state.rowsNode.style.setProperty("--docs-viewer-concept-grid-rows", wideRows);
  }
  for (const doc of matches) {
    var row = document.createElement("li");
    var link = document.createElement("a");
    link.className = "docsViewerReport__cellLink docsViewerReport__collectionButton docsViewerReport__conceptTile";
    link.href = doc.href;
    if (doc.palaceTile) {
      link.style.setProperty("--palace-fill", doc.palaceTile.fill);
      link.style.setProperty("--palace-ink", doc.palaceTile.ink);
    }
    var accessibleTitle = doc.title || "Untitled Concept " + doc.docId;
    if (!doc.title) link.setAttribute("aria-label", accessibleTitle);
    var titleText = document.createElement("span");
    titleText.textContent = doc.title;
    var shortSymbol = doc.record.concept_symbol;
    var number = doc.record.hexagram_number;
    var figure = state.hexagrams?.[number];
    if (shortSymbol) appendConceptSymbol(link, "docsViewerReport__conceptSymbol", shortSymbol);
    if (figure) {
      appendConceptSymbol(link, "docsViewerReport__hexagram", figure.glyph);
      var description = figure.name + " · Hexagram " + number;
      if (state.showHexagrams) link.setAttribute("aria-description", description);
      state.conceptTiles.push({ link, description });
    }
    if (shortSymbol || figure) titleText.className = "docsViewerReport__conceptTitle";
    link.appendChild(titleText);
    registerCollectionNavigationLink(link, () => collectionSequenceForRow(state, doc.docId));
    rememberCollectionLinkFocus(link);
    row.appendChild(link);
    if (state.contribution) {
      contributeDocRow(state, { row, link, titleText, accessibleTitle, ...createRowContributionHosts() }, doc);
    }
    state.rowsNode.appendChild(row);
  }
}

function setMomentsList(state, list) {
  state.momentsList = list;
  state.rowsNode.classList.toggle("docsViewerReport__momentsGrid", !list);
  updateGridToggle(state.momentsToggle, !list, "Grid");
}

function renderRows(state, matches, thumbnailLoading, retainList) {
  if (state.collectionId === "concepts") {
    state.conceptTiles = [];
    state.setDocumentLayout?.("concepts-grid");
    state.rowsNode.classList.toggle("docsViewerReport__conceptTiles", matches.length > 0);
    if (matches.length) {
      state.root.removeAttribute("data-report-leading-column");
      clearNode(state.rowsNode);
      renderConceptTiles(state, matches);
      return;
    }
  }
  var reserveThumbnailSpace = Boolean(state.momentsToggle) || state.browsingData.hasThumbnails;
  var rows = [];
  state.root.removeAttribute("data-report-leading-column");
  if (retainList && state.renderedDiscoveryList?.matches === matches) {
    state.renderedDiscoveryList.items.forEach((item, index) => {
      if (state.contribution) contributeDocRow(state, item, matches[index]);
      rows.push(item);
    });
  } else {
    clearNode(state.rowsNode);
    state.renderedDiscoveryList = null;
    var treeRendered = state.sectionNavigation?.renderTree(state.rowsNode, Boolean(state.query.trim()), function (match, host) {
      rows.push(appendDocRow(state, match, reserveThumbnailSpace, host, thumbnailLoading));
    });
    if (!treeRendered && !matches.length) {
      var empty = document.createElement("li");
      empty.className = "docsViewerReport__empty";
      if (state.starFilterReturn && state.collectionId === "library") {
        empty.textContent = "No Library documents have been selected.";
      } else if (state.starFilterReturn) {
        empty.textContent = normalizeDocsCollectionFilterValue(state.query)
          ? "No selected Works match this search." : "No Works have been selected.";
      } else {
        empty.textContent = state.browsingData.rows.length
          ? "No " + collectionItemsLabel(state.collection).toLowerCase() + " match the current filters."
          : usesContextList(state.collectionId) ? "No documents are available."
            : "No documents are available in " + collectionItemsLabel(state.collection) + ".";
      }
      state.rowsNode.appendChild(empty);
      return;
    }
    if (!treeRendered) {
      matches.forEach(function (match, index) {
        if (match.galleryId) appendGalleryRow(state, match);
        else rows.push(appendDocRow(state, match, reserveThumbnailSpace, state.rowsNode, thumbnailLoading, index));
      });
    }
    if (retainList) state.renderedDiscoveryList = { matches, items: rows };
  }
  if (!rows.some(function (record) { return record.hasLeadingContent; })) return;
  state.root.dataset.reportLeadingColumn = "true";
  rows.forEach(function (record) {
    if (!record.leadingHost.parentNode) {
      record.row.insertBefore(record.leadingHost, record.row.firstChild);
    }
  });
}

function setIndexAction(state, action) {
  if (state.indexAction === action) return;
  state.indexAction = action;
  if (state.actionContext.state === "list") publishState(state, "list", null, "collection-view");
}

function publishState(state, reportState, target, reason) {
  if (reportState === "error" || reportState === "unmounted") cancelCollectionSearch(state);
  var active = !["inactive", "unmounted"].includes(reportState);
  var headerActions = state.momentsToggle ? state.filterToolbarNode : state.listActionHost;
  state.actionContext = Object.freeze({
    state: reportState, reason: reason,
    parentTarget: active ? state.parentTarget : null,
    collectionTarget: active ? state.collectionTarget : null,
    collectionLabel: collectionTitle(state.collection),
    documentTarget: reportState === "list" ? state.parentTarget : null,
    documentRecord: reportState === "list" ? state.parentRecord : null,
    actionHost: reportState === "list" ? headerActions : null,
    indexAction: reportState === "list" ? state.indexAction : null,
    refreshDocument: state.openDocument,
    ...(state.management ? { refreshCollection: state.management.refreshCollection } : {})
  });
  if (typeof state.onDocumentState === "function") state.onDocumentState(state.actionContext);
  notifyContribution(state, { type: "state", state: reportState, reason: reason });
}

function renderListProjection(state) {
  state.listNeedsRender = true;
  var gallerySearch = state.gallerySearch;
  var query = state.shuffleNode ? normalizeDocsCollectionFilterValue(catalogueSearchQuery(state)) : "";
  var documents = visibleDocuments(state, catalogueDiscoveryActive(state));
  if (query && gallerySearch) loadGallerySearch(state, gallerySearch);
  state.matches = query && gallerySearch?.project ? gallerySearch.project(query, documents, state.sortMode) : documents;
  state.documentMatches = documents;
  state.readingRows = null;
  renderListPage(state);
  syncCatalogueRoute(state);
  state.listNeedsRender = false;
}

/** Page turns reuse the complete matches and pass the rendered IDs to Working selection. */
function renderListPage(state) {
  var matches = state.matches;
  var discovery = catalogueDiscoveryActive(state);
  var gallery = catalogueGalleryActive(state);
  var paginate = state.pagedBrowsing && !discovery;
  var pageIndex = paginate ? state.pageIndex : 0;
  if (paginate) {
    pageIndex = Math.min(pageIndex, Math.max(0, Math.ceil(matches.length / COLLECTION_PAGE_SIZE) - 1));
    if (!gallerySearchPending(state)) state.pageIndex = pageIndex;
  }
  updateFilterControls(state);
  var pageRows = paginate
    ? matches.slice(pageIndex * COLLECTION_PAGE_SIZE, (pageIndex + 1) * COLLECTION_PAGE_SIZE)
    : matches;
  if (state.contribution) {
    var docIds = [];
    if (!gallery) {
      for (const row of pageRows) {
        if (row.docId) docIds.push(row.docId);
      }
    }
    renderListToolbar(state, docIds);
  }
  updateReportStatus(state);
  if (state.discoveryGrid) state.discoveryGrid.hidden = !gallery;
  state.rowsNode.hidden = gallery;
  if (gallery) {
    state.root.removeAttribute("data-report-leading-column");
    renderDiscoveryColumns(state);
  } else {
    renderRows(state, pageRows, paginate ? "eager" : "lazy", discovery);
    state.themeIndex?.render(pageRows, state.selectionActive);
  }
  state.selectionControls?.project();
  updateCollectionControls(state, pageIndex);
}

function renderListProjectionContained(state, reason) {
  try {
    renderListProjection(state);
    return true;
  } catch (error) {
    return reportFailure(state, error, reason);
  }
}

function reportFailure(state, error, reason) {
  if (!state.mounted) return false;
  if (state.collectionId === "concepts") state.setDocumentLayout?.();
  try {
    publishState(state, "error", null, reason);
  } catch (_notifyError) {
    // Preserve the original operation failure if contribution notification fails.
  }
  renderError(state.root, error.message || "Failed to render docs collection report.");
  return false;
}

function captureListSort(state) {
  return state.sortMode === COLLECTION_RANDOM_SORT
    ? { sort: state.sortMode, shuffleSeed: state.browsingData.shuffleSeed }
    : { sort: state.sortMode };
}

function captureListControls(state) {
  var captureContribution = contributionCallback(state.contribution, "captureListState");
  return { query: state.query, ...captureListSort(state),
    ...(state.starFilterReturn ? { starFilterReturn: state.starFilterReturn } : {}),
    ...(albumsActive(state) ? { albumsOpen: true, albumPosition: state.albumPosition } : {}),
    ...(state.showHexagrams ? { hexagrams: true } : {}),
    ...(state.momentsList ? { momentsList: true } : {}),
    ...(state.themeIndex ? { themes: state.themeIndex.capture() } : {}),
    ...(state.showPalaceTints === false ? { tints: false } : {}),
    page: state.searchTimer !== null ? 0 : state.pageIndex,
    ...(state.discoveryGrid ? { rollingDiscovery: {
      gallery: state.galleryPreferred,
      list: {
        ids: state.listDiscovery.pass ? state.listDiscovery.selection.map(row => row.docId) : undefined,
        pass: state.listDiscovery.pass?.controls,
        position: state.listDiscovery.position
      },
      grid: {
        columns: state.galleryDiscovery.columns.map(column => column.map(row => row.docId)),
        pass: state.galleryDiscovery.pass?.controls
      }
    } } : {}),
    ...(state.paginationControl ? { pagination: state.pagedBrowsing } : {}),
    ...(state.sectionNavigation ? { section: state.sectionNavigation.selected() } : {}),
    contribution: captureContribution ? captureContribution.call(state.contribution) : null };
}

function restoreDiscoveryRows(byId, ids, size) {
  if (!Array.isArray(ids) || !ids.length || ids.length > size) return null;
  var rows = ids.map(id => byId.get(id));
  return rows.every(Boolean) ? rows : null;
}

function restoreCatalogueColumns(byId, saved) {
  if (!Array.isArray(saved) || saved.length > CATALOGUE_DISCOVERY_COLUMNS) return [];
  var columns = [];
  for (const ids of saved) {
    var column = restoreDiscoveryRows(byId, ids, CATALOGUE_DISCOVERY_SIZE);
    if (column?.length !== CATALOGUE_DISCOVERY_SIZE) return [];
    columns.push(column);
  }
  return columns;
}

function restoreDiscoveryPass(saved, current, count, size, fullColumn) {
  var controls = savedCatalogueDiscovery(saved, size);
  if (!controls || controls.start >= count || controls.offset >= count || (fullColumn && controls.offset + size > count)) return null;
  return JSON.stringify(controls) === JSON.stringify(current?.controls) ? current : { controls };
}

function restoreListSort(state, saved) {
  if (!state.features.sortControl) {
    state.sortMode = COLLECTION_TITLE_SORT;
  } else if (state.alternateSort === COLLECTION_RANDOM_SORT) {
    var seed = saved.sort === COLLECTION_RANDOM_SORT ? saved.shuffleSeed : null;
    if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) seed = null;
    state.browsingData.setShuffleSeed(seed);
    state.sortMode = seed === null ? COLLECTION_TITLE_SORT : COLLECTION_RANDOM_SORT;
  } else {
    state.sortMode = saved.sort === state.alternateSort ? state.alternateSort : COLLECTION_TITLE_SORT;
  }
}

/** Restore controls against the current inventory, never a saved payload. */
function restoreListControls(state, saved) {
  var current = captureListControls(state);
  if (JSON.stringify(current) === JSON.stringify(saved)) return;
  cancelCollectionSearch(state);
  if (state.filterInputNode && typeof saved.query === "string") state.query = saved.query;
  if (state.albumList) {
    state.albumPosition = saved.albumPosition;
    if (albumsActive(state) !== Boolean(saved.albumsOpen)) setAlbumsOpen(state, Boolean(saved.albumsOpen));
  }
  if (state.hexagramToggle) setConceptSymbolMode(state, saved.hexagrams === true && Boolean(state.hexagrams));
  if (state.momentsToggle) setMomentsList(state, saved.momentsList === true);
  if (state.tintToggle) setConceptTints(state, saved.tints !== false);
  state.themeIndex?.restore(saved.themes);
  restoreListSort(state, saved);
  if (state.paginationControl && typeof saved.pagination === "boolean") {
    state.pagedBrowsing = saved.pagination;
  }
  state.pageIndex = Number.isInteger(saved.page) && saved.page >= 0 ? saved.page : 0;
  state.sectionNavigation?.restore(saved.section);
  var restoreContribution = contributionCallback(state.contribution, "restoreListState");
  if (restoreContribution) restoreContribution.call(state.contribution, saved.contribution);
  state.listNeedsRender = true;
  state.starFilterReturn = saved.starFilterReturn ?? null;
  if (!state.discoveryGrid) return;
  var discovery = saved.rollingDiscovery;
  var previous = current.rollingDiscovery;
  state.galleryPreferred = Boolean(discovery?.grid && discovery.gallery === true);
  var restoreList = JSON.stringify(discovery?.list) !== JSON.stringify(previous.list);
  var restoreGrid = JSON.stringify(discovery?.grid) !== JSON.stringify(previous.grid);
  if (!restoreList && !restoreGrid) return;
  var inventory = state.browsingData.rows;
  var byId = new Map(inventory.map(row => [row.docId, row]));
  if (restoreList) {
    var selection = restoreDiscoveryRows(byId, discovery?.list?.ids, CATALOGUE_LIST_SIZE);
    var listPass = selection && restoreDiscoveryPass(discovery.list.pass, state.listDiscovery.pass, inventory.length, CATALOGUE_LIST_SIZE, false);
    state.listDiscovery = { selection: listPass ? selection : null, pass: listPass,
      position: discovery?.list?.position ?? null };
  }
  if (restoreGrid) {
    var columns = restoreCatalogueColumns(byId, discovery?.grid?.columns);
    var gridPass = columns.length ? restoreDiscoveryPass(discovery.grid.pass, state.galleryDiscovery.pass,
      inventory.length, CATALOGUE_DISCOVERY_SIZE, true) : null;
    state.galleryDiscovery = { columns: gridPass ? columns : [], pass: gridPass };
    if (!state.galleryDiscovery.columns.length) renderDiscoveryColumns(state);
  }
}

/** Reveal the retained list, rebuilding only when its document data changed. */
function renderListView(state) {
  state.root.dataset.reportState = "list";
  state.filterToolbarNode.hidden = false;
  state.tableNode.hidden = albumsActive(state);
  publishState(state, "list", null, "list-view");
  if (state.listNeedsRender && !renderListProjectionContained(state, "list-projection-failed")) return false;
  return true;
}

function renderError(root, message) {
  clearNode(root);
  root.dataset.reportState = "error";
  var note = document.createElement("p");
  note.className = "docsViewerReport__status is-error";
  note.textContent = message;
  root.appendChild(note);
}

function mountResolvedDocsCollectionReport(context, contribution, lifetime) {
  var root = context && context.reportRoot;
  var reportMeta = context && context.reportMeta ? context.reportMeta : {};
  var collectionIdValue = reportMeta.collection;
  if (!root) return Promise.resolve(false);
  if (!collectionIdValue) {
    contributionEvent(context, collectionIdValue, {
      type: "state",
      state: "error",
      reason: "missing-collection",
      target: null
    });
    renderError(root, "This report is missing report collection.");
    return Promise.resolve(true);
  }

  var collection = context.collectionConfig;
  if (!collection || collection.collection !== collectionIdValue) {
    contributionEvent(context, collectionIdValue, {
      type: "state",
      state: "error",
      reason: "unconfigured-collection",
      target: null
    });
    renderError(root, "Docs collection is not configured: " + collectionIdValue);
    return Promise.resolve(true);
  }

  var url = collection.manifestUrl;
  if (!url) {
    contributionEvent(context, collectionIdValue, {
      type: "state",
      state: "error",
      reason: "missing-manifest",
      target: null
    });
    renderError(root, "Docs collection manifest is not configured: " + collectionIdValue);
    return Promise.resolve(true);
  }

  var managementContext = Boolean(context.managementContext);
  var features = collectionBrowsingFeatures(collection, managementContext, context.appContext?.kind === "public");
  var refs = renderShell(context, collection, features);
  var readGallerySearch = collectionIdValue === "catalogue" && typeof context.openMediaTarget === "function"
    && context.collectionProvider.readCatalogueGalleryReportSearch;
  var readCollectionManifest = contributionCallback(contribution, "readManifest")
    || (context.collectionProvider.readCollectionManifest
      ? function () { return context.collectionProvider.readCollectionManifest(collection); } : null);
  var state = {
    root: root,
    openDocument: context.openDocument,
    openMediaTarget: context.openMediaTarget,
    setDocumentLayout: context.setDocumentLayout,
    onDocumentState: context.onCollectionDocumentState,
    parentDocId: cleanString(context && context.doc && context.doc.doc_id),
    parentTarget: Object.freeze({
      doc_id: cleanString(context.doc && context.doc.doc_id)
    }),
    parentRecord: context.doc,
    collectionTarget: Object.freeze(collectionTarget(collectionIdValue)),
    listActionHost: contribution ? root.ownerDocument.createElement("div") : null,
    indexAction: null,
    collection: collection,
    collectionId: collectionIdValue,
    manifestLoaded: false,
    query: "",
    sortMode: COLLECTION_TITLE_SORT,
    alternateSort: collectionIdValue === "concepts" ? COLLECTION_PALACE_SORT
      : collectionIdValue === "library" && !contribution ? COLLECTION_RANDOM_SORT : COLLECTION_ADDED_SORT,
    features: features,
    pagedBrowsing: contribution?.paginationDefault ?? features.pagination,
    paginationControl: null,
    thumbnailSettingsRead: null,
    gallerySearch: null,
    catalogueRoute: context.catalogueRoute,
    shuffleNode: refs.shuffleNode,
    discoveryMediaNode: refs.discoveryMediaNode,
    discoveryGrid: refs.discoveryGrid,
    galleryToggle: refs.galleryToggle,
    momentsToggle: refs.momentsToggle,
    starFilterToggle: refs.starFilterToggle,
    starFilterReturn: null,
    hexagramToggle: refs.hexagramToggle,
    tintToggle: refs.tintToggle,
    galleryPreferred: false,
    galleryFits: false,
    listDiscovery: refs.discoveryGrid ? {} : null,
    galleryDiscovery: refs.discoveryGrid ? { columns: [] } : null,
    renderedDiscoveryList: null,
    renderedDiscoveryColumns: refs.discoveryGrid ? new Map() : null,
    shufflePending: null,
    resetDiscoveryList: refs.resetDiscoveryList,
    collectionSortNode: refs.collectionSortNode,
    matches: [],
    documentMatches: [],
    readingRows: null,
    starredDocIds: null,
    starsPending: false,
    starLoadError: "",
    pageIndex: 0,
    searchTimer: null,
    selectionActive: false,
    selectionControls: null,
    pager: null,
    contribution: contribution,
    managementContext: managementContext,
    filterClearNode: refs.filterClearNode,
    filterInputNode: refs.filterInputNode,
    filterToolbarNode: refs.filterToolbarNode,
    listToolbarNode: null,
    listNeedsRender: true,
    statusNode: refs.statusNode,
    tableNode: refs.tableNode,
    rowsNode: refs.rowsNode,
    mounted: true
  };
  var browsingOptions = {
    collectionId: collectionIdValue, mediaRoot: context.mediaRoot,
    documentHref: function (docId) {
      return context.collectionProvider.documentHref({ collection: collectionIdValue, doc_id: docId });
    }
  };
  state.management = contribution ? contribution.createListManagement({
    browsingOptions: browsingOptions,
    collectionId: collectionIdValue,
    collectionProvider: context.collectionProvider,
    isMounted: function () { return state.mounted; },
    isReady: function () { return state.manifestLoaded; },
    notify: function (detail) { notifyContribution(state, detail); },
    render: function (reason) { return renderListProjectionContained(state, reason); },
    reveal: function () { renderListView(state); },
    fail: function (error, reason) { return reportFailure(state, error, reason); },
    loadManifest: function () { return state.loadManifest(); },
    resolveThumbnails: resolvePendingThumbnails
  }) : null;
  state.browsingData = state.management ? state.management.data : createCollectionBrowsingData(browsingOptions);
  state.linkCopy = contributionCallback(contribution, "mountCatalogueLinkCopy")?.({
    host: state.filterToolbarNode, before: state.collectionSortNode, catalogueMarker
  });
  if (state.listActionHost) state.listActionHost.className = "docsViewer__collectionActions";
  if (features.pagination) {
    if (state.filterInputNode) state.filterInputNode.disabled = true;
    state.pager = createCollectionPager(root.ownerDocument,
      usesContextList(state.collectionId) ? "document" : collectionItemsLabel(state.collection), function (pageIndex) {
      if (!state.mounted || state.selectionActive || state.searchTimer !== null || gallerySearchPending(state) || pageIndex < 0
        || pageIndex * COLLECTION_PAGE_SIZE >= state.matches.length) return;
      state.pageIndex = pageIndex;
      try {
        renderListPage(state);
      } catch (error) {
        publishState(state, "error", null, "collection-page-failed");
        renderError(root, error.message);
      }
    });
    root.appendChild(state.pager.root);
  }
  state.collectionSortNode?.addEventListener("click", function () {
    if (!state.mounted || state.collectionSortNode.disabled) return;
    state.sortMode = state.sortMode === COLLECTION_TITLE_SORT ? state.alternateSort : COLLECTION_TITLE_SORT;
    var shuffleAvailable = state.alternateSort === COLLECTION_RANDOM_SORT;
    if (shuffleAvailable) {
      state.browsingData.setShuffleSeed(state.sortMode === COLLECTION_RANDOM_SORT ? Math.floor(Math.random() * 2 ** 32) : null);
    }
    state.pageIndex = 0;
    if (renderListProjectionContained(state, "sort-change")
      && (shuffleAvailable || state.alternateSort === COLLECTION_PALACE_SORT)) remembered.save();
  });
  if (state.momentsToggle) {
    setMomentsList(state, false);
    state.momentsToggle.addEventListener("click", function () {
      setMomentsList(state, !state.momentsList);
      remembered.save();
    });
  }
  if (state.hexagramToggle) {
    state.conceptTiles = [];
    setConceptSymbolMode(state, false);
    state.hexagramToggle.addEventListener("click", function () {
      setConceptSymbolMode(state, !state.showHexagrams);
      remembered.save();
    });
    setConceptTints(state, true);
    state.tintToggle.addEventListener("click", function () {
      setConceptTints(state, !state.showPalaceTints);
      remembered.save();
    });
  }
  if (features.publicPaginationToggle || typeof contribution?.paginationDefault === "boolean") {
    state.paginationControl = mountDocsViewerPaginationControl({
      host: state.filterToolbarNode,
      enabled: state.pagedBrowsing,
      itemsLabel: "documents",
      change: function (enabled) {
        if (state.selectionActive) return;
        state.pagedBrowsing = enabled;
        state.pageIndex = 0;
        try {
          renderListPage(state);
          remembered.save();
        } catch (error) {
          reportFailure(state, error, "pagination-change");
        }
      }
    });
  }
  var remembered = createDocsCollectionReportState({
    root: root, collectionId: state.collectionId, hostDocId: state.parentDocId,
    isReady: function () {
      return state.mounted && state.manifestLoaded && root.dataset.reportState === "list";
    },
    captureControls: function () { return captureListControls(state); },
    restoreControls: function (saved) { return restoreListControls(state, saved); }
  });
  if (collectionIdValue === "catalogue" && typeof state.openMediaTarget === "function") {
    state.galleryShortcuts = mountCatalogueGalleryShortcuts(state, Boolean(readGallerySearch), remembered);
  }
  updateCollectionControls(state);
  bindFilterControls(state);
  var unbindKeyboardNavigation = bindCollectionKeyboardNavigation(state);
  updateFilterControls(state);

  var viewer = state.discoveryGrid ? root.closest(".docsViewer") : null;
  var infoPanel = viewer?.querySelector(".docsViewer__infoPanel");
  function updateGalleryFit() {
    if (!viewer || !state.mounted || root.dataset.reportState !== "list") return false;
    var table = state.tableNode.getBoundingClientRect();
    if (!table.width) return false;
    var right = viewer.getBoundingClientRect().right;
    var info = infoPanel?.getBoundingClientRect();
    if (info?.width && info.left > table.left) right = Math.min(right, info.left);
    var fits = right - table.left >= CATALOGUE_GALLERY_WIDTH + 8;
    var changed = fits !== state.galleryFits;
    state.galleryFits = fits;
    return changed;
  }
  var galleryResize = viewer ? new ResizeObserver(function () {
    var wasGallery = catalogueGalleryActive(state);
    if (!updateGalleryFit()) return;
    if (wasGallery !== catalogueGalleryActive(state) && state.searchTimer === null) {
      var active = root.ownerDocument.activeElement;
      var hiddenFocus = active === state.galleryToggle || state.discoveryGrid.contains(active);
      if (!wasGallery) state.listDiscovery.position = remembered.capturePosition();
      if (renderListProjectionContained(state, "catalogue-gallery-fit")) {
        state.discoveryPositionChanged(!wasGallery);
        if (!state.galleryFits && hiddenFocus) state.shuffleNode.focus({ preventScroll: true });
      }
    } else {
      updateCollectionControls(state);
    }
  }) : null;
  if (galleryResize) {
    galleryResize.observe(viewer);
    galleryResize.observe(state.tableNode);
    if (infoPanel) galleryResize.observe(infoPanel);
  }
  state.discoveryPositionChanged = function (gallery) {
    remembered.applyPosition(gallery ? null : state.listDiscovery.position);
    remembered.save();
  };
  function leaveStarFilter() {
    var previous = state.starFilterReturn;
    state.starFilterReturn = null;
    state.query = previous.query;
    restoreListSort(state, previous);
    state.pageIndex = previous.page;
    state.pagedBrowsing = previous.pagination;
    return previous.position;
  }
  state.starFilterToggle?.addEventListener("click", async function () {
    if (state.starFilterToggle.disabled) return;
    var position = null;
    if (state.starFilterReturn) {
      position = leaveStarFilter();
    } else {
      // Studio can change Working membership independently between visits.
      if (!state.starredDocIds || (managementContext && collectionIdValue === "catalogue")) {
        state.starsPending = true;
        updateCollectionControls(state);
        await readStars();
        state.starsPending = false;
        if (!state.mounted) return;
        if (state.starLoadError) {
          updateCollectionControls(state);
          updateReportStatus(state);
          return;
        }
      }
      state.starFilterReturn = {
        query: state.query, ...captureListSort(state), page: state.pageIndex, pagination: state.pagedBrowsing,
        position: remembered.capturePosition()
      };
      state.pageIndex = 0;
    }
    if (renderListProjectionContained(state, "collection-star-filter")) {
      remembered.applyPosition(position);
      remembered.save();
      state.starFilterToggle.focus({ preventScroll: true });
    }
  });
  state.galleryToggle?.addEventListener("click", function () {
    if (state.galleryToggle.disabled || state.galleryToggle.hidden) return;
    var enterGallery = !catalogueGalleryActive(state);
    if (enterGallery) {
      state.listDiscovery.position = remembered.capturePosition();
    } else {
      state.galleryDiscovery = { columns: [] };
      renderDiscoveryColumns(state);
    }
    state.galleryPreferred = enterGallery;
    if (renderListProjectionContained(state, "catalogue-gallery-toggle")) state.discoveryPositionChanged(enterGallery);
  });
  state.resetDiscoveryList?.addEventListener("click", function () {
    if (state.resetDiscoveryList.disabled || state.resetDiscoveryList.hidden) return;
    state.listDiscovery = {};
    if (renderListProjectionContained(state, "catalogue-list-reset")) {
      remembered.resetPosition();
      state.shuffleNode.focus({ preventScroll: true });
    }
  });
  state.shuffleNode?.addEventListener("click", function () { shuffleCatalogueList(state, remembered); });
  state.discoveryMediaNode?.addEventListener("click", function () {
    if (state.discoveryMediaNode.disabled || state.discoveryMediaNode.hidden) return;
    try {
      var opened = context.openMediaPresentation({
        presentation: catalogueDiscoveryMediaPresentation(state.documentMatches, state.starFilterReturn ? "Selected Works" : "Catalogue Discovery"),
        invocationControl: state.discoveryMediaNode,
        documentTarget: { docId: state.parentDocId }
      });
      if (opened) return;
      state.statusNode.textContent = "The current selection could not open in Media View.";
    } catch (error) {
      state.statusNode.textContent = error.message;
    }
    state.statusNode.hidden = false;
  });
  state.completeCatalogueRegenerate = async function (changed) {
    if (changed && !await state.loadManifest()) return;
    if (!state.mounted) return;
    cancelCollectionSearch(state);
    state.starFilterReturn = null;
    state.starLoadError = "";
    state.query = "";
    state.sortMode = COLLECTION_TITLE_SORT;
    state.pageIndex = 0;
    state.listDiscovery = {};
    state.galleryDiscovery = { columns: [] };
    renderDiscoveryColumns(state);
    state.galleryPreferred = false;
    state.shufflePending = null;
    lifetime.destination = undefined;
    if (albumsActive(state)) setAlbumsOpen(state, false);
    state.listNeedsRender = true;
    if (!renderListView(state)) throw new Error(state.root.textContent);
    remembered.resetPosition();
  };
  state.sectionNavigation = contributionCallback(contribution, "mountSectionNavigation")?.({
    root: root,
    rows: function () { return state.browsingData.rows; },
    rowForId: function (id) { return state.browsingData.rowForId(id); },
    change: function () {
      state.pageIndex = 0;
      if (state.manifestLoaded) {
        renderListProjectionContained(state, "section-change");
        remembered.save();
      }
    }
  });
  async function restoreRememberedList() {
    if (!state.manifestLoaded || !state.mounted || root.dataset.reportState === "error") return;
    const savedPosition = remembered.restore();
    if (state.starFilterReturn && !state.starredDocIds && lifetime.destination?.query === undefined) {
      await readStars();
      if (!state.mounted) return;
      if (state.starLoadError) leaveStarFilter();
    }
    var wasGallery = catalogueGalleryActive(state);
    if (updateGalleryFit()) {
      if (wasGallery !== catalogueGalleryActive(state)) state.listNeedsRender = true;
      else updateCollectionControls(state);
    }
    revealRememberedList(savedPosition);
  }
  function revealRememberedList(savedPosition) {
    const { query: catalogueSearch, view } = lifetime.destination || {};
    lifetime.destination = undefined;
    const enterAlbums = view === "albums" && state.albumList && !albumsActive(state);
    if (enterAlbums) {
      state.albumPosition = savedPosition;
      setAlbumsOpen(state, true);
    }
    if (catalogueSearch !== undefined) {
      if (albumsActive(state)) setAlbumsOpen(state, false);
      cancelCollectionSearch(state);
      if (state.starFilterReturn || catalogueSearch !== state.query) {
        state.starFilterReturn = null;
        if (state.selectionActive) contributionCallback(state.contribution, "restoreListState")?.(null);
        state.sortMode = COLLECTION_TITLE_SORT;
      }
      state.query = catalogueSearch;
      state.pageIndex = 0;
      state.listNeedsRender = true;
    }
    // Keep a linked Gallery's URL while the underlying Catalogue renders and the Gallery loads.
    const openGallery = !root.closest("[hidden]") && state.galleryOpeners?.get(view);
    if (openGallery) state.galleryView = view;
    const needsRender = state.listNeedsRender;
    if (!renderListView(state)) return;
    if (!needsRender) {
      syncCatalogueRoute(state);
      if (enterAlbums) updateCollectionControls(state);
    }
    if (enterAlbums) {
      remembered.resetPosition();
    } else if (catalogueSearch === undefined) {
      if (!albumsActive(state) && state.galleryPreferred && !state.galleryFits && catalogueDiscoveryActive(state) && state.listDiscovery.position) {
        remembered.restorePosition(state.listDiscovery.position);
      } else {
        remembered.restorePosition();
      }
    }
    if (openGallery) openGallery();
    else if (lifetime.focusCatalogueSearch && !root.closest("[hidden]")) {
      const control = albumsActive(state) ? state.albumButton : state.filterInputNode;
      control?.focus({ preventScroll: true });
    }
    lifetime.focusCatalogueSearch = false;
  }
  function dispose() {
    if (!state.mounted) return;
    remembered.dispose();
    galleryResize?.disconnect();
    unbindKeyboardNavigation();
    state.mounted = false;
    cancelCollectionSearch(state);
    publishState(state, "unmounted", null, "report-unmount");
    notifyContribution(state, { type: "unmount", reason: "report-unmount" });
    state.management?.dispose();
    state.browsingData.clear();
    state.matches = [];
    state.documentMatches = [];
    state.readingRows = null;
    state.starredDocIds = null;
    state.thumbnailSettingsRead = null;
    state.gallerySearch = null;
    state.listDiscovery = null;
    state.galleryDiscovery = null;
    state.renderedDiscoveryList = null;
    state.renderedDiscoveryColumns?.clear();
  }
  lifetime.view = {
    dispose: dispose, capture: remembered.save, restore: restoreRememberedList, resume: restoreRememberedList
  };

  async function resolvePendingThumbnails() {
    if (!state.browsingData.needsThumbnailSettings) return false;
    if (!state.thumbnailSettingsRead) state.thumbnailSettingsRead = loadCatalogueCollectionThumbnailSettings(context);
    var settings = await state.thumbnailSettingsRead;
    return state.mounted && state.browsingData.setThumbnailSettings(settings);
  }

  notifyContribution(state, {
    type: "mount",
    root: root
  });
  publishState(state, "loading", null, "report-loading");
  state.loadManifest = function () {
    if (!state.mounted) return Promise.resolve(false);
    return (readCollectionManifest ? readCollectionManifest() : fetchDocsCollectionManifest(url)).then(async function (payload) {
      if (!state.mounted) return false;
      cancelCollectionSearch(state);
      if (state.hexagramToggle) state.hexagrams = payload.hexagrams;
      state.browsingData.replace(payload.docs);
      if (collectionIdValue === "themes") {
        if (!state.themeIndex) {
          const [{ createThemeIndex }, settings, concepts] = await Promise.all([
            import("./docs-theme-index.js"),
            loadCatalogueCollectionThumbnailSettings(context),
            context.collectionProvider.readCollectionManifest(context.workspaceConfig.collectionsById.get("concepts"))
          ]);
          if (!state.mounted) return false;
          state.themeIndex = createThemeIndex({
            rows: state.rowsNode, settings, concepts, remembered,
            setIndexAction: action => setIndexAction(state, action),
            bindWork: (button, id) => bindMediaOpen(state, button, { kind: "catalogue-work", id })
          });
        }
        state.themeIndex.setEdition(payload.selection);
      } else {
        await resolvePendingThumbnails();
      }
      if (!state.mounted) return false;
      state.gallerySearch = readGallerySearch ? { read: readGallerySearch } : null;
      if (albumsActive(state)) setAlbumsOpen(state, true);
      state.manifestLoaded = true;
      state.listNeedsRender = true;
      state.management?.inventoryChanged("documents-loaded", true);
      return true;
    });
  };
  state.management?.connect();
  async function readStars() {
    var rows;
    try {
      rows = await fetchSelectedDocumentRows(context.selectedUrl);
    } catch (_error) {
      if (!state.mounted) return;
      state.starLoadError = "Could not load starred documents.";
      state.statusNode.classList.remove("visually-hidden");
      return;
    }
    if (!state.mounted) return;
    state.starLoadError = "";
    if (!state.starredDocIds) {
      state.starredDocIds = new Set();
      // The document controller releases this subscription with the retained mount.
      context.collectionProvider.subscribeDocumentStars?.(function (change) {
        if (change.target.collection !== collectionIdValue) return;
        if (change.selected) state.starredDocIds.add(change.target.doc_id);
        else state.starredDocIds.delete(change.target.doc_id);
        if (state.starFilterReturn) state.listNeedsRender = true;
      });
    }
    state.starredDocIds.clear();
    for (const row of rows) {
      if (row.collection === collectionIdValue) state.starredDocIds.add(row.doc_id);
    }
  }
  return state.loadManifest().then(async function (loaded) {
      if (loaded) {
        // The document inventory must exist before restoring saved controls.
        root.dataset.reportState = "list";
        await restoreRememberedList();
      }
      return true;
    })
    .catch(function (error) {
      reportFailure(state, error, "report-load-failed");
      return true;
    });
}

export function mountDocsCollectionReport(context) {
  var root = context && context.reportRoot;
  if (!root) return Promise.resolve(false);
  var lifetime = { active: true, view: null, destination: context.catalogueRoute?.destination,
    focusCatalogueSearch: context.catalogueRoute?.focusOnEntry };
  context.registerRetainedView?.({
    id: "collection:" + context.reportMeta.collection,
    dispose: function () { lifetime.active = false; lifetime.view?.dispose(); lifetime.view = null; },
    capture: function () { return lifetime.view?.capture() || null; },
    restore: function () { lifetime.focusCatalogueSearch = false; lifetime.view?.restore(); },
    resume: function (destination, focusCatalogueSearch) {
      if (destination !== undefined) lifetime.destination = destination;
      lifetime.focusCatalogueSearch = focusCatalogueSearch;
      lifetime.view?.resume();
    }
  });
  return Promise.resolve(context.collectionReportContributionPromise)
    .then(function (contribution) {
      if (!lifetime.active) return false;
      return mountResolvedDocsCollectionReport(
        Object.assign({}, context, {
          resolvedCollectionReportContribution: contribution
        }),
        contribution,
        lifetime
      );
    })
    .catch(function (error) {
      if (!lifetime.active) return false;
      renderError(
        root,
        error && error.message
          ? error.message
          : "Failed to resolve docs collection controls."
      );
      if (typeof context.onCollectionDocumentState === "function") {
        context.onCollectionDocumentState({
          state: "error",
          parentTarget: {  doc_id: context.doc.doc_id },
          documentTarget: null
        });
      }
      return true;
    });
}
