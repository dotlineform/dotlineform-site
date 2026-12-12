---
draft: false
doc_id: d-20261212-211018-83c458
title: Context Collection Rename
added_date: "2026-12-12 21:10:18"
last_updated: "2026-12-12"
summary: Context now uses the same collection ID in source, media, links, Search and the public reader.
ui_status: done
parent_id: d-20260728-113139-763354
---
# Context Collection Rename

**Deployed and verified on 12 December 2026.** [Context](https://www.dotlineform.com/?doc=d-20260801-073826-8865a8) uses `context` as its Docs collection ID. Its Index host and all document IDs stayed the same. The former `collection=works` links have no redirect or alias. Catalogue Works, Studio data and the Catalogue’s `works/` media paths retain their existing identities.

## What changed

The [workspace registration](../../docs-viewer/config/workspace/docs-workspace.json) now supplies the same collection name used in Finder and the reader. The browser uses configured titles for the **Insert doc link** filter and result rows, and keeps IDs for filtering and insertion. Browsing, authoring controls, reports, Search, Recent and backlinks use the new ID. [Collection identity](../reference/Collections_And_Books.md#collection-identity) · [Source editing](../reference/Source_Editing.md#get-docsdocument-link-targets)

The migration moved 11 documents, updated 39 authored media references, three authored document links, two Selected entries and 40 Image Catalogue assignments, and moved the corresponding usage records. Source comparisons preserved prose, dates and draft status. All 165 document media files and image records matched their committed bytes. Shared originals and prepared catalogue images stayed in place.

## Cutover and publication

Both repositories were clean and the publication queues were empty at the start. The [full Working build](../reference/Builder.md#working-rebuild) needed the existing manifests for prior membership. The unchanged public manifest and directly edited Selected list needed explicit selection for publication. The migration used the existing queue writer. Recent was unchanged.

The [R2 Orphans report](../reference/Media_And_Asset_Handling.md#r2-orphan-report) recognises configured owners. Before retiring the old registration, the migration inventoried the exact Docs prefix `docs/media/collections/works/`. It removed the 82 old keys and retired the corresponding Working, Preview and tracked site outputs. The author accepted a brief interruption to public media during the change.

The first Publish stopped on an unknown collection while the previous local service was still running. The author restarted `bin/local-all` and repeated **Publish**. All three queues were empty afterwards. The 26 published documents and four shared outputs matched Preview. All 56 files under `docs/media/collections/context/` matched Preview by size and ETag, and the old prefix was empty. [Publish and deploy](../guide/Publish_And_Deploy.md)

## Verification

- **Manage.** Chromium showed all 11 documents, including the four drafts. The *doll components* draft rendered 25 images. Checks covered its Source, Image Catalogue **Used in** link, a document link inserted into the unsaved buffer, Selected, Concept and Catalogue backlinks, and collection and Portfolio Search. Broken Links reported zero issues.
- **Code and publication.** Focused lint, code review, public projection and site validation passed. The picker reused the loaded collection map without an extra request. The local public preview showed seven eligible documents. The site and private Docs repositories reached `main` at `211ab35376` and `ab2dc43b9c` respectively.
- **Live reader.** GitHub Pages reported a successful deployment of [site commit 211ab35376](https://github.com/dotlineform/dotlineform-site/commit/211ab35376a7bf69253b81f9a3e4c6b838655f96). The live configuration and Context manifest matched the committed files. Chromium opened all seven thumbnails and the seven body images in [3 symbols](https://www.dotlineform.com/?collection=context&doc=d-20260801-212422-df11f3). Both searches returned the new link for “symbols”, and the backlink from [Catalogue Work 04914](https://www.dotlineform.com/?collection=catalogue&doc=04914) opened the document. The old collection manifest and Search file returned HTTP 404.
