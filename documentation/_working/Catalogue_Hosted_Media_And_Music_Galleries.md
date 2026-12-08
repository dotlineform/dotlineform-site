---
draft: false
doc_id: d-20261207-183434-91ea6c
title: Catalogue Hosted Media and Music Galleries
added_date: "2026-12-07 18:34:34"
last_updated: "2026-12-08"
summary: Identify where a Work’s audio or video source was published and use Gallery membership to sequence an album in Studio and Media View.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Catalogue Hosted Media and Music Galleries

**The reader pilot is prepared in Working.** Catalogue’s **Albums** button lists Music Galleries. *Intuition* opens with the twelve tracks in their authored order and the unnumbered artwork and PDF booklet last. The reader changes and the pilot Gallery are ready for local interaction review. The private Music and Videos report changes remain a later step. [Intuition Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6)

## Work media and hosting links

Each Work has one of three media arrangements. The existing image selection supplies the image in all three.

| Work media | What the author selects | What the reader opens |
| --- | --- | --- |
| Image | The normal Work image. | The Catalogue image. |
| Video with poster | The poster and one `video_source` relative to the Work’s project folder. | The poster, any external viewing links and the Catalogue player when a self-hosted video package is available. |
| Externally hosted audio with image | The image and one `audio_source` relative to the Work’s project folder, selected with **Choose audio**. | The image and the external listening links. The audio original stays in Projects. |

The two source fields are mutually exclusive. **Choose audio** records the original as metadata. For a film hosted on Vimeo, the author can save the poster, video source and Vimeo link and leave **Prepare video** unused. Preparing a self-hosted copy later also allows playback in Catalogue. [Current media workflow](../reference/Catalogue_Save_And_Refresh.md#prepare-video)

In **Add link** and **Edit link**, Studio offers one **Hosts file** checkbox when the Work has an audio or video source. Ticking it declares that the URL hosts that source. Several links can be checked, for example Vimeo and YouTube for the same cut. A soundtrack link on a film can stay an ordinary link. Existing links start unchecked until the author identifies a match. The source picker supports choosing or replacing a file. Replacement keeps the hosting ticks. Video preparation remains a separate action.

### Add a link to selected Works

In Studio bulk edit, choose **Add link to selected Works** and enter the URL and label once. Offer **Hosts file** when every selected Work has an audio or video source. Ticking it confirms that the destination hosts each selected Work’s source. A selection that includes an image-only Work can still receive an ordinary link. Confirming the modal stages the addition in the draft. The normal **Save** applies it to the selection.

- If a Work lacks the exact URL, append the link after its existing links, using the entered label and checkbox value.
- If a Work already has the exact URL, keep its label and position. Ticking **Hosts file** marks the existing entry as hosting the source. Leaving it unticked preserves that entry’s current hosting status.

The browser applies these rules to each selected Work’s loaded links and submits the changed lists in one bulk Save request. The write service persists the per-Work changes. Editing labels and removing links remain individual Work actions. [Existing per-Work bulk changes](../../studio/app/frontend/js/catalogue-work-actions.js) · [Bulk Save service](../../studio/services/catalogue/catalogue_bulk_service.py)

## Videos and Music reports

The existing **Videos** report lists the files directly inside each project’s `video/` folder. For each file it shows every Work whose project folder and saved `video_source` together match the exact Projects-relative path. Each Work ID opens its Studio record. The Work cell stays blank when no Work references that file. Extend this report to show each matched Work’s checked hosting links alongside it. [Videos](/docs/?doc=d-20261207-140506-56108e)

Standardise on `music/` for finished tracks and `source audio/` for source recordings and working material. On explicit **Refresh**, the proposed private **Music** report lists audio files directly inside each project’s `music/` folder, including files with a blank Work cell. Match every Work by its project folder and `audio_source`, independently of Medium or Music Gallery membership. Project Notes can inventory `source audio/` separately. The original scan identifies recordings still to review in project roots, `soundtrack/` and `source/`. [Projects audio inventory](Projects_Audio_Folder_Scan.md)

In both reports, keep each Work ID and title with its own checked link labels and URLs. For a matched Work with no checked links, show **No external host recorded**. Keep the source paths in private reporting. A blank Work cell and a Work with no recorded host are both useful during review.

**Authoring workflow.** For a blank Work cell, the author opens or creates the relevant Work in Studio and selects the exact source file. When the author knows which cut or mix was uploaded, they tick **Hosts file** on the corresponding external link or links and save. After **Refresh Catalogue**, refreshing the report shows the authored association. Files can remain unassigned and links can remain unchecked. The report takes the author’s checked links as its evidence of external publication. [Catalogue report inputs](../reference/Catalogue_Indexes_And_Payloads.md)

## Music Galleries and Track ID

Use **one Work per track**. Each track can carry its own artwork, audio source and listening link. Several tracks can share the same checked Bandcamp album URL, so a listener who discovers one track can reach the release directly. For a music Work the authored Medium is `music`, displayed verbatim in Catalogue.

Add **Music** to the existing Gallery marker buttons alongside Painting, Video and Book. Catalogue lists albums by this marker. A Music Gallery can contain any Work, including a booklet with a PDF download. The author chooses its members independently of their Medium. [Gallery editor](../reference/Catalogue_Work_Editor.md)

**Track ID** is an optional numeric position on the direct Gallery–Work membership. A recording can be track 3 in *Intuition* and track 8 in a compilation. In Studio, selecting a Music Gallery exposes Track ID for the selected member. Saving an edit reorders the left-hand Work list in that Gallery. Media View uses the same order for its grid and for **Previous / Next**, across page boundaries. Sort numbered members first in ascending numeric order, then unnumbered members in the existing title order. A booklet can follow the tracks with its Track ID blank or take an explicit place in the sequence. [Membership ownership](../reference/Catalogue_Source_Model.md) · [Gallery navigation](../reference/Catalogue_Media_View.md#gallery-presentations)

## Delivery steps and acceptance

- [x] **Inventory the pilot.** The *intuition (2020)* Project Note lists twelve local WAVs in the existing album sequence, with their current relative paths, listed times, measured durations and sizes. Album-level Work `00457` is already a member of Gallery `373`, *intuition*. [Intuition Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6)
- [x] **Organise the pilot files.** All twelve WAVs are in `music/`. Intuition keeps its artwork and PDF booklet in `album assets/` and the editable asset files in `working/`. The Project Note records each track’s project-relative path.
- [x] **Create the pilot Works.** Gallery `373` contains the twelve track Works `05315`–`05326` (Medium `music`) and the original artwork Work `00457` (Medium `digital c-type print`), which carries the `intuition - album booklet.pdf` download. Each inventory row links its track Work in album order. [Intuition Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6)
- [x] **Studio readiness and implementation.** The Projects picker supplies audio files, the link modal records hosting, and bulk Add stages per-Work changes for the existing Save. The browser owns these choices and Music Gallery ordering. The write service stores source paths, links, the Gallery marker and optional positions on the existing Work–Gallery pairs. Earlier memberships open unnumbered. [Studio authoring guide](../reference/Catalogue_Work_Editor.md)
- [x] **Studio code review and verification.** Reviewed Create, single and bulk Save, membership removal and Refresh. Create now carries the same authored links as Save. Work saves read membership data directly. Source paths use the existing Projects-relative path boundary, and bulk writes address only selected Works. Private report inputs carry sources and hosting declarations. The reader receives the ordinary listening link. The pilot picker listed twelve WAVs. Service dry runs exercised Create, single Save with Track ID 1, the Music marker and per-Work bulk links. The source audit, field registry and focused JavaScript/Python lint passed. The next two steps cover live authoring and UI acceptance. [Development checklist](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)
- [x] **Associate sources, hosting links and album positions in Studio.** The author bulk-added the Bandcamp album link, refreshed and regenerated Catalogue. The twelve private source and resource rows match the saved WAV paths and checked links. All twelve generated track entries carry the album URL. Gallery `373` is marked **Music** and its tracks have positions 1–12. Artwork Work `00457` is unnumbered and carries the PDF booklet and an ordinary Bandcamp link.
- [x] **Store sources within the Work’s project folder.** Migrated the 12 audio and 36 video declarations. All 48 still resolve to the same original files and produce the exact paths already held by the private report input. Review covered source selection, folder changes, video preparation and report matching. With a known project the picker loads that folder directly. Authors correct changed locations in Studio. [Source model](../reference/Catalogue_Source_Model.md#metadata-and-ordering)
- [x] **Confirm the opening track order.** The author corrected the opening pair. Studio and the Project Note place *the exact location of yesterday* (`05315`) first and *alkine* (`05316`) second. [Intuition Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6)
- [ ] **Bulk link acceptance.** Check a selection where one track already has the album URL under an authored label and another lacks it. After Save, both should show the confirmed host once, with existing labels and link order preserved. Repeating the addition unticked should keep the hosting status. Include an image-only Work in a selection to check ordinary bulk linking and checkbox availability.
- [x] **Media View and Catalogue.** The browser lists albums from the existing Gallery search inventory and orders the opened Gallery using its own membership positions. Studio and Media View use the same comparator. The pilot Refresh wrote only `galleries/index/373.json` and queued Gallery `373` for publication. The grid order and all thirteen pairs of Previous/Next destinations were checked against that Working record. [Reader guide](../guide/Find_And_Read_Things.md) · [Gallery records](../reference/Catalogue_Indexes_And_Payloads.md)
- [x] **Reader code review.** A position-only Save selects its affected Galleries independently of Work metadata. Refresh reads positions for selected Music Galleries and reuses saved member identities. Album browsing and title search share one on-demand inventory read. The existing explicit Gallery audit checks the positions’ membership and numeric representation. [Development checklist](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)
- [ ] **Private reports.** On explicit Videos or Music report refresh, the service lists files in scope and saves the relevant inputs. The browser matches paths and displays each Work with its recorded hosts. [Catalogue handoff](../reference/Catalogue_Save_And_Refresh.md)
- [ ] **Report acceptance.** In Videos and Music, check the progression from a file with a blank Work cell, to a referenced file with no recorded host, to a Work with a confirmed hosting link. Check every Work referencing a shared file, one album URL confirmed on two tracks, two hosts on one film and an ordinary related link omitted from the hosts.
- [ ] **Gallery acceptance.** In Studio and Working Media View, check one Work at different positions in two Galleries, numeric order across tracks 2 and 10, and an unnumbered PDF booklet. Verify the Gallery grid and Previous / Next agree with the Studio list after saving and refreshing.
- [ ] **Code review and closeout.** Review the membership cutover, exact save effects and private/public data boundary. Complete the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review), project affected shared runtime to `site/`, validate it and update the Catalogue references. [Verification](../development/Verification.md)
- [ ] **Editorial rollout after pilot acceptance.** Work through the remaining audio inventory project by project, organise the files and catalogue confirmed releases. Then use the blank Work cells and missing hosting links in Videos to identify the remaining files and externally hosted cuts that the author can match. [Projects audio inventory](Projects_Audio_Folder_Scan.md) · [Videos](/docs/?doc=d-20261207-140506-56108e)

## Follow-on

**Self-hosted audio** is a separate delivery. It would cover preparing and publishing audio bytes and playing them in Catalogue. This proposal delivers externally hosted listening through the Work’s authored links.
