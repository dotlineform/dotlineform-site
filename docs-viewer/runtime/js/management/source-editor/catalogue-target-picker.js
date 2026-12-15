import {
  escapeHtml
} from "../../shared/docs-viewer-render.js";

const pageSize = 100;

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function valueFrom(settings, key, target) {
  var accessor = settings && typeof settings[key] === "function" ? settings[key] : null;
  return accessor ? accessor(target) : target && target[key];
}

function presentationFor(target, settings) {
  return {
    id: cleanString(valueFrom(settings, "id", target)),
    kind: cleanString(valueFrom(settings, "kind", target)),
    meta: Array.isArray(valueFrom(settings, "meta", target))
      ? valueFrom(settings, "meta", target).map(cleanString).filter(Boolean)
      : [],
    title: cleanString(valueFrom(settings, "title", target))
  };
}

function renderMeta(presentation) {
  var meta = presentation.meta;
  if (!meta.length) return "";
  return '<span class="docsViewerCatalogueTargetPicker__rowMeta">' + meta.map(escapeHtml).join(" · ") + "</span>";
}

function rowMarkup(target, index, activeIndex, settings) {
  var id = "docsViewerCatalogueTargetOption-" + index;
  var active = index === activeIndex;
  var presentation = presentationFor(target, settings);
  var idTitleLayout = settings.layout === "id-title";
  var thumbnailColumn = idTitleLayout && typeof settings.thumbnailSrc === "function";
  var thumbnailSrc = thumbnailColumn ? settings.thumbnailSrc(target) : "";
  var thumbnail = thumbnailSrc
    ? '<img class="docsViewerCatalogueTargetPicker__rowThumb" src="' + escapeHtml(thumbnailSrc) +
      '" width="48" height="48" alt="" loading="lazy" decoding="async">'
    : '<span aria-hidden="true"></span>';
  var main = idTitleLayout
    ? (thumbnailColumn ? thumbnail : "") +
      '<span class="docsViewerCatalogueTargetPicker__rowId">' + escapeHtml(presentation.id) + "</span>" +
      '<span class="docsViewerCatalogueTargetPicker__rowTitle">' + escapeHtml(presentation.title) + "</span>"
    : '<span class="docsViewerCatalogueTargetPicker__rowTitle">' + escapeHtml(presentation.title) + "</span>" +
      '<span class="docsViewerCatalogueTargetPicker__rowKind">' + escapeHtml(presentation.kind) + "</span>" +
      '<span class="docsViewerCatalogueTargetPicker__rowId">' + escapeHtml(presentation.id) + "</span>";
  return (
    '<div class="docsViewerCatalogueTargetPicker__row' + (active ? " is-active" : "") + '" ' +
      'id="' + id + '" role="option" aria-selected="false" data-target-index="' + index + '">' +
      '<span class="docsViewerCatalogueTargetPicker__rowMain' +
        (idTitleLayout ? " docsViewerCatalogueTargetPicker__rowMain--idTitle" : "") +
        (thumbnailColumn ? " docsViewerCatalogueTargetPicker__rowMain--thumbnail" : "") + '">' +
        main +
      "</span>" +
      (idTitleLayout ? "" : renderMeta(presentation)) +
    "</div>"
  );
}

/** Keep the ranked matches for this query and append only the requested rows. */
export function createCatalogueTargetPickerList(root, settings) {
  let matches = [];
  var activeIndex = -1;
  var selectedIndex = -1;

  function notifyActiveChange() {
    const active = root.children[activeIndex];
    for (const control of [settings.search, root]) {
      if (active) control.setAttribute("aria-activedescendant", active.id);
      else control.removeAttribute("aria-activedescendant");
    }
  }

  function setActiveIndex(index) {
    const nextIndex = Math.max(0, Math.min(index, root.childElementCount - 1));
    if (nextIndex !== activeIndex) {
      root.children[activeIndex]?.classList.remove("is-active");
      activeIndex = nextIndex;
      root.children[activeIndex].classList.add("is-active");
    }
    notifyActiveChange();
    root.children[activeIndex].scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function appendPage() {
    const startIndex = root.childElementCount;
    const markup = matches.slice(startIndex, startIndex + pageSize).map(function (target, index) {
      return rowMarkup(target, startIndex + index, activeIndex, settings);
    }).join("");
    root.insertAdjacentHTML("beforeend", markup);
    const shown = root.childElementCount;
    settings.more.hidden = shown === matches.length;
    settings.count.textContent = (shown ? `Showing ${shown} of ${matches.length}` : "No matches.") +
      (settings.warning ? " · " + settings.warning : "");
    return startIndex;
  }

  function setTargets(nextRecords) {
    matches = nextRecords;
    activeIndex = matches.length ? 0 : -1;
    selectedIndex = -1;
    root.replaceChildren();
    appendPage();
    root.hidden = !matches.length;
    settings.search.setAttribute("aria-expanded", String(!root.hidden));
    root.scrollTop = 0;
    notifyActiveChange();
  }

  function showMore({ focusFirst }) {
    const startIndex = appendPage();
    if (focusFirst) {
      root.focus({ preventScroll: true });
      setActiveIndex(startIndex);
    }
  }

  function selectIndex(index) {
    var previous = root.children[selectedIndex];
    previous?.classList.remove("is-selected");
    previous?.setAttribute("aria-selected", "false");
    selectedIndex = index;
    var selected = root.children[index];
    selected.classList.add("is-selected");
    selected.setAttribute("aria-selected", "true");
    setActiveIndex(index);
    settings.onSelect(matches[index]);
    return true;
  }

  function handleKeydown(event) {
    if (!matches.length) return false;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex(activeIndex + 1);
      return true;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(activeIndex - 1);
      return true;
    }
    if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      return selectIndex(activeIndex);
    }
    return false;
  }

  function handleClick(event) {
    var button = event.target && event.target.closest ? event.target.closest("[data-target-index]") : null;
    if (!button || !root.contains(button)) return;
    selectIndex(Number(button.getAttribute("data-target-index")));
  }

  function hideFailedThumbnail(event) {
    if (event.target.classList.contains("docsViewerCatalogueTargetPicker__rowThumb")) {
      event.target.style.visibility = "hidden";
    }
  }

  root.addEventListener("click", handleClick);
  if (settings.thumbnailSrc) root.addEventListener("error", hideFailedThumbnail, true);

  return {
    destroy: function () {
      root.removeEventListener("click", handleClick);
      if (settings.thumbnailSrc) root.removeEventListener("error", hideFailedThumbnail, true);
      root.replaceChildren();
      matches = [];
      activeIndex = -1;
      selectedIndex = -1;
      notifyActiveChange();
    },
    showMore: showMore,
    handleKeydown: handleKeydown,
    selectedTarget: function () { return matches[selectedIndex] || null; },
    setTargets: setTargets
  };
}
