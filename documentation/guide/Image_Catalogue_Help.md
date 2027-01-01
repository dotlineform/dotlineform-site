# Image Catalogue help

[Files and previews](#files-and-previews) · [Import](#import) · [Resolution](#resolution) · [Edit a thumbnail](#edit-a-thumbnail) · [Edit an original](#edit-an-original) · [Duplicate](#duplicate) · [Organise](#organise) · [Use in a document](#use-in-a-document) · [Delete](#delete)

**Edited a file but still see the old picture?** Select the image and choose **Prepare image…** to refresh the preview and update every saved use. If only one copy should change, [duplicate the image](#duplicate) before editing.

## Files and previews

The catalogue keeps the file you import in `originals/`. It also makes copies in `prepared/` for display in documents. A photograph gets WebP files and a square thumbnail. An SVG stays an SVG.

The preview shows a prepared copy. The dimensions underneath reflect the last preparation. When you save the original in your image editor, the preview and documents stay as they are until you choose **Prepare image…**.

## Import

Choose a collection first to file new images there. With **All images** or **Unused** selected, new images start without a collection.

- **Import image** lets you check the proposed filename without its extension. This is the **Catalogue stem**. If it already exists anywhere in the catalogue, choose a different name to keep both pictures. **Replace** changes the image everywhere it’s used.
- **Import folder** lists the images directly inside the folder. Check the ready and skipped files before confirming. It skips existing names, conflicting names and subfolders.

You can import JPEG, PNG, static WebP, single-frame GIF, single-image TIFF and SVG files up to 64 MiB each.

## Resolution

Leave **Prepare full-resolution WebP** unticked for most images. Tick it for pictures wider than 1600 pixels when readers need to inspect fine detail, such as small labels on a diagram. The catalogue keeps your original either way.

The usual WebP widths are 800, 1200 and 1600 pixels. Preparation never enlarges a smaller image. A 620-pixel original produces a WebP 620 pixels wide, even with the box ticked. The setting has no effect on SVGs.

Some older entries still have an 800-pixel WebP even if the original is smaller. Preparing the image again uses the current original. There’s no need to enlarge it to match an old preview.

[When to prepare a full-resolution WebP](../recipes/When_To_Preserve_Original_Resolution.md) compares the files produced with the box ticked and unticked for a 4032 × 3024 photograph.

## Edit a thumbnail

Select a picture and choose **Edit thumbnail…**, or right-click its row. Drag the picture under the square and adjust **Zoom**. You can also focus the picture and use the arrow keys. Hold Shift for larger steps. The small square shows the result.

**Apply** saves one framing for this picture. **Cancel** discards the edit. Choose **Reset** then **Apply** to return to the automatic centre crop.

- For a raster image, **Apply** updates its square previews in documents. Editing needs a managed original. The original and larger pictures stay intact.
- For an SVG, **Apply** saves just the framing for the catalogue and cover picker. You can use the prepared SVG even without a separate original. Diagrams in the text still show the whole drawing, even at thumbnail width.

**Prepare image…** keeps the framing. **Re-import…** and **Replace** start again with the centre crop. If you’ve edited the original in place, prepare it first so the preview matches it.

For a document cover, open **Document actions → Thumb → Image Catalogue**. Choose the picture and apply it, even if the document has no images. For an SVG, this is when Manage makes a single WebP for both light and dark views. Each cover keeps a separate copy. To update it after reframing, choose the picture again and apply it. **From this document** and **From file** keep their automatic framing.

## Edit an original

Check **Used in** first. Preparing or replacing a shared picture updates every saved use, including drafts.

| What you want to do | What to choose |
| --- | --- |
| Edit the catalogue’s original | Right-click its row and choose **Show in Finder**. Edit the file and save it in place with the same name and format. Then choose **Prepare image…**. |
| Change the resolution setting | Choose **Prepare image…**, tick or clear the box and confirm. |
| Use a replacement file from elsewhere | Choose **Re-import…**. The catalogue keeps the existing stem. |
| Supply a missing original | Choose **Attach original…**. The preview and documents stay as they are until you prepare the image. |

## Duplicate

To trim a border for just one document, make a copy first.

1. Right-click the image and choose **Duplicate image…**. Give it a new stem, for example `rgb-trimmed`.
2. The catalogue selects the copy. It has its own prepared files and, if available, its own original. It starts **Unused**.
3. Right-click the copy, choose **Show in Finder**, trim the border and save the file in place.
4. Choose **Prepare image…** on the copy and check the preview.
5. In Source, put the cursor in the existing image and choose **Edit image → Change…**. Select the copy, check the caption and alt text, then apply the change and save the document.

## Organise

Search by display name, catalogue stem or original filename. **Save** beside **Display name** changes the label. **Rename file** changes the stem and updates saved document references.

Right-click a row or focus it and press **Shift+F10**. Under **Collection**, choose a collection or **None**. The same menu offers **Copy path** and, when there’s an original, **Show in Finder**.

## Use in a document

In Source, choose **Insert image → Doc image**. Select the picture and set its layout, caption and alt text. Choose **Image detail** to let readers open the largest prepared version from this occurrence. Choose **Insert**, then save the document.

To make the picture open a website, choose **External URL** under **What does it link to?** and paste the full address starting with `https://` or `http://`. This choice is available for a single Doc image. For a picture already on the page, place the caret inside its token and choose **Edit image**.

**Used in** links to saved documents. A new insertion appears there when you save. You can use the same image in several documents, each with its own caption and layout.

## Delete

**Unused** shows images with no saved uses. To remove a shared image, first remove or replace every occurrence and save the affected documents. **Delete image…** asks for confirmation before removing the catalogue entry, its original and its prepared files.

[Back to top](#image-catalogue-help)
