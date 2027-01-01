import { renderResultEntry } from "./docs-viewer-render.js";
import { registerCollectionNavigationLink } from "./docs-viewer-collection-navigation.js";
import { documentTargetKey } from "./docs-viewer-document-target.js";
import { createDocsViewerToolbarIcon } from "./docs-viewer-toolbar-icon.js";
import {
  COLLECTION_SEARCH_SCOPES, PORTFOLIO_SEARCH_SCOPE, REFERENCE_SEARCH_SCOPES,
  collectSearchMatches, normalizeSearchText
} from "./docs-viewer-search.js";

function isMediaResult(entry) {
  return entry.kind === "catalogue-gallery" || entry.kind === "catalogue-work";
}

/** Give Index lists history and URL commands without document-opening or list-reset authority. */
export function createDocsViewerSearchRouteCommands(context) {
  var settings = context || {};
  var routeCommands = settings.routeCommands;
  return {
    updateIndexHistory: routeCommands.updateIndexHistory,
    viewerUrl: routeCommands.viewerUrl
  };
}

/** Retain Index results independently of document navigation; providers own input validation. */
export function initDocsViewerSearchController(context) {
  var searchRecent = context.searchRecent;
  var searchInput = context.searchInput;
  var resultsStatus = context.resultsStatus;
  var results = context.results;
  var more = context.more;
  var resultsView = context.resultsView;
  var routeCommands = context.routeCommands;
  var renderedIndex = null;
  var renderedQuery = "";
  var renderedCount = 0;
  var searchMatches = [];
  var resultOrder = null;
  var savedResults = null;
  var renderedRecent = null;
  var renderedView = "";
  var scopeIndexes = new Map();
  var portfolioSelected = false;
  var recentError = "";

  function enabled(feature) {
    return Boolean(context[feature + "Enabled"] && results && more);
  }

  function hasSearchScope(owner) {
    return owner && (owner.collectionType === "manage-only" || COLLECTION_SEARCH_SCOPES.has(owner.collection));
  }

  function collectionScope(target = context.currentDocumentTarget()) {
    var config = context.workspaceConfig.activeConfig;
    var owner = target?.collection ? config?.collectionsById.get(target.collection) : config?.collectionsByReportHostId.get(target?.doc_id);
    return hasSearchScope(owner) ? owner.collection : "";
  }

  function preferredScope(collection = collectionScope()) {
    return (portfolioSelected ? "" : collection) || PORTFOLIO_SEARCH_SCOPE;
  }

  function currentScope(collection) {
    return searchRecent.searchScope || preferredScope(collection);
  }

  function controls() {
    var local = collectionScope();
    var active = currentScope(local);
    var collections = context.workspaceConfig.activeConfig?.collectionsById;
    var destination = active === PORTFOLIO_SEARCH_SCOPE && local ? collections.get(local) : null;
    return {
      label: active === PORTFOLIO_SEARCH_SCOPE ? "Search portfolio" : "Search " + collections.get(active).title,
      scopeButton: {
        disabled: !local,
        label: destination ? "Search " + destination.title : "Search portfolio",
        iconUrl: destination?.iconUrl
      }
    };
  }

  function activeScope(scope) {
    return context.activeIndexViewId() === "search-results" && searchRecent.searchScope === scope;
  }

  function requestScopeIndex(scope) {
    var record = {};
    scopeIndexes.set(scope, record);
    var stopBusy = context.startBusy();
    record.ready = context.collectionProvider.readSearch(scope).then(function (payload) {
      record.payload = payload;
    }).catch(function (error) {
      record.error = error.message || "Failed to load search data.";
    }).finally(stopBusy).then(function () {
      if (scopeIndexes.get(scope) === record && activeScope(scope)) renderSearchMode();
    });
    return record;
  }

  function loadRecentEntries() {
    if (searchRecent.recentLoaded) return Promise.resolve(searchRecent.recentEntries);
    if (searchRecent.recentRequestPromise) return searchRecent.recentRequestPromise;
    var stopBusy = context.startBusy();
    searchRecent.recentRequestPromise = context.collectionProvider.readRecent()
      .then(function (payload) {
        searchRecent.recentEntries = payload.docs;
        searchRecent.recentLoaded = true;
        return payload.docs;
      }).finally(function () {
        stopBusy();
        searchRecent.recentRequestPromise = null;
      });
    return searchRecent.recentRequestPromise;
  }

  function setResultsStatus(message, isError) {
    var text = String(message || "");
    if (resultsStatus.textContent !== text) resultsStatus.textContent = text;
    resultsStatus.hidden = !message;
    resultsStatus.classList.toggle("is-error", Boolean(isError));
  }

  function cancelSearchDebounce() {
    if (searchRecent.searchDebounceId == null) return;
    window.clearTimeout(searchRecent.searchDebounceId);
    searchRecent.searchDebounceId = null;
  }

  function setView(viewId) {
    if (viewId !== "saved-results") endSavedResults();
    context.setIndexView(viewId);
  }

  function recentActive() {
    return context.activeIndexViewId() === "recent-results";
  }

  function endResultOrder() {
    if (!resultOrder) return;
    resultOrder = null;
    context.refreshActiveCollectionNavigation();
  }

  function endSavedResults() {
    if (!savedResults) return;
    savedResults.heading.remove();
    savedResults = null;
    endResultOrder();
  }

  function setSearchInputs(query, scope) {
    if (query === searchRecent.searchQuery && scope === searchRecent.searchScope) return;
    searchRecent.searchQuery = query;
    searchRecent.searchScope = scope;
    endResultOrder();
  }

  function resultHref(docId, collection) {
    return routeCommands.viewerUrl(docId, "", searchRecent.searchQuery, { collection });
  }

  /** Build the order on first use. Resolve each destination only when its link is rendered. */
  function createResultOrder(entries, ariaLabel) {
    var rows = [];
    var positions = new Map();
    for (const entry of entries) {
      if (isMediaResult(entry)) continue;
      positions.set(documentTargetKey(entry), rows.length);
      rows.push({ title: entry.title, get href() { return resultHref(entry.doc_id, entry.collection); } });
    }
    var order = { positions, sequence: { rows, ariaLabel, isActive: () => resultOrder === order } };
    return order;
  }

  function registerResultLinks(entries, ariaLabel) {
    results.querySelectorAll("[data-result-doc-id]").forEach(function (link) {
      var key = documentTargetKey({ doc_id: link.dataset.resultDocId, collection: link.dataset.resultCollection });
      registerCollectionNavigationLink(link, function () {
        resultOrder ??= createResultOrder(entries, ariaLabel);
        return { ...resultOrder.sequence, position: resultOrder.positions.get(key) };
      });
    });
  }

  function resultEntry(entry) {
    var config = context.workspaceConfig.activeConfig;
    if (isMediaResult(entry)) {
      return renderResultEntry({
        title: entry.title, mediaTarget: entry,
        iconUrl: entry.kind === "catalogue-work" ? config.collectionsById.get("catalogue").iconUrl : ""
      });
    }
    var docId = entry.doc_id;
    var collectionId = entry.collection || "";
    var collection = collectionId
      ? config.collectionsById.get(collectionId)
      : config.collectionsByReportHostId.get(docId);
    var iconUrl = collectionId ? collection.iconUrl : collection ? collection.iconUrl : "";
    return renderResultEntry({
      docId: docId, title: entry.title, collection: collectionId,
      subtitle: entry.subtitle, subtitleStyle: entry.subtitle_list_style,
      iconUrl: iconUrl, href: resultHref(docId, collectionId)
    });
  }

  /** Compare exact in-memory targets; navigation does not rerender rows or move list scroll/focus. */
  function syncSelection() {
    var target = context.currentDocumentTarget();
    results.querySelectorAll("[data-result-doc-id]").forEach(function (link) {
      var active = Boolean(target && link.dataset.resultDocId === target.doc_id
        && link.dataset.resultCollection === (target.collection || ""));
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function clearRows(message, isError) {
    setResultsStatus(message, isError);
    results.replaceChildren();
    more.replaceChildren();
    more.hidden = true;
    renderedView = "";
  }

  function renderRecentMode() {
    if (!enabled("recent")) return;
    setView("recent-results");
    if (recentError) { clearRows(recentError, true); return; }
    if (!searchRecent.recentLoaded) {
      clearRows("", false);
      if (searchRecent.recentRequestPromise) return;
      loadRecentEntries().then(function () {
        if (recentActive()) renderRecentMode();
      }).catch(function (error) {
        recentError = error.message || "Failed to load Recent docs.";
        if (recentActive()) clearRows(recentError, true);
      });
      return;
    }
    if (renderedView === "recent-results" && renderedRecent === searchRecent.recentEntries) { syncSelection(); return; }
    try {
      renderRecentRows();
    } catch (error) {
      clearRows(error.message || "Could not render Recent docs.", true);
    }
  }

  /** Discard cached Recent data and errors after its owner refreshes the artifact. */
  async function refreshRecent() {
    if (!enabled("recent")) return;
    var scroll = resultsView.scrollTop;
    searchRecent.recentLoaded = false;
    searchRecent.recentEntries = [];
    recentError = "";
    if (recentActive()) {
      await loadRecentEntries();
      renderRecentMode();
      resultsView.scrollTop = scroll;
    }
  }

  /** The explicit Search refresh replaces cached snapshots across all scopes. */
  async function refreshSearch() {
    if (!enabled("search")) return;
    var scroll = resultsView.scrollTop;
    if (!savedResults) endResultOrder();
    scopeIndexes.clear();
    renderedIndex = null;
    deletedResults.clear();
    var scope = searchRecent.searchScope;
    if (activeScope(scope)) {
      renderSearchMode();
      var record = scopeIndexes.get(scope);
      await record?.ready;
      if (activeScope(scope)) resultsView.scrollTop = scroll;
      if (record?.error) throw new Error(record.error);
    }
  }

  function renderRecentRows() {
    var docs = searchRecent.recentEntries;
    setResultsStatus(docs.length ? "" : "No recent additions.", false);
    results.innerHTML = docs.map(resultEntry).join("");
    more.replaceChildren();
    more.hidden = true;
    renderedRecent = searchRecent.recentEntries;
    renderedView = "recent-results";
    resultsView.scrollTop = 0;
    syncSelection();
  }

  function renderSearchMode() {
    if (!enabled("search") || !context.hasActiveQuery()) return;
    var query = normalizeSearchText(searchRecent.searchQuery);
    setView("search-results");
    var scope = currentScope();
    var record = scopeIndexes.get(scope) || requestScopeIndex(scope);
    if (record.error) { clearRows(record.error, true); return; }
    if (!record.payload) { clearRows("", false); return; }
    try {
      renderSearchRows(query, record.payload);
    } catch (error) {
      clearRows(error.message || "Could not render search results.", true);
    }
  }

  function renderSearchRows(query, index) {
    var changedQuery = renderedQuery !== query || renderedIndex !== index;
    if (changedQuery) {
      searchMatches = collectSearchMatches(index, query).flatMap(function ({ entry }) {
        if (isMediaResult(entry)) return [entry];
        var row = { doc_id: entry.id, title: entry.title, subtitle: entry.subtitle, subtitle_list_style: entry.subtitle_list_style };
        if (entry.collection) row.collection = entry.collection;
        return deletedResults.has(documentTargetKey(row)) ? [] : [row];
      });
      renderedQuery = query;
      renderedIndex = index;
    }
    if (!changedQuery && renderedView === "search-results"
      && renderedCount === searchRecent.searchVisibleCount) { syncSelection(); return; }
    var scrollTop = changedQuery ? 0 : resultsView.scrollTop;
    setResultsStatus(searchMatches.length ? "" : "No results.", false);
    renderOrderedRows(searchMatches, searchRecent.searchVisibleCount, "Search result navigation");
    renderedCount = searchRecent.searchVisibleCount;
    renderedView = "search-results";
    resultsView.scrollTop = scrollTop;
  }

  function renderOrderedRows(entries, count, ariaLabel) {
    results.innerHTML = entries.slice(0, count).map(resultEntry).join("");
    registerResultLinks(entries, ariaLabel);
    more.hidden = entries.length <= count;
    more.innerHTML = more.hidden ? "" : '<button type="button" class="docsViewer__moreBtn" data-role="more">more</button>';
    syncSelection();
  }

  function renderSavedRows() {
    setResultsStatus(savedResults.docs.length ? "" : "This saved list has no documents.", false);
    renderOrderedRows(savedResults.docs, savedResults.visibleCount, "Saved result navigation");
    renderedView = "saved-results";
  }

  function closeSavedResults() {
    setView("index-tree");
    routeCommands.updateIndexHistory("");
  }

  /** Load the supplied rows in file order and keep the displayed document in place. */
  function showSavedResults({ name, docs }) {
    cancelSearchDebounce();
    endSavedResults();
    setSearchInputs("", "");
    context.setSearchInput("");

    var document = results.ownerDocument;
    var heading = document.createElement("div");
    heading.className = "docsViewer__savedResultsHeading";
    var nameNode = document.createElement("span");
    nameNode.textContent = name;
    var close = document.createElement("button");
    close.type = "button";
    close.className = "docsViewer__toolbarIconButton docsViewer__infoPanelClose";
    close.setAttribute("aria-label", "Close list");
    close.title = "Close list";
    close.append(createDocsViewerToolbarIcon(document, "docsViewer__icon--x"));
    close.addEventListener("click", function () {
      closeSavedResults();
      searchInput.focus({ preventScroll: true });
    });
    heading.append(nameNode, close);
    resultsView.prepend(heading);
    savedResults = { name, docs: docs.filter(row => !deletedResults.has(documentTargetKey(row))),
      visibleCount: context.searchBatchSize, heading };
    setView("saved-results");
    context.revealIndex();
    renderSavedRows();
    resultsView.scrollTop = 0;
    routeCommands.updateIndexHistory("");
  }

  function commitDocumentChange(change) {
    if (!change.deleted) return;
    var target = change.target;
    var scroll = resultsView.scrollTop;
    var key = documentTargetKey(target);
    deletedResults.add(key);
    if (resultOrder?.positions.has(key)) endResultOrder();
    renderedIndex = null;
    if (context.activeIndexViewId() === "search-results") renderSearchMode();
    if (savedResults) {
      var docs = savedResults.docs.filter(row => documentTargetKey(row) !== key);
      if (docs.length !== savedResults.docs.length) {
        savedResults.docs = docs;
        renderSavedRows();
      }
    }
    var entries = searchRecent.recentEntries;
    var remaining = entries.filter(function (entry) {
      return entry.doc_id !== target.doc_id || (entry.collection || "") !== (target.collection || "");
    });
    if (remaining.length !== entries.length) {
      searchRecent.recentEntries = remaining;
      if (recentActive()) renderRecentMode();
    }
    resultsView.scrollTop = scroll;
  }
  var deletedResults = new Set();
  if (context.collectionProvider.subscribeDocumentChanges) context.collectionProvider.subscribeDocumentChanges(commitDocumentChange);

  /** Move focus through the displayed list; normal links retain opening authority. */
  function handleResultKeyDown(event) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!["ArrowDown", "ArrowUp", "Escape"].includes(event.key)) return;
    if (!["search-results", "recent-results", "saved-results"].includes(context.activeIndexViewId())) return;
    if (event.target === searchInput) {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      event.stopPropagation();
      context.revealIndex();
      if (searchRecent.searchDebounceId != null) {
        cancelSearchDebounce();
        renderSearchMode();
      }
      results.querySelector(".docsViewer__resultTitle")?.focus();
      return;
    }
    var link = event.target.closest(".docsViewer__resultTitle");
    if (!link || !results.contains(link)) return;
    if (event.key === "Escape" && !searchInput) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      searchInput.focus();
      return;
    }
    var row = link.parentElement;
    var adjacent = event.key === "ArrowUp" ? row.previousElementSibling : row.nextElementSibling;
    if (adjacent) {
      adjacent.querySelector(".docsViewer__resultTitle").focus();
    } else if (event.key === "ArrowUp" && searchInput) {
      searchInput.focus();
    }
  }

  function bind() {
    if (searchInput) searchInput.addEventListener("keydown", handleResultKeyDown);
    results.addEventListener("keydown", handleResultKeyDown);
    results.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-result-media-id]");
      if (!button) return;
      var target = { kind: button.dataset.resultMediaKind, id: button.dataset.resultMediaId };
      context.openMedia(target, button).catch(function (error) {
        setResultsStatus(error.message || "Media could not open.", true);
      });
    });
    more.addEventListener("click", function (event) {
      if (!event.target.closest("button[data-role='more']")) return;
      if (savedResults) {
        savedResults.visibleCount += context.searchBatchSize;
        renderSavedRows();
      } else {
        searchRecent.searchVisibleCount += context.searchBatchSize;
        renderSearchMode();
      }
      routeCommands.updateIndexHistory(searchRecent.searchQuery);
    });
  }

  function handleRecentControl() {
    if (!enabled("recent")) return;
    context.hideContextMenu();
    if (context.revealIndex() && recentActive()) return;
    cancelSearchDebounce();
    var viewId = recentActive() ? "index-tree" : "recent-results";
    setSearchInputs("", "");
    searchRecent.searchVisibleCount = context.searchBatchSize;
    context.setSearchInput("");
    setView(viewId);
    routeCommands.updateIndexHistory("");
    if (viewId === "recent-results") renderRecentMode();
  }

  function handleSearchInput(value) {
    if (!enabled("search")) return;
    var query = String(value || "").trim();
    var normalizedQuery = normalizeSearchText(query);
    var keepEmptyResults = renderedView === "search-results" && searchMatches.length === 0
      && context.activeIndexViewId() === "search-results";
    cancelSearchDebounce();
    var scope = searchRecent.searchQuery ? searchRecent.searchScope : preferredScope();
    setSearchInputs(query, normalizedQuery ? scope : "");
    searchRecent.searchVisibleCount = context.searchBatchSize;
    var viewId = normalizedQuery ? "search-results" : "index-tree";
    setView(viewId);
    routeCommands.updateIndexHistory(query);
    if (viewId === "index-tree") return;
    context.revealIndex();
    if (!keepEmptyResults) {
      clearRows("", false);
      resultsView.scrollTop = 0;
    }
    searchRecent.searchDebounceId = window.setTimeout(function () {
      searchRecent.searchDebounceId = null;
      renderSearchMode();
    }, context.searchDebounceMs);
  }

  function togglePortfolio() {
    var local = collectionScope();
    if (!local) return;
    portfolioSelected = currentScope(local) !== PORTFOLIO_SEARCH_SCOPE;
    if (context.hasActiveQuery()) {
      context.revealIndex();
      cancelSearchDebounce();
      setSearchInputs(searchRecent.searchQuery, preferredScope(local));
      searchRecent.searchVisibleCount = context.searchBatchSize;
      routeCommands.updateIndexHistory(searchRecent.searchQuery);
      renderSearchMode();
    }
    context.renderControls();
  }

  function selectIndexTarget(target) {
    var scope = collectionScope(target);
    if (!REFERENCE_SEARCH_SCOPES.has(scope) && context.workspaceConfig.activeConfig?.collectionsById.get(scope)?.collectionType !== "manage-only") return;
    portfolioSelected = false;
    if (context.hasActiveQuery()) {
      setSearchInputs(searchRecent.searchQuery, scope);
      routeCommands.updateIndexHistory(searchRecent.searchQuery);
      renderSearchMode();
    }
    context.renderControls();
  }

  /** Apply a shared search URL independently from opening its document. */
  function applyRoute(query, scope, target) {
    var nextQuery = enabled("search") ? String(query || "").trim() : "";
    var validScope = scope === PORTFOLIO_SEARCH_SCOPE
      || hasSearchScope(context.workspaceConfig.activeConfig.collectionsById.get(scope));
    portfolioSelected = validScope && scope === PORTFOLIO_SEARCH_SCOPE;
    var nextScope = nextQuery ? (validScope ? scope : preferredScope(collectionScope(target))) : "";
    setSearchInputs(nextQuery, nextScope);
    searchRecent.searchVisibleCount = context.searchBatchSize;
    context.setSearchInput(nextQuery);
    if (normalizeSearchText(nextQuery)) {
      context.revealIndex();
      renderSearchMode();
    } else setView("index-tree");
  }

  /** Explicit management reload invalidates lists; changing visibility never does. */
  function resetForReload() {
    cancelSearchDebounce();
    renderedIndex = null;
    renderedRecent = null;
    renderedView = "";
    for (var [scope, record] of scopeIndexes) {
      if (record.error) scopeIndexes.delete(scope);
    }
    recentError = "";
    setSearchInputs("", "");
    context.setSearchInput("");
    setView("index-tree");
  }

  return {
    applyRoute: applyRoute,
    controls: controls,
    togglePortfolio: togglePortfolio,
    selectIndexTarget: selectIndexTarget,
    bind: bind,
    handleRecentControl: handleRecentControl,
    handleSearchInput: handleSearchInput,
    currentSearchDocuments: function () {
      return renderedView === "search-results" && context.activeIndexViewId() === "search-results"
        ? searchMatches.filter(entry => !isMediaResult(entry)) : [];
    },
    showSavedResults: showSavedResults,
    loadedSavedResultsName: function () { return savedResults?.name; },
    closeSavedResults: closeSavedResults,
    renderRecentMode: renderRecentMode,
    refreshRecent: refreshRecent,
    refreshSearch: refreshSearch,
    renderSearchMode: renderSearchMode,
    resetForReload: resetForReload,
    syncSelection: syncSelection
  };
}
