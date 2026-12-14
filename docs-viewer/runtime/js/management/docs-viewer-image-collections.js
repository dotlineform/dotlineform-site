/** Match the named media owners and artwork in Docs Media. */
export function addCollectionFilters(host, collections) {
  const group = host.querySelector(".imageCatalogue__collections");
  for (const { collection, title, icon } of collections) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "docsViewerReport__filter";
    button.dataset.filter = collection;
    button.title = title;
    button.setAttribute("aria-label", title);
    const symbol = document.createElement("span");
    symbol.className = "docsViewer__toolbarIcon";
    symbol.setAttribute("aria-hidden", "true");
    symbol.style.maskImage = 'url("' + new URL("../../../static/icons/" + icon + ".svg", import.meta.url).href + '")';
    button.append(symbol);
    group.append(button);
  }
}

function fileAction(icon, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.tabIndex = -1;
  button.className = "docsViewer__contextAction";
  button.setAttribute("role", "menuitem");
  const symbol = document.createElement("span");
  symbol.className = "docsViewer__listIcon docsViewer__icon--" + icon;
  symbol.setAttribute("aria-hidden", "true");
  button.append(symbol, " " + label);
  return button;
}

/** The menu belongs to the row under the pointer, independently of the preview selection. */
export function mountImageMenu(list, catalogue, { copyPath, showInFinder, duplicate, assign }) {
  const menu = document.createElement("div");
  menu.className = "docsViewer__contextMenu imageCatalogue__collectionMenu";
  // Some browsers dispatch contextmenu before pointerup, which dismisses an automatic popover.
  menu.popover = "manual";
  menu.setAttribute("role", "menu");
  const copy = fileAction("copy", "Copy path");
  const finder = fileAction("folder-open", "Show in Finder");
  const duplicateImage = fileAction("images", "Duplicate image…");
  const divider = document.createElement("div");
  divider.className = "docsViewer__contextDivider";
  divider.setAttribute("role", "separator");
  const heading = document.createElement("strong");
  heading.textContent = "Collection";
  menu.append(copy, finder, duplicateImage, divider, heading);
  const choices = [...catalogue.collections, { collection: "", title: "None" }].map(({ collection, title }) => {
    const item = document.createElement("button");
    item.type = "button";
    item.tabIndex = -1;
    item.className = "docsViewer__contextAction";
    item.setAttribute("role", "menuitemradio");
    item.setAttribute("aria-label", title);
    item.dataset.collection = collection;
    item.textContent = title;
    menu.append(item);
    return item;
  });
  list.after(menu);
  let target;

  function dismissOutside(event) {
    if (!menu.contains(event.target)) menu.hidePopover();
  }

  function open(row, x, y) {
    target = row;
    const image = catalogue.images[row.dataset.stem];
    menu.setAttribute("aria-label", "Image actions for " + image.display_name);
    copy.title = "Copy the full path to the " + (image.original ? "original" : "prepared image");
    finder.hidden = !image.original;
    for (const item of choices) item.setAttribute("aria-checked", String(item.dataset.collection === image.collection));
    row.setAttribute("aria-expanded", "true");
    menu.showPopover();
    document.addEventListener("pointerdown", dismissOutside, true);
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + "px";
    copy.focus({ preventScroll: true });
  }

  list.addEventListener("contextmenu", event => {
    const row = event.target.closest("[data-stem]");
    if (!row) return;
    event.preventDefault();
    open(row, event.clientX, event.clientY);
  });
  list.addEventListener("keydown", event => {
    if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
    event.preventDefault();
    const row = event.target.closest("[data-stem]");
    const bounds = row.getBoundingClientRect();
    open(row, bounds.left, bounds.bottom);
  });
  menu.addEventListener("beforetoggle", event => {
    if (event.newState === "closed") {
      document.removeEventListener("pointerdown", dismissOutside, true);
      target.removeAttribute("aria-expanded");
    }
  });
  menu.addEventListener("click", event => {
    const item = event.target.closest("button");
    if (!item) return;
    menu.hidePopover();
    target.focus({ preventScroll: true });
    if (item === copy) copyPath(catalogue.images[target.dataset.stem]);
    else if (item === finder) showInFinder(catalogue.images[target.dataset.stem]);
    else if (item === duplicateImage) duplicate(target.dataset.stem, target);
    else if (item.getAttribute("aria-checked") === "false") assign(target.dataset.stem, item.dataset.collection);
  });
  menu.addEventListener("keydown", event => {
    const key = event.key;
    if (key === "Escape" || key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      menu.hidePopover();
      target.focus({ preventScroll: true });
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      const items = [...menu.querySelectorAll("button:not([hidden])")];
      const step = key === "ArrowUp" ? -1 : 1;
      const next = key === "Home" ? 0 : key === "End" ? items.length - 1
        : (items.indexOf(event.target) + step + items.length) % items.length;
      items[next].focus();
    }
  });
  return () => menu.hidePopover();
}
