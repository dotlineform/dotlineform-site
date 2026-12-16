import { compareGalleryMembers } from "/shared/frontend/js/catalogue-gallery-order.js";
import { createRecordList } from "/shared/frontend/js/record-list.js";
import { mountSearchField } from "/shared/frontend/js/search-field.js";
import { bindSearchList } from "/shared/frontend/js/search-list.js";
import { openAddGalleryWorksModal, openWorkFinder } from "./catalogue-work-picker.js";
import { confirmCatalogueActionModal } from "./catalogue-editor-action-modals.js";
import { buildWorkThumbPreview } from "./catalogue-media-preview.js";
import { syncWorkSeriesUrl, workBulkEditingPaused } from "./catalogue-work-route-state.js";

const browseCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getBrowseMatches(seriesById, galleriesById, rawQuery) {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];
  const matches = [];
  for (const [kind, definitions] of [["series", seriesById], ["gallery", galleriesById]]) {
    for (const [id, { title }] of definitions) {
      if (id.includes(query) || title.toLowerCase().includes(query)) matches.push({ kind, id, title });
    }
  }
  return matches.sort((a, b) => browseCollator.compare(a.id, b.id));
}

/** Browse saved Series and Gallery members using the route's loaded projections.
 * Browsing and Series creation preserve the current Work draft and assignment.
 */
export function createWorkSeriesBrowser(state, elements, options) {
  const { seriesBrowseSearch: search, seriesBrowsePopup: popup, seriesBrowseMembers: members,
    seriesBrowseStatus: status, seriesBrowseCount: count, seriesBrowseEdit: edit,
    browseNew: newButton, trackField, trackInput, galleryShortcuts, galleryAddWorks: addWorksButton, findWorksButton, editorPane, summaryPanelNode } = elements;
  const finderView = { query: "", scrollTop: 0 };
  let browseTarget = null;
  let list = null;
  let visibleIds = new Set();
  let renderedMembersKey = "";
  let renderedGalleryShortcutsKey = "[]";
  let opening = false;
  let definitionOpen = false;
  let addingWorks = false;
  let currentRecord = null;
  let bulkRecords = null;
  let currentWorkId = "";
  let mode = "";

  function getSelectedSeriesId() {
    return browseTarget?.kind === "series" ? browseTarget.id : "";
  }

  function definitionKind() {
    return browseTarget?.kind === "gallery" ? "Gallery" : "Series";
  }

  function setBrowseTarget(target) {
    if (browseTarget?.kind === target?.kind && browseTarget?.id === target?.id) return;
    browseTarget = target;
    edit.title = browseTarget ? `Edit ${definitionKind()}` : "Edit Series or Gallery";
    edit.setAttribute("aria-label", edit.title);
    syncWorkSeriesUrl(getSelectedSeriesId());
    const kind = browseTarget?.kind ?? "series";
    if (state.browseKind !== kind) {
      state.browseKind = kind;
      options.onBrowseKindChange();
    }
  }

  function busy() {
    return opening || definitionOpen || addingWorks || state.isEditingDefinition || state.isSaving || state.isBuilding || state.isDeleting || !state.serverAvailable;
  }

  function browsedDefinition() {
    if (!browseTarget) return null;
    const definitions = browseTarget.kind === "gallery" ? state.galleriesById : state.seriesById;
    return definitions.get(browseTarget.id);
  }

  function showGallerySearchIcon(show) {
    searchField.classList.toggle("catalogueWorkBrowseSearch--gallery", show);
    if (show) search.setAttribute("aria-description", "Showing Gallery members");
    else search.removeAttribute("aria-description");
  }

  function restoreSearch() {
    const definition = browsedDefinition();
    search.value = definition?.title ?? "";
    showGallerySearchIcon(browseTarget?.kind === "gallery" && Boolean(definition));
    searchController.close();
  }

  function selectedTrackGallery() {
    if (browseTarget?.kind === "gallery" && browsedDefinition()?.marker === "music"
      && state.mode === "single" && state.currentRecord?.gallery_ids.includes(browseTarget.id)
      && state.draft.gallery_ids.includes(browseTarget.id)) return browseTarget.id;
    return "";
  }

  trackInput.addEventListener("input", () => {
    const gid = selectedTrackGallery();
    if (!gid) return;
    const positions = { ...state.draft.track_ids };
    if (trackInput.value === "") delete positions[gid];
    else positions[gid] = /^\d+$/.test(trackInput.value) ? Number(trackInput.value) : trackInput.value;
    state.draft.track_ids = positions;
    options.onTrackChange();
  });

  function syncAvailability() {
    const unavailable = busy();
    const browsingGallery = browseTarget?.kind === "gallery";
    const trackGallery = selectedTrackGallery();
    trackField.hidden = !trackGallery;
    trackInput.disabled = unavailable || !trackGallery;
    const position = trackGallery ? String(state.draft.track_ids[trackGallery] ?? "") : "";
    if (trackInput.value !== position) trackInput.value = position;
    search.disabled = unavailable;
    edit.disabled = unavailable || !browseTarget;
    newButton.disabled = unavailable;
    addWorksButton.hidden = !browsingGallery;
    addWorksButton.disabled = unavailable || !browsingGallery;
    findWorksButton.disabled = unavailable;
    options.showGalleryShortcut(browsingGallery ? browsedDefinition() : null);
    galleryShortcuts.inert = unavailable;
    members.inert = unavailable;
    members.setAttribute("aria-busy", String(opening));
    editorPane.inert = opening || definitionOpen || addingWorks || state.isEditingDefinition;
    summaryPanelNode.inert = editorPane.inert;
    if (unavailable) restoreSearch();
  }

  function renderGalleryShortcuts(galleryTitles) {
    const entries = [...galleryTitles].sort(([aId, aTitle], [bId, bTitle]) =>
      browseCollator.compare(aTitle, bTitle) || browseCollator.compare(aId, bId));
    const key = JSON.stringify(entries);
    if (key === renderedGalleryShortcutsKey) return;
    renderedGalleryShortcutsKey = key;
    const titleCounts = new Map();
    for (const [, title] of entries) titleCounts.set(title, (titleCounts.get(title) ?? 0) + 1);
    galleryShortcuts.replaceChildren(...entries.map(([id, title]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "studioList__cellLink";
      button.textContent = titleCounts.get(title) > 1 ? `${title} (${id})` : title;
      button.addEventListener("click", () => {
        selectTarget("gallery", id);
        search.focus({ preventScroll: true });
      });
      return button;
    }));
  }

  function renderMembers() {
    const browsingGallery = browseTarget?.kind === "gallery";
    const memberWorks = browseTarget ? Array.from(state.workSearchById.values()).filter(record => browsingGallery
      ? record.gallery_ids.includes(browseTarget.id)
      : record.series_id === browseTarget.id) : [];
    const galleryTitles = new Map();
    const music = browsingGallery && browsedDefinition()?.marker === "music";
    const records = memberWorks
      .sort((a, b) => {
        if (music) {
          return compareGalleryMembers(a, b, a.track_ids?.[browseTarget.id], b.track_ids?.[browseTarget.id]);
        }
        return browseCollator.compare(a.title, b.title) || browseCollator.compare(a.work_id, b.work_id);
      })
      .map(record => {
        const preview = buildWorkThumbPreview(state.mediaConfig, record.work_id, {
          mediaVersion: record.media_version, imageStaged: record.image_staged
        });
        const position = music ? record.track_ids?.[browseTarget.id] : undefined;
        return {
          workId: record.work_id, title: position === undefined ? record.title : `${position}. ${record.title}`,
          titleTooltip: `${record.title}\nYear: ${record.year}\nYear display: ${record.year_display}`,
          association: browsingGallery ? state.seriesById.get(record.series_id).title
            : record.gallery_ids.map(id => {
              if (!galleryTitles.has(id)) galleryTitles.set(id, state.galleriesById.get(id).title);
              return galleryTitles.get(id);
            }).join(", "),
          thumbSrc: preview.src, thumbSrcset: preview.srcset, thumbSizes: "48px",
          thumbWidth: 48, thumbHeight: 48, thumbAlt: "", thumbFallback: "No preview"
        };
      });
    renderGalleryShortcuts(galleryTitles);
    const membersKey = JSON.stringify([browseTarget, music, records.map(({ association: _association, ...record }) => record)]);
    if (list && membersKey === renderedMembersKey) {
      const updates = records.filter((record, index) => record.association !== list.options.records[index].association)
        .map(record => ({ id: record.workId, values: { association: record.association } }));
      if (updates.length) list.updateCells(updates);
      list.setSelection(visibleSelection());
      return;
    }
    const scrollTop = members.scrollTop;
    list?.destroy();
    visibleIds = new Set(records.map(record => record.workId));
    count.textContent = browseTarget ? `${records.length} ${records.length === 1 ? "work" : "works"}` : "";
    list = createRecordList(members, {
      id: "catalogueWorkSeriesMembers",
      records,
      columns: [
        {
          key: "thumbSrc", label: "thumbnail", width: "48px", type: "image",
          srcKey: "thumbSrc", srcsetKey: "thumbSrcset", sizesKey: "thumbSizes",
          widthKey: "thumbWidth", heightKey: "thumbHeight", altKey: "thumbAlt",
          fallbackTextKey: "thumbFallback", truncate: false
        },
        { key: "title", label: "title", formatText: value => value, tooltipKey: "titleTooltip", width: "minmax(0, 1fr)", truncate: true },
        { key: "association", label: browsingGallery ? "series" : "galleries", formatText: value => value, width: "minmax(0, 1fr)", truncate: false }
      ],
      showHeader: false,
      emptyText: browseTarget ? `No works currently belong to this ${browseTarget.kind}.` : "Find a series or gallery to see its works.",
      selectionMode: "multiple",
      initialSelection: visibleSelection(),
      getRecordId: record => record.workId,
      onSelectionChange: ({ selections }) => {
        void openSelection(selections.map(selection => selection.id), search);
      }
    });
    renderedMembersKey = membersKey;
    members.scrollTop = scrollTop;
  }

  function selectedWorkIds() {
    return state.mode === "bulk" ? state.bulkWorkIds : state.currentWorkId ? [state.currentWorkId] : [];
  }

  function visibleSelection() {
    return workBulkEditingPaused(state) ? [] : selectedWorkIds().filter(id => visibleIds.has(id));
  }

  async function openSelection(workIds, opener) {
    if (busy() || (!workBulkEditingPaused(state)
      && workIds.slice().sort().join(",") === selectedWorkIds().slice().sort().join(","))) return;
    const previousSearch = state.searchNode.value;
    const previousTarget = browseTarget;
    const fromFinder = opener === findWorksButton;
    opening = true;
    syncAvailability();
    try {
      if ((fromFinder || state.mode !== "bulk") && options.draftHasChanges()) {
        const confirmed = await confirmCatalogueActionModal(state, {
          title: "Discard unsaved Work changes?",
          message: "Change the Work selection and discard the current unsaved changes?",
          primaryLabel: "Discard and open", cancelLabel: "Cancel", defaultAction: "cancel",
          restoreFocus: opener
        });
        if (!confirmed) return;
      }
      status.textContent = "";
      delete status.dataset.state;
      if (workIds.length) await options.openWorks(workIds);
      else options.clearWork();
    } catch (error) {
      state.searchNode.value = previousSearch;
      status.textContent = `Could not change the Work selection. ${error.message}`;
      status.dataset.state = "error";
    } finally {
      opening = false;
      if (previousTarget !== browseTarget) renderMembers();
      else list.setSelection(visibleSelection());
      syncAvailability();
      const focusTarget = fromFinder ? opener : members.querySelector('[data-record-list-row="true"][tabindex="0"]') || search;
      focusTarget.focus({ preventScroll: true });
    }
  }

  function selectTarget(kind, id) {
    if (busy()) return false;
    setBrowseTarget({ kind, id });
    status.textContent = "";
    delete status.dataset.state;
    restoreSearch();
    syncAvailability();
    renderMembers();
    members.scrollTop = 0;
    return true;
  }

  /** Give only the local opening page a port for browsing saved Series.
   * The port carries no Work selection, draft changes or Save commands. */
  function connectProjectNotes() {
    if (!window.opener || !document.referrer) return;
    const source = new URL(document.referrer);
    if (source.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(source.hostname)) return;
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data: id }) => {
      if (id === getSelectedSeriesId()) return;
      if (!state.seriesById.has(id)) {
        status.textContent = "Series not found in Studio.";
      } else if (!selectTarget("series", id)) {
        status.textContent = "Studio is busy. Select the Series again when it finishes.";
      } else return;
      status.dataset.state = "error";
    };
    window.opener.postMessage("studio-series-browser", source.origin, [port2]);
  }

  async function changeDefinition(create = false) {
    if (busy() || (!create && !browseTarget)) return;
    definitionOpen = true;
    syncAvailability();
    try {
      const result = create
        ? await options.onCreateDefinition(definitionKind(), newButton)
        : await options.onEditDefinition(definitionKind(), browseTarget.id, edit);
      if (!result?.confirmed) return;
      status.textContent = "";
      delete status.dataset.state;
      // Existing definitions are refreshed by the shared edit and delete workflow.
      if (result.response.created) {
        setBrowseTarget(result.kind === "Gallery"
          ? { kind: "gallery", id: result.response.gallery_id }
          : { kind: "series", id: result.response.series_id });
        restoreSearch();
        renderMembers();
        members.scrollTop = 0;
      }
    } catch (error) {
      status.textContent = error.message;
      status.dataset.state = "error";
    } finally {
      definitionOpen = false;
      syncAvailability();
      (create ? newButton : edit.disabled ? search : edit).focus({ preventScroll: true });
    }
  }

  async function addGalleryWorks() {
    if (busy() || browseTarget?.kind !== "gallery") return;
    if (options.draftHasChanges()) {
      status.textContent = "Save or discard the unsaved Work changes before adding Works.";
      status.dataset.state = "warn";
      return;
    }
    const { id: galleryId } = browseTarget;
    const { title: galleryTitle } = browsedDefinition();
    status.textContent = "";
    delete status.dataset.state;
    addingWorks = true;
    syncAvailability();
    try {
      const result = await openAddGalleryWorksModal(state, {
        galleryId, galleryTitle, restoreFocus: addWorksButton, save: options.addWorksToGallery
      });
      if (result.confirmed) {
        status.textContent = result.message;
        status.dataset.state = result.tone;
      }
    } catch (error) {
      status.textContent = `Could not open Add works. ${error.message}`;
      status.dataset.state = "error";
    } finally {
      addingWorks = false;
      syncAvailability();
      addWorksButton.focus({ preventScroll: true });
    }
  }

  const { root: searchField } = mountSearchField(search);
  const searchController = bindSearchList(search, popup, {
    id: "catalogueWorkSeriesBrowseList",
    openOnFocus: false,
    shouldOpen: () => !busy(),
    loadOptions: query => getBrowseMatches(state.seriesById, state.galleriesById, query),
    filterOptions: records => records,
    getOptionValue: option => option.title,
    renderOption: ({ kind, title }) => `
      <span class="catalogueWorkBrowseSearch__result">
        ${kind === "gallery" ? `
          <span class="studioUi__icon studioUi__icon--small studioUi__icon--images" aria-hidden="true"></span>
          <span class="visually-hidden">Gallery</span>
        ` : ""}
        <span class="catalogueSeriesSearch__title">${escapeHtml(title)}</span>
      </span>
    `,
    onCommit: ({ kind, id }) => selectTarget(kind, id),
    onCancel: restoreSearch,
    onTransientInput: () => showGallerySearchIcon(false),
    noResultsText: "No matching series or galleries."
  });
  search.addEventListener("blur", restoreSearch);
  popup.addEventListener("mousedown", event => {
    if (event.button === 0 && event.target.closest("[data-search-list-index]")) event.preventDefault();
  });
  edit.addEventListener("click", () => { void changeDefinition(); });
  newButton.addEventListener("click", () => { void changeDefinition(true); });
  addWorksButton.addEventListener("click", () => { void addGalleryWorks(); });
  findWorksButton.addEventListener("click", async () => {
    const result = await openWorkFinder(state, finderView, findWorksButton);
    if (result.confirmed) await openSelection([result.workId], findWorksButton);
  });

  function sync({ recordsChanged = false } = {}) {
    syncAvailability();
    if (!recordsChanged && currentRecord === state.currentRecord && bulkRecords === state.bulkRecords
      && currentWorkId === state.currentWorkId && mode === state.mode) return;
    currentRecord = state.currentRecord;
    bulkRecords = state.bulkRecords;
    currentWorkId = state.currentWorkId;
    mode = state.mode;
    const initialSeriesId = currentRecord?.series_id || (mode === "new" ? state.draft.series_id
      : state.bulkRecords.values().next().value?.series_id);
    if (!browseTarget && initialSeriesId && state.seriesById.has(initialSeriesId)) {
      setBrowseTarget({ kind: "series", id: initialSeriesId });
      restoreSearch();
    }
    if (!opening) renderMembers();
    syncAvailability();
  }

  sync();
  connectProjectNotes();
  return {
    sync,
    /** Select a known Series for browsing without opening a Work or changing its draft. */
    selectSeries: id => selectTarget("series", id),
    /** Return the displayed Series independently of the loaded Work or draft. */
    getSelectedSeriesId,
    savedGalleryMemberCount(galleryId) {
      if (browseTarget?.kind === "gallery" && browseTarget.id === galleryId) return visibleIds.size;
      // A Work pill can open a different Gallery from the one on display.
      let count = 0;
      for (const work of state.workSearchById.values()) {
        if (work.gallery_ids.includes(galleryId)) count += 1;
      }
      return count;
    },
    refresh() {
      if (browseTarget && !browsedDefinition()) {
        setBrowseTarget(null);
        status.textContent = "";
        delete status.dataset.state;
      }
      restoreSearch();
      renderMembers();
      syncAvailability();
    },
    preserveScrollAnchor: change => list ? list.preserveScrollAnchor(change) : change()
  };
}
