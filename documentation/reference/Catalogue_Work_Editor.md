---
draft: false
doc_id: d-20260422-000000-45a776
title: Catalogue Work Editor
added_date: "2026-04-22 00:00:00"
last_updated: "2026-12-31"
parent_id: d-20260423-000000-d015e6

---
# Catalogue Work Editor

Start Local Studio at `/studio/catalogue-work/`. The editor searches saved Works, Series and Galleries and owns the active draft, selection and unsaved state. [Catalogue lifecycle](Catalogue_Save_And_Refresh.md#current-workflow) · [Canonical source model](Catalogue_Source_Model.md)

## Work lookup and selection

Startup sends separate Work and Series search requests. Work search reads canonical Works and Gallery memberships, and supplies Medium suggestions from the same Work map. Series search reads the Series map. Selecting a Work requests its focused record and memberships. Save and Refresh return completed records, which the editor adopts for its search rows, previews and bulk baselines. Dirty comparison uses saved/draft values. The former response hash is retired, separate from the image's `media_version` and the generated Work record's `header.version`. [Lookup producers](../../studio/services/catalogue/catalogue_lookup.py)

Member rows sort by title, with numeric title parts in natural order. A Music Gallery uses Track ID order. Click selects a Work, Shift-click selects a range, and Command-click toggles individual selections. The list uses exact Work IDs even when titles repeat.

Choose **Find works…** beside **find work id** to search saved Works by title, Work ID, Medium or Series title. Each result shows a thumbnail, title, ID, Medium and Series. Choose a result to open it in the editor. The left panel keeps the Series or Gallery you were browsing. Reopening the finder restores the query and scroll position for this editor session and shows the latest saved values.

## Star a Work

Open one saved Work and use **Star Work** beside **Find works…**. The filled star means the Work belongs to [Selected Documents](Source_Organisation.md#selected-documents). Click it again to **Remove star**. Both actions take effect immediately and leave the current draft and Save state untouched.

When you open Studio by clicking a Series in [Project Notes](Collections_And_Books.md#project-notes), that index updates its thumbnails after each successful star change. The thumbnail follows the first starred Work in each Series. You can switch back to Project Notes and choose another Series without refreshing either tab.

The editor reads the star when you open the Work. If you change it in Docs Manage, reopen the Work in Studio to see that change. For a new Work, complete **Refresh** in Studio and **Regenerate** in Catalogue, then reopen the Work. The star needs its Catalogue document. New and multiple selections have no star action.

Use **Selected Works** in the [Catalogue report](Reader_Discovery_And_Return.md#catalogue-collection-browsing) to browse the selection. Star changes alone require no Refresh or Regenerate. Publish includes the selection in the public site data.

## Create And Save

New Work defaults to the displayed Series, when one is open. The suggested Work ID is above the highest saved ID; a valid unused five-digit ID can be entered for an individual creation. Series, Title, Year and Year display are required, with Work ID additionally required in New mode. Confirming an image fills an empty New title from the filename stem. Source and saved data preserve authored text. Series changes in an open list do not silently overwrite the draft.

Save becomes available after a field change, an attachment selection or an explicit image confirmation. The browser validates the form and its loaded choices and sends the exact authored intent. Save returns completed canonical records and any incomplete local effects. The editor can adopt a saved Work even when media preparation fails. Repair that Work using its reported ID. [Write phase and recovery](Catalogue_Save_And_Refresh.md#save-boundary)

Use **Credit** for a short attribution. Enter plain text or link a name within the sentence, for example `Photographs by [Aya C](https://example.org). Video production by dotlineform.` Replace the example address with the contributor’s public website. A credit can include several linked names. Clearing the field removes the credit. After Save, Refresh and Catalogue Regenerate, the credit appears directly above the catalogue number in both the Work document and the Media View caption.

## Import A Project Subfolder

In New Work, choose **Open subfolder** and confirm one direct project subfolder. The batch uses its supported direct image files, shared authored fields and filename-stem titles. Save allocates consecutive five-digit Work IDs above the highest current ID, then prepares media. A repeated import can create another batch. Use the reported created IDs if local media work fails after canonical creation. The former Excel import is retired. [Batch save route](../../studio/services/catalogue/catalogue_write_service.py)

Select each audio or video source on its individual Work. To create a batch of track Works from their artwork, import the image subfolder first, then choose the recording on each saved Work. Selecting a recording or film while creating an individual Work keeps that draft in single-Work creation.

## Browse Galleries

Choose a Gallery by title or ID in the left-panel search. It shows direct member Works across Series. Expand the list to see Series. Gallery view keeps Series read-only and can show **Multiple Series** for a mixed selection. Switch to Series view to create a Work, change its Series or edit Series-wide Gallery relevance. Switching views preserves the draft.

In a Gallery marked **Music**, select one member and enter its **Track ID** in the left panel. Save places the numbered members in ascending order (2 before 10). Equal numbers and unnumbered members use natural title order, with unnumbered members last. A Work can have a different position in each Gallery. A PDF booklet can sit at the end with its Track ID blank.

## Gallery And Series Definitions

Choose a Series or Gallery in the left panel. The pencil beside the search field opens **Edit Series** or **Edit Gallery** for that selection, even when it has no Works. You can also click a Gallery's name on a Work pill to edit that Gallery in either view. The pill's × removes it from the Work draft.

**New Series or Gallery** opens a definition dialog from the left panel. The Work form also offers **New Gallery**. **OK** saves the shared definition immediately. A Gallery created from the Work form adds a draft pill, with membership saved by the subsequent Work Save. A draft discard therefore leaves the saved definition available.

Gallery New/Edit accepts Title, an optional single-line Description and a Painting, Video, Book or Music marker. Music Galleries accept Works of any Medium. The same-type duplicate-title warning uses the loaded definitions and allows saving. Series and Gallery titles may coincide. The browser owns title completion and the exact loaded Series choice. In Series view **Relates to all works in this series** changes the explicit relevance pair. The Gallery's direct membership remains a separate choice. Gallery view preserves such pairs during title or presentation edits.

Use Galleries for editorial groups and the Work's Medium for descriptive text. **Add works…** searches saved Work title, ID or Medium and can populate an empty Gallery. Save or discard a dirty Work draft first. Checked selections persist across searches. **Add selected** saves the chosen memberships in one batch, preserving each Work's Series and other memberships.

With a Gallery displayed on the left and one saved Work open, the **Add to displayed Gallery** icon appears beside the Work's Gallery pills when the Gallery is missing from the draft. Click it to add the pill, make any Medium correction, then **Save** once for both changes. You can remove the pill before saving.

## Bulk Editing

Bulk Save supports explicit changes to Series in Series view, Title, Year, Year display, Medium, Height and Width, Storage location, Gallery membership and the source-folder location. Untouched mixed values are preserved. Depth, filenames, individual images and downloads stay with individual editing.

Use **Add link to selected Works** to enter a URL and label once. The modal offers **Hosts file** when every selected Work has an audio or video source. Confirming stages the changes. **Save** appends the link wherever the exact URL is missing. Where it already exists, the authored label and position are preserved. Ticking the box can mark that existing link as a host. An unticked bulk addition preserves existing ticks. Edit or remove an individual link on its Work.

Both views start with the intersection of selected Works' Gallery memberships. In **Series view**, editing the pills replaces the membership set of each selected Work. For `{A, B}` and `{B, C}`, adding `D` to the shared `{B}` yields `{B, D}` for both. In **Gallery view**, the browser applies only the pill additions and removals to each Work's saved memberships. Adding `D` in the same example yields `{A, B, D}` and `{B, C, D}`. This view sends per-Work replacements for the changed IDs. [Bulk write owner](../../studio/services/catalogue/catalogue_bulk_service.py)

### Relink Source Folder

After moving originals, use **Choose source folder** beside either folder field. The browser checks each selected Work's saved filename against the loaded destination and reports any missing IDs or filenames before accepting the location. Folder-only Save updates the source declaration and selected metadata without preparing another image. Use **Choose image** to confirm a different filename or regenerate the rendition set. [Work media](Catalogue_Save_And_Refresh.md#work-media-authoring)

## Delete

To delete a Gallery, select it in the left panel, click the pencil and choose **Delete** in **Edit Gallery**. Check the Gallery title, ID and saved membership count, then confirm **Delete**. This removes the Gallery, its memberships, its Track IDs and its explicit Series relevance. The Works and their other Galleries are preserved. Deleting the displayed Gallery clears the left-hand selection.

After a successful Work Save, the editor offers Delete or Keep for a newly empty Gallery. You can keep an empty Gallery and edit or delete it later. Series Delete is available once no saved Works belong to that Series.

Work Delete confirms the exact saved Work or selected batch. It removes canonical Works and direct memberships, carries exact media descriptors and updates the displayed list. To finish removal, follow Refresh, Regenerate and Publish. [Updates queue](Catalogue_Save_And_Refresh.md#updates-queue)

## Media and runtime ownership

### Image Preview And Dimensions

Choose **Portrait paper sizes** or **Landscape paper sizes** beside **height cm** to see A1–A4 in height × width order. Selecting a row fills both fields and closes the list. Use **×** or **Escape** to close it without changing anything. You can adjust either value before Save. The choice counts as a manual edit to both dimensions, including in bulk editing, and leaves Depth alone.

Studio keeps each paper size once in [the Work editor’s size list](../../studio/app/frontend/js/catalogue-work-editor-modals.js), with the short edge first in centimetres. The Catalogue stores only the resulting dimensions.

**Choose image** uses the current draft folder, or the highest-ID cached Work with a folder in the displayed Series as a provisional starting point. Cancel leaves the draft intact. Confirm requests a temporary still WebP at up to 512px on its long edge, without generating persistent renditions. For still images, the preview shows the pixel dimensions and a print size at 300 dpi. Original pixel dimensions fill initially blank physical fields using `round(pixels × 2.54 ÷ 300, 1)`. Existing or manually edited values, including a deliberate clear, take precedence.

When **Medium** is **video** or **music**, Studio omits both size lines below the poster or cover image and skips print-size autofill. Choosing either medium after selecting an image clears any size suggestions from that selection. Catalogue entries for films and music tracks omit physical dimensions. The image’s pixel dimensions still determine its renditions.

### Edit a thumbnail

On a single Work, click either the square or the Themes circle below the main preview and caption to open **Edit thumbnail…**. Drag the image or use the arrow keys and adjust **Zoom**. Hold Shift for larger steps. **Apply** updates both previews in the draft. They share one crop. **Save** prepares the square from the original. **Cancel** discards the edit, and **Reset** followed by **Apply** and **Save** restores the automatic centre crop.

Reconfirming the same image or relinking its folder keeps the crop. Choosing a different image starts with automatic framing. You can adjust it before saving. A crop-only Save leaves the full artwork and primary files alone. Follow the usual [Refresh, Regenerate and Publish](Catalogue_Save_And_Refresh.md#work-media-authoring) sequence. Existing document covers keep their independent copies.

### Persistent Media

Use **Choose image** for the normal Work image, a film poster or track artwork. Use **Choose video** for a film original or **Choose audio** for a recording. The picker opens inside the Work’s project in Projects. If the Work has no project folder yet, the first confirmed selection sets it. The source field shows the path within that project, for example `music/alkine.wav`. Changing the Work’s project folder also changes where Studio looks for the audio or video. If a file moves to a different subfolder, choose its new location in the editor.

On the Work’s **Add link** or **Edit link** dialog, tick **Hosts file** for each URL where that file was uploaded. Several links can host one source, and replacing the source preserves those ticks. Externally hosted audio opens through the author’s listening link.

To prepare self-hosted film playback, save the Work and select **Prepare video**. Studio shows elapsed time during the encode and reports the film duration and package readiness on completion. **Refresh Catalogue** hands the prepared package to Docs Viewer. Continue with **Regenerate** and **Publish** there. A film hosted externally can be saved with just its poster, source and viewing link. [Work media handoff](Catalogue_Save_And_Refresh.md#prepare-video)

For on-site listening, save the track with its artwork and select **Prepare audio**. Studio copies an AAC-LC M4A byte for byte, including when the track was extracted from a film. For WAV, AIFF, FLAC or Apple Lossless M4A, it encodes an AAC listening copy. Studio reports the elapsed preparation time and the finished track duration. Follow **Refresh Catalogue → Regenerate → Publish**. An authored listening link can accompany the player or serve as the only way to hear the recording. [Audio preparation](Catalogue_Save_And_Refresh.md#prepare-audio)

Under the saved source, the clapperboard prepares video and the music-file icon prepares audio. The adjacent trash icon removes the hosted copy. It stays visible and disabled until a copy has been prepared, and becomes disabled again after removal.

On a prepared Work, choosing a different original shows the effect of the change in the picker. **Change source** applies the selection to the draft. **Cancel** returns to the editor. Saving the path keeps the hosted copy playing until you prepare and publish a replacement. **Remove hosted audio** or **Remove hosted video** selects the current copy for withdrawal. Follow the same Refresh, Regenerate and Publish sequence. The original, artwork, links and Gallery memberships stay with the Work. [Hosted media removal and replacement](Catalogue_Save_And_Refresh.md#withdraw-or-replace-playback)

The picker resolves the configured Projects original. Save prepares renditions and native downloads under Projects `dotlineform-site/catalogue/media-staging/`. The editor follows the supplied staging flags and media version for display. Refresh completes the handoff to `working/assets/works/`. Open resource labels in a new tab. **Edit** changes a managed download's label and **Add file** with the same normalized identity replaces its bytes. [Work media authoring and queue](Catalogue_Save_And_Refresh.md#work-media-authoring)
