---
draft: false
doc_id: d-20261018-191000-687cad
title: Document Image Detail
added_date: "2026-10-18 19:10:00"
last_updated: "2026-12-13"
summary: Open a document image in Content Detail with a click, tap or keyboard.
parent_id: d-20260424-000000-50b63f
---
# Document Image Detail

In Source, **Insert image or link → Image → Doc image** starts with **Image detail** for each new raster or SVG, including a batch. The editor writes `opens=detail`. **No link** writes `opens=none`. To show a crop and open the complete artwork, choose [Work in Media View](Document_And_Catalogue_References.md#docs-owned-images) and select the Work. **Edit image or link** restores the saved choice, so an existing static image stays static. **Save** applies the change to the document.

Check the result on an iPad in portrait and landscape. A useful enlargement lets the reader see something that was hard to make out in the passage. If tapping offers little extra detail, consider changing the picture, its size on the page or its prepared resolution.

```md
[[image:docs/img/example.webp|alt=Evening%20light&placement=full&fill_width=true&opens=detail]]
```

## Viewer And Lifecycle

Click or tap the image, or focus it and press Enter or Space. Image detail uses its alt text as the title and fits the whole picture within the available width and height. It preserves the aspect ratio and leaves smaller images at their natural size. A square thumbnail opens the whole frame.

For a prepared raster, Image detail loads the largest display rendition or its preserved original-resolution WebP. Use **Open in new tab** to inspect the same file at full resolution. **Back to document** restores the passage, scroll position and keyboard focus. [Catalogue Media View](Catalogue_Media_View.md)

Choose **Preserve original resolution** when adding or replacing a raster wider than 1600px that readers need to inspect closely. The generated figure carries its detail target when **Image detail** is selected. Manage and Public fetch it when the reader opens the image. [Media intake](Media_And_Asset_Handling.md#add-a-new-image-or-download) · [Image detail adapter](../../docs-viewer/runtime/js/shared/docs-viewer-image-detail.js)

## Theme-aware SVG images

To let a Docs-owned illustration follow the reader’s light and dark settings, give it a filename ending in `-themed.svg` and include targets with the IDs `light` and `dark` in the SVG. Its stylesheet can use `:target` to change the ink for labels and leave the illustrated colours fixed. Reference the file once with the usual image token. The viewer selects the target when the image appears and when the reader switches themes. **Open image** and **Open in new tab** use the same selection.
