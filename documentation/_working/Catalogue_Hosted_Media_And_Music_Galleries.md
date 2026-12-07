---
draft: false
doc_id: d-20261207-183434-91ea6c
title: Catalogue Hosted Media and Music Galleries
added_date: "2026-12-07 18:34:34"
last_updated: "2026-12-07"
summary: Identify where a Work’s audio or video source was published and use Gallery membership to sequence an album in Studio and Media View.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Catalogue Hosted Media and Music Galleries

**Proposed.** An author should be able to start with a file in Projects, find its Catalogue Work and see every external link the author has identified as hosting it. A listener should be able to discover an individual track or browse its album in release order. The audio folder scan identifies local recordings, including alternate mixes and encodings. An ordinary Work link alone cannot establish which recording was uploaded. [Projects audio inventory](Projects_Audio_Folder_Scan.md)

## Work media and hosting links

Each Work has one of three media arrangements. The existing image selection supplies the image in all three.

| Work media | What the author selects | What the reader opens |
| --- | --- | --- |
| Image | The normal Work image. | The Catalogue image. |
| Video with poster | The poster and one Projects-relative `video_source`. | The poster, any external viewing links and the Catalogue player when a self-hosted video package is available. |
| Externally hosted audio with image | The image and one Projects-relative `audio_source`, selected with **Choose audio**. | The image and the external listening links. The audio original stays in Projects. |

The two source fields are mutually exclusive. **Choose audio** records the original as metadata. For a film hosted on Vimeo, the author can save the poster, video source and Vimeo link and leave **Prepare video** unused. Preparing a self-hosted copy later also allows playback in Catalogue. [Current media workflow](../reference/Catalogue_Save_And_Refresh.md#prepare-video)

In **Add link** and **Edit link**, offer one **Hosts file** checkbox when the Work has an audio or video source. Ticking it declares that the URL hosts that source. The modal already knows the file from the Work. Several links can be checked, for example Vimeo and YouTube for the same cut. A soundtrack link on a film can stay an ordinary link. Existing links start unchecked until the author identifies a match.

### Add a link to selected Works

In Studio bulk edit, choose **Add link to selected Works** and enter the URL and label once. Offer **Hosts file** when every selected Work has an audio or video source. Ticking it confirms that the destination hosts each selected Work’s source. A selection that includes an image-only Work can still receive an ordinary link. Confirming the modal stages the addition in the draft. The normal **Save** applies it to the selection.

- If a Work lacks the exact URL, append the link after its existing links, using the entered label and checkbox value.
- If a Work already has the exact URL, keep its label and position. Ticking **Hosts file** marks the existing entry as hosting the source. Leaving it unticked preserves that entry’s current hosting status.

The browser applies these rules to each selected Work’s loaded links and submits the changed lists in one bulk Save request. The write service persists the per-Work changes. Editing labels and removing links remain individual Work actions. [Existing per-Work bulk changes](../../studio/app/frontend/js/catalogue-work-actions.js) · [Bulk Save service](../../studio/services/catalogue/catalogue_bulk_service.py)

## Videos and Music reports

The existing **Videos** report lists the files directly inside each project’s `video/` folder. For each file it shows every Work whose saved `video_source` matches the exact Projects-relative path. Each Work ID opens its Studio record. The Work cell stays blank when no Work references that file. Extend this report to show each matched Work’s checked hosting links alongside it. [Videos](/docs/?doc=d-20261207-140506-56108e)

Standardise on `music/` for finished tracks and `source audio/` for source recordings and working material. On explicit **Refresh**, the proposed private **Music** report lists audio files directly inside each project’s `music/` folder, including files with a blank Work cell. Match every Work by its exact `audio_source`, independently of Medium or Music Gallery membership. Project Notes can inventory `source audio/` separately. The original scan identifies recordings still to review in project roots, `soundtrack/` and `source/`. [Projects audio inventory](Projects_Audio_Folder_Scan.md)

In both reports, keep each Work ID and title with its own checked link labels and URLs. For a matched Work with no checked links, show **No external host recorded**. Keep the source paths in private reporting. A blank Work cell and a Work with no recorded host are both useful during review.

**Authoring workflow.** For a blank Work cell, the author opens or creates the relevant Work in Studio and selects the exact source file. When the author knows which cut or mix was uploaded, they tick **Hosts file** on the corresponding external link or links and save. After **Refresh Catalogue**, refreshing the report shows the authored association. Files can remain unassigned and links can remain unchecked. The report takes the author’s checked links as its evidence of external publication. [Catalogue report inputs](../reference/Catalogue_Indexes_And_Payloads.md)

## Music Galleries and Track ID

Use **one Work per track**. Each track can carry its own artwork, audio source and listening link. Several tracks can share the same checked Bandcamp album URL, so a listener who discovers one track can reach the release directly. For a music Work the authored Medium is `music`, displayed verbatim in Catalogue.

Add **Music** to the existing Gallery marker buttons alongside Painting, Video and Book. Catalogue lists albums by this marker. A Music Gallery can contain any Work, including a booklet with a PDF download. The author chooses its members independently of their Medium. [Gallery editor](../reference/Catalogue_Work_Editor.md)

**Track ID** is an optional numeric position on the direct Gallery–Work membership. A recording can be track 3 in *Intuition* and track 8 in a compilation. In Studio, selecting a Music Gallery exposes Track ID for the selected member. Saving an edit reorders the left-hand Work list in that Gallery. Media View uses the same order for its grid and for **Previous / Next**, across page boundaries. Sort numbered members first in ascending numeric order, then unnumbered members in the existing title order. A booklet can follow the tracks with its Track ID blank or take an explicit place in the sequence. [Membership ownership](../reference/Catalogue_Source_Model.md) · [Gallery navigation](../reference/Catalogue_Media_View.md#gallery-presentations)

## Delivery steps and acceptance

- [x] **Inventory the pilot.** The *intuition (2020)* Project Note lists twelve local WAVs in the existing album sequence, with their current relative paths, listed times, measured durations and sizes. Album-level Work `00457` is already a member of Gallery `373`, *intuition*. [Intuition Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6)
- [ ] **Organise the pilot files.** The author moves finished tracks into `music/` and any separate source material into `source audio/` as applicable. Update the Project Note with the resulting paths before registering the track Works in Studio.
- [ ] **Studio readiness and implementation.** Trace the source picker, Work links, bulk Save and membership save. Settle how the author handles checked links when replacing a source with a different cut or mix. Implement **Choose audio**, **Hosts file** for audio and video, **Add link to selected Works**, the **Music** Gallery marker, and membership **Track ID** with Studio list ordering. The browser owns authoring and ordering. The write service persists the choices. Preserve existing memberships and their ordinary Save and Refresh paths through the membership data change.
- [ ] **Catalogue the pilot in Studio.** Use the settled source paths to create or update one Work per confirmed track. Choose its artwork and audio and enter its Track ID in Gallery `373`. Select the tracks whose uploads the author has confirmed, add the Bandcamp album URL once with **Hosts file** ticked, and save. Record the track Work IDs in the Project Note. Use these saved Works and their album positions for reader and report acceptance.
- [ ] **Bulk link acceptance.** Check a selection where one track already has the album URL under an authored label and another lacks it. After Save, both should show the confirmed host once, with existing labels and link order preserved. Repeating the addition unticked should keep the hosting status. Include an image-only Work in a selection to check ordinary bulk linking and checkbox availability.
- [ ] **Media View, Catalogue and reports.** Use the Music marker to list albums in Catalogue and the member positions to order the Gallery in Media View. Carry those values in the Gallery data the reader already loads. Carry the sources and checked links into the private inputs through Refresh Catalogue. On explicit Videos or Music report refresh, the service lists files in scope and saves the relevant inputs. The browser matches paths and displays each Work with its recorded hosts. [Catalogue handoff](../reference/Catalogue_Save_And_Refresh.md) · [Gallery records](../reference/Catalogue_Indexes_And_Payloads.md)
- [ ] **Report acceptance.** In Videos and Music, check the progression from a file with a blank Work cell, to a referenced file with no recorded host, to a Work with a confirmed hosting link. Check every Work referencing a shared file, one album URL confirmed on two tracks, two hosts on one film and an ordinary related link omitted from the hosts.
- [ ] **Gallery acceptance.** In Studio and Working Media View, check one Work at different positions in two Galleries, numeric order across tracks 2 and 10, and an unnumbered PDF booklet. Verify the Gallery grid and Previous / Next agree with the Studio list after saving and refreshing.
- [ ] **Code review and closeout.** Review the membership cutover, exact save effects and private/public data boundary. Complete the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review), project affected shared runtime to `site/`, validate it and update the Catalogue references. [Verification](../development/Verification.md)
- [ ] **Editorial rollout after pilot acceptance.** Work through the remaining audio inventory project by project, organise the files and catalogue confirmed releases. Then use the blank Work cells and missing hosting links in Videos to identify the remaining files and externally hosted cuts that the author can match. [Projects audio inventory](Projects_Audio_Folder_Scan.md) · [Videos](/docs/?doc=d-20261207-140506-56108e)

## Follow-on

**Self-hosted audio** is a separate delivery. It would cover preparing and publishing audio bytes and playing them in Catalogue. This proposal delivers externally hosted listening through the Work’s authored links.
