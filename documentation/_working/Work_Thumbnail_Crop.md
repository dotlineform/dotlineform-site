---
draft: false
doc_id: d-20261231-131610-2660ab
title: Work Thumbnail Crop
added_date: "2026-12-31 13:16:10"
last_updated: "2026-12-31"
summary: Choose a square detail of a Catalogue Work in Studio, preview it as a square and a circle, and keep the full artwork intact.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Work Thumbnail Crop

**Proposed for Studio.** Give the author control over which part of a Work represents it at thumbnail size. Keep the automatic centre crop as the default. The crop belongs to the Work and travels with it wherever its Catalogue thumbnail is used.

## Why

Open [spider webs 2](/docs/?collection=catalogue&doc=01676) from *conditions* in the [Themes index](/docs/?doc=d-20261215-200610-d8dcea). The source is already square, 3543 × 3543 px. Its white print margin survives in the 96 px thumbnail. Inside a circle, four straight edges appear around the photograph. Try about 120% zoom to bring the web to the edge of the circle. Opening the Work should still reveal the complete print, margin and all.

In [espresso 2](/docs/?collection=catalogue&doc=03630) and [edges 1.1](/docs/?collection=catalogue&doc=03562), the white space may be exactly what the thumbnail needs. Leave the choice to the author. A detail can also make a better thumbnail even when the image has no border.

## In the Work Editor

1. Choose **Edit thumbnail** beside **Choose image**. Start with the saved framing or the automatic centred square.
2. Drag the image beneath a square frame and adjust a zoom slider. Show live square and circular previews side by side at thumbnail size. Both show the same crop. The circle is a preview of the [Themes presentation](../deliveries/Themes_Index.md#a-way-through-the-pictures).
3. **Reset** returns to automatic framing. **Cancel** discards changes made in the modal. **Apply** updates the Work draft and its thumbnail preview.
4. **Save** persists the choice. Reopen the Work to adjust it later. Applying Reset and saving removes the override.

## Ownership and next steps

- [ ] **Trace a thumbnail-only save first.** The current [Save and Refresh workflow](../reference/Catalogue_Save_And_Refresh.md#work-media-authoring) stages the thumbnail and the 800, 1200 and 1600 px images together under `image_staged`. Decide how to carry a changed thumbnail through that workflow without re-encoding the primary images or losing an image replacement already awaiting Refresh. Check the existing media version and browser cache behaviour for a changed thumbnail at the same URL.
- [ ] **Studio owns framing.** Use the selected Work image for interactive pan, zoom and preview. Keep these edits in the browser until Save. Decide how to handle an existing crop when the author chooses a different source image. Reconfirming the same original should reproduce the saved crop.
- [ ] **Catalogue owns the saved choice.** Store one optional `thumbnail_crop` on the canonical Work. Agree the coordinate convention for portrait, landscape and square originals before implementation. One option is to express the top-left position relative to the oriented image width and height and the square side relative to its shorter edge. An absent crop retains the existing automatic behaviour.
- [ ] **Media preparation owns the pixels.** Apply the saved square to the original at source resolution and use the [existing WebP settings](../reference/Catalogue_Media_Pipeline_Config.md#thumbnail-colour-conversion). Keep the standard `<work-id>-thumb-96.webp` output. Check that subsequent image preparation and any maintenance rebuild that writes Work thumbnails respect the saved framing.
- [ ] **Check the handoff.** Follow the thumbnail through Refresh Catalogue, Catalogue Regenerate and the existing publication path. The public reader uses the prepared square. Each view retains its own display shape. A [document thumbnail copied from a Work](../../docs-viewer/services/docs_document_thumbnails.py) is an independent image. Reselect the Work there if the document cover should change too.

## Acceptance

- [ ] Frame *spider webs 2*, save, reopen and regenerate. The framing matches both previews. The original and all three full-image renditions remain unchanged after a crop-only edit.
- [ ] Try an off-centre detail on a portrait and a landscape Work. Check Cancel, Apply, Save and Reset. An untouched Work keeps its current thumbnail.
- [ ] Check the same Work in the Studio picker, Catalogue, Media View gallery, Concepts and both Themes views. Confirm that a thumbnail opens the full artwork and that an existing copied document cover stays unchanged.

**Separate ideas.** A hand-made replacement image would need its own source file and management. Automatic border detection, per-view crops, extra thumbnail files and [alternative thumbnail masks](Processing_Blob_Studio_And_Thumbnail_Masks.md) are outside this delivery.
