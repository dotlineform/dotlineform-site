import {
  collectRequiredElements,
  createCatalogueEditorRouteStateOptions
} from "./catalogue-editor-route-boot.js";
import {
  createCatalogueEditorMessageRoleNode
} from "./catalogue-editor-message-controller.js";
import {
  loadCatalogueMediaConfig
} from "./catalogue-media-preview.js";
import {
  createStudioModalHost
} from "./studio-modal.js";

export const WORK_ROUTE_STATE = createCatalogueEditorRouteStateOptions({
  route: "catalogue-work",
  bulkIdsKey: "bulkWorkIds",
  busyKeys: ["isSaving", "isBuilding", "isDeleting"]
});

export function collectWorkEditorElements() {
  return collectRequiredElements({
    root: "catalogueWorkRoot",
    loadingNode: "catalogueWorkLoading",
    emptyNode: "catalogueWorkEmpty",
    fieldsNode: "catalogueWorkFields",
    readonlyNode: "catalogueWorkReadonly",
    previewNode: "catalogueWorkPreview",
    summaryPanelNode: "catalogueWorkSummaryPanel",
    summaryNode: "catalogueWorkSummary",
    resourcesPanelNode: "catalogueWorkResourcesPanel",
    resourcesActionsNode: "catalogueWorkResourcesActions",
    resourcesMetaNode: "catalogueWorkResourcesMeta",
    resourcesResultsNode: "catalogueWorkResourcesResults",
    searchNode: "catalogueWorkSearch",
    findWorksButton: "catalogueWorkFindWorks",
    starButton: "catalogueWorkStar",
    popupNode: "catalogueWorkPopup",
    popupListNode: "catalogueWorkPopupList",
    newButton: "catalogueWorkNew",
    saveButton: "catalogueWorkSave",
    refreshButton: "catalogueWorkRefresh",
    refreshStatusNode: "catalogueWorkRefreshStatus",
    deleteButton: "catalogueWorkDelete",
    statusNode: "catalogueWorkStatus",
    metaNode: "catalogueWorkMeta",
    editorPane: "catalogueWorkEditorPane",
    listExpandButton: "catalogueWorkListExpand",
    seriesBrowseSearch: "catalogueWorkSeriesBrowseSearch",
    seriesBrowseEdit: "catalogueWorkSeriesBrowseEdit",
    browseNew: "catalogueWorkBrowseNew",
    seriesBrowsePopup: "catalogueWorkSeriesBrowsePopup",
    seriesBrowseMembers: "catalogueWorkSeriesBrowseMembers",
    trackField: "catalogueGalleryTrackField",
    trackInput: "catalogueGalleryTrackId",
    seriesBrowseStatus: "catalogueWorkSeriesBrowseStatus",
    seriesBrowseCount: "catalogueWorkSeriesBrowseCount",
    galleryShortcuts: "catalogueWorkGalleryShortcuts",
    galleryAddWorks: "catalogueWorkGalleryAddWorks"
  });
}

export function createWorkEditorState(elements, options = {}) {
  const {
    root,
    fieldsNode,
    readonlyNode,
    searchNode,
    popupNode,
    popupListNode,
    newButton,
    saveButton,
    refreshButton,
    refreshStatusNode,
    deleteButton,
    statusNode,
    previewNode,
    summaryNode,
    resourcesPanelNode,
    resourcesMetaNode,
    resourcesResultsNode,
    metaNode
  } = elements;
  const mediaConfigLoader = options.mediaConfigLoader || loadCatalogueMediaConfig;
  const modalHostFactory = options.modalHostFactory || createStudioModalHost;

  return {
    root,
    config: null,
    mode: "single",
    workSearchById: new Map(),
    mediumOptions: [],
    mediumSearch: null,
    seriesById: new Map(),
    galleriesById: new Map(),
    galleryPicker: null,
    seriesBrowser: null,
    layout: null,
    sourceWorkRecordsById: new Map(),
    starButton: elements.starButton,
    workStar: null,
    browseKind: "series",
    currentWorkId: "",
    currentRecord: null,
    nextSuggestedWorkId: "",
    bulkWorkIds: [],
    bulkBrowseKind: "",
    bulkRecords: new Map(),
    bulkTouchedFields: new Set(),
    bulkMixedFields: new Set(),
    /** @type {import("./catalogue-work-source-folder.js").WorkSourceFolder | null} */
    pendingSourceFolder: null,
    baselineDraft: null,
    draft: {},
    pendingAttachments: new Map(),
    sourceControls: new Map(),
    regenerateImage: false,
    imagePreview: null,
    automaticDimensionFields: new Set(),
    manualDimensionFields: new Set(),
    /** @type {import("./catalogue-work-batch.js").PendingWorkBatch | null} */
    pendingWorkBatch: null,
    attachmentLimits: null,
    validationErrors: new Map(),
    mediaConfig: mediaConfigLoader(root),
    workMediaSourceConfig: null,
    isSaving: false,
    isBuilding: false,
    isChangingPlayback: false,
    isDeleting: false,
    isEditingDefinition: false,
    isOpeningSource: false,
    refreshStatus: null,
    serverAvailable: false,
    modalHost: modalHostFactory({ root }),
    activeModalController: null,
    fieldNodes: new Map(),
    projectMediaFolderButtons: new Map(),
    fieldStatusNodes: new Map(),
    mediaSourceButton: null,
    messageController: null,
    readonlyNodes: new Map(),
    fieldsNode,
    readonlyNode,
    searchNode,
    workSearchClearButton: null,
    popupNode,
    popupListNode,
    newButton,
    saveButton,
    refreshButton,
    refreshStatusNode,
    deleteButton,
    statusNode,
    warningNode: createCatalogueEditorMessageRoleNode("catalogueWorkWarning", "warning"),
    resultNode: createCatalogueEditorMessageRoleNode("catalogueWorkResult", "result"),
    previewNode,
    summaryNode,
    resourcesActionsNode: elements.resourcesActionsNode,
    resourcesPanelNode,
    resourcesMetaNode,
    resourcesResultsNode,
    metaNode
  };
}

export function createWorkRouteStateOptions(state, callbacks = {}, overrides = {}) {
  return {
    setTextWithState: callbacks.setTextWithState,
    setOpenInputMode: callbacks.setOpenInputMode,
    setPopupVisibility: callbacks.setPopupVisibility,
    applyDraftToInputs: callbacks.applyDraftToInputs,
    applyReadonly: callbacks.applyReadonly,
    clearReadonlyFields: callbacks.clearReadonlyFields,
    updateEditorState: callbacks.updateEditorState,
    ...overrides
  };
}
