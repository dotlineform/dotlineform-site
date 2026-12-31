---
draft: false
doc_id: d-20260514-184303-7914e2
title: Media And Asset Handling
added_date: "2026-05-14 18:43:03"
last_updated: "2026-12-31"
summary: Document-owned media and thumbnails through Save, reuse, Delete, publication and inventory.
parent_id: d-20260424-000000-50b63f

---
# Document media and thumbnails

Docs Viewer stores document-owned media in Working and uses the same logical identities in Manage and Public. Source Save owns body media, **Edit → Thumb** owns the document's list thumbnail, confirmed document Delete owns whole-document cleanup, and Publish applies their completed selections. Catalogue Work media follows its own workflow. [Catalogue media](Catalogue_Media_View.md) · [Publish and deploy](../guide/Publish_And_Deploy.md)

For example, save a photo on a draft, then paste its reference into a publishable document and save that document. The second Save copies the photo into the destination's own folder. You can then delete the draft and its copy. The next Publish sends the destination document and its photo and applies the draft's queued removals. Each document's thumbnail is managed separately.

## Workspace Configuration And Storage

Ordinary body media uses `docs/<type>/<doc_id>/<file>` in source. Named collections use `docs/collections/<collection>/<type>/<doc_id>/<file>`. The configured Working location is `working/assets/media/workspace/<type>/` or `working/assets/media/collections/<collection>/<type>/`. Body types are `img`, `svg`, `files` and `html`. The fixed thumbnail sits directly under the owner's `thumbs/` family as `<doc_id>-thumb.webp`. The owner and document ID distinguish same-named files. Current named document-media owners are Library, Book, Context (`context`), Themes (`themes`), Concepts, Moments, Texts and Project Notes. [Workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json)

## Image Catalogue Import

In Manage, choose **Image Catalogue** immediately before **Actions** in the top toolbar. Choose an image to see its preview, display name, catalogue stem, prepared format and saved uses. **Save** changes the display name only. **Back to document** returns to the invoking document or report. **Open in new tab** opens the selected image alongside the document.

Choose ⓘ beside **Open in new tab** for [Image Catalogue help](../guide/Image_Catalogue_Help.md). The guide opens in a separate tab and links to the [full-resolution WebP recipe](../recipes/When_To_Preserve_Original_Resolution.md). With management enabled, the local Docs service renders these Markdown files at `/docs/help/image-catalogue/` and `/docs/help/image-catalogue/resolution/`. Reload the help page after editing either file.

The catalogue and the **Doc image** picker share the same filters. Select a collection icon to see images assigned to it. **All images** includes every image, even those without a collection. **Unused** shows every image with no saved document uses anywhere in Working. Search narrows the active list by display name, catalogue stem or original filename.

**Import image** and **Import folder** assign new images to the selected collection. Imports under **All images** or **Unused** and images brought in with a document start unassigned. **Replace**, **Re-import…**, renaming and preparing the image again retain its assignment. The catalogue checks duplicate filenames across all collections.

**Image Catalogue** accepts JPEG, PNG, static WebP, single-frame GIF, single-image TIFF (`.tif` or `.tiff`) and SVG. The limit is 64 MiB per image. Working keeps the original bytes, including the full bit depth of a TIFF. Documents use the prepared WebP or sanitized SVG.

For a TIFF from Affinity or Photoshop, export one 8-bit or 16-bit RGB or greyscale image. Uncompressed, LZW and ZIP files work. LZW and ZIP reduce file size without losing detail. For colour work, convert to sRGB on export because the WebP encoder does no colour profile conversion. For transparency, RGB with an alpha channel works at both bit depths. Use RGB for a 16-bit greyscale image with transparency. Export a single page from a multi-page file and convert CMYK artwork to RGB before import. [Studio TIFF settings](Catalogue_Media_Pipeline_Config.md#work-media-sources)

In the Image Catalogue, right-click an image row or focus it and press **Shift+F10**. The menu acts on that row even when a different image is selected. **Copy path** copies the full local path of the managed original or, if there is none, the prepared preview. **Show in Finder** appears just below it when a managed original is available.

Under **Collection** in the same menu, the check mark shows the current assignment. Choose another collection or **None** to clear it. The change saves immediately. Collection is a way to organise the list. For example, an illustration assigned to Library can appear in both Context and Concepts. **Used in** shows the actual saved references, and removing them all leaves the Library assignment intact.

Choose **Import image** and select a file. Review the proposed lowercase filename without its extension. For a raster, **Prepare full-resolution WebP** adds a full-size WebP when the source exceeds 1600 pixels in width. Import always keeps the original file. If the stem already exists, the dialog shows both filenames and the saved uses. Choose **Replace** to update every saved use, enter a different stem to keep both images or choose **Cancel** to leave the catalogue unchanged.

The [local service](../../docs-viewer/services/docs_image_catalogue.py) saves the selected bytes under `working/assets/media/image-catalogue/originals/`, the responsive WebP set or sanitized SVG under `prepared/`, and the record in `images.json`. The private Docs backup includes this folder. Importing a new image changes only the Working catalogue.

### Duplicate an image

Right-click the source row and choose **Duplicate image…**. Edit the suggested filename without its extension, for example changing `rgb-copy` to `rgb-trimmed`. Choose an unused name across the catalogue. Keep the `-themed` ending on a themed SVG.

The catalogue selects the new image and uses its new filename stem as the initial display name. It keeps the source collection, original filename history and resolution setting. The copy starts **Unused**. It has independent copies of all prepared files and the managed original when one exists. An image with only prepared files still supports **Attach original…**.

For a different crop, use **Show in Finder** on the duplicate, edit its original in place, then choose **Prepare image…** on the duplicate. Until then the preview shows the copied prepared image. In Source, choose **Edit image or link → Change…** on the existing image, select the duplicate and save. Other occurrences keep the original.

### Import a folder

In **Image Catalogue**, select a collection and choose **Import folder**. Choose the folder containing the finished images. The review lists supported images directly inside it in natural filename order. Hidden files, other formats and subfolders are ignored. Check the proposed filenames and the total size of the ready images. **Prepare full-resolution WebP** applies to all eligible raster images in this import.

Folder import never replaces an existing image. The review marks existing catalogue stems as skipped. If two files in the folder would produce the same stem, both are skipped. For example, `Study 1.jpg` and `study-1.tif` both become `study-1`. Rename one file or use **Import image** to choose a different stem. To update an existing image, use **Re-import…**.

Confirm the count to import the ready images one at a time. The catalogue reports any failures and warnings by filename and continues with the next image. Successful imports stay in Working. You can correct a failed file and choose the same folder again. The original folder stays untouched. Use **Insert image or link** in Source when you want to insert an imported image into a document.

### Images brought into the catalogue

Existing images keep their prepared bytes and presentation. A repeated stem such as `image-01` has the owning document title as a prefix, so different illustrations remain separate. Search by that title or stem. Images with only a prepared copy remain available for use, renaming, export and publication. Attaching an original is optional.

Some existing figure paths end in `.png` and use responsive WebP files. They keep that logical path on raster replacement. The two inline JPEGs in *Brain Diagrams* have exact, directly readable files. Preparing one of these JPEGs again or replacing it with a new raster changes the inline path to WebP. Themed SVG filenames keep their `-themed.svg` ending.

### Changing a shared image

Check **Used in** before changing an image. The [image service](../../docs-viewer/services/docs_image_changes.py) updates saved references, including drafts and private notes. Finish editing any affected Source buffer before renaming or switching formats. Open Source buffers retain their unsaved text.

- **Edit thumbnail…** opens the [shared square editor](../guide/Image_Catalogue_Help.md#edit-a-thumbnail) for a raster with a managed original or a prepared SVG. **Apply** saves the optional `thumbnail_crop` with the image. For a raster, the service prepares its 96 px WebP from the original and sends only changed squares to saved document uses and eligible publication selections. For an SVG, only the catalogue metadata changes. The catalogue and cover picker frame the prepared SVG in the browser. Embedded SVGs retain the whole drawing at every width. Full-size renditions and independent document covers stay as they were. **Prepare image…** keeps the crop. **Replace** and **Re-import…** clear it.
- **Rename file** changes the catalogue stem. Enter an unused name with lowercase letters, digits and single hyphens. Keep the `-themed` ending on a theme-aware SVG. Working renames managed files, reuses the prepared bytes and updates active image paths in saved Markdown. The source filename, display name, document dates, alt text, captions and layout stay intact.
- Right-click the image row and choose **Show in Finder** to select the current original on your Mac, including after a catalogue rename. Edit it in place and save with the same name and format. The prepared copies stay unchanged until you choose **Prepare image…**.
- **Prepare image…** shows the stored filename and affected documents. For a raster, review **Prepare full-resolution WebP**. When you confirm, Working reads the latest saved file and prepares responsive WebP files or a sanitized SVG. You can also use this action just to change the resolution setting.
- **Re-import…** lets you choose a replacement file with any name under the existing catalogue stem. Import’s **Replace** action uses the same preparation and delivery process. A raster/SVG switch changes the saved media family and extension for every use.
- **Attach original…** appears when Working has no separate original. It stores the chosen source privately and leaves prepared files and documents unchanged. **Show in Finder** and **Prepare image…** then become available.
- **Delete image** remains available only for an unused image. To change a single occurrence, [duplicate the image](#duplicate-an-image) or import a distinct one and choose it through **Edit image or link**.

After **Prepare image…**, **Re-import…** or **Replace**, open Image Catalogue tabs refresh the preview and thumbnail wherever the picture changed. Trimming an edge can change the preview while leaving the square thumbnail identical.

For a colour correction at the same dimensions, keep the current resolution setting whether you edit in place or choose a replacement. Working prepares the new images once and compares each rendition with its previous bytes. Every saved use receives its changed files. When the URLs, dimensions and detail target stay the same, the existing HTML and `srcset` still apply. Use **Publish** to transfer the queued media for eligible documents. No document Save or Rebuild is needed.

Changes to URLs, dimensions or the detail target regenerate affected figures. Preparing a stored original can change dimensions if an earlier workflow resized it. When a raster loses a full-size rendition under the same filename, Working queues the obsolete file for removal. Renames and format switches retire old Working copies while retaining the old public keys through deployment. After Deploy Public, refresh [R2 Orphans](#r2-orphan-report) for manual review. [Publication handoff](Builder.md#publish-preparation)

### Using a catalogue image

Save or Build resolves a new logical document image path against the catalogue. For example, `[[image:docs/collections/library/img/<doc_id>/study.webp|alt=Study&placement=full&fill_width=false&opens=detail]]` uses the catalogue key `study` in that document. Use the actual document ID. The document receives the prepared raster files and dimensions for its figure. An inline embed such as `![Study]([[media:docs/collections/library/img/<doc_id>/study.webp]])` needs a literal file, so Working copies the smallest primary WebP to `study.webp`. An SVG uses the `svg` family and its sanitized filename. Both forms keep the authored presentation. [Image syntax](Document_And_Catalogue_References.md#docs-owned-images)

Working records distinct stems under collection and document ID in `working/generated/image-catalogue/document-uses.json`. Ordinary documents use the `workspace` key. Drafts and private Project Notes count. Multiple occurrences count once. A caption edit leaves the index untouched. Removing the final saved occurrence or deleting the document clears that use and selects only the document's own files for removal. The master, original, prepared files and other documents' copies remain available. Neither the catalogue nor its usage index goes to Preview or R2. [Document image handling](../../docs-viewer/services/docs_document_image_uses.py)

**Used in** links to each saved document. **Unused** filters the list to images without saved uses. Tabs open at the same Docs Viewer address in one browser profile receive saved changes through `BroadcastChannel`. If the image selected under **Unused** gains a use, the editor returns to **All images** so you can see the new link. **Delete image** requires confirmation. The service checks saved uses again before removing the selected record, original and prepared files. An unsaved insertion starts counting when the document is saved.

## Add A New Image Or Download

1. Import any new pictures in **Image Catalogue**. In Source, choose **Insert image or link → Image → Doc image**. Choose an existing picture from the catalogue. Check the title, caption, layout and **Alt text and summary** for this occurrence. Choose **Image detail**, **No link**, or a [Work, Gallery or document](Document_And_Catalogue_References.md#docs-owned-images). A linked crop keeps its own file and saved use. Choose **Insert**.
2. For a download, choose **Add file** and review the link label. **Save** uploads only the downloads still referenced in the buffer, copies prepared images to the document's media paths, writes the source and awaits generation and publication handoff. Discard releases pending downloads.
3. Use **Edit → Thumb** separately when the document needs artwork in collection lists. [Assigned document thumbnails](#assigned-document-thumbnails)

To insert several catalogue images, click the first image in the Doc image picker and **Shift-click** the last. **⌘-click** adds or removes individual images. A plain click selects just that image. Only visible rows count. After changing a filter or search, check the count on the button, for example **Choose 3 images**.

Choose the layout, **Body text** and either **Image detail** or **No link** once. Edit individual tokens to add titles or other destinations. Each image uses its own display name for alt text and, by default, its caption. Turn off **Add caption from each image’s display name** to omit all captions. Leave **Summary for all images** blank unless you want to repeat the same text for every image.

Confirm with **Insert 3 images** to insert three separate image directives in list order with a blank line between them. Edit any one with **Edit image or link**. Choose **In a column** to keep a separate commentary beside each image and write the paragraphs after each directive. With **Wrap around image**, consecutive images on the same side share a row until you add the text. [Body text beside an image](Document_And_Catalogue_References.md#body-text-beside-an-image)

Raster import uses Studio’s WebP recipe. It prepares 800, 1200 and 1600 width targets and a centre-cropped 96 × 96 thumbnail. Small images keep their available width. **Prepare full-resolution WebP** adds a full-size detail file when the source is wider than 1600px. SVG is sanitized and stored as SVG. **Add file** keeps supported downloads such as PDF, ZIP, CSV, ordinary JSON/JSONL and supported Office files as opaque bytes. The Source upload limit is 64 MiB per file and combined, with a 1 MiB source/metadata limit and 1 MiB multipart overhead allowance. [Image processing](../../docs-viewer/services/docs_source_image_conversion.py) · [Upload limits](../../docs-viewer/services/docs_source_media_upload.py)

The token keeps its authored filename. For the catalogue reference `sheet.webp`, the primary filenames are `sheet-primary-800.webp`, `sheet-primary-1200.webp` and `sheet-primary-1600.webp`. The thumbnail is `sheet-thumb-96.webp` and the optional original-resolution file is `sheet-full.webp`. Working stores the source dimensions and full-size choice under `image-records/<doc_id>.json` beside the owner’s `img/` directory. Generation puts portable URLs and actual candidate widths in the document. The browser needs only the generated figure and the image it selects. [Working image records](../../docs-viewer/services/docs_image_renditions.py)

For an iPhone JPEG containing an auxiliary HDR gain map, import uses the primary photograph. Images migrated from the previous 800px workflow keep their available pixels. To use a larger source for one occurrence, import it with a distinct stem and choose that image for the occurrence. [Migration and reader checks](../deliveries/Shared_Media_Encoder_And_Document_Images.md#reader-evidence)

To reopen an image occurrence, place the caret inside its token or select the exact token, then choose **Edit image or link**. Leave Caption empty to omit it. **Change…** lets you switch to a different catalogue image while keeping the current presentation fields. Review the alt text and caption before applying. Use **Add file** from an authored download link to reopen its dialog and change its label or replace its file. Identical prepared bytes are reused. Competing selected Files for one destination report a conflict. [Source media preparation](../../docs-viewer/services/docs_source_media_service.py) · [Image source form](Document_And_Catalogue_References.md#docs-owned-images)

## Source Save Media Adoption

Reuse another document's body media by copying its logical reference. **Save the destination before saving a cut in the original or deleting the original document.** Save copies each selected file from its configured Working owner to the destination's own document-ID folder and rewrites the active occurrences. It preserves the completed bytes, basename, nested relative path and authored presentation. This works across configured document owners, and **Copy to Book** uses the same rule. Each document controls its occurrences. A catalogue replacement still updates the prepared files for both documents.

The original source document need not exist. Adoption needs the selected Working files and, for a prepared raster, its image facts. It copies the whole rendition set, including preserved detail. An identical destination file is reused, while missing source bytes or conflicting destination bytes stop preparation before writes. Current-document paths, old flat files, thumbnails, external URLs and Catalogue Work references keep their own identities. [Adoption owner](../../docs-viewer/services/docs_source_media_adoption.py) · [Copy to Book](../../docs-viewer/services/docs_book_copy.py)

## Saved Ownership And Exact Removals

Source Save compares the saved body with the prepared body in memory. Removing the last occurrence of a file in the document's own folder selects that exact file for removal. An image token used twice keeps all its renditions until the final occurrence is removed. An explicit link to a physical file keeps that file in use. Save updates the Working image record when an image is added, replaced or removed. Replacement Import compares its loaded target and candidate too. Excluding a document or making it Draft retains Working media. Newly eligible documents select their full current media for publication.

An eligible Save selects new references and changed bytes, preserving earlier pending writes still required by the saved document. Generation durably queues exact public removals before unlinking the chosen Working files. A later Save with ready bytes for the same owned identity can cancel its exact pending removal. The queue keeps writes and `removed_media` in `working/docs-publish-pending.json`. Current references and before/after differences live in the operation, with no persisted media baseline or extra by-ID media field. [Source Save](../../docs-viewer/services/docs_management_source_service.py) · [Media ownership](../../docs-viewer/services/docs_document_media_ownership.py) · [Publication queue](../../docs-viewer/services/docs_publication_queue.py)

For external source edits, exact Rebuild and CLI generation use current references. They have no previous saved body from which to reconstruct a removal. Use explicit maintenance for such edits and review leftover files manually. On a failed Save, use the reported phase and completed effects. Media can have been written before a source or generation failure. If Working unlink fails after handoff, the public removal remains queued and the remaining Working file needs manual cleanup. [Builder](Builder.md#publish-preparation)

## Document Delete Media Cleanup

Confirmed document **Delete** selects all files, including unused files, in each selected document's owned folders and its exact fixed thumbnail. For ordinary documents this includes the selected subtree. For a named collection it uses the exact document, or the selected Book batch and its affected placements. Flat body files, other documents' folders and Catalogue Work assets remain outside cleanup. Generation queues the document withdrawal and exact media removals before unlinking selected Working files. Publish handles Preview and public removal later. [Delete owner](../../docs-viewer/services/docs_management_delete.py)

## Assigned Document Thumbnails

Open **Document actions → Thumb** in a Library, Book, Context, Themes, Concepts, Moments or Texts document. **From this document** uses an image in the saved rendered document, including SVG and Catalogue images. For a prepared Docs raster, the picker samples the 800-target whole composition even when the passage displays a square. With **From file**, choose a local PNG, JPEG or WebP through the system file picker and review the square list preview. The browser scales either image proportionally to a 128 px short edge where the source allows, with an 800 px long-edge limit to bound the canvas and upload for very wide or tall images. The 128 px short edge supplies the pixels for a 64 px square list crop at 2× display density.

**Catalogue Works** shows the first 100 matches with a 48 px preview beside each Work ID and title. The count shows how many matches you can see and how many were found. Click **Show more** to append up to 100 more without losing your scroll position. Activating **Show more** from the keyboard moves focus to the first new result. Changing the search starts again at the top. Click a preview or its row, or use the arrow keys and Enter to choose a Work. The ID and title remain selectable if a preview is unavailable. **Apply** copies the Work’s existing thumbnail to the document. Reapply **Thumb** to regenerate a saved thumbnail from its image. **Delete thumbnail** removes it, saving the public removal first. Removing or replacing the originating body image leaves the thumbnail in place.

**Image Catalogue** offers prepared raster squares and SVGs with the usual search and collection filters. Edit framing in Image Catalogue. **Apply** copies the prepared raster WebP or renders the selected SVG framing as one 96 × 96 px WebP for both light and dark views. Neither choice needs a separate original or inserts the image into the text. To refresh a copy, reselect it in **Thumb** and apply again. **From this document** and **From file** keep their automatic centre crop for display.

When you apply a **Catalogue Works** choice, Manage saves its five-digit Work ID beside the independent image in `<doc_id>-thumb.json`. Reopening **Thumb** shows the ID and current Catalogue title beside **Current thumbnail**. If the Work is gone, its ID remains. Choosing a different Work updates the ID on Apply. Using any other source, deleting the thumbnail or deleting the document removes the saved ID. The ID stays in Working and creates no Related Link.

The WebP file's presence supplies `has_thumbnail` for by-ID, collection and Selected rows. Thumb updates those exact records and their publication selections while preserving queued body-media writes. There is no `thumbnail:` source field to maintain. The browser supplies canvas PNG pixels for **From this document**, **From file** and **Image Catalogue** SVGs. The service checks the submitted PNG dimensions at the encoding boundary and writes WebP at quality 85. Catalogue Works and Image Catalogue rasters use prepared bytes directly. Docs Media excludes these independent list thumbnails from its Working file/reference inventory. [Thumbnail service](../../docs-viewer/services/docs_document_thumbnails.py) · [Working and R2 reports](#docs-media-inventory-report)

## Link Resolution And Delivery

Build preserves portable `docs-media:` identities in generated payloads. Manage resolves them to Working via the configured `/docs/assets/media/` owner. Public uses the configured media base, with current R2 Docs keys beneath `docs/media/`. Use logical references for managed media rather than embedding either provider URL. Static Export packages rendered media and Review resolves its package assets. [Renderer](../../docs-viewer/build/docs_builder/rendering.py) · [Workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json)

```md
[Download data]([[media:docs/files/d-20261118-090000-abcdef/example.json]])
[[image:docs/collections/context/img/d-20261118-090000-abcdef/example.webp|alt=Evening%20light&placement=full&fill_width=true&opens=detail]]
```

**Publish** applies the selected body, media writes and removals to Preview and configured public destinations. A removal can complete without the Working file still present. The unit clears only after its selected effects complete. Missing selected inputs and transfer failures report the phase and target. Fix the cause and rerun Publish for the remaining selections. Exact R2 uploads can reuse matching objects. R2 deletions take effect during Publish, so an older deployed Pages snapshot can temporarily request media that has already been removed. Commit and push the updated `site/` snapshot before Deploy Public. [Selected publication](../../docs-viewer/services/docs_selected_publication.py) · [Publish and deploy](../guide/Publish_And_Deploy.md)

## Docs Media Inventory Report

**Reports → Docs Media** opens the saved local inventory. **Refresh** scans configured Working owners and joins saved references with existing files. A blank **Referenced by** cell marks a file with no reference in that snapshot. An absent referenced file has no inventory row. Use **Broken Links** for missing references and thumbnails. Opening the report does not rescan it, and Save, Delete and Publish do not refresh it. [Working report](../../docs-viewer/services/docs_media_metadata.py) · [Broken Links](Broken_Links.md#saved-local-report)

Both views show one row per responsive image in each document folder. Select the stem in **File name** to open that folder in Finder with the smallest primary WebP selected. For example, `10000-1-particle-2` selects `10000-1-particle-2-primary-800.webp`. Hover over the stem to see the grouped paths or search for any filename in the set. **Referenced by** lists each referring document once.

Standalone images, downloads, HTML files and unreferenced files keep individual rows and exact Finder targets. An unreferenced rendition is visible even when the rest of its set is in use. The orphan count and total count refer to physical files.

In Manage, select **Thumbs** to see raster and SVG previews. It keeps the collection filter, search and sort. **Unreferenced** marks a file with no saved references. For a responsive image, the preview uses the smallest primary WebP. Select the preview to open the full-resolution WebP in Content Detail when available, or the largest primary otherwise. **Open in new tab** opens the same detail image. **Back** returns to the same scroll position and focuses the thumbnail. [Working report view](../../docs-viewer/runtime/js/reports/docs-media-report.js) · [Manage image preview](../../docs-viewer/runtime/js/management/docs-viewer-managed-image-detail.js)

### R2 Orphan Report

**Reports → R2 Orphans** opens the last saved findings. **Refresh** checks document-owned R2 objects, including fixed thumbnails, against Working references (including drafts), prepared site data, the currently deployed Pages commit and selected removals already queued. It saves the findings and deployed commit for inspection. Old flat objects and Catalogue Work media are outside the report's inventory. Review findings manually, including independent sites that may link to a file. The report makes no deletions. [R2 report owner](../../docs-viewer/services/docs_r2_media_report.py)

## Import Materialization

Docs Import registers new static raster and SVG images from supported document sources in the Working catalogue. The document receives its prepared files. Attachments stay with the document. A document overwrite does not authorize overwriting a conflicting asset. Trusted returned packages cannot install media. [Docs Import](Docs_Import.md#import-media-preparation) · [Import media preparation](../../docs-viewer/services/docs_import_media.py)

### SVG And Interactive Assets

Keep editable diagram source with its external owner and add the finished SVG as an image. Use [Image detail](Document_Image_Detail.md) to open a larger reading view. A role-marked HTML companion is stored in the configured `html` family. Include it explicitly, for example with `[[html-media:docs/html/<doc_id>/example.html height=546]]`, for the reader's sandboxed iframe. [Document diagrams](Document_Identity.md#diagrams)

[Design rationale](../design/Document_Media_And_Thumbnails.md) · [Migration and acceptance evidence](../deliveries/Document_Media_And_Thumbnails_Review.md)
