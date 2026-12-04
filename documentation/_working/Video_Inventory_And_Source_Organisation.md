---
draft: false
doc_id: d-20261122-131045-1f936c
title: Video Inventory And Source Organisation
added_date: "2026-11-22 13:10:45"
last_updated: "2026-12-04"
summary: Reconcile Catalogue film Works, local video sources and published cuts, and agree a consistent Projects layout.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Video Inventory And Source Organisation

Review the videos project by project before choosing cuts for the Catalogue. Establish which local files match the Vimeo and YouTube uploads, which local sources are still missing or unconfirmed, and where to keep confirmed files in Projects. The inventory supplies source sizes and runtimes for a wider R2 rollout. The completed HLS pilot established the first source for Catalogue video. [Catalogue HLS Video Pilot](../deliveries/Catalogue_HLS_Video_Pilot.md)

## Where The Inventory Lives

| What you are reviewing | Where it belongs |
| --- | --- |
| **Source footage, exports and extracts** | Keep the files in their project folders. Start the project note with a short description of the source footage, soundtracks, finished exports and extracts that are available. |
| **Which file matches which cut or upload** | Use the note in Manage’s **Project Notes** collection, such as *by the river*, as the working record. Keep the candidate paths, Vimeo and YouTube URLs, confirmed matches, missing sources, cut selection decisions and next actions here. Record a Work ID once the cut is registered. |
| **What you have registered for readers** | Use `works.json` for each registered cut's Work ID, Series, Medium, Duration and visitor-facing Links. The Work's selected Catalogue image supplies its poster. Use the optional Projects-relative video source to register the selected local file once confirmed. [Catalogue source model](../reference/Catalogue_Source_Model.md#metadata-and-ordering) · [First film and poster](../deliveries/Catalogue_R2_Video_Delivery.md#film-and-poster) |

When you register a distinct cut, give it its own Work ID. A short cut and a long cut get separate Works, with their own durations, selected sources and matching platform links. Different exports of the same edit are candidates for the same Work. Use ordinary Gallery membership to group the cuts for readers, and keep them in the same Series where appropriate. [Catalogue identities and relationships](../reference/Catalogue_Source_Model.md#relationships-and-identity) · [Gallery editing](../reference/Catalogue_Work_Editor.md)

## Table In The Project Note

Keep the inventory in the project's document in Manage’s **Project Notes** collection, below the **Project folder** link and source description. Record video and soundtrack paths relative to the linked folder. Update the paths if files move.

Use one row per local video file under review and number the files within the project starting at 1. Two exports of the same cut each get a File ID and can share a Catalogue Work ID. Record dimensions in pixels as width × height and the measured local file size in decimal MB. Fill the soundtrack column when a separate audio file is confirmed to match. Link the Work ID to the Catalogue page for the registered cut and list its Vimeo and YouTube links together under **External URLs**. Leave unknown fields blank.

```md
## Video inventory

<!-- dotlineform:table shade-first-column small-text -->
<!-- dotlineform:table-detail title="Project title" -->
| ID | Video file | Duration | Dimensions | File size (MB) | Soundtrack file | Work ID | External URLs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | | |

### Notes by file ID

1. **Duration and version.** Publication details, source details and any open question for this file.
```

Immediately below the table, give each file one numbered note in File ID order. Start with its duration and a short version label, for example **10:15 Vimeo download.** Combine what is known about publication (where readers can watch the cut) with source details (which export or download it is, how the match was checked and what still needs review). If a platform reports a different size, identify that figure as the platform’s. For a known upload with no local file yet, keep its URL and the open question in the source description until a file is available to inventory.

## Review In Manage

Open the note in **Project Notes** and follow its **Project folder** link to Finder. Use the note’s table to match exact video files to Works. The **Projects** report associates project folders with saved Catalogue data. If the first pass shows that a video-specific report would save work, it could list candidate files, compare them with registered video sources and link directly to the project note. [Project Notes](../reference/Collections_And_Books.md#project-notes) · [Reports and inspection](../reference/Reports.md#inspection-and-consumption-boundaries)

Use **Catalogue Medium** to find registered film Works and **Work Links** to review saved platform URLs. Confirm external publication against the Vimeo and YouTube libraries during reconciliation. For dotlineform publication, check the deployed Catalogue page when the release status matters. Keep any outstanding source or publication checks in the project note. [Existing reports](../reference/Reports.md) · [Publish and deploy](../guide/Publish_And_Deploy.md)

## Reconcile Local Files And Published Cuts

1. Open the project note in Manage and follow its folder link. Review the local video candidates alongside the Vimeo and YouTube libraries. Include uploads that have no Catalogue link and local films that have no known upload. Use the note to capture questions about identity, source and which cuts to present.
2. Match by film and cut. Use titles, durations and variant notes to narrow the candidates, then compare the picture and soundtrack when the match is ambiguous. Confirm the best available local source for each cut, including a finished export where it is the surviving copy. Update the Work for a cut already registered, or create its Work when you decide to register it. A cut published on both platforms can carry both links on its Work.
3. For a published cut with no confirmed local source, record the open question and platform URLs in the project note. If the cut is registered, keep its reader-facing platform links on the Work and leave the local video source blank. Check the platform's download options and record whether a recovered file is the source upload or a platform-generated copy when known. [Vimeo source file storage](https://help.vimeo.com/hc/en-us/articles/46427284891537-Store-your-source-files-on-Vimeo)

Start with these examples to settle how we identify distinct cuts and choose a source. The durations below come from saved project notes and Catalogue metadata.

| Project | First review |
| --- | --- |
| **nerve forms** | Identify the finished cuts among the exports and extracts. Work `00581` describes the print. Work `00008`, the book *nerve*, has a Vimeo link labelled *nerve forms*. |
| **by the river** | The project note records separate **6:43** and **6:52** cuts with separate Vimeo links. Confirm which cut Work `05058` represents, since it records **6:52** and links to the video labelled **6:43**. Register the other cut as its own Work if you choose to include it in the Catalogue, then group them in a Gallery. |
| **a world of non-linearity** | File 1 is the **10:15** Vimeo download linked by Work `04968`. File 2 is its **33:20** picture source. For the nerve cut, compare the **10:19** local export (File 3) with the Vimeo upload linked by Work `04980` to confirm they are the same cut. |

## Proposed Projects Layout

Start with the convention already used in *by the river*. Use `<project>/video/` for finished copies and `<project>/source video/` for source footage where it exists. Keep filenames that distinguish meaningful cuts. Confirm the file-to-Work matches before agreeing moves or renames, then update the affected Catalogue paths to point to the selected files. [Configured Work media roots](../reference/Catalogue_Media_Pipeline_Config.md#work-media-sources)

## 1080p Playback Assessment

The current HLS encoder tops out at 1280 × 720. Use the recorded source dimensions and runtimes to identify confirmed 1080p or larger originals and shortlist cuts where fine detail is visible at the intended viewing size. [Current cap and player sizing](../deliveries/Catalogue_Video_In_Media_View.md#player-sizing)

If a higher rendition looks worthwhile, compare 720p and 1080p encodes of a representative cut. Assess the visible benefit at desktop or fullscreen size, preparation time, added package bytes per minute, and the bitrate required for playback. Use the candidate runtimes to estimate the additional R2 storage. Check seeking and quality switching on desktop and phone before deciding which cuts warrant an extra rendition. [Measured 360p and 720p baseline](../deliveries/Catalogue_HLS_Video_Pilot.md#local-preparation)

## Completion Gates

- [ ] Reconcile the first three projects using the current Projects report and the project-note table. Agree the folder and naming convention and decide whether a video-specific report would help before broadening the review.
- [ ] Review the remaining local projects and both platform libraries. Keep cut decisions and unresolved sources in the project notes, save confirmed sources and reader-facing links for registered cuts on their own Works, and group related cuts with a Gallery.
- [ ] Measure the confirmed local source file sizes directly when totalling the inventory. Use the total bytes, combined runtime of the selected cuts and unresolved source count to plan the wider R2 rollout. [Measured pilot estimate](../deliveries/Catalogue_HLS_Video_Pilot.md#video-inventory-and-hosting-estimates)
