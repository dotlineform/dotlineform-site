import { createDocsViewerToolbarIcon } from "./docs-viewer-toolbar-icon.js";

const MAIN_VIEW_MOUNT_SELECTOR = "[data-docs-viewer-main-view-mount]";

export function mainViewMount(root) {
  if (!root) return null;
  return root.querySelector(MAIN_VIEW_MOUNT_SELECTOR);
}

/** CSS hides sibling elements during Source and Content Detail. Restore bare text on release. */
export function hideDirectDocumentText(mount) {
  const saved = [];
  for (const node of mount.childNodes) {
    // Skip ordinary HTML indentation. A non-breaking space still occupies a line.
    if (node.nodeType !== Node.TEXT_NODE || !/[^ \t\r\n\f]/.test(node.data)) continue;
    saved.push([node, node.data]);
    node.data = "";
  }
  return function restoreDocumentText() {
    for (const [node, text] of saved) node.data = text;
  };
}

export function renderDocsViewerMainView(options = {}) {
  const documentRef = options.document || document;
  const mount = options.mount || null;
  const toolbarMount = options.toolbarMount || null;
  const controls = options.viewRegistry
    ? options.viewRegistry.listControls({ surfaceId: "main-view" }).filter(function (control) {
        return control.available;
      })
    : [];
  if (!mount) return findDocsViewerMainViewRefs({ document: documentRef, root: options.root });

  const main = documentRef.createElement("article");
  main.className = "docsViewer__main";
  main.setAttribute("aria-live", "polite");
  main.setAttribute("data-docs-viewer-panel", "main");

  const toolbar = controls.length ? documentRef.createElement("div") : null;
  if (toolbar) {
    toolbar.className = "docsViewer__mainViewToolbar";
    toolbar.id = "docsViewerMainViewToolbar";
    toolbar.hidden = true;
    toolbar.setAttribute("role", "toolbar");
    toolbar.setAttribute("aria-label", "Document controls");
  }

  const actions = documentRef.createElement("div");
  actions.className = "docsViewer__mainViewToolbarActions";
  actions.setAttribute("data-docs-viewer-control-surface-mount", "main-view");

  if (toolbar) {
    const index = documentRef.createElement("button");
    index.type = "button";
    index.className = "docsViewer__toolbarIconButton docsViewer__collectionIndex";
    index.hidden = true;
    index.title = "index";
    index.setAttribute("aria-label", "index");
    index.appendChild(createDocsViewerToolbarIcon(documentRef, "docsViewer__icon--list"));
    const navigation = documentRef.createElement("div");
    navigation.className = "docsViewer__documentNavigation";
    const readingNavigation = documentRef.createElement("div");
    readingNavigation.className = "docsViewer__readingNavigationMount";
    readingNavigation.hidden = true;
    navigation.append(index, readingNavigation);
    const controlGroup = documentRef.createElement("div");
    controlGroup.className = "docsViewer__mainViewToolbarControlGroup";
    const collectionActions = documentRef.createElement("div");
    collectionActions.className = "docsViewer__collectionActionMount";
    controlGroup.append(actions, collectionActions);
    toolbar.append(navigation, controlGroup);
  }
  if (toolbarMount && toolbar) {
    toolbarMount.replaceChildren(toolbar);
  } else if (toolbarMount) {
    toolbarMount.replaceChildren();
  }

  const content = documentRef.createElement("div");
  content.className = "docsViewer__content";
  content.id = "docsViewerContent";

  if (!toolbarMount && toolbar) {
    main.appendChild(toolbar);
  }
  main.appendChild(content);
  mount.replaceChildren(main);

  return findDocsViewerMainViewRefs({ document: documentRef, root: options.root || mount });
}

export function findDocsViewerMainViewRefs(options = {}) {
  const documentRef = options.document || document;
  const root = options.root || documentRef;
  return {
    main: root.querySelector(".docsViewer__main"),
    toolbar: root.querySelector("#docsViewerMainViewToolbar"),
    collectionIndex: root.querySelector(".docsViewer__collectionIndex"),
    readingNavigation: root.querySelector(".docsViewer__readingNavigationMount"),
    collectionActions: root.querySelector(".docsViewer__collectionActionMount"),
    content: root.querySelector("#docsViewerContent")
  };
}

export function applyDocsViewerMainViewProjection(options = {}) {
  const refs = options.refs || {};
  const projection = options.projection || {};

  applyToolbarHidden(refs.toolbar, projection, "toolbarHidden");
  applyHidden(refs.content, projection, "contentHidden");
}

function applyHidden(element, projection, key) {
  if (!element || !Object.prototype.hasOwnProperty.call(projection, key)) return;
  element.hidden = Boolean(projection[key]);
}

function applyToolbarHidden(element, projection, key) {
  if (!element || !Object.prototype.hasOwnProperty.call(projection, key)) return;
  element.hidden = Boolean(projection[key]);
}
