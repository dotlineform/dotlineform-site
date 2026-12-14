#!/usr/bin/env python3
"""Docs Management local-service endpoint path constants."""

HEALTH_PATH = "/health"
CAPABILITIES_PATH = "/capabilities"

GENERATED_INDEX_TREE_PATH = "/docs/index-tree"
GENERATED_RECENT_PATH = "/docs/recent"
SELECTED_PATH = "/docs/selected"
GENERATED_PAYLOAD_PATH = "/docs/doc"
GENERATED_WORKSPACE_LINKS_PATH = "/docs/workspace-links"
GENERATED_SEARCH_PATH = "/docs/search"
SAVED_SEARCHES_PATH = "/docs/saved-searches"
DELETE_SAVED_SEARCH_PATH = "/docs/saved-searches/delete"
UNPUBLISHABLE_REPORT_PATH = "/docs/unpublishable-report"
CATALOGUE_MEDIA_TARGETS_PATH = "/docs/catalogue-media-targets"
CATALOGUE_MEDIA_CONFIG_PATH = "/docs/catalogue-media-config"
CATALOGUE_GALLERY_PATH = "/docs/catalogue-gallery"
CATALOGUE_GALLERY_REPORT_SEARCH_PATH = "/docs/catalogue-gallery-report-search"
CATALOGUE_WORKS_REPORT_PATH = "/docs/catalogue-works-report"
SERIES_GALLERIES_REPORT_PATH = "/docs/series-galleries-report"
CATALOGUE_REGENERATE_PATH = "/docs/catalogue/regenerate"
IMPORT_SOURCE_DIRECTORIES_PATH = "/docs/import-source-directories"
IMPORT_SOURCE_FILES_PATH = "/docs/import-source-files"

SOURCE_PATH = "/docs/source"
DOCUMENT_LINK_TARGETS_PATH = "/docs/document-link-targets"
METADATA_PATH = "/docs/metadata"
SOURCE_SAVE_PATH = "/docs/source/save"
OPEN_SOURCE_PATH = "/docs/open-source"
OPEN_PUBLICATION_IGNORE_PATH = "/docs/open-publication-ignore"
OPEN_RECENT_EXCLUSIONS_PATH = "/docs/open-recent-exclusions"
OPEN_LOCAL_TARGET_PATH = "/docs/open-local-target"
BROKEN_LINKS_PATH = "/docs/broken-links"
PROJECT_STATE_PATH = "/docs/project-state"
PROJECT_MEDIA_REPORTS = {"/docs/videos-report": "videos", "/docs/music-report": "music"}
MEDIA_METADATA_PATH = "/docs/media-metadata"
MEDIA_REFRESH_PATH = "/docs/media-refresh"
R2_MEDIA_REPORT_PATH = "/docs/r2-media-report"
R2_STORAGE_REPORT_PATH = "/docs/r2-storage-report"
OPEN_MEDIA_SOURCE_PATH = "/docs/open-media-source"
UNCATALOGED_FILES_PATH = "/docs/uncataloged-files"
MISSING_SOURCE_FILES_PATH = "/docs/missing-source-files"
WORK_DOWNLOADS_PATH = "/docs/work-downloads"
WORK_LINKS_PATH = "/docs/work-links"
OPEN_WORK_DOWNLOAD_PATH = "/docs/open-work-download"
IMPORT_SOURCE_PATH = "/docs/import-source"
IMPORT_DOC_PATH = "/docs/import-doc"
IMAGE_CATALOGUE_PATH = "/docs/image-catalogue"
IMAGE_IMPORT_PATH = "/docs/image-catalogue/import"
IMAGE_PREVIEW_PATH = "/docs/image-catalogue/preview"
IMAGE_METADATA_PATH = "/docs/image-catalogue/metadata"
IMAGE_DELETE_PATH = "/docs/image-catalogue/delete"
IMAGE_RENAME_PATH = "/docs/image-catalogue/rename"
IMAGE_DUPLICATE_PATH = "/docs/image-catalogue/duplicate"
IMAGE_ATTACH_PATH = "/docs/image-catalogue/attach-original"
IMAGE_PREPARE_PATH = "/docs/image-catalogue/prepare"
SOURCE_MEDIA_PREPARE_PATH = "/docs/source/media"
SET_DRAFT_PATH = "/docs/set-draft"
SET_SELECTED_PATH = "/docs/set-selected"
THUMBNAIL_PATH = "/docs/thumbnail"
CREATE_PATH = "/docs/create"
REFRESH_DISCOVERY_PATH = "/docs/refresh-discovery"
REBUILD_DOCUMENT_PATH = "/docs/rebuild-document"
PUBLISH_PATH = "/docs/publish"
MOVE_PATH = "/docs/move"
ORDER_CHILDREN_PATH = "/docs/order-children"
DELETE_PATH = "/docs/delete"
BOOK_COPY_PATH = "/docs/book/copy"
BOOK_TREE_PATH = "/docs/book/tree"
BOOK_SOURCES_PATH = "/docs/book/sources"
BOOK_COPIED_PATH = "/docs/book/copied"
BOOK_CLEAR_COPIED_PATH = "/docs/book/copied/clear"
STATIC_HTML_EXPORT_PREVIEW_PATH = "/docs/export/static-html/preview"
STATIC_HTML_EXPORT_APPLY_PATH = "/docs/export/static-html/apply"

GET_PATHS = (
    HEALTH_PATH,
    CAPABILITIES_PATH,
    GENERATED_INDEX_TREE_PATH,
    GENERATED_RECENT_PATH,
    SELECTED_PATH,
    GENERATED_PAYLOAD_PATH,
    GENERATED_WORKSPACE_LINKS_PATH,
    GENERATED_SEARCH_PATH,
    SAVED_SEARCHES_PATH,
    UNPUBLISHABLE_REPORT_PATH,
    CATALOGUE_MEDIA_TARGETS_PATH,
    CATALOGUE_MEDIA_CONFIG_PATH,
    CATALOGUE_GALLERY_PATH,
    CATALOGUE_GALLERY_REPORT_SEARCH_PATH,
    CATALOGUE_WORKS_REPORT_PATH,
    SERIES_GALLERIES_REPORT_PATH,
    IMAGE_CATALOGUE_PATH,
    IMAGE_PREVIEW_PATH,
    SOURCE_PATH,
    DOCUMENT_LINK_TARGETS_PATH,
    METADATA_PATH,
    IMPORT_SOURCE_DIRECTORIES_PATH,
    IMPORT_SOURCE_FILES_PATH,
    MEDIA_METADATA_PATH,
    R2_MEDIA_REPORT_PATH,
    R2_STORAGE_REPORT_PATH,
    BROKEN_LINKS_PATH,
    PROJECT_STATE_PATH,
    *PROJECT_MEDIA_REPORTS,
    UNCATALOGED_FILES_PATH,
    BOOK_COPIED_PATH,
)

POST_PATHS = (
    GENERATED_WORKSPACE_LINKS_PATH,
    SAVED_SEARCHES_PATH,
    DELETE_SAVED_SEARCH_PATH,
    CATALOGUE_REGENERATE_PATH,
    SOURCE_SAVE_PATH,
    OPEN_SOURCE_PATH,
    OPEN_PUBLICATION_IGNORE_PATH,
    OPEN_RECENT_EXCLUSIONS_PATH,
    OPEN_LOCAL_TARGET_PATH,
    BROKEN_LINKS_PATH,
    PROJECT_STATE_PATH,
    *PROJECT_MEDIA_REPORTS,
    OPEN_MEDIA_SOURCE_PATH,
    MEDIA_REFRESH_PATH,
    R2_MEDIA_REPORT_PATH,
    R2_STORAGE_REPORT_PATH,
    UNCATALOGED_FILES_PATH,
    MISSING_SOURCE_FILES_PATH,
    WORK_DOWNLOADS_PATH,
    WORK_LINKS_PATH,
    OPEN_WORK_DOWNLOAD_PATH,
    IMPORT_SOURCE_PATH,
    IMPORT_DOC_PATH,
    IMAGE_IMPORT_PATH,
    IMAGE_METADATA_PATH,
    IMAGE_DELETE_PATH,
    IMAGE_RENAME_PATH,
    IMAGE_DUPLICATE_PATH,
    IMAGE_ATTACH_PATH,
    IMAGE_PREPARE_PATH,
    SOURCE_MEDIA_PREPARE_PATH,
    SET_DRAFT_PATH,
    SET_SELECTED_PATH,
    THUMBNAIL_PATH,
    CREATE_PATH,
    REFRESH_DISCOVERY_PATH,
    REBUILD_DOCUMENT_PATH,
    PUBLISH_PATH,
    MOVE_PATH,
    ORDER_CHILDREN_PATH,
    DELETE_PATH,
    BOOK_COPY_PATH,
    BOOK_TREE_PATH,
    BOOK_SOURCES_PATH,
    BOOK_CLEAR_COPIED_PATH,
    STATIC_HTML_EXPORT_PREVIEW_PATH,
    STATIC_HTML_EXPORT_APPLY_PATH,
)

OPTIONS_PATHS = tuple(dict.fromkeys((*POST_PATHS, *GET_PATHS)))
