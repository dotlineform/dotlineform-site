import { normalizeDocsCollectionFilterValue } from "./docs-collection-report-filter.js";
import { conceptPalaceTile } from "./docs-concept-palaces.js";
import { catalogueWorkThumbnail } from "./docs-viewer-catalogue-media.js";
import { catalogueThumbnailSettings } from "./docs-viewer-catalogue-media-policy.js";
import { requestUrl } from "./docs-viewer-asset-url.js";
import { createDocsViewerToolbarIcon } from "./docs-viewer-toolbar-icon.js";
export const COLLECTION_PAGE_SIZE = 20;
export const COLLECTION_SEARCH_DELAY_MS = 180;
export const CATALOGUE_DISCOVERY_SIZE = 8;
const CATALOGUE_SHUFFLE_BATCH_COUNT = 64;
const CATALOGUE_SHUFFLE_BATCH_BYTES = 32 * 1024;
const UINT32_RANGE = 2 ** 32;

/** Fetch one published quantum batch and shuffle a copy of the supplied Work order. */
export async function shuffleCatalogueWorks(rows, batch) {
  const filename = String(batch).padStart(2, "0") + ".bin";
  const response = await fetch(requestUrl("/assets/data/catalogue-shuffle/" + filename));
  if (!response.ok) throw new Error("Could not load the shuffle batch (HTTP " + response.status + ").");
  const draws = new DataView(await response.arrayBuffer());
  if (draws.byteLength !== CATALOGUE_SHUFFLE_BATCH_BYTES) {
    throw new Error("The shuffle batch has an unexpected size.");
  }

  const shuffled = rows.slice();
  let offset = 0;
  for (let last = shuffled.length - 1; last > 0; last--) {
    const choices = last + 1;
    // Discard the partial interval so every remaining slot has the same number of possible draws.
    const limit = UINT32_RANGE - UINT32_RANGE % choices;
    let draw;
    do {
      if (offset === draws.byteLength) throw new Error("The shuffle batch ran out of draws for this Catalogue.");
      draw = draws.getUint32(offset);
      offset += 4;
    } while (draw >= limit);
    const index = draw % choices;
    [shuffled[last], shuffled[index]] = [shuffled[index], shuffled[last]];
  }
  return shuffled;
}

/** Choose the file order independently of the draws in each file. */
export function catalogueShuffleFileOrder() {
  const files = Array.from({ length: CATALOGUE_SHUFFLE_BATCH_COUNT }, (_, index) => index + 1);
  for (let last = files.length - 1; last > 0; last--) {
    const index = catalogueRandomIndex(last + 1);
    [files[last], files[index]] = [files[index], files[last]];
  }
  return files;
}

export function catalogueRandomIndex(count) {
  const draw = new Uint32Array(1);
  const limit = UINT32_RANGE - UINT32_RANGE % count;
  do { crypto.getRandomValues(draw); } while (draw[0] >= limit);
  return draw[0] % count;
}

/** Read tab controls at the browser-storage boundary. */
export function savedCatalogueDiscovery(value, size) {
  if (!value || !Array.isArray(value.files) || value.files.length !== CATALOGUE_SHUFFLE_BATCH_COUNT
    || new Set(value.files).size !== CATALOGUE_SHUFFLE_BATCH_COUNT
    || !value.files.every(file => Number.isInteger(file) && file >= 1 && file <= CATALOGUE_SHUFFLE_BATCH_COUNT)
    || !Number.isInteger(value.fileIndex) || value.fileIndex < 0 || value.fileIndex >= value.files.length
    || !Number.isInteger(value.start) || value.start < 0
    || !Number.isInteger(value.offset) || value.offset < 0 || value.offset % size !== 0) return null;
  return value;
}

export function catalogueDiscoveryRows(rows, pass, size) {
  if (!pass) return rows.slice(0, size);
  const start = (pass.start + pass.offset) % rows.length;
  const selection = rows.slice(start, start + size);
  return selection.concat(rows.slice(0, size - selection.length));
}

function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function catalogueTitlePattern(query) {
  const literalQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}])${literalQuery}`, "u");
}

function prioritizeCatalogueWorkMatches(matches, query) {
  const exactTitles = [];
  const titlePrefixes = [];
  const otherMatches = [];
  for (const row of matches) {
    if (row.searchTitle === query) exactTitles.push(row);
    else if (row.searchTitle.startsWith(query)) titlePrefixes.push(row);
    else otherMatches.push(row);
  }
  return exactTitles.concat(titlePrefixes, otherMatches);
}

/** Prepare Gallery title keys once and count direct memberships from the matched Work rows. */
export function createCatalogueGallerySearch(payload) {
  if (payload?.header?.schema !== "catalogue_gallery_report_search_v1") {
    throw new Error("Catalogue Gallery search has an unsupported schema.");
  }
  const presentation = payload.presentation_by_gallery;
  const galleries = Object.entries(payload.galleries).map(([galleryId, title]) => {
    const { description, marker } = presentation?.[galleryId] ?? {};
    return { galleryId, title, description, marker, added: payload.added_dates_by_gallery?.[galleryId] || "",
      searchTitle: normalizeDocsCollectionFilterValue(title) };
  }).sort((left, right) => compareText(left.searchTitle, right.searchTitle)
    || compareText(left.title, right.title) || compareText(left.galleryId, right.galleryId));
  const memberships = payload.gallery_ids_by_work;
  let addedOrder;
  function project(query, works, sortMode) {
    const counts = new Map();
    for (const work of works) {
      for (const galleryId of memberships[work.workId] || []) {
        counts.set(galleryId, (counts.get(galleryId) || 0) + 1);
      }
    }
    const titlePattern = catalogueTitlePattern(query);
    const titleMatches = [];
    const memberMatches = [];
    const ordered = sortMode === COLLECTION_ADDED_SORT
      ? (addedOrder ??= galleries.slice().sort(compareAdded)) : galleries;
    for (const gallery of ordered) {
      if (titlePattern.test(gallery.searchTitle)) titleMatches.push(gallery);
      else if (counts.has(gallery.galleryId)) memberMatches.push({ ...gallery, matchCount: counts.get(gallery.galleryId) });
    }
    return titleMatches.concat(memberMatches, works);
  }
  return { project, albums: galleries.filter(gallery => gallery.marker === "music") };
}

export const COLLECTION_TITLE_SORT = "title-asc";
export const COLLECTION_PALACE_SORT = "palace";
export const COLLECTION_ADDED_SORT = "last-added-desc";
export const COLLECTION_RANDOM_SORT = "random";

function compareAdded(left, right) {
  return compareText(right.added, left.added);
}

function shuffleCollectionRows(rows, seed) {
  let draw = seed;
  for (let last = rows.length - 1; last > 0; last--) {
    // Advance a 32-bit generator so a saved seed reproduces the same shuffle.
    draw = (Math.imul(draw, 1664525) + 1013904223) >>> 0;
    const index = Math.floor(draw / UINT32_RANGE * (last + 1));
    [rows[last], rows[index]] = [rows[index], rows[last]];
  }
}

/** Context and Themes share document labels and numeric title ordering. */
export function usesContextList(collectionId) {
  return collectionId === "context" || collectionId === "themes";
}

/**
 * Shared presentation over completed records: exact URLs, thumbnail choices,
 * search keys and cached ordering. Inventory and edit ownership stay with callers.
 * Catalogue matches Work IDs and prioritizes exact titles and title prefixes in A–Z search.
 * @param {Object} options
 * @param {string} options.collectionId Exact configured collection.
 * @param {string} [options.mediaRoot] Configured authored-thumbnail media root.
 * @param {function(string): string} options.documentHref Exact reader route owner.
 */
export function createCollectionPresentation(options) {
  const catalogue = options.collectionId === "catalogue";
  const themes = options.collectionId === "themes";
  const titleCollator = usesContextList(options.collectionId)
    ? new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }) : null;
  const mediaRoot = options.mediaRoot?.replace(/\/+$/, "");
  const orders = new Map();
  let projection = null;

  function prepareRecord(record, href) {
    const searchTitle = normalizeDocsCollectionFilterValue(record.subtitle ? `${record.title} ${record.subtitle}` : record.title);
    const authoredThumbnail = !catalogue && record.has_thumbnail === true;
    const workId = catalogue ? record.doc_id : "";
    const row = {
      docId: record.doc_id, title: record.title, record,
      href: href === undefined ? options.documentHref(record.doc_id) : href,
      searchTitle, workId, added: record.added_date || "",
      sortTitle: catalogue ? searchTitle : record.title.trim().normalize("NFKC").toLowerCase(),
      rawTitle: catalogue ? record.title : record.title.trim(),
      authoredThumbnail, hasThumbnail: authoredThumbnail || Boolean(workId), thumbnailSrc: "", workThumbnail: null
    };
    if (themes) row.themeWorks = [];
    if (options.collectionId === "concepts") row.palaceTile = conceptPalaceTile(record.hexagram_number);
    if (row.authoredThumbnail) {
      if (!mediaRoot) throw new Error("Document thumbnail media is not configured.");
      row.thumbnailSrc = requestUrl(mediaRoot + "/collections/" + encodeURIComponent(options.collectionId)
        + "/thumbs/" + encodeURIComponent(row.docId + "-thumb.webp"));
    }
    return row;
  }

  function compareTitle(left, right) {
    return (titleCollator ? titleCollator.compare(left.rawTitle, right.rawTitle)
      : compareText(left.sortTitle, right.sortTitle) || compareText(left.rawTitle, right.rawTitle))
      || compareText(left.docId, right.docId);
  }

  return {
    prepareRecord,
    needsWorkThumbnails(row) {
      return Boolean(row.workId || (themes && row.record.catalogue_targets?.work_ids.length));
    },
    prepareWorkThumbnails(row, settings) {
      if (themes) {
        row.themeWorks = row.record.catalogue_targets.work_ids.map(id => ({
          id, thumbnail: catalogueWorkThumbnail(id, "Work " + id, settings)
        }));
      } else {
        row.workThumbnail = catalogueWorkThumbnail(row.workId, row.title, settings);
      }
    },
    clearOrders(sortMode) {
      if (!sortMode || projection?.ordered === orders.get(sortMode)) projection = null;
      if (sortMode) orders.delete(sortMode);
      else orders.clear();
    },
    clearFilter() { projection = null; },
    project(rows, query, sortMode, shuffleSeed) {
      let ordered = orders.get(sortMode);
      if (!ordered) {
        ordered = rows.slice();
        if (sortMode === COLLECTION_RANDOM_SORT) {
          shuffleCollectionRows(ordered, shuffleSeed);
        } else if (sortMode === COLLECTION_PALACE_SORT) {
          ordered.sort((left, right) => (left.palaceTile?.order ?? 64) - (right.palaceTile?.order ?? 64));
        } else {
          ordered.sort((left, right) =>
            (sortMode === COLLECTION_ADDED_SORT ? compareAdded(left, right) : 0) || compareTitle(left, right));
        }
        orders.set(sortMode, ordered);
      }
      const normalized = normalizeDocsCollectionFilterValue(query);
      if (projection?.ordered === ordered && projection.query === normalized) return projection.rows;
      let matches = ordered;
      if (normalized) {
        if (catalogue) {
          const titlePattern = catalogueTitlePattern(normalized);
          matches = ordered.filter(row => titlePattern.test(row.searchTitle) || row.workId.includes(normalized));
          if (sortMode === COLLECTION_TITLE_SORT) matches = prioritizeCatalogueWorkMatches(matches, normalized);
        } else {
          matches = ordered.filter(row => row.searchTitle.includes(normalized));
        }
      }
      projection = { ordered, query: normalized, rows: matches };
      return matches;
    }
  };
}

/** Read-only inventory for public browsing; no edit index, selection IDs or revisions. */
export function createCollectionBrowsingData(options) {
  const presentation = createCollectionPresentation(options);
  let rows = [];
  let pendingThumbnails = [];
  let hasThumbnails = false;
  let shuffleSeed = null;
  return {
    get rows() { return rows; },
    get hasThumbnails() { return hasThumbnails; },
    get needsThumbnailSettings() { return pendingThumbnails.length > 0; },
    get shuffleSeed() { return shuffleSeed; },
    replace(records) {
      presentation.clearOrders();
      pendingThumbnails = []; hasThumbnails = false;
      rows = records.map(record => {
        const row = presentation.prepareRecord(record);
        if (presentation.needsWorkThumbnails(row)) pendingThumbnails.push(row);
        hasThumbnails ||= row.hasThumbnail;
        return row;
      });
    },
    setThumbnailSettings(settings) {
      const changed = pendingThumbnails.length > 0;
      pendingThumbnails.forEach(row => presentation.prepareWorkThumbnails(row, settings));
      pendingThumbnails = [];
      return changed;
    },
    setShuffleSeed(seed) {
      if (seed === shuffleSeed) return;
      shuffleSeed = seed;
      presentation.clearOrders(COLLECTION_RANDOM_SORT);
    },
    project(query, sortMode) { return presentation.project(rows, query, sortMode, shuffleSeed); },
    clear() {
      rows = []; pendingThumbnails = []; hasThumbnails = false;
      presentation.clearOrders();
    }
  };
}

/**
 * Append a decorative 64px thumbnail or an empty slot without an image request.
 * @param {HTMLElement} control Document navigation control.
 * @param {string} [src] Thumbnail URL; omission reserves the same layout space.
 * @param {"eager"|"lazy"} [loading="lazy"] Eager for the bounded current page.
 */
export function appendCollectionThumbnail(control, src, loading = "lazy") {
  control.classList.add("docsViewerReport__collectionButton--thumbnail");
  if (!src) {
    const slot = control.ownerDocument.createElement("span");
    slot.className = "docsViewerReport__documentThumbnail";
    slot.setAttribute("aria-hidden", "true");
    control.appendChild(slot);
    return;
  }
  const image = control.ownerDocument.createElement("img");
  image.className = "docsViewerReport__documentThumbnail";
  image.alt = "";
  image.width = 64;
  image.height = 64;
  image.loading = loading;
  image.decoding = "async";
  image.addEventListener("error", () => { image.style.visibility = "hidden"; }, { once: true });
  image.src = src;
  control.appendChild(image);
}

/**
 * Read the configured media policy. Public transport remains static-file-only.
 * @param {Object} context Report context with collectionProvider and routeContext.
 */
export async function loadCatalogueCollectionThumbnailSettings(context) {
  const provider = context.collectionProvider;
  if (!provider || typeof provider.readCatalogueMediaConfig !== "function") {
    throw new Error("Catalogue thumbnail policy reader is unavailable.");
  }
  const policy = await provider.readCatalogueMediaConfig();
  return catalogueThumbnailSettings(policy, context.routeContext?.routeConfig?.catalogueWorkThumbnailsBaseUrl);
}

/**
 * Compact controls over cached results. Next wraps to the first of multiple pages;
 * Previous stops at the first page. The collection owner supplies navigation.
 * Updates supply the current pagination mode; only enabled multi-page results show controls.
 * @param {Document} documentRef
 * @param {string} collectionTitle Accessible name of the collection.
 * @param {function(number): void} onPage Receives a zero-based page index.
 */
export function createCollectionPager(documentRef, collectionTitle, onPage) {
  const root = documentRef.createElement("nav");
  root.className = "docsViewerReport__collectionPagination";
  root.setAttribute("aria-label", collectionTitle + " pages");
  root.hidden = true;
  let pageIndex = 0;
  let pageCount = 0;
  const label = documentRef.createElement("span");
  label.className = "docsViewerReport__collectionPageLabel";
  function arrow(name, direction, offset) {
    const button = documentRef.createElement("button");
    button.className = "docsViewer__toolbarIconButton";
    button.type = "button";
    button.setAttribute("aria-label", name);
    button.title = name;
    button.appendChild(createDocsViewerToolbarIcon(documentRef, "docsViewer__icon--chevron-" + direction));
    button.addEventListener("click", () => {
      const target = pageIndex + offset;
      onPage(offset > 0 && target >= pageCount ? 0 : target);
    });
    return button;
  }
  const previous = arrow("Previous " + collectionTitle + " page", "left", -1);
  const next = arrow("Next " + collectionTitle + " page", "right", 1);
  root.append(previous, label, next);
  return {
    root,
    update(count, page, pending, enabled) {
      pageIndex = page;
      pageCount = Math.ceil(count / COLLECTION_PAGE_SIZE);
      root.hidden = !enabled || pageCount <= 1;
      label.textContent = (page + 1) + "/" + pageCount;
      previous.disabled = pending || page === 0;
      next.disabled = pending || pageCount <= 1;
      const nextLabel = (pageCount > 1 && page + 1 >= pageCount ? "First " : "Next ") + collectionTitle + " page";
      next.setAttribute("aria-label", nextLabel);
      next.title = nextLabel;
    }
  };
}
