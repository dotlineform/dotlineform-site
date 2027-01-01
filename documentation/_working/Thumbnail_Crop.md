---
draft: false
doc_id: d-20261231-131610-2660ab
title: Thumbnail Crop
added_date: "2026-12-31 13:16:10"
last_updated: "2026-12-31"
summary: Share a crop editor between Studio and Image Catalogue. Choose a raster thumbnail or a framed SVG for a document cover, keeping the full artwork intact.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Thumbnail Crop

**Implemented locally in Studio and Docs Viewer Manage.** Each Work or Image Catalogue picture has one square framing. The automatic centre crop remains until the author chooses a detail. **Document actions → Thumb** creates an independent cover. Normal-use review and publication are still open.

## Why

Open [spider webs 2](/docs/?collection=catalogue&doc=01676) from *conditions* in the [Themes index](/docs/?doc=d-20261215-200610-d8dcea). The source is already square, 3543 × 3543 px. Its white print margin survives in the 96 px thumbnail. Inside a circle, four straight edges appear around the photograph. Try about 120% zoom to bring the web to the edge of the circle. Opening the Work should still reveal the complete print, margin and all.

In [espresso 2](/docs/?collection=catalogue&doc=03630) and [edges 1.1](/docs/?collection=catalogue&doc=03562), the white space may be exactly what the thumbnail needs. Leave the choice to the author. A detail can also make a better thumbnail even when the image has no border.

For a Context essay, a small detail might identify the subject better than the whole photograph. Frame it once in Image Catalogue and choose it for the essay, even if the photograph never appears in the text.

## One crop editor

Open **Edit thumbnail…** from either catalogue. Start with the saved framing or the automatic centred square. Drag the image beneath a fixed square frame and adjust the zoom slider. Show a live square preview at thumbnail size. **Cancel** discards the edit. **Reset** restores automatic framing and saving that choice removes the custom crop.

- **Studio → Work Editor.** Click the square or the [Themes circle](../deliveries/Themes_Index.md#a-way-through-the-pictures) below the main preview and caption to open the same editor. **Apply** updates the Work draft and both previews. **Save** persists the choice.
- **Docs → Image Catalogue.** Use the [image row menu](../reference/Media_And_Asset_Handling.md#changing-a-shared-image) alongside **Prepare image…** and **Re-import…**. **Apply** saves the framing for that image. It also updates the prepared square for a raster. An SVG in the text keeps the whole drawing, even at thumbnail width. This is the only place to edit a crop in Docs Viewer.

## Choosing a document thumbnail

**Image Catalogue** is the fourth source in the [Thumb picker](../reference/Media_And_Asset_Handling.md#assigned-document-thumbnails). Review the selected thumbnail before **Apply**. All four choices are free of editing controls.

| Source | What the document receives |
| --- | --- |
| From this document | The selected document image with the usual automatic centre crop, even if Image Catalogue has a custom crop. |
| From file | The chosen local image with the usual automatic centre crop. |
| Catalogue Works | A copy of the Work’s prepared thumbnail. |
| Image Catalogue | A copy of the prepared raster square or a 96 px square rendered from the SVG on Apply. Both use any saved framing. |

Each document keeps its own independent copy. Changing the catalogue crop leaves existing covers alone. To update a cover, reselect the image in **Thumb** and apply it again. [Moments](../reference/Reader_Discovery_And_Return.md#moments) continues to apply its mask in the reader. The mask never becomes part of the saved image.

## Implementation handoff

- [x] The [shared browser editor](../../shared/frontend/js/thumbnail-crop.js) owns pan, zoom, previews and reset. The saved [relative square](../reference/Catalogue_Source_Model.md) works across portrait, landscape and square images. Both catalogues use the [shared WebP encoder](../../studio/shared/python/webp_renditions.py) on raster originals. Re-preparing the same image retains the crop. Replacing it starts with automatic framing.
- [x] In [Studio](../reference/Catalogue_Work_Editor.md#edit-a-thumbnail), Apply updates the draft. [Save and Refresh](../reference/Catalogue_Save_And_Refresh.md#work-media-authoring) distinguish a staged square from a full image set. Regenerate and publication retain the selection. The [derivative utility](../reference/Catalogue_Media_Pipeline_Config.md#derivative-builder) also uses the saved framing.
- [x] In [Image Catalogue](../guide/Image_Catalogue_Help.md#edit-a-thumbnail), editing a raster requires a managed original. Apply saves the crop, updates the prepared square and forwards changed copies to saved uses. The [Thumb service](../../docs-viewer/services/docs_document_thumbnails.py) can copy any prepared raster square, clearing an earlier Work ID.
- [x] A prepared SVG is enough to save a crop in Image Catalogue. Only **Thumb → Image Catalogue → Apply** renders the framed SVG as a cover. The document keeps one WebP for both light and dark views.

### Review and evidence

The Studio thumbnail buttons reuse the main preview source and share a single draft crop. Moving them out of the filename field removed the extra preview lookup and the field’s third grid column. In Chromium, both 64 px buttons opened the editor on Work 00625. Applying a 2× zoom updated both previews. Reopening from the circle, cancelling, keyboard activation and resetting were checked without saving. A blank new Work hid both buttons.

The editor keeps positioning local until Apply. Studio selects a full image or just the square once, including a simultaneous folder relink and crop. Removing the second source comparison and timestamp check avoids reselecting work. A crop alone skips the dimension probe and primary encodes. The existing byte comparison controls the Work media version. The full pending image set takes precedence over a later square so a replacement survives Refresh and publication.

The write boundary checks crop shape, numeric range and source eligibility. Paths come from the selected Work or image record. For Image Catalogue rasters the document picker supplies only a stem. Its prepared square stays inside the existing preview boundary. Changed image copies use the saved usage index. There is no collection scan or automatic cover refresh.

The SVG review confirmed that saving the framing changes catalogue metadata alone. It skips image preparation, usage lookups and document writes. The [cover picker](../../docs-viewer/runtime/js/management/docs-viewer-management-thumb-modal.js) draws the selected sanitised SVG behind a square canvas, reusing the preview and the existing PNG validation and WebP encoding path. This avoids a second SVG renderer, theme variants and new reader data. Drawing the whole vector at the chosen position also works for diagrams with only a `viewBox`.

Temporary-data checks covered oriented and transparent images, reset, source replacement, same-source preparation, version advancement, pending full images, the Refresh media handoff and queue merging, maintenance conversion, Work ID removal and independent Context and Moments copies. Chromium checks covered the editor, row menu, picker search, selection and submission with intercepted writes. On the real *spider webs 2* record, 120% zoom updated the draft and enabled Save. The check stopped before saving.

A temporary Context document exercised the Image Catalogue thumbnail endpoint. Only the figure square changed. Its publication selection retained an earlier independent cover selection. The Markdown, primary files and both document covers were untouched.

Isolated SVG checks covered framing without an original, invalid crops, reset, preparation, rename, duplicate and replacement. In Chromium the saved 96 px covers matched the selected detail for both fixed-size and `viewBox`-only SVGs. Switching back to a raster cleared the SVG framing. The document image stayed whole. Direct device and publication checks remain open.

The field registry check, `bin/lint-python` and `bin/lint-js` on changed sources, `git diff --check`, `bin/site-code-update --check` and `bin/site-validate` passed. The editor is local. Reader filenames, masks and public runtime files are unchanged. Restart the local services and reload both apps before normal-use review.

## Acceptance

- [ ] Frame *spider webs 2*, save, reopen and regenerate. The framing matches both previews. The original and all three full-image renditions remain unchanged after a crop-only edit.
- [ ] Try an off-centre detail on portrait and landscape images in both catalogues. Check Cancel, Apply, Reset and reopening the saved crop. Untouched images keep their current thumbnails.
- [ ] Check the same Work in the Studio picker, Catalogue, Media View gallery, Concepts and both Themes views. Confirm that a thumbnail opens the full artwork and that an existing copied document cover stays unchanged.
- [ ] In Context, compare **From this document** and **Image Catalogue** for the same photograph. Only the latter should use the custom framing. Check **From file** and **Catalogue Works** still behave as before.
- [ ] In Safari, frame an SVG and apply it as a cover. Check the detail against the preview, the whole drawing in the text and the same cover in light and dark views.
- [ ] Assign the same Image Catalogue thumbnail to a Context document and a Moment. Change the crop and reapply it only to Context. Confirm the Moment keeps its previous copy and mask through publication.

**Outside this delivery.** Multiple thumbnail versions, per-document or per-view crop settings, automatic border detection, hand-made replacement images, a Moments mask preview and [alternative masks](Processing_Blob_Studio_And_Thumbnail_Masks.md) remain separate ideas.
