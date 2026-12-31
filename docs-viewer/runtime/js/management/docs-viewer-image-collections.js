import { mountRowMenu, rowMenuAction } from "./docs-viewer-row-menu.js";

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

export function canEditThumbnail(image) {
  return image.filename.endsWith(".svg") || Boolean(image.raster && image.original);
}

/** The menu belongs to the row under the pointer, independently of the preview selection. */
export function mountImageMenu(list, catalogue, { copyPath, showInFinder, duplicate, assign, editThumbnail }) {
  const menu = document.createElement("div");
  menu.className = "imageCatalogue__collectionMenu";
  const copy = rowMenuAction("copy", "Copy path");
  const finder = rowMenuAction("folder-open", "Show in Finder");
  const duplicateImage = rowMenuAction("images", "Duplicate image…");
  const crop = rowMenuAction("image", "Edit thumbnail…");
  const divider = document.createElement("div");
  divider.className = "docsViewer__contextDivider";
  divider.setAttribute("role", "separator");
  const heading = document.createElement("strong");
  heading.textContent = "Collection";
  menu.append(copy, finder, crop, duplicateImage, divider, heading);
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

  return mountRowMenu(list, "[data-stem]", menu, row => {
    const image = catalogue.images[row.dataset.stem];
    menu.setAttribute("aria-label", "Image actions for " + image.display_name);
    copy.title = "Copy the full path to the " + (image.original ? "original" : "prepared image");
    finder.hidden = !image.original;
    crop.hidden = !canEditThumbnail(image);
    for (const item of choices) item.setAttribute("aria-checked", String(item.dataset.collection === image.collection));
    return item => {
      if (item === copy) copyPath(image);
      else if (item === finder) showInFinder(image);
      else if (item === crop) editThumbnail(row.dataset.stem);
      else if (item === duplicateImage) duplicate(row.dataset.stem, row);
      else if (item.getAttribute("aria-checked") === "false") assign(row.dataset.stem, item.dataset.collection);
    };
  });
}
