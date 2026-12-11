---
draft: false
doc_id: d-20261211-174252-6a3f0e
title: Docs Image Catalogue
added_date: "2026-12-11 17:42:52"
last_updated: "2026-12-11"
summary: Import and manage an image once in Docs Working, then reference it from any document.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Docs Image Catalogue

**Proposed delivery.** Give every raster or SVG body image imported into Docs a stable identity, a managed original and a browsable catalogue record. The first delivery covers ordinary documents and all authored Docs collections, including Library. The author can see what has been imported, where it is used, and which images are ready to use. The catalogue lives in Working. Readers keep the existing presentation, and the document-based Publish workflow carries filename changes to R2. The next step is to review representative references for both formats and settle the migration order.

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
│   │   │   ├── image-catalogue/         # proposed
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

The data repository’s `.gitignore` excludes `/working/assets/works/`, `/working/generated/` and `/preview/`. The proposed catalogue files sit inside `working/assets/media/`, which the existing Docs backup stages and pushes after a successful Publish. This covers the master JSON, managed originals and prepared files, including the surviving copy of a migrated image whose original is missing. [Backup path list](../../docs-viewer/services/docs_publish_backup.py) · [Publish and backup](../reference/Builder.md#preview-and-deployment-boundary)

Private backup and public delivery have separate scopes. Publish sends the selected document’s prepared media to its configured destination. The master catalogue and source originals stay in the private data repository.

### Image identity

Use the web-safe filename stem as the unique key in `images.json`. Importing `Bloch Sphere.svg` proposes the key `bloch-sphere`. The record keeps the original filename with its extension and the current source format. Display-name edits, attaching an original and re-importing a differently named file retain the established key.

Markdown keeps the existing `[[image:…|…]]` syntax. The picker writes the document’s logical media path, including its filename and extension, followed by the usual presentation fields. For example, the existing Library path `docs/collections/library/svg/d-20261124-212917-2cf593/bloch-sphere.svg` contains the catalogue stem `bloch-sphere`. Working can identify the catalogue record from that filename. [Docs image syntax](../reference/Document_And_Catalogue_References.md#docs-owned-images)

Import looks up the proposed stem across the whole catalogue before writing files. For example, `study.png`, `study.jpg` and `study.svg` all address `study`. If that record exists, show the existing and incoming filenames and where the image is used, with **Replace** and **Cancel**. Replace updates the one existing record through the same operation as **Re-import**. Cancel leaves the record, files and document uses untouched. To keep two distinct images, import the second with a different stem.

**Rename file** changes the catalogue stem. The author chooses an available web-safe stem, and the rename updates `images.json`, any managed Working paths based on that key, and every saved image reference to it, including references in drafts. Within each document’s existing media folder, delivery filenames follow the new stem. Each occurrence keeps its presentation. The recorded source filename stays available as provenance.

## Authoring workflow

1. **Import an image.** The author can choose a file from any folder. Import copies the original into a managed folder in Docs Working and records it in `images.json`. For a raster, the existing Studio/Docs encoder prepares the responsive WebP renditions. For an SVG, the existing Docs sanitizer prepares the SVG used for display and publication. Both formats appear immediately in the same catalogue and picker, including when the author discards the document they were editing. The project’s `_context/` folder is an inbox the author can clear once import succeeds.
2. **Add it to a document.** **Add image** offers the catalogue picker and an **Import and insert** shortcut. A saved occurrence records the logical media path and that passage’s alt text, caption, placement and display choices. A Library essay and its Book copy can use the same catalogue image through their respective document paths, with different captions. Removing an occurrence or deleting either document leaves the image available in Working.

### Editor layout and return

Use Media View as the model for the Manage editor. **Actions → Image Catalogue** opens the editor across the full area beneath the top toolbar. Its **Back to document** control restores the invoking document or report, including scroll and focus. Offer **Open in new tab** in the same row so the catalogue can stay open while the author checks documents in another tab. [Media View controls and return](../reference/Catalogue_Media_View.md#gallery-presentations)

The expanded editor has a searchable thumbnail list and a detail pane for the selected image, its original, **Used in** links and catalogue actions. **Source → Add image** uses the compact picker within the document being edited.

![Proposed desktop Image Catalogue with a searchable thumbnail list on the left, a Bloch sphere preview in the centre, and editable name, source details and document links on the right.](assets/Docs_Image_Catalogue_Editor.png)

The mockup shows an example catalogue record for the SVG used in Library’s *qubit calculations*. **Save** applies a display-name edit. **Rename file** changes the extension-free catalogue stem and updates its uses. The original filename and prepared format are read-only. For a migrated image missing its original, the source row would show **Original needed** with **Attach original**. Captions, alt text and placement are edited when using the image in a document.

## Catalogue and document responsibilities

| Owner | What it keeps or does |
| --- | --- |
| Working image catalogue | A master `images.json` is keyed by catalogue stem and records the display name, original filename, source format, managed source location and applicable image dimensions and preparation choices. The private Docs backup covers the records and originals. Rasters follow the existing recipe for display sizes, thumbnail and optional full-size detail. SVGs retain their vector format. |
| Catalogue browser | Browse thumbnails and search by display name, catalogue stem or original filename. Use the [saved document uses](#how-save-updates-used-in) to show **Used in** links for each image and **Unused** for images with no saved references. |
| Catalogue actions | **Rename file** updates the filename and its saved references together. **Re-import** replaces the source and renditions under the same ID for every use. Import a separate image when only one document needs a different version. |
| Docs Viewer and local service | The browser owns selection and per-occurrence presentation. The service persists the selected original and record, prepares the catalogue renditions once per import, and resolves each saved image reference when preparing its document. |

**Delete image** is available only when **Used in** is empty. Any saved document reference blocks catalogue deletion, including a reference in a draft or a private Project Note. While deletion is disabled, **Used in** links to the documents that reference the image. Removing the last saved reference makes the image **Unused**. It stays in the catalogue until the author explicitly deletes it.

Today, Save prepares rasters inside the owning document’s folder. Copying an image into another document adopts a second copy, and removing its last occurrence can remove the owned files. With the catalogue, the document owns its occurrences and delivery files. The managed original and prepared catalogue renditions have their own lifecycle. [Current media ownership](../reference/Media_And_Asset_Handling.md) · [Rendition and migration evidence](../deliveries/Shared_Media_Encoder_And_Document_Images.md)

**Other document media.** Downloads and embedded HTML companions keep their existing document-owned storage, references, publication and removal rules. For example, `formlinedot-file-dates.csv` is a linked download in the *formlinedot* Project Note. In Library, *Coincidence Salience Worksheet* embeds `coincidence-salience-demo.html` through its existing sandboxed HTML viewer. Both stay outside the image picker and migration. Catalogue Work references and assigned document thumbnails also keep their existing owners. [Document media](../reference/Media_And_Asset_Handling.md#add-a-new-image-or-download) · [HTML companions](../reference/Media_And_Asset_Handling.md#svg-and-interactive-assets)

### How Save updates Used in

The proposal uses one small Working file, `working/generated/image-catalogue/document-uses.json`. Each entry identifies a document by collection and document ID and lists the distinct catalogue stems in its saved Markdown. The ordinary documents use the `workspace` key. Migration builds the initial entries as it processes existing sources, including drafts and private documents. Subsequent document builds reuse the references already parsed from each selected document, including both `[[image:…]]` and inline Markdown image embeds.

For example, Library’s *qubit calculations* is saved as `working/source/collections/library/documents/d-20261124-212917-2cf593.md`. It uses `bloch-sphere.svg` and `deutsch-circuit.svg`. The excerpt below shows its proposed entry in `document-uses.json` after migration.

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

**Re-import** prepares the replacement once and updates the delivery files of every document that uses the image. When dimensions, responsive candidates or the detail target change, Working regenerates the affected document markup. It queues the exact changed files, obsolete rendition removals and any changed document output for eligible documents. The author uses the ordinary Publish action.

Replacing `study.png` with `study.svg` keeps the catalogue key `study`. In each affected saved reference, Working changes the media family from `img` to `svg` and the logical filename from `study.webp` to `study.svg`, preserving the document folder and presentation fields. It then regenerates the figure for the sanitized SVG. Replacing an SVG with a raster applies the reverse path change and supplies the responsive candidates. For this format switch, retain the superseded R2 keys through deployment, following the filename-change cleanup above.

## Existing images

Start with the authored raster and SVG references, the saved raster rendition records and the prepared files each reference resolves to. Map each existing image identity to a catalogue ID and retain its prepared bytes and occurrence settings. An association that keeps the delivery filenames requires no R2 transfer. A migration prefix that changes a delivery filename follows the same Publish and cleanup sequence as **Rename file**. Where only prepared copies survive, keep them usable and mark the record **Original needed**. **Attach original** lets the author supply a known source later. A matching basename in `_context/` is insufficient evidence to associate files or merge two images. Reviewing and clearing that inbox is a separate author decision.

Many Library documents have a local `image-01.svg`. During migration, prefix colliding stems with the web-safe owning document title, including when the extensions differ. Preserve distinct existing images and resolve any remaining collisions before assigning the keys. Descriptive naming can then happen at the author’s pace in the editor. For example, renaming the migrated stem `qubit-calculations-image-01` to `qubit-state-vector` gives the SVG the filename `qubit-state-vector.svg`.

The 11 December 2026 Working source review found 17 inline Markdown images in 14 Library documents using `![alt]([[media:…]])`. They comprise 15 SVGs and the two JPEGs in *Brain Diagrams*. All 17 render as images, and each points to a file distinct from the files referenced by `[[image:…]]` tokens. The authored documents contain no clickable file links to Docs-owned images. Migrate these embeds in their existing Markdown form, updating the target path where needed and preserving the alt text and surrounding captions or credits. Project Notes also contains 10 local links to project PNGs across three documents. Those point to the project filesystem and stay with that workflow.

## Existing reports in the first delivery

- **Docs Media** keeps its manually refreshed inventory of files in the configured Working document-media folders and the documents that reference them. This includes document copies of catalogue images, downloads and HTML companions. An image imported into the catalogue and never inserted appears under **Unused** in the catalogue. It has no document copy to list in Docs Media. [Docs Media inventory](../reference/Media_And_Asset_Handling.md#docs-media-inventory-report)
- **R2 Orphans** keeps its manually refreshed check of document media on R2 against Working references (including drafts), the prepared site, the deployed site and queued removals. Catalogue originals stay in Working. Published copies still use document media paths, so a superseded filename can appear for manual review once those checks release it. [R2 Orphans](../reference/Media_And_Asset_Handling.md#r2-orphan-report)

Both reports use the existing document references and raster rendition records. The catalogue delivery preserves those inputs, including the list of responsive files for each document image. Neither report needs to read `images.json` or `document-uses.json`.

## Implementation plan

### 1. Readiness

- [ ] Trace one Context raster and one Library SVG from saved Markdown through their prepared files to the public figure and media URLs. Record the existing filenames, rendition records and output needed for the migration comparison.
- [ ] Identify where Add image, Source Save, document Delete, Copy to Book, package operations and Publish currently assume document ownership. Record which browser controls, Working writes and publication handoffs need to change. Use these findings to settle the pilot and migration order. Raise any conflict with existing Markdown or public delivery before editing code. [Development checklist](../development/Development_Checklist.md#before-editing-a-material-change)

### 2. Catalogue storage and import

- [ ] Connect the agreed catalogue root to the Working workspace configuration. Implement reading and writing `images.json` and storing the managed original and prepared files by catalogue stem.
- [ ] Implement import for both formats. The browser proposes the web-safe stem and presents an existing match with **Replace** and **Cancel**. The local service copies the selected original and uses the existing raster encoder or SVG sanitizer. Share preparation with **Re-import** so a replacement is prepared once for all uses.

### 3. Document references and prepared files

- [ ] Teach Working to supply a catalogue image at the document’s existing logical path. Carry its prepared bytes, raster rendition facts and occurrence settings through document generation. Keep removal of a document’s final occurrence scoped to its own delivery files.
- [ ] Update `document-uses.json` from the document references already parsed by Save or Build. Cover both supported embed forms, drafts and private documents. Document Delete removes the entry. Return a changed entry to the browser only when the saved set of stems changes.
- [ ] Carry catalogue images through package Import, Copy to Book, Export and Review. A copied document gets its own references and delivery paths. Its subsequent edits and deletion preserve the shared catalogue image.

### 4. Catalogue editor and document picker

- [ ] Build the Manage editor using the mockup and Media View navigation. Wire the thumbnail list, search, preview, metadata fields, display-name Save, **Back to document** and **Open in new tab**.
- [ ] Connect **Source → Add image** to the compact picker and **Import and insert**. Insert the existing Markdown form with the author’s per-occurrence settings. A completed import remains in the catalogue if the document edit is discarded.
- [ ] Populate **Used in** and **Unused** from the saved usage index. Deliver changed entries across tabs using `BroadcastChannel`. Wire **Delete image** to the saved-use check and remove the record and its managed files only for an unused image.

### 5. Rename, replacement and publication

- [ ] Connect **Rename file** to every saved use of the selected stem. Update the catalogue paths, affected Markdown and usage entries. Reuse the prepared bytes under the new filenames and preserve each occurrence’s caption, alt text and placement.
- [ ] Connect **Replace**, **Re-import** and **Attach original** to their catalogue records. For a raster/SVG switch, update the reference family and extension in each affected document. Supply changed figures, renditions and removal selections to the existing Publish queue according to the [filename and format change rules](#publishing-and-public-readers).

### 6. Migration and verification

- [ ] Implement the migration from existing authored references and rendition records. Prefix colliding stems, associate known originals, retain usable prepared files for **Original needed**, and populate the initial usage entries during the same pass.
- [ ] Migrate the Context and Library pilot images first. Compare them with the readiness examples before applying the migration to the remaining in-scope images. Carry filename changes through the ordinary publication workflow and retain old R2 keys for post-deployment review.
- [ ] Exercise the [completion gates](#delivery-sequence-and-completion-gates) and record observed results, including the two-tab workflow and the public raster and SVG comparisons. Run focused diagnostics on changed owners. If shared/public runtime files change, project them with `bin/site-code-update`, inspect the tracked delta, then run `bin/site-code-update --check` and `bin/site-validate`. [Verification](../development/Verification.md)

### 7. Code review

- [ ] Trace import, caption-only Save, tab switching, deletion while in use, rename and format replacement through their actual callers and reused helpers. Apply the [Redundancy And Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review). Check for repeated scans, index writes, encoding or publication work. Record findings and the reasons for retained safeguards, resolve in-scope issues and rerun the affected checks.

### 8. Reference documentation and closeout

- [ ] Update [Media and Asset Handling](../reference/Media_And_Asset_Handling.md) with the shipped storage layout, editor actions, usage and deletion rules. Update [Source Editing](../reference/Source_Editing.md) for the picker and Save, [Document Packages](../reference/Document_Packages.md) for any changed package behaviour, and [Builder](../reference/Builder.md#publish-preparation) for the Working handoff. Keep the authoring examples consistent with the existing Markdown syntax.
- [ ] Record the migration outcome, review fixes, acceptance evidence and any outstanding manual checks. Once the agreed outcome is accepted and Reference describes it, move the useful completed record to Deliveries, preserve its document identity and repair its links, including the mockup. [Development workflow](../development/Development_Workflow.md#closeout)

## Delivery sequence and completion gates

- [ ] Review a Context raster, a Library SVG and their existing prepared files to establish the migration order.
- [ ] Connect import and catalogue management to the agreed Working folder through the [Docs workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json). Confirm that an image imported from the inbox can be found under **Unused** and prepared again from its managed original.
- [ ] Import a second file with the same web-safe stem. Confirm **Cancel** preserves the first image and **Replace** updates its current uses under one catalogue key. Cover both a raster-to-raster and a raster/SVG format change.
- [ ] Deliver document insertion and reuse. Confirm that two documents can share one image, keep their own captions, and report their uses accurately after one reference is removed. Verify that package Import, Copy to Book, Export and Review carry the image through their existing document media paths. [Package handling](../reference/Document_Packages.md)
- [ ] Open the catalogue with an unused image. Switch tabs and save a caption-only edit in another document. Verify neither action rereads the usage file or redraws the catalogue. Add the selected image to a draft and save. Confirm the catalogue applies the draft’s changed entry, shows the **Used in** link and blocks deletion. Remove the last occurrence and save again. Confirm the image returns to **Unused**.
- [ ] Rename a prefixed migration filename used by multiple documents. Verify their saved references, generated figure and detail URLs use the new names. Check that eligible uses select the existing prepared bytes under the new keys, that encoding is skipped and that the rename queues no removal of the old R2 keys.
- [ ] Verify publication using a Library essay and a Book chapter that share one image. Re-import a replacement with different dimensions and verify both eligible documents receive the correct renditions and markup through ordinary Publish. Removing the essay’s use leaves the chapter’s image available. Verify an exported document carries its required files.
- [ ] Compare a published raster and a published SVG before and after migration. Check the expected filenames, responsive widths, detail view, alt text, caption and placement. Confirm the same prepared files are served byte-for-byte. An association with unchanged delivery filenames must select no R2 upload or removal.
- [ ] Migrate existing references using that comparison. Confirm that an image with an unknown original still renders and accepts an original later. Check that Docs Media still identifies the migrated document files and that R2 Orphans still accounts for their referenced renditions. Update the media reference documentation at closeout.
