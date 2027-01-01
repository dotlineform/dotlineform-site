export function rowMenuAction(icon, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.tabIndex = -1;
  button.className = "docsViewer__contextAction";
  button.setAttribute("role", "menuitem");
  const symbol = typeof icon === "string" ? document.createElement("span") : icon;
  if (typeof icon === "string") symbol.className = "docsViewer__icon--" + icon;
  symbol.classList.add("docsViewer__listIcon");
  symbol.setAttribute("aria-hidden", "true");
  button.append(symbol, " " + label);
  return button;
}

export function positionActionMenu(menu, x, y) {
  menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + "px";
  menu.querySelector("button:not([hidden]):enabled").focus({ preventScroll: true });
}

/** Prepare actions for the row under the pointer or keyboard focus, independent of selection.
 * Return no handler from prepare to leave the browser's context menu available. */
export function mountRowMenu(list, rowSelector, menu, prepare) {
  menu.classList.add("docsViewer__contextMenu");
  // Some browsers dispatch contextmenu before pointerup, which dismisses an automatic popover.
  menu.popover = "manual";
  menu.setAttribute("role", "menu");
  list.after(menu);
  let active;

  function dismissOutside(event) {
    if (!menu.contains(event.target)) menu.hidePopover();
  }

  function open(event, keyboard) {
    const row = event.target.closest(rowSelector);
    if (!row) return;
    const activate = prepare(row);
    if (!activate) return;
    event.preventDefault();
    const restoreFocus = event.target.closest("button, a, input, summary") || document.activeElement;
    active = { row, restoreFocus, activate };
    const bounds = keyboard && restoreFocus.getBoundingClientRect();
    const x = keyboard ? bounds.left : event.clientX;
    const y = keyboard ? bounds.bottom : event.clientY;
    row.classList.add("is-context-target");
    if (row.hasAttribute("aria-haspopup")) row.setAttribute("aria-expanded", "true");
    menu.showPopover();
    document.addEventListener("pointerdown", dismissOutside, true);
    positionActionMenu(menu, x, y);
  }

  list.addEventListener("contextmenu", event => open(event, false));
  list.addEventListener("keydown", event => {
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) open(event, true);
  });
  menu.addEventListener("beforetoggle", event => {
    if (event.newState === "closed") {
      document.removeEventListener("pointerdown", dismissOutside, true);
      active.row.classList.remove("is-context-target");
      if (active.row.hasAttribute("aria-haspopup")) active.row.removeAttribute("aria-expanded");
      active = null;
    }
  });
  function close(item) {
    const { restoreFocus, activate } = active;
    menu.hidePopover();
    restoreFocus.focus({ preventScroll: true });
    if (item) activate(item);
  }
  bindActionMenu(menu, close);
  return () => menu.hidePopover();
}

export function bindActionMenu(menu, close) {
  menu.addEventListener("click", event => {
    const item = event.target.closest("button");
    if (item) close(item);
  });
  menu.addEventListener("keydown", event => {
    const key = event.key;
    if (key === "Escape" || key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      const items = [...menu.querySelectorAll("button:not([hidden]):enabled")];
      const step = key === "ArrowUp" ? -1 : 1;
      const next = key === "Home" ? 0 : key === "End" ? items.length - 1
        : (items.indexOf(event.target) + step + items.length) % items.length;
      items[next].focus();
    }
  });
}
