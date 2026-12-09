---
draft: false
doc_id: d-20261208-172224-907d7a
title: Catalogue Self-Hosted Audio
added_date: "2026-12-08 17:22:24"
last_updated: "2026-12-09"
summary: Optional on-site audio with the Work’s existing cover and listening links, plus removal of hosted audio or video from a saved Work.
ui_status: done
parent_id: d-20260419-000000-d2e47b
---
# Catalogue Self-Hosted Audio

**Closed on 9 December 2026.** The author published and deployed a recording, listened to it and accepted the sound. They then withdrew the hosted audio and confirmed that the file was gone from R2.

## Delivered workflow

A saved Work can offer a listening link, on-site playback, or both. **Prepare audio** encodes a listening copy from the saved Projects master. **Refresh Catalogue** moves the selected file into Working. **Regenerate** adopts its filename into the Work document. **Publish** transfers the file to Preview and R2. The Catalogue entry and Media View show native audio controls beneath the existing cover. [Work editor](../reference/Catalogue_Work_Editor.md#persistent-media) · [Publication workflow](../reference/Catalogue_Save_And_Refresh.md#prepare-audio) · [Media View](../reference/Catalogue_Media_View.md#audio-playback)

The author chose one AAC-LC recording in an audio-only MP4 container, targeting 256 kbit/s for stereo. A ten-minute recording at that rate is about 19 MB. The filename stays stable at `works/audio/<work-id>.m4a`. A single file lets the browser buffer and seek with byte-range requests. Films retain their HLS packages and recorded segment lists. [Audio preparation](../../studio/services/catalogue/catalogue_work_playback.py) · [Film delivery](Catalogue_R2_Video_Delivery.md#720p-cutover)

Studio uses the clapperboard for **Prepare video**, the music-file icon for **Prepare audio** and the trash icon for **Remove hosted audio** or **Remove hosted video**. Remove is visible beside Prepare and disabled until the Work has a prepared copy. Withdrawing playback keeps the original, artwork, links and Gallery memberships. [Work editor](../reference/Catalogue_Work_Editor.md#persistent-media)

## Verification and code review

In an isolated workspace, Studio encoded a three-second stereo sample and Refresh transferred its 84,211-byte AAC-LC file and cleared the staging flag. Regenerate’s adoption and queue functions selected `05316.m4a` from a copy of the *alkine* record. The local Docs service returned `audio/mp4`, the selected byte ranges with `206 Partial Content`, and `416` for a range beyond the end of the file. The projected reader presentation retained the cover for all three listening choices. Changed-path lint, public projection and deploy-root validation passed. The final Studio icon change passed JavaScript lint and all three SVG paths resolved. [Verification](../development/Verification.md)

Code review traced Save, Prepare, Remove, Work Delete, publication and player disposal. Withdrawal cancels an earlier pending upload even when an older film package has more segments. Preparing a shorter replacement retains outstanding removals for distinct segments. Playback-only Refresh skips the private metadata report and Series reads. Prepare and Remove use the selected workspace queue directly. Exact Work IDs, confined file access, safe reader URLs and selected transfer verification remain with their owning operations. [Queue merge](../../studio/services/catalogue/catalogue_playback_selections.py) · [Development checklist](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)

## Deferred acceptance

The author deferred replacement testing until an intended source change. For audio, check **Change source** and **Cancel**, then confirm that saving the new path keeps the current copy playing and that one Publish replaces it at the same URL. For a film that needs its old package cleared first, check the recorded HLS files after the withdrawal Publish and the new playback after the replacement Publish. [Replacement workflow](../reference/Catalogue_Save_And_Refresh.md#withdraw-or-replace-playback)

The live acceptance covered sound and R2 audio removal. Separate observations remain unrecorded for film withdrawal, retained-Work details after removal, desktop and phone playback, a level-matched master comparison, Working seek and navigation, and the public media response headers.
