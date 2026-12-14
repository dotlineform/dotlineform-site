import { mountSearchField } from "/shared/frontend/js/search-field.js";
import { catalogueWorkThumbnail } from "../../shared/docs-viewer-catalogue-media.js";
import { escapeHtml, openDocsViewerManagementModal } from "../docs-viewer-management-modal-shell.js";
import { loadImageCatalogue, pickCatalogueImages } from "../docs-viewer-image-picker.js";
import { collectCatalogueMediaTargetMatches, loadCatalogueMediaTargets, workCaption } from "./catalogue-media-targets.js";
import { createCatalogueTargetPickerList } from "./catalogue-target-picker.js";
import { filterDocumentLinkTargets } from "./document-link.js";
import { subjects } from "./reference-draft.js";

const pageSize = 100;

/** Selection data lives for one editor invocation. A picker never changes Source. */
export function createReferencePickers(root, adapter) {
  let catalogue, documents, thumbnails, images;
  async function readCatalogue() {
    if (!catalogue) {
      const { targets, galleryIdsByWork } = await loadCatalogueMediaTargets(adapter.readCatalogueMediaTargets);
      const work = [], gallery = new Map();
      for (const item of targets) {
        if (item.targetType === "work") work.push(item);
        else gallery.set(item.targetId, item);
      }
      catalogue = { work, gallery: [...gallery.values()], galleryIdsByWork, byGalleryId: gallery };
    }
    return catalogue;
  }

  function withMemberships(record) {
    if (record.targetType !== "work") return record;
    const ids = catalogue.galleryIdsByWork[record.targetId] || [];
    return { ...record, galleries: ids.map(id => catalogue.byGalleryId.get(id)) };
  }

  async function lookup(subject, pictured) {
    if (subject === "document") {
      documents ??= await adapter.readDocumentLinkTargets();
      const scope = pictured ? documents.documents.filter(item => item.target.collection !== "catalogue") : documents.documents;
      const collectionName = id => documents.collectionsById.get(id).title;
      return {
        filters: [["all", "All documents"], ["scope", "Scope-level documents"],
          ...documents.collections.filter(id => !pictured || id !== "catalogue").map(id => ["sub:" + id, collectionName(id)])],
        matches: (query, filter) => filterDocumentLinkTargets(scope, query,
          filter === "all" ? null : filter === "scope" ? "" : filter.slice(4)),
        rows: {
          id: item => item.target.doc_id, title: item => item.title,
          kind: item => item.target.collection ? collectionName(item.target.collection) : "Scope-level"
        }
      };
    }
    const [choices, settings] = await Promise.all([
      readCatalogue(), subject === "work" ? (thumbnails ??= adapter.readCatalogueThumbnailSettings().catch(() => null)) : null
    ]);
    const records = pictured ? choices[subject].filter(item => item.targetId !== pictured.targetId) : choices[subject];
    const rows = {
      layout: "id-title", id: item => item.targetId, kind: item => item.targetType,
      title: subject === "work" ? workCaption : item => item.title
    };
    if (settings) rows.thumbnailSrc = item => catalogueWorkThumbnail(item.targetId, item.title, settings).src;
    return {
      matches: query => query.trim() ? collectCatalogueMediaTargetMatches(records, query) : records,
      rows, warning: subject === "work" && !settings ? "Work thumbnails are unavailable." : ""
    };
  }

  return {
    async savedTarget(token, { memberships = true } = {}) {
      const records = (await readCatalogue())[token.targetType];
      const target = records.find(item => item.targetId === token.targetId);
      if (!target) throw new Error("The selected Catalogue target is unavailable.");
      return memberships ? withMemberships(target) : target;
    },
    async choose(subject, multiple, query, selection, pictured) {
      if (subject === "image") {
        const client = { baseUrl: adapter.imageOptions().catalogueBaseUrl };
        const result = await pickCatalogueImages({
          root, client, multiple, signal: adapter.signal, selection,
          readImages: async () => images ??= await loadImageCatalogue(client)
        });
        return result.images;
      }
      if (pictured && subject === "work") {
        const previous = pictured.query?.trim();
        const id = previous?.replace(/^work\s*/i, "").replace(/^0+(?=\d)/, "");
        query = !previous || id === pictured.targetIdNorm ? pictured.title : previous;
      }
      const result = await pickTarget(root, adapter, subject, query, () => lookup(subject, pictured));
      if (!result.record) return;
      if (subject !== "work" || pictured) return result.record;
      return { ...withMemberships(result.record), query: result.query };
    }
  };
}

function pickTarget(root, adapter, subject, query, load) {
  const label = subjects[subject];
  let list;
  return openDocsViewerManagementModal({
    root, signal: adapter.signal, title: subject === "document" ? "Choose a document" : "Choose a " + label, size: "document",
    focusSelector: "#referenceSearch",
    bodyHtml: `<div class="docsViewerReferencePicker">
      <div data-filters class="docsViewerReference__choices" role="radiogroup" aria-label="Filter documents" hidden></div>
      <input class="docsViewer__fieldInput" id="referenceSearch" type="search" role="combobox"
        aria-label="Search ${label} by title or ID" placeholder="Search by title or ID" value="${escapeHtml(query)}"
        aria-autocomplete="list" aria-controls="referenceResults" aria-expanded="false" autocomplete="off" spellcheck="false">
      <p class="docsViewer__modalNote muted small" role="status" data-count>Loading…</p>
      <div class="docsViewerCatalogueTargetPicker__results docsViewerCatalogueTokenModal__results" id="referenceResults"
        role="listbox" aria-label="${label} results" tabindex="0" hidden></div>
      <button type="button" class="docsViewer__actionButton docsViewer__actionButton--defaultWidth" data-more hidden>Show more</button>
    </div>`,
    actions: [{ role: "modal-primary", label: "Choose", disabled: true }, { role: "modal-cancel", label: "Cancel" }],
    async onOpen(api) {
      const host = api.host.querySelector(".docsViewerReferencePicker");
      const search = host.querySelector("#referenceSearch");
      const filters = host.querySelector("[data-filters]");
      const results = host.querySelector("#referenceResults");
      const more = host.querySelector("[data-more]");
      const count = host.querySelector("[data-count]");
      const primary = api.host.querySelector('[data-role="modal-primary"]');
      mountSearchField(search);
      if (query) search.select();
      let support;
      try {
        support = await load();
      } catch (error) {
        if (host.isConnected) {
          count.hidden = true;
          api.setStatus(error.message);
        }
        return;
      }
      if (!host.isConnected) return;
      if (support.filters) {
        filters.hidden = false;
        filters.innerHTML = support.filters.map(([id, title], i) =>
          `<label><input class="docsViewer__checkboxInput" type="radio" name="collection" value="${escapeHtml(id)}"${i ? "" : " checked"}>${escapeHtml(title)}</label>`
        ).join("");
      }
      list = createCatalogueTargetPickerList(results, {
        ...support.rows,
        onSelect() { primary.disabled = false; },
        onActiveChange(_item, optionId) {
          for (const control of [search, results]) {
            if (optionId) control.setAttribute("aria-activedescendant", optionId);
            else control.removeAttribute("aria-activedescendant");
          }
        }
      });
      let matches;
      function updateCount() {
        const shown = results.childElementCount;
        more.hidden = shown === matches.length;
        count.textContent = (shown ? `Showing ${shown} of ${matches.length}` : "No matches.") +
          (support.warning ? " · " + support.warning : "");
      }
      function refresh() {
        primary.disabled = true;
        matches = support.matches(search.value, filters.querySelector(":checked")?.value);
        list.setTargets(matches.slice(0, pageSize));
        results.hidden = !matches.length;
        search.setAttribute("aria-expanded", String(!results.hidden));
        updateCount();
      }
      more.addEventListener("click", () => {
        const start = results.childElementCount;
        list.appendTargets(matches.slice(start, start + pageSize));
        updateCount();
        results.focus({ preventScroll: true });
        list.setActiveIndex(start);
      });
      filters.addEventListener("change", refresh);
      search.addEventListener("input", refresh);
      for (const owner of [search, results]) {
        owner.addEventListener("keydown", event => {
          if (event.isComposing) return;
          if (list.handleKeydown(event) && event.key === "Enter" && !event.repeat) primary.click();
        });
      }
      refresh();
    },
    onSubmit(api) { return { record: list.selectedTarget(), query: api.host.querySelector("#referenceSearch").value }; }
  }).finally(() => list?.destroy());
}
