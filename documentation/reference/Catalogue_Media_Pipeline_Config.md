---
draft: false
doc_id: d-20260331-154730-b019e0
title: Catalogue Media Pipeline Config
added_date: "2026-03-31 15:47:30"
last_updated: "2026-12-31"
parent_id: d-20260423-000000-d015e6

---

# Catalogue Media Pipeline Config

`_data/pipeline.json` owns logical Work-media roots, staging subpaths, rendition names and encoding. `studio/shared/python/pipeline_config.py` loads that policy. The Catalogue resolver applies `paths.media.root_subdir` relative to `$DOTLINEFORM_PROJECTS_BASE_DIR/dotlineform-site/`. The Docs workspace separately owns Working/Preview assets and public destinations. [Pipeline source](../../_data/pipeline.json) · [Loader](../../studio/shared/python/pipeline_config.py) · [Destination configuration](../../docs-viewer/config/workspace/docs-workspace.json)

## Work Media Sources

The logical identities `projects` and `processing` resolve beneath `DOTLINEFORM_PROJECTS_BASE_DIR/projects/` and `processing/`. Canonical Work source omits `media_source_id` for the default `projects` identity. A supplied identity must match configuration. The shared resolver confines the selected folder/file path and rejects symlink traversal. The source identity changes original lookup while generated Work IDs and rendition names stay stable. [Source resolver](../../studio/shared/python/catalogue_work_media_sources.py)

Studio accepts `.tif` and `.tiff` as Work image sources. For a file you can use in both Studio and [Docs Image Catalogue](Media_And_Asset_Handling.md#image-catalogue-import), export a single upright image with LZW or ZIP compression. Choose sRGB for colour work. Apply rotation to the pixels before export because Studio can ignore a TIFF orientation tag. If the image has transparency, choose straight (unassociated) alpha to avoid darkening partially transparent colours in Studio.

## Save And Refresh

Normal Save calls `catalogue_build_media.py` to prepare the selected original's configured renditions in temporary files. `catalogue_output_media.py` supplies Projects staging as the destination and the current flag-selected staging/Working bytes for comparison. `catalogue_media_version.py` commits the prepared bytes, dimensions, version and flags through the transaction owner.

The editor reads the staged image set when `image_staged` is true, or just the staged square when `thumbnail_staged` is true. Each download has its own `staged` flag. Refresh hands those exact selected bytes to Working, clears flags and removes the copied staging files. Regenerate and Publish carry the completed version and selection onward. [Save trace](Catalogue_Services.md#follow-a-work-save-and-refresh) · [Media/version lifecycle](Catalogue_Save_And_Refresh.md#work-media-authoring)

`variants.primary.widths` supplies the primary widths for generation, the reader policy and media transfer. The checked widths are 800, 1200 and 1600 px, with a 96 px thumbnail and WebP encoding. Catalogue Save, Studio’s derivative utility and Docs raster intake call the [shared WebP encoder](../../studio/shared/python/webp_renditions.py) with these settings. Each workflow owns its file selection, destinations and publication. A change to variants can affect generation, filenames, browser references and public transfers, so trace those owners together.

## Thumbnail Colour Conversion

The thumbnail encoder uses Lanczos scaling with accurate rounding and selects `yuv420p|yuva420p` to preserve transparency and keep greys neutral at 96 px. Automatic framing crops the centre after scaling. For a saved [custom square](Catalogue_Source_Model.md), FFmpeg crops the original before scaling to preserve detail. Studio and Docs Image Catalogue share this encoder and the [browser editor](../../shared/frontend/js/thumbnail-crop.js). [Shared encoder](../../studio/shared/python/webp_renditions.py) · [Colour thumbnail diagnosis](../deliveries/Studio_And_Catalogue_Ownership_Review.md#thumbnail-colour-diagnosis)

## Derivative Builder

The standalone utility prepares derivatives from staged inputs for explicit maintenance. When writing selected five-digit Work files it reads the Works map once and applies each saved crop to the matching thumbnail.

```bash
python3 studio/services/media/make_srcset_images.py INPUT_DIR OUTPUT_DIR JOBS
```

Use `--dry-run` to inspect intended writes/cleanup. Omitted directories use its configured staging paths. Selected/success-ID manifests and the default job count are defined by the pipeline. The utility owns conversion and staged-input cleanup. Normal canonical Save/version completion uses the owners above. [Utility](../../studio/services/media/make_srcset_images.py) · [Separate maintenance transport](Publish_Media_To_R2.md)
