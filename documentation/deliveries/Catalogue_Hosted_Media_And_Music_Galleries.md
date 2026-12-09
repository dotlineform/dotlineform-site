---
draft: false
doc_id: d-20261207-183434-91ea6c
title: Catalogue Hosted Media and Music Galleries
added_date: "2026-12-07 18:34:34"
last_updated: "2026-12-09"
summary: Delivered external hosting declarations, private Music and Videos reports, and album ordering in Studio and Media View, with Intuition as the pilot.
ui_status: done
parent_id: d-20260419-000000-d2e47b
---
# Catalogue Hosted Media and Music Galleries

**Closed on 8 December 2026.** Studio records which external links host a Work’s audio or video source. Music and Videos show those declarations beside the matching files. Catalogue lists Music Galleries under **Albums**, and Studio and Media View order each album by its own Track IDs. The author assigned the twelve *Intuition* tracks, bulk-added the Bandcamp link and confirmed the displayed order. [Intuition Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6)

## Delivered behaviour

- **Work media.** A Work has an image, a video with a poster, or externally hosted audio with an image. Studio stores one optional `audio_source` or `video_source` relative to the Work’s project folder. Selecting a replacement preserves the checked links. **Prepare video** remains a separate action. The migration preserved the original locations of 12 audio and 36 video sources. [Source model](../reference/Catalogue_Source_Model.md#metadata-and-ordering) · [Work editor](../reference/Catalogue_Work_Editor.md#persistent-media)
- **Hosting links.** The author can tick **Hosts file** on several links for one Work. Bulk Add appends a missing URL, preserves an existing label and position, and applies a hosting tick when selected. A mixed selection that includes an image-only Work can receive ordinary links. Save persists the staged per-Work changes. [Bulk editing](../reference/Catalogue_Work_Editor.md#bulk-editing)
- **Private inventories.** Music scans finished audio directly inside `music/`. Videos scans direct files inside `video/`. The browser matches the exact source path and gives each referencing Work its own row. Work IDs open Studio. **External link** shows only the clickable labels of checked hosts. Empty cells identify missing associations. Each source file should belong to one Work, and several tracks may share an external album URL. [Reports](../reference/Reports.md#inspection-and-consumption-boundaries) · [Music](/docs/?doc=d-20261208-152827-8fb93a) · [Videos](/docs/?doc=d-20261207-140506-56108e)
- **Albums.** The Music marker identifies an album independently of Work Medium. Track ID belongs to the direct Gallery–Work membership. Numbered members sort first in ascending numeric order, with title and Work ID resolving ties. Unnumbered members follow in title order. The grid and Previous / Next use the same ordered member list. [Gallery ordering](../reference/Catalogue_Media_View.md#gallery-presentations) · [Gallery records](../reference/Catalogue_Indexes_And_Payloads.md)

## Intuition pilot

Gallery `373` contains twelve numbered track Works, `05315` through `05326`, followed by unnumbered Work `00457`, the artwork and PDF booklet. The author corrected the opening pair to match the Project Note. *The exact location of yesterday* opens the album, followed by *alkine*. The Working and tracked site Gallery records agree. Running the tracked Catalogue Albums and Media View code against the site data returned those thirteen Works in order. The twelve public track documents carry the album URL and omit local source paths and hosting declarations. [Reader guide](../guide/Find_And_Read_Things.md) · [Intuition Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6)

Music matched all 12 finished WAVs to 12 Works with the checked Bandcamp album link. Videos listed 65 files in 21 project folders. Of those, 36 matched Works and 29 were unassigned. The 36 Works had no checked external hosts. Across the 5,257 Works in the refreshed Catalogue, the 5,257 primary image or poster paths, 36 video paths and 12 audio paths had no duplicate assignments.

## Final code review

**Fixed an image-folder import issue.** A new Work draft with an audio or video source could enter folder import and pass that single source to every Work in the batch. Studio now keeps a source-bearing draft in single-Work creation and offers individual source selection after an image batch has been saved. The batch request omits both source fields, and the existing batch service boundary rejects them as shared metadata. A dry run using two *Intuition* artwork filenames returned two distinct Work records. Separate audio and video submissions were rejected before persistence. [Work editor](../reference/Catalogue_Work_Editor.md#import-a-project-subfolder) · [Batch service](../../studio/services/catalogue/catalogue_work_batch_service.py)

The [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review) covered the following ownership boundaries.

- **Studio and persistence.** Hosting eligibility and bulk link merging use the selected records already loaded in the browser. The write service persists the supplied changes. Using the pilot’s saved links, the merge preserved the existing label, promoted the existing URL to a host, kept it checked on an unticked repeat and appended a missing URL. The batch correction requires no Catalogue-wide duplicate scan.
- **Membership and Refresh.** Save retains positions on surviving memberships and removes the position when a membership is removed. A Track-ID-only edit selects the affected Gallery record. The pilot Refresh wrote `galleries/index/373.json`; the earlier reader check covered Previous / Next for all thirteen members. Albums and Gallery search use the same on-demand inventory. [Catalogue handoff](../reference/Catalogue_Save_And_Refresh.md)
- **Report and public boundaries.** Opening a private report reads its saved snapshot. Explicit Refresh reads the saved Catalogue sources and resources once and scans only the requested project subfolders. Both reports retain management-route checks, filesystem confinement and URL checks where a saved link becomes clickable. The public report registry excludes the two inventories. [Report ownership](../reference/Reports.md#report-availability)

The canonical source audit passed for 5,257 Works and 186 Series. Focused JavaScript and Python lint passed for the batch correction. The public code projection was current across 130 files and deploy-root validation passed. The closeout covered Working and the tracked site artifact. The pilot established the live authoring and reader order. Separate interactive observations were not recorded for a mixed bulk selection, one Work numbered differently in two Music Galleries, or two checked hosts on a single film. [Verification](../development/Verification.md)

## Follow-on work

The remaining audio projects and unassigned videos are editorial work. The author can use the inventories to identify each source and tick the links they can confirm, then run **Refresh Catalogue** and refresh the relevant report. [Projects audio inventory](../_working/Projects_Audio_Folder_Scan.md) · [Music](/docs/?doc=d-20261208-152827-8fb93a) · [Videos](/docs/?doc=d-20261207-140506-56108e)

The self-hosted audio follow-on shipped on 9 December 2026. The author confirmed public playback and removal of the listening file from R2. [Catalogue Self-Hosted Audio](Catalogue_Self_Hosted_Audio.md)
