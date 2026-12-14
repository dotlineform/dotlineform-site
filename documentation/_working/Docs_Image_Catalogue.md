---
draft: false
doc_id: d-20261211-174252-6a3f0e
title: Docs Image Catalogue
added_date: "2026-12-11 17:42:52"
last_updated: "2026-12-14"
summary: Import and manage an image once in Docs Working, then reference it from any document.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Docs Image Catalogue

**Active delivery.** Give every raster or SVG body image imported into Docs a stable identity, a managed original and a browsable catalogue record. The first delivery covers ordinary documents and all authored Docs collections, including Library. The author can see what has been imported, where it is used, and which images are ready to use. The catalogue lives in Working. Readers keep the existing presentation, and the document-based Publish workflow carries filename changes to R2.

**Ready for author acceptance.** Implementation, Working migration, code review and Reference are complete. The author confirmed import and the [bird nature](/docs/?collection=context&doc=d-20261211-212939-1841ba) **Used in** link before migration and the *Brain Diagrams* previews after migration. Restart `bin/local-all` in the author’s terminal and force reload Manage to pick up the remaining changes. At migration, the Working queue contained 89 Library documents and 121 media writes. Live Publish, private and site backups, Deploy Public, post-deployment review and acceptance remain open.

## Scale and storage

Plan for roughly 100 images. The main authoring need is managing images for public-facing documents, including while those documents are drafts. Context is the main use case for raster originals, and SVG is the preferred format for Library illustrations. Use a Context raster and a Library SVG as representative examples when reviewing authoring and publication. [Context](/docs/?doc=d-20260801-073826-8865a8) · [Library](/docs/?doc=d-20260809-130120-870cc2)

Project Notes can continue linking directly to files in project folders with `dlf-local:`. The catalogue picker is available there if the author chooses to embed a managed image. A private note using an image contributes to **Used in** and retains its existing publication eligibility. [Project Notes](/docs/?doc=d-20261204-144322-afb19b)

### Catalogue folder structure

The agreed catalogue root is `working/assets/media/image-catalogue/` in the private `dotlineform/docs-viewer-data` checkout. The tree starts at the configured Docs workspace root (`$DOTLINEFORM_DOCS_BASE_DIR`). The filenames illustrate one Library SVG.

```text
$DOTLINEFORM_DOCS_BASE_DIR/
├── working/
│   ├── assets/
│   │   ├── media/                       # included in the private Docs backup
│   │   │   ├── image-catalogue/
│   │   │   │   ├── images.json          # master image records for all collections
│   │   │   │   ├── originals/
│   │   │   │   │   └── bloch-sphere.svg # managed source bytes
│   │   │   │   └── prepared/
│   │   │   │       └── bloch-sphere.svg # sanitized copy ready for use
│   │   │   ├── workspace/               # existing ordinary-document media
│   │   │   └── collections/             # existing per-collection document media
│   │   └── works/                       # Studio Catalogue Work assets (Git-ignored)
│   └── generated/                       # generated output (Git-ignored)
│       └── image-catalogue/
│           └── document-uses.json       # catalogue stems used by each saved document
└── preview/                             # local publication output (Git-ignored)
```

The data repository’s `.gitignore` excludes `/working/assets/works/`, `/working/generated/` and `/preview/`. The catalogue files sit inside `working/assets/media/`, which the existing Docs backup stages and pushes after a successful Publish. This covers the master JSON, managed originals and prepared files, including the surviving copy of a migrated image whose original is missing. [Backup path list](../../docs-viewer/services/docs_publish_backup.py) · [Publish and backup](../reference/Builder.md#preview-and-deployment-boundary)

Private backup and public delivery have separate scopes. Publish sends the selected document’s prepared media to its configured destination. The master catalogue and source originals stay in the private data repository.

### Image identity

Use the web-safe filename stem as the unique key in `images.json`. Importing `Bloch Sphere.svg` proposes the key `bloch-sphere`. The record keeps the original filename with its extension and the current source format. Display-name edits, attaching an original and re-importing a differently named file retain the established key.

Markdown keeps the existing `[[image:…|…]]` syntax. The picker writes the document’s logical media path, including its filename and extension, followed by the usual presentation fields. For example, the existing Library path `docs/collections/library/svg/d-20261124-212917-2cf593/bloch-sphere.svg` contains the catalogue stem `bloch-sphere`. Working can identify the catalogue record from that filename. [Docs image syntax](../reference/Document_And_Catalogue_References.md#docs-owned-images)

Import looks up the proposed stem across the whole catalogue before writing files. For example, `study.png`, `study.jpg` and `study.svg` all address `study`. If that record exists, show the existing and incoming filenames and where the image is used, with **Replace** and **Cancel**. Replace updates the one existing record through the same operation as **Re-import**. Cancel leaves the record, files and document uses untouched. To keep two distinct images, import the second with a different stem. **Attach original** stores the source and its provenance only. The author can separately choose **Prepare image…** to prepare from the stored source and update saved uses.

**Rename file** changes the catalogue stem. The author chooses an available web-safe stem, and the rename updates `images.json`, any managed Working paths based on that key, and every saved image reference to it, including references in drafts. Within each document’s existing media folder, delivery filenames follow the new stem. Each occurrence keeps its presentation. The recorded source filename stays available as provenance.

## Authoring workflow

1. **Import an image.** The author can choose a file from any folder. Import copies the original into a managed folder in Docs Working and records it in `images.json`. For a raster, the existing Studio/Docs encoder prepares the responsive WebP renditions. For an SVG, the existing Docs sanitizer prepares the SVG used for display and publication. Both formats appear immediately in the same catalogue and picker, including when the author discards the document they were editing. The project’s `_context/` folder is an inbox the author can clear once import succeeds.
2. **Add it to a document.** **Add image** offers the catalogue picker and an **Import and insert** shortcut. A saved occurrence records the logical media path and that passage’s alt text, caption, placement and display choices. A Library essay and its Book copy can use the same catalogue image through their respective document paths, with different captions. Removing an occurrence or deleting either document leaves the image available in Working.

### Editor layout and return

Use Media View as the model for the Manage editor. The **Image Catalogue** button before **Actions** opens the editor across the full area beneath the top toolbar. Its **Back to document** control restores the invoking document or report, including scroll and focus. Offer **Open in new tab** in the same row so the catalogue can stay open while the author checks documents in another tab. [Media View controls and return](../reference/Catalogue_Media_View.md#gallery-presentations)

The expanded editor has a searchable thumbnail list and a detail pane for the selected image, its prepared format, **Used in** links and catalogue actions. **Source → Add image** uses the compact picker within the document being edited.

Both lists offer the named collection icons from Docs Media. A new import takes the active collection, or no collection under **All images** and **Unused**. Search narrows the active filter. Right-click a row to assign or clear its collection. The saved assignment is independent of document use.

![Proposed desktop Image Catalogue with a searchable thumbnail list on the left, a Bloch sphere preview in the centre, and editable name, source details and document links on the right.](assets/Docs_Image_Catalogue_Editor.png)

The mockup shows the initial design for the SVG used in Library’s *qubit calculations*. The final **Image details** panel shows **Display name**, **Catalogue stem** and **Prepared file**. **Save** applies a display-name edit. **Rename file** changes the extension-free catalogue stem and updates its uses. Original filenames remain searchable. When Working holds an original, **Show in Finder** selects it and **Prepare image…** reads the latest saved version on confirmation. **Attach original…** is available when Working holds only the prepared copy. Captions, alt text and placement are edited when using the image in a document.

## Catalogue and document responsibilities

| Owner | What it keeps or does |
| --- | --- |
| Working image catalogue | A master `images.json` is keyed by catalogue stem and records the display name, original filename, source format, managed source location and applicable image dimensions and preparation choices. The private Docs backup covers the records and originals. Rasters follow the existing recipe for display sizes, thumbnail and optional full-size detail. SVGs retain their vector format. |
| Catalogue browser | Browse thumbnails and search by display name, catalogue stem or original filename. Use the [saved document uses](#how-save-updates-used-in) to show **Used in** links for each image and **Unused** for images with no saved references. |
| Catalogue actions | **Rename file** updates the filename and its saved references together. **Prepare image…** uses the stored original. **Re-import…** takes a replacement file. Both update every saved use under the same catalogue stem. Import a separate image when only one document needs a different version. |
| Docs Viewer and local service | The browser owns selection and per-occurrence presentation. The service persists the selected original and record, prepares the catalogue renditions once per import, and resolves each saved image reference when preparing its document. |

**Delete image** is available only when **Used in** is empty. Any saved document reference blocks catalogue deletion, including a reference in a draft or a private Project Note. While deletion is disabled, **Used in** links to the documents that reference the image. Removing the last saved reference makes the image **Unused**. It stays in the catalogue until the author explicitly deletes it.

Source selects images from the catalogue and retains pending downloads until Save. For a catalogue image, the document owns its occurrences and delivery files. The managed original and prepared catalogue renditions have their own lifecycle. [Current media ownership](../reference/Media_And_Asset_Handling.md) · [Rendition and migration evidence](../deliveries/Shared_Media_Encoder_And_Document_Images.md)

**Other document media.** Downloads and embedded HTML companions keep their existing document-owned storage, references, publication and removal rules. For example, `formlinedot-file-dates.csv` is a linked download in the *formlinedot* Project Note. In Library, *Coincidence Salience Worksheet* embeds `coincidence-salience-demo.html` through its existing sandboxed HTML viewer. Both stay outside the image picker and migration. Catalogue Work references and assigned document thumbnails also keep their existing owners. [Document media](../reference/Media_And_Asset_Handling.md#add-a-new-image-or-download) · [HTML companions](../reference/Media_And_Asset_Handling.md#svg-and-interactive-assets)

### How Save updates Used in

Working records uses in `working/generated/image-catalogue/document-uses.json`. Each entry identifies a document by collection and document ID and lists the distinct catalogue stems in its saved Markdown. The ordinary documents use the `workspace` key. Migration builds the initial entries as it processes existing sources, including drafts and private documents. Subsequent document builds reuse the references already parsed from each selected document, including both `[[image:…]]` and inline Markdown image embeds.

For example, Library’s *qubit calculations* is saved as `working/source/collections/library/documents/d-20261124-212917-2cf593.md`. It uses `bloch-sphere.svg` and `deutsch-circuit.svg`. The excerpt below shows its saved entry in `document-uses.json`.

```json
{
  "library": {
    "d-20261124-212917-2cf593": ["bloch-sphere", "deutsch-circuit"]
  }
}
```

1. **Save the document.** Suppose the author removes `deutsch-circuit.svg` and saves. Save writes the Markdown, and the document build updates that one entry in `document-uses.json` to `["bloch-sphere"]`. A second occurrence of the sphere still counts as one document use. A caption-only edit keeps the same stems and needs no index write. Removing the final image or deleting the document removes its entry. The image records in `images.json` change through catalogue actions.
2. **Open the catalogue.** The editor reads `images.json` for the image records and `document-uses.json` for current usage, including changes saved while the catalogue was closed. In memory it groups the document IDs by stem and uses Working document titles for the links. Selecting `bloch-sphere` now shows *qubit calculations* under **Used in**. Selecting another image reuses the same lookup. Opening and browsing require no Markdown scan or Docs Media report refresh.
3. **Save a change in another tab.** The document and catalogue tabs join the same named channel using the browser’s `BroadcastChannel` API. Tabs opened independently at the same Docs Viewer address in the same browser profile can use this channel. The browser delivers each message to the other open tabs listening on it. [MDN’s Broadcast Channel guide](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API)

   Suppose the author adds `deutsch-circuit.svg` to a draft. After Save succeeds and Working has written the changed usage entry, the document tab posts the collection, document ID and updated list of stems. Removing an entry sends an empty list. Each catalogue tab updates its in-memory lookup. If the author is viewing that SVG, the draft appears under **Used in** and **Delete image** becomes disabled. A caption-only save sends no usage message. Switching tabs alone triggers no file read or redraw.
4. **Delete an unused image.** When the author chooses **Delete image**, the local service checks the selected stem against the latest saved `document-uses.json` before removing any catalogue files. A saved draft reference blocks deletion even if the catalogue tab still displays **Unused**.

## Publishing and public readers

**Import is local to Working.** When an eligible document uses a catalogue image, Working supplies the already-prepared renditions at that document’s media paths and hands the exact files to the existing Publish queue. Publish applies those selections to Preview and R2. Public reads the generated figure and requests the rendition at the URL it specifies. The catalogue record and managed original belong in the private Docs backup. [Selected publication and backup](../reference/Builder.md#preview-and-deployment-boundary)

A Library essay and a Book chapter can share one catalogue image and publish separate R2 copies under their respective document media paths. Removing the final use from the essay, or deleting the essay, selects only the essay’s copy of the image for removal. The chapter retains its published copy, and the author can still pick the image from the catalogue.

**Publish after a filename change.** Working reuses the prepared WebP bytes for every size, thumbnail and optional detail file, or the prepared sanitized SVG. It regenerates the affected document URLs, including `srcset` and detail links, and queues the changed document and newly named files for each eligible use. Ordinary Publish uploads those bytes under their new R2 keys. A display-name edit has no media transfer. An unused or draft-only image rename stays local.

Leave the old R2 keys available during the rename. The deployed Pages documents can still request them between Publish and Deploy Public. After the updated documents are deployed, refresh **R2 Orphans** to identify old keys for manual cleanup. The report accounts for Working, the prepared site and the deployed site. Independent external links to an old URL still need consideration before deletion. [R2 Orphans](../reference/Media_And_Asset_Handling.md#r2-orphan-report)

For both **Prepare image…** and **Re-import…**, Working prepares the image once and updates the delivery files of every document that uses the image. When dimensions, responsive candidates or the detail target change, Working regenerates the affected document markup. It queues the exact changed files, obsolete rendition removals and any changed document output for eligible documents. The author uses the ordinary Publish action.

Replacing `study.png` with `study.svg` keeps the catalogue key `study`. In each affected saved reference, Working changes the media family from `img` to `svg` and the logical filename from `study.webp` to `study.svg`, preserving the document folder and presentation fields. It then regenerates the figure for the sanitized SVG. Replacing an SVG with a raster applies the reverse path change and supplies the responsive candidates. For this format switch, retain the superseded R2 keys through deployment, following the filename-change cleanup above.

## Existing images

Start with the authored raster and SVG references, the saved raster rendition records and the prepared files each reference resolves to. Map each existing image identity to a catalogue ID and retain its prepared bytes and occurrence settings. An association that keeps the delivery filenames requires no R2 transfer. A migration prefix that changes a delivery filename follows the same Publish and cleanup sequence as **Rename file**. Where only prepared copies survive, keep them usable without requiring an original. **Attach original** lets the author supply a known source later. A matching basename in `_context/` is insufficient evidence to associate files or merge two images. Reviewing and clearing that inbox is a separate author decision.

Many Library documents have a local `image-01.svg`. During migration, prefix colliding stems with the web-safe owning document title, including when the extensions differ. Preserve distinct existing images and resolve any remaining collisions before assigning the keys. Descriptive naming can then happen at the author’s pace in the editor. For example, renaming the migrated stem `qubit-calculations-image-01` to `qubit-state-vector` gives the SVG the filename `qubit-state-vector.svg`.

The 11 December 2026 Working source review found 17 inline Markdown images in 14 Library documents using `![alt]([[media:…]])`. They comprise 15 SVGs and the two JPEGs in *Brain Diagrams*. All 17 render as images, and each points to a file distinct from the files referenced by `[[image:…]]` tokens. The authored documents contain no clickable file links to Docs-owned images. Migrate these embeds in their existing Markdown form, updating the target path where needed and preserving the alt text and surrounding captions or credits. Project Notes also contains 10 local links to project PNGs across three documents. Those point to the project filesystem and stay with that workflow.

## Existing reports in the first delivery

- **Docs Media** keeps its manually refreshed inventory of files in the configured Working document-media folders and the documents that reference them. This includes document copies of catalogue images, downloads and HTML companions. An image imported into the catalogue and never inserted appears under **Unused** in the catalogue. It has no document copy to list in Docs Media. [Docs Media inventory](../reference/Media_And_Asset_Handling.md#docs-media-inventory-report)
- **R2 Orphans** keeps its manually refreshed check of document media on R2 against Working references (including drafts), the prepared site, the deployed site and queued removals. Catalogue originals stay in Working. Published copies still use document media paths, so a superseded filename can appear for manual review once those checks release it. [R2 Orphans](../reference/Media_And_Asset_Handling.md#r2-orphan-report)

Both reports use the existing document references and raster rendition records. The catalogue delivery preserves those inputs, including the list of responsive files for each document image. Neither report needs to read `images.json` or `document-uses.json`.

**Docs Media follow-on, 12 December.** The [browser](../../docs-viewer/runtime/js/reports/docs-media-data.js) groups referenced WebP renditions by folder and stem within each saved owner. It counts physical files before grouping and keeps orphans separate for review. Finder receives an exact inventory entry through its existing confined route. Only opening detail requests the larger image. This display change requires no new scan, service change or media write.

**Focused check.** The one-off `python3 -B -` check used temporary Docs and Projects roots, a copy of the saved inventory, selected WebPs, the local service, Chromium and a recording Finder stand-in. The 536 files displayed as 207 rows with zero orphans. Both views revealed the 800px file for `10000-1-particle-2`. Search matched each filename and detail opened the 1600px image. Adding a second document folder with the same stem and a separate orphan to the temporary copy verified distinct targets, full-size detail selection, return focus and a count of one orphan among 540 files. The check took seconds and left no harness. Native Finder presentation remains for the author.

## Implementation plan

### 1. Readiness

- [x] Trace one Context raster and one Library SVG from saved Markdown through their prepared files to the public figure and media URLs.
- [x] Identify the existing owners and settle the pilot, migration order and public delivery constraints. [Development checklist](../development/Development_Checklist.md#before-editing-a-material-change)

**Migration baseline, 11 December 2026.** Both by-ID payloads matched across Working, Preview and the tracked public site. The five Working media files matched Preview byte for byte. The URLs below follow the public reader's configured media root. The live comparisons before and after migration are recorded in step 6.

| Pilot and authored path | Saved files and public figure |
| --- | --- |
| Context · [3 symbols](/docs/?collection=context&doc=d-20260801-212422-df11f3) · `docs/collections/context/img/d-20260801-212422-df11f3/rgb.webp` | `image-records/d-20260801-212422-df11f3.json` records 800 × 800 and `full: false`. All three `rgb-primary-{800,1200,1600}.webp` files have the same 81,210 bytes. `rgb-thumb-96.webp` has 1,018 bytes. The [800 target](https://media.dotlineform.com/docs/media/collections/context/img/d-20260801-212422-df11f3/rgb-primary-800.webp) is the sole 800w candidate. Left placement, fill width, alt “seed list”, caption “seed list of image search terms”, summary “from original RGB proposal, 2007”, no detail. |
| Library · [qubit calculations](../../site/assets/data/docs/library/by-id/d-20261124-212917-2cf593.json) · `docs/collections/library/svg/d-20261124-212917-2cf593/bloch-sphere.svg` | One [3,161-byte SVG](https://media.dotlineform.com/docs/media/collections/library/svg/d-20261124-212917-2cf593/bloch-sphere.svg), no raster record. Full column at natural width, descriptive alt, caption “Qubit states on the Bloch sphere”, mathematical summary, no detail. |

**Order.** Reserve established catalogue keys and resolve collisions across formats before assigning migration names. Pilot these two unique stems with unchanged delivery names and no media selections. Then check [flow-diagram.webp](../../site/assets/data/docs/library/by-id/d-20261018-192639-058475.json) (2064 × 294, 800w/1200w/1600w and `flow-diagram-full.webp`), the remaining unique references and finally the title-prefixed collisions. Keep the two *Brain Diagrams* JPEG files byte-for-byte as direct inline targets, with their original Markdown form. Keep the `-themed.svg` suffix on theme-aware images because the [reader](../../docs-viewer/runtime/js/shared/docs-viewer-asset-url.js) uses it to select light and dark targets.

**Ownership**

- [Source media](../../docs-viewer/runtime/js/management/source-editor/source-editor-media.js) uses the picker for images. Only downloads retain a selected File until [Save](../../docs-viewer/services/docs_management_source_service.py). HTML adoption stays separate.
- [Image changes](../../docs-viewer/services/docs_image_changes.py) separate obsolete Working files from public removals. The [queue](../../docs-viewer/services/docs_publication_queue.py) carries each selected removal to [Publish](../../docs-viewer/services/docs_selected_publication.py), which deletes both Preview and remote copies. Rename and format switches select the new paths only. The private backup includes `working/assets/media/`.

### 2. Catalogue storage and import

- [x] Connect the catalogue root to the Working workspace configuration. Read and write `images.json` and store the managed original and prepared files by catalogue stem.
- [x] Implement import for both formats. The browser proposes an editable web-safe stem and presents an existing match with **Replace** and **Cancel**. Import and replacement use one preparation operation, independent of the incoming filename. Step 5 connects **Re-import** and propagation to saved uses.

**Implementation and review.** [Manage](../../docs-viewer/runtime/js/management/docs-viewer-image-catalogue-import.js) loads metadata on open, resolves collisions in memory and uploads only on confirmation. The [service](../../docs-viewer/services/docs_image_catalogue.py) reads the master for the write, checks explicit replacement authority before preparation, preserves the established display name and removes only obsolete paths from the previous record. Each distinct encoded output is read once, including when small images share bytes across target sizes. No document scan, build, queue change or public runtime change occurs. [Storage and controls](../reference/Media_And_Asset_Handling.md#image-catalogue-import)

The [upload parser](../../docs-viewer/services/docs_source_media_upload.py) shares the native file envelope with Import doc and the multipart parsing with Source Save. The HTTP reader owns the overall request bound. Parsing retains field, basename and component size checks. The management gate, local origin check, exact stem, path confinement and SVG sanitizer protect the write and display boundaries. The catalogue folder resolves only on catalogue access. Working originals remain outside the served media families.

**Evidence.** Focused lint passed for eight Python and six Manage JavaScript files. The Manage module loaded with the local shared asset path mapped to its repository owner. The agreed one-off check ran via the project Python interpreter against the real Docs Viewer HTTP service on loopback with temporary Docs and Projects roots, Pillow and FFmpeg. It took a few seconds and left no harness. Repeat when changing import or replacement persistence. An initial GET created nothing. Importing an 1800 × 900 PNG preserved its exact original, produced 800/1200/1600 WebPs, a 96px square and full detail. A duplicate without replacement permission returned 400 and preserved all bytes. A 640px replacement dropped full detail. A subsequent SVG kept the key and display name, preserved the source script only in the original, and removed the obsolete raster files. Writes stayed in the temporary catalogue.

The author restarted the local services and confirmed a successful browser import. The saved PNG and its prepared WebPs were present in Working.

### 3. Document references and prepared files

- [x] Supply prepared catalogue bytes and raster facts at the document's logical path. Keep occurrence settings in Markdown and final removal local to that document.
- [x] Update `document-uses.json` for both embed forms, including drafts and private documents. Clear the entry on Delete and return only changed entries to the browser.
- [x] Carry catalogue images through package Import, Copy to Book, Export and Review.

**Implementation.** [Save](../../docs-viewer/services/docs_management_source_service.py) and [Build](../../docs-viewer/services/docs_generation.py) carry [active image references](../../docs-viewer/services/docs_media_inventory.py) alongside expanded filenames. [Document image handling](../../docs-viewer/services/docs_document_image_uses.py) resolves managed files and merges completed uses separately from eligibility. Copy and adoption retain the source's catalogue association. Each `image_use_changes` item supplies `collection`, `doc_id` and the new `stems` array. An empty array removes the entry. The browser owns presentation and the collision message.

**Package decisions.** [Import](../../docs-viewer/services/docs_import_media.py) prefixes generated names with the document title and numbers collisions. Matching source uses let a new document reuse managed references without duplicating master images. Inline raster paths use a copy of the smallest primary. [Static Export](../../docs-viewer/services/docs_static_html_export_media.py) already follows rendered candidates. [Review](../../docs-viewer/services/docs_review_materialization.py) bundles one readable document copy per selected logical URL in its existing inventory. Returned packages retain their existing prohibition on installing media.

**Redundancy and safeguards.** Caption-only Save skips catalogue and usage reads and writes. Full Working Build prepares selected files before checking them and reuses the same references in generation. The obsolete singular import plan and an intermediate write, hash and reread of converted files were removed. Import uses completed SVG sanitization and shares encoded bytes across the catalogue and document. An embedded animation needs its original extension, so intake checks animation before reserving a static name. Configured roots, confined package paths, destination conflicts, SVG sanitization and verified selected writes protect their respective boundaries. A matching old basename alone cannot establish ownership.

**Evidence and handoff, 11 December.** The approved temporary Docs and Projects check ran in about 11 seconds through the project Python interpreter with Pillow and FFmpeg. It exercised ordinary and Library Save, a draft, a private Project Note, Copy to Book, both replacement guards, caption-only Save, removal and Delete. It checked the eligible queue, the preparation and ready-file handoff, a mixed figure and titled inline embed, duplicate package names, CSV, inline PNG, sanitized SVG, preserved originals, existing references and literal examples. Removing the final live inline SVG also removed its Working copy when a literal example remained. Static Export selected byte-identical candidates and detail. Review generated two inventoried images. No test harness remains. Focused `bin/lint-python` on 31 files, `bin/lint-js` on seven files, Manage module loading and `git diff --check` passed. No public runtime file changed. Restart the terminal's `bin/local-all` before normal use. Full workspace rebuild, browser acceptance, migration, Publish and live checks remain outside this step.

### 4. Catalogue editor and document picker

- [x] Build the Manage editor using the mockup and Media View navigation. Wire the thumbnail list, search, preview, metadata fields, display-name Save, **Back to document** and **Open in new tab**.
- [x] Connect **Source → Add image** to the compact picker and **Import and insert**. Insert the existing Markdown form with the author’s per-occurrence settings. A completed import remains in the catalogue if the document edit is discarded.
- [x] Populate **Used in** and **Unused** from the saved usage index. Deliver changed entries across tabs using `BroadcastChannel`. Wire **Delete image** to the saved-use check and remove the record and its managed files only for an unused image.

**Implementation.** The [editor](../../docs-viewer/runtime/js/management/docs-viewer-image-catalogue.js) retains the invoking document or report under its toolbar. The [picker](../../docs-viewer/runtime/js/management/docs-viewer-image-picker.js) shares the thumbnail list and filters. The browser builds the image path from the configured owner, document ID and selected filename, and edits presentation on the captured occurrence. Opening the catalogue groups saved uses by stem. The editor uses the ordinary index and reads each needed collection manifest once for titles. The [client](../../docs-viewer/runtime/js/management/docs-viewer-management-client.js) broadcasts completed record and use changes, including imported additions. If a selected unused image gains a use, the editor keeps the selection in **All images** and shows the new link.

**Redundancy and safeguards.** Filtering retains mounted thumbnails. Tab changes require no refresh. The preview route reuses the service’s resolved workspace, accepts only prepared WebP, SVG or direct JPEG basenames and confines reads to the prepared folder. Original files remain private. Display-name edits write only the changed master. Explicit confirmation and a current saved-use check protect deletion from a stale tab. The picker replaces the earlier direct Source image upload path. Removed pending-image scanning, duplicate preparation choices and encoding branches from Save. Downloads keep pending bytes and replacement intent. Sanitizer warnings appear at import.

**Evidence and handoff, 11 December.** The agreed one-off check used the project Python interpreter, Pillow, FFmpeg, a loopback service, temporary Docs and Projects roots and two Playwright Chromium tabs. It exercised thumbnail search, raster and SVG previews, display-name Save, opening the selection in another tab, returning focus to Actions, picker insertion, occurrence settings on image change, Cancel, draft Save, saved titles on reopen, **Unused** and last-use removal. The disabled Delete control and a direct rejected request protected a used image. Confirmed deletion removed the throwaway unused record and files. Duplicate Cancel returned to the picker and **Import and insert** retained a sanitized SVG after discarding the draft. Tab switching and a caption-only Save produced no usage file access or usage panel mutation and preserved an unsaved display name. Repeat this check when changing the picker, saved-use messages or deletion. No harness remains.

Focused `bin/lint-python` on 33 files, `bin/lint-js` on 14 files, Manage module loading and `git diff --check` passed. No public runtime changed. The author subsequently confirmed insertion in *bird nature* and the saved **Used in** link.

### 5. Rename, replacement and publication

- [x] Connect **Rename file** to every saved use of the selected stem. Update the catalogue paths, affected Markdown and usage entries. Reuse the prepared bytes under the new filenames and preserve each occurrence’s caption, alt text and placement.
- [x] Connect **Replace**, **Re-import** and **Attach original** to their catalogue records. For a raster/SVG switch, update the reference family and extension in each affected document. Supply changed figures, renditions and removal selections to the existing Publish queue according to the [filename and format change rules](#publishing-and-public-readers).

**Implementation.** [Manage](../../docs-viewer/runtime/js/management/docs-viewer-image-catalogue.js) owns stem selection, collision feedback, the affected-use summary and confirmation. [Image changes](../../docs-viewer/services/docs_image_changes.py) select saved uses by stem. For a filename or format change, only the paths of active figures and inline images change. The service retains timestamps, literal examples and presentation fields. It groups affected documents by owner, carries the prepared image and shared generation inputs forward, and broadcasts changed records and uses through the management client. Open rendered documents refresh by exact target. Unsaved Source buffers keep their text. [Current controls](../reference/Media_And_Asset_Handling.md#changing-a-shared-image)

**Redundancy and safeguards.** Rename reuses prepared bytes. Re-import compares each same-named rendition with its managed copy once. Identical results skip document work, and changed bytes with unchanged figure inputs use saved public membership without rendering. One set of preparation inputs serves every changed owner. New destinations keep conflict checks. Selected writes retain path confinement and verification. Explicit replacement authority, unique stems and preservation of the themed SVG suffix protect identity and presentation. The previous restriction on in-use replacement is retired. Deletion still checks the latest saved uses. Working-only cleanup keeps superseded public names available. No Publish, remote inventory or automatic cleanup is part of the edit.

**Evidence and handoff, 11 December.** The approved temporary Docs and Projects check used the project Python interpreter, Pillow, FFmpeg, a loopback service and two Playwright Chromium tabs. A prefixed raster was shared across an ordinary document, an eligible Library essay and Book chapter, a draft and a private Project Note. The isolated Book fixture enabled its host and chapter. Rename made zero encoder calls and preserved the document copies byte-for-byte. The two eligible uses queued the new paths. The checks covered duplicate Cancel and Replace, changed dimensions, full-size removal, same-size replacement without rendering, unchanged input without document work, both format switches, usage updates, inline Markdown, literal examples and a private themed SVG. A missing original was attached without modifying prepared files, documents, usage or queue. Subsequent preparation from the managed original updated the selected copies. The browser check caught a filename error in attachment during the managed-source refactor. After correction both checks passed, including selection, updated previews and returning to the rendered document. No harness remains.

Focused `bin/lint-python` on 35 files, `bin/lint-js` on 14 files, Manage module loading and `git diff --check` passed. Only local runtime files changed. At this step the checks stopped at the Working queue.

### 6. Migration and verification

- [x] Implement the migration from existing authored references and rendition records. Prefix colliding stems, associate known originals, retain usable prepared files where originals are unavailable, and populate the initial usage entries during the same pass.
- [x] Migrate the Context and Library pilot images first. Compare them with the readiness examples before applying the migration to the remaining in-scope images. Carry filename changes through the ordinary publication workflow and retain old R2 keys for post-deployment review.
- [x] Exercise the [completion gates](#delivery-sequence-and-completion-gates) and record observed results, including the two-tab workflow and the public raster and SVG comparisons. Run focused diagnostics on changed owners. If shared/public runtime files change, project them with `bin/site-code-update`, inspect the tracked delta, then run `bin/site-code-update --check` and `bin/site-validate`. [Verification](../development/Verification.md)

**Working migration, 11 December 2026.** A one-off Python operation used the configured document owners, active reference spans and saved image records. It reserved the existing *bird nature* key and all unique stems before assigning title prefixes. It ran first against a temporary copy, then against Working. Both runs associated the two pilots, checked the five prepared files and unchanged queue, checked the three-width and full-size *flow diagram*, then processed 95 further stable names before the collisions. The 98 stable names required no document generation or media transfer.

| Working result | Count |
| --- | ---: |
| New records | 204 |
| Total images, including *bird nature* | 205 |
| Documents with saved uses | 131 |
| Managed originals | 196 |
| Prepared files | 534 |
| Renamed images in 89 Library documents | 106 |
| Eligible media writes, including 100 SVGs and 21 raster files | 121 |
| Public removals | 0 |

The [document update service](../../docs-viewer/services/docs_image_changes.py) applied all filename changes in a document together. The Library builder regenerated 89 documents with no warnings. Each Markdown file and generated payload matched its previous bytes after accounting for the selected paths. All 121 renamed files matched the previous saved files exactly. The two *Brain Diagrams* JPEGs remain inline and `eight-palaces-themed.svg` keeps its theme suffix. The 17 inline references retained their Markdown form. The reports’ Working inputs accounted for all 534 files in Docs Media and all 284 files with R2 destinations in the R2 Orphans reference set.

**Originals.** Exact matches linked 195 sources to migrated images. Evidence came from the configured Projects folders, archived Library files and inline fragments, and the saved PNGs from before the earlier WebP migration. Selected candidates reproduced the existing rendition with the applicable encoder, yielded identical sanitized SVG bytes or matched directly. Temporary comparison encodes never replaced saved renditions. The stored source bytes matched every selected original. The earlier 800px workflow enlarged `RGB.jpg` from 620 × 620 to 800 × 800. Preparing the stored original again uses the current recipe. The inbox was left intact.

**Prepared copies.** Nine images entered the catalogue without a separate original. They are `bloch-sphere`, `deutsch-circuit`, `does-consciousness-create-reality-image-01`, `infinite-machine-memory-consciousness-image-01`, `relational-reality-map-image-01`, `eight-palaces-themed`, `img-5120`, `nerve-abattoir-body-reclining-version` and `kylie-structures-levels-comparison`. The prepared bytes remain in the private catalogue. Attach only a known source.

**Publication evidence.** Read-only requests before and after migration matched both deployed by-ID documents, all four Context files and the Library SVG against the baseline above. The migrated selections went through the Publish service in temporary storage with a local object client, a separate site directory and Git backups disabled. All 89 document payloads and 121 media files matched the temporary Working files at Preview and their destinations. A separate eligible Library and Book pair retained independent captions. A same-size replacement changed the delivered files and preserved HTML. A smaller replacement changed responsive widths and removed the two obsolete full-size files. Static HTML Export included the selected files. Removing the Library use left the Book files published and its use recorded.

**Check scope.** The agreed one-off checks used the project Python interpreter, Pillow, FFmpeg, a temporary Docs copy and temporary Projects storage. The publication pair took seconds. The migration and original comparisons took minutes including setup. The export check used the owning installer to create the output tree. The pair used an empty temporary queue to separate it from the real pending migration. The publication checks exercised selected transfers without live writes or backups. No temporary workspace or harness remains. Repeat the affected checks if media naming, source preparation or the transfer handoff changes.

### 7. Code review

- [x] Trace import, caption-only Save, tab switching, deletion while in use, rename and format replacement through their actual callers and reused helpers. Apply the [Redundancy And Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review). Check for repeated scans, index writes, encoding or publication work. Record findings and the reasons for retained safeguards, resolve in-scope issues and rerun the affected checks.

**Review findings and fixes.** Traced the picker, import and Source Save, confirmed deletion, change messages and the generation and publication callers. A caption-only edit has no new image selections or use write. A tab switch causes no fetch. A replacement prepares once and compares each same-named output once. Unchanged deliveries skip document work. A file-only replacement uses saved public membership, and changed figure inputs share rendering inputs across the affected owners. Verified media writes now supply readiness for pending removal cancellation.

The temporary pre-migration Build distinction between existing and catalogue files is retired. A build can reconstruct all 131 usage entries from saved documents and the master. Filename and family identify direct JPEGs correctly in previews, import and reuse. The migrated JPEG import and subsequent rename retained the exact bytes for both uses. HTML SVG fragments keep the parser context needed for preparation. All 33 fragments requiring HTML handling regenerated identical output. A migrated PNG replacement initially collided with its own WebP destinations. Keeping its logical raster filename fixed that conflict and selected the four changed files without editing the source. **Prepare image…** shows the affected uses before confirmation.

**Retained safeguards.** Explicit replacement and deletion confirmation protect the selected identity. The service reads current saved uses on Delete because another tab can save a reference. Configured roots, filename checks and path confinement protect local writes. Only prepared files are served. Import sanitizes SVG, and selected writes verify their bytes. Superseded public names stay available for deployed readers. No routine corpus reconciliation or compatibility alias was added.

**Final checks.** Focused `bin/lint-python` on 36 files, `bin/lint-js` on 14 files, Manage module loading and `git diff --check` passed. The repeated two-tab check covered the managed-original confirmation, replacement, rename, return and attachment. The Library and Book check passed again after the review fixes. No changed runtime file belongs to the tracked public projection.

**Editing an original in place, 12 December.** The [shared image list](../../docs-viewer/runtime/js/management/docs-viewer-image-picker.js) uses the configured Docs-relative catalogue root and the right-clicked row’s original path for **Show in Finder**, directly below **Copy path**. The existing local link handler confines the target to Docs and checks it exists before asking Finder to select it. No catalogue scan, source upload or new file-serving route is needed. The browser shows the saved uses and offers the resolution choice for a raster original, even when an attached original differs in format from the prepared copy.

**Review and evidence.** Cancel does no work on disk. On confirmation the service resolves the original by stem and reuses the preparation, sanitization, changed-file comparison and publication queue handling from step 5. Identical renditions skip document updates. Re-import requires a file. The former checkbox and service route were removed. The approved one-off check used the project Python interpreter, temporary Docs and Projects storage, two isolated Chromium tabs and a Finder stand-in. It verified the exact path after rename and format change, Cancel, a same-size edit reaching a saved copy, full-size removal, SVG sanitization, replacement, attach-only behaviour and preparation from the attached source. The check ran in seconds and left no harness. Native Finder presentation remains for author review.

**Preview refresh, 12 December.** The author trimmed a managed original and saw the old picture after preparation. A two-tab Chromium check reproduced it. The dimensions updated, but both tabs reused the old pixels without requesting the images. The [image service](../../docs-viewer/services/docs_image_changes.py) now reports the preview and thumbnail filenames present in the completed writes. The [Manage client](../../docs-viewer/runtime/js/management/docs-viewer-management-client.js) uses that result locally and through the existing tab notifications to change only those preview URLs. Versions stay in the browser for the life of the page. The existing comparison supplies the changed files without extra reads, hashes or catalogue reloads. The preview route still confines requests to prepared files. Public URLs and publication selections are unaffected by the refresh.

**Focused check.** The approved one-off `python3 -` check used the project interpreter, temporary Docs and Projects roots, the loopback service, two Playwright Chromium tabs with caching enabled and a synthetic PNG. It sampled decoded pixels and observed preview requests. Both tabs showed the crop from 1200 × 600 to 550 × 420, a same-size colour edit, Re-import and duplicate Replace. An edge edit refreshed only the large preview. Cancel and unchanged preparation made no preview requests. The search filter survived preparation and reopening showed the latest pixels. The check took seconds and left no harness. It covered local raster previews, with no live writes or Publish.

**Collection filters, 12 December.** The browser filters the loaded records in the editor and picker, supplies a new image’s assignment and saves an explicit change from the [row menu](../../docs-viewer/runtime/js/management/docs-viewer-image-collections.js). The service supplies the configured Working media collections, accepts a named ID or an empty string and writes just the selected metadata through `POST /metadata`. This replaces the display-name route. Filtering and reassignment reuse loaded thumbnails and require no report refresh, image processing, usage scan or document generation. Replace, Prepare and Re-import carry the saved assignment forward.

**Working seed.** A one-off read of the saved usage index found one named collection for each of 205 images and no ambiguous assignments. Library received 135, Project Notes 54, Context 14, Concepts 1 and Texts 1. The unused image remained unassigned. The write changed only the `collection` field in the 206 master records. Subsequent document saves have no role in assigning images.

**Focused check.** The approved one-off `python3 -B -` check used temporary Docs and Projects storage, synthetic SVGs, two saved documents, a loopback service and two Chromium tabs. It covered both lists, scoped search, empty results, global filters, the right-click target, keyboard dismissal, collection changes and clearing, import cancellation and importing under Moments while editing a Library document. It verified retention through replacement across filters, preparation, display-name Save and rename. Changing the assignment of an image used in Library and Context left the saved sources, usage, prepared files and queue unchanged. The check took seconds and retained no harness. Native presentation remains for the author.

### 8. Reference documentation and closeout

- [x] Update [Media and Asset Handling](../reference/Media_And_Asset_Handling.md) with the shipped storage layout, editor actions, usage and deletion rules. Update [Source Editing](../reference/Source_Editing.md) for the picker and Save, [Document Packages](../reference/Document_Packages.md) for any changed package behaviour, and [Builder](../reference/Builder.md#publish-preparation) for the Working handoff. Keep the authoring examples consistent with the existing Markdown syntax.
- [x] Record the migration outcome, review fixes, checks and outstanding manual work.
- [ ] Record author acceptance and the results of live publication and deployment. Once the agreed outcome is accepted and Reference describes it, move the useful completed record to Deliveries, preserve its document identity and repair its links, including the mockup. [Development workflow](../development/Development_Workflow.md#closeout)

**Acceptance handoff.** In Manage, inspect **Image Catalogue** and the saved uses for *bird nature*. Check the Context and Library examples, the *Brain Diagrams* embeds and the themed SVG in the reader. For a replacement, choose an intended correction and check the resulting previews and saved uses. The next ordinary Publish includes the queued Library changes and the private catalogue backup. Check the new names after Deploy Public before using **R2 Orphans** for manual review. No live Publish, Git commit or push, deployment or remote cleanup ran during delivery.

## Delivery sequence and completion gates

- [x] Review a Context raster, a Library SVG and their existing prepared files to establish the migration order.
- [x] Connect import and catalogue management to the agreed Working folder through the [Docs workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json). Confirm that an image imported from the inbox can be found under **Unused** and prepared again from its managed original.
- [x] Import a second file with the same web-safe stem. Confirm **Cancel** preserves the first image and **Replace** updates its current uses under one catalogue key. Cover both a raster-to-raster and a raster/SVG format change.
- [x] Deliver document insertion and reuse. Confirm that two documents can share one image, keep their own captions, and report their uses accurately after one reference is removed. Verify that package Import, Copy to Book, Export and Review carry the image through their existing document media paths. [Package handling](../reference/Document_Packages.md)
- [x] Open the catalogue with an unused image. Switch tabs and save a caption-only edit in another document. Verify neither action rereads the usage file or redraws the catalogue. Add the selected image to a draft and save. Confirm the catalogue applies the draft’s changed entry, shows the **Used in** link and blocks deletion. Remove the last occurrence and save again. Confirm the image returns to **Unused**.
- [x] Rename a prefixed migration filename used by multiple documents. Verify their saved references, generated figure and detail URLs use the new names. Check that eligible uses select the existing prepared bytes under the new keys, that encoding is skipped and that the rename queues no removal of the old R2 keys.
- [x] Verify publication in isolated storage using a Library essay and a Book chapter that share one image. Re-import a replacement with different dimensions and verify both eligible documents receive the correct renditions and markup through ordinary Publish. Removing the essay’s use leaves the chapter’s image available. Verify an exported document carries its required files.
- [x] Compare a published raster and a published SVG before and after migration. Check the expected filenames, responsive widths, detail view, alt text, caption and placement. Confirm the same prepared files are served byte-for-byte. An association with unchanged delivery filenames must select no R2 upload or removal.
- [x] Migrate existing references using that comparison. Confirm that an image with an unknown original still renders and accepts an original later. Check that Docs Media still identifies the migrated document files and that R2 Orphans still accounts for their referenced renditions. Update the media reference documentation at closeout.
