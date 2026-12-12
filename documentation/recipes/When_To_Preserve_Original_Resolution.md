# When to preserve original resolution in Docs Viewer

Leave **Preserve original resolution** unchecked for most imports. Tick it when the image is wider than 1600 pixels and readers will want to inspect fine detail, such as small labels on a diagram.

The Image Catalogue always keeps the file you import in `originals/` at its original resolution and quality. The checkbox controls whether Docs Viewer also prepares a full-resolution WebP for readers.

## Decide whether the extra detail will help

| Image | Recommended setting |
| --- | --- |
| Photograph illustrating an essay | Leave unchecked |
| Photograph where fine texture matters | Tick |
| Complex diagram with small labels | Tick |
| Screenshot containing small text | Tick |
| Scanned historical document or handwritten notes | Tick |
| Simple graphic or decorative image | Leave unchecked |
| Any image 1600 pixels wide or smaller | Either setting gives the same result |
| SVG | The setting doesn’t apply |

## What a 4032 × 3024 photograph produces

| File | Unchecked | Checked |
| --- | --- | --- |
| Square thumbnail | 96 × 96 | 96 × 96 |
| Small WebP | 800 × 600 | 800 × 600 |
| Medium WebP | 1200 × 900 | 1200 × 900 |
| Large WebP | 1600 × 1200 | 1600 × 1200 |
| Full-resolution WebP | — | 4032 × 3024 |
| Original kept in `originals/` | 4032 × 3024 | 4032 × 3024 |

The full-resolution WebP keeps the original pixel dimensions and uses WebP compression. It takes extra space in Working and adds to the files transferred at publication.

The responsive images offered to the browser in the document’s `srcset` are the same either way. The browser fetches the full-resolution WebP only when a reader opens the image, so it adds nothing to the initial page download.

## Let readers open the image

Two settings work together. **Preserve original resolution** in the Image Catalogue determines the largest version available to readers. **Image detail** in **Add image** or **Edit image** lets readers open the image at that particular point in a document.

For the photograph above, tick **Image detail** and save the document. When a reader opens the photograph, they’ll see the 1600 × 1200 version if you left **Preserve original resolution** unchecked, or the 4032 × 3024 version if you ticked it.

## Change your mind later

1. Open **Actions → Image Catalogue** and select the image.
2. Check **Used in** to see which documents share it.
3. Choose **Prepare image…**, tick or clear **Preserve original resolution** and confirm.

Working prepares the image from the saved original, updates affected document copies and queues changes for eligible documents. You can leave the original where it is. There’s no need to re-import it.

For more detail, see [Changing a shared image](../reference/Media_And_Asset_Handling.md#changing-a-shared-image) and [Document image detail](../reference/Document_Image_Detail.md).
