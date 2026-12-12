---
draft: false
doc_id: d-20261212-211018-83c458
title: Context Collection Rename
added_date: "2026-12-12 21:10:18"
last_updated: "2026-12-12"
summary: Align the Context collection ID, folders and links with its title in a single cutover, keeping Catalogue Works separate.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Context Collection Rename

**Local migration complete.** [Context](/docs/?doc=d-20260801-073826-8865a8) now uses `context` throughout Working. The host, document IDs, dates, prose and image files are preserved. The author will restart `bin/local-all`, reload Manage and run **Publish**. Site code and documentation need their own Git actions before **Deploy Public**.

## Cutover decisions

- The author knows of no external links to preserve. Change authored and generated links in one pass. Old `?collection=works&doc=…` links will cease to resolve. No alias, redirect or general collection-renaming feature is needed.
- The author will empty the Docs and Catalogue publish queues before implementation, then **Publish** and **Deploy Public** immediately after handoff. A short interruption to public Context media is acceptable. Retire the old R2 keys during the cutover without maintaining two copies for readers.
- Keep Catalogue Works, Studio data, Work IDs, project folders and all Catalogue media paths unchanged. In particular, `works.json` in Catalogue and the R2 prefix `works/` belong to the Catalogue. Limit the rename to the Docs collection and its references.

## Scope

On 12 December 2026, Working held 11 Context documents including four drafts. Seven appeared in the tracked public snapshot. The review found 39 authored media references, three authored document links using the old ID, two Selected entries and 40 Image Catalogue assignments. Concepts and Catalogue documents also link back to Context through generated Related Links. Use the saved state at implementation for the move.

| Owner | New location or identity |
| --- | --- |
| Working sources and generated documents | `working/source/collections/context/` and `working/generated/collections/context/` |
| Document media and authored image paths | `working/assets/media/collections/context/` and `docs/collections/context/…` |
| Preview | `preview/collections/context/` and `preview/assets/media/collections/context/` |
| Public documents and Search | `site/assets/data/docs/context/` and `site/assets/data/search/analysis/context.json` |
| R2 document media | `docs/media/collections/context/` |
| Document links | `?collection=context&doc=…` |

## Implementation

The browser owns collection labels, selection and navigation. A one-off migration updates the saved files. The existing Python builders produce documents, discovery data and publication selections. Publish transfers the selected files.

- [x] **Starting state.** Both repositories were clean, the publish queues were empty and the new destinations were free. The old Docs R2 prefix held 82 keys. The [R2 Orphans report](../reference/Media_And_Asset_Handling.md#r2-orphan-report) only recognises configured owners, so the migration used this exact list.
- [x] **Collection behaviour.** Changed [workspace registration](../../docs-viewer/config/workspace/docs-workspace.json), browsing, Search, Recent, image and directive controls, backlinks and reports. **Insert doc link** reads titles from the loaded browser configuration. The filter and destination keep the collection ID.
- [x] **Saved data.** Moved the source and document media folders, changed the host report, front matter, embedded paths, links and Selected, and updated Image Catalogue assignments and usage. All 165 document media files and image records matched the committed bytes. Shared originals and prepared catalogue images stayed in place.
- [x] **Generation.** Carried forward the Working manifests for the [full rebuild](../reference/Builder.md#working-rebuild). It prepared the host, seven public Context documents and 56 media files, three Concepts, 15 Catalogue backlinks and two Search scopes. Recent was unchanged. Added the unchanged collection manifest and directly edited Selected list through the existing queue writer. Four drafts remain private.
- [x] **Retired outputs.** Removed the old Docs collection and Search outputs from Working, Preview and the tracked site. Deleted the 82 inventoried R2 objects under `docs/media/collections/works/` and confirmed the prefix was empty. The new media paths will be populated by Publish.
- [x] **Reader and review.** Regenerated both browser configurations and projected seven public files. Targeted JavaScript and Python lint, `bin/site-code-update --check` and `bin/site-validate` passed. The [redundancy review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review) confirmed that the picker needs no extra lookup and the one-off migration needs no runtime alias, second validation pass or publication changes. The queue check covers a real gap where unchanged bytes need new destinations.

## Acceptance and release

- [x] **Manage.** In a fresh local service, Chromium showed 11 Context rows, seven thumbnails, both Selected links and 11 Context Links rows. The *doll components* draft rendered 25 images. Checked its source, Image Catalogue **Used in** link, an unsaved document link insertion, Concept and Catalogue backlinks and both searches. Refreshed Links, Projects, Docs Media, R2 Orphans and Broken Links. Broken Links returned zero issues.
- [ ] **Author handoff.** Publish the 26 documents and four shared outputs. Check both backups. Publish covers site content, saved source, document media and queues. Separately commit and push the site code, its public projection and documentation in the site repository. The private Docs repository also has a separate `AUTHORING_CONTEXT.md` edit. Confirm the intended site code and content are both on `main` before deployment.
- [ ] **Public.** Check the published snapshot with `bin/site-preview` and `bin/site-validate`. The author runs **Deploy Public** immediately and checks the live collection, a document link, images, thumbnails, Search and a Catalogue backlink. Confirm successful publication and backups, empty publish queues and retirement of the old Docs locations. [Publish and deploy](../guide/Publish_And_Deploy.md)
