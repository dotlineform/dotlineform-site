---
draft: false
doc_id: d-20261018-191000-687cad
title: Document Image Detail
added_date: "2026-10-18 19:10:00"
last_updated: "2026-12-05"
summary: Open a document image in Content Detail with a click, tap or keyboard.
parent_id: d-20260424-000000-50b63f
---
# Document Image Detail

In Source, select **Image detail** in **Add image** or **Edit image** to let readers open that raster or SVG image. The checkbox adds `detail=true` to the end of the Docs-owned image token. Clearing it removes the field. **Save** applies the choice to the document.

```md
[[image:docs/img/example.webp|alt=Evening%20light&placement=full&fill_width=true&detail=true]]
```

## Viewer And Lifecycle

Click or tap the image, or focus it and press Enter or Space. Content Detail uses its alt text as the title. Opening a prepared raster loads the largest display rendition or its preserved original-resolution WebP. A square thumbnail opens the whole frame. **Open in new tab** uses the same target. **Back to document** restores the passage, scroll position and keyboard focus. [Catalogue Media View](Catalogue_Media_View.md)

Choose **Preserve original resolution** when adding or replacing a raster wider than 1600px that readers need to inspect closely. The generated figure carries its detail target when **Image detail** is selected. Manage and Public fetch it when the reader opens the image. [Media intake](Media_And_Asset_Handling.md#add-a-new-image-or-download) · [Image detail adapter](../../docs-viewer/runtime/js/shared/docs-viewer-image-detail.js)

## Theme-aware SVG images

To let a Docs-owned illustration follow the reader’s light and dark settings, give it a filename ending in `-themed.svg` and include targets with the IDs `light` and `dark` in the SVG. Its stylesheet can use `:target` to change the ink for labels and leave the illustrated colours fixed. Reference the file once with the usual image token. The viewer selects the target when the image appears and when the reader switches themes. **Open image** and **Open in new tab** use the same selection.
