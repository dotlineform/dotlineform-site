---
draft: false
doc_id: d-20261212-211018-83c458
title: Context Collection Rename
added_date: "2026-12-12 21:10:18"
last_updated: "2026-12-12"
summary: Align the Context collection ID, folders and links with its title in a single cutover, keeping Catalogue Works separate.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Context Collection Rename

**Proposed.** Keep the title **Context** and change the Docs collection ID from `works` to `context` so the collection is easy to recognise in Finder, Source and the reader. Keep the [Context collection page](/docs/?doc=d-20260801-073826-8865a8), its position in the Index and every document ID. The next step is implementation approval once the publish queues are empty.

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

## Implementation order

The browser owns collection labels, selection and navigation. A one-off migration updates the saved files. The existing Python builders produce documents, discovery data and publication selections. Publish transfers the selected files.

- [ ] **Check the starting state.** Once implementation is authorised, confirm the publish queues are empty and the destination folders are free. Identify the exact old Docs paths and list the keys under `docs/media/collections/works/` before retiring that owner. Stop for unexpected pending work or conflicting destinations. The [R2 Orphans report](../reference/Media_And_Asset_Handling.md#r2-orphan-report) only recognises configured media owners.
- [ ] **Change the collection registration and behaviour.** Update the [workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json) and collection-specific rules for browsing, pagination, starring, titles, page breaks, thumbnails, Search, Recent, Media View backlinks, Projects and Concept and Context Links. In **Insert doc link**, show configured titles in the filter and result rows for every collection. The browser keeps the ID for filtering and link destinations.
- [ ] **Move the saved data once.** Move the Context source and document media folders, including thumbnails and image records. Update the host report, front matter, document links, logical media paths, Selected, Image Catalogue assignments and the usage index. Preserve prose, dates, draft flags, document IDs, image stems and image bytes. Keep shared originals and prepared catalogue images in place.
- [ ] **Prepare the new destinations.** Carry the existing Working public manifest to the new collection path before [Full Working Build](../reference/Builder.md#working-rebuild) reads prior membership. Rebuild documents, relationships, affected Catalogue dependencies, Search and Recent. Refresh affected reports. Use the existing publication queue owner to select any required outputs the change comparison skipped, including unchanged documents, the manifest, Selected, thumbnails and referenced media. Every eligible Context document needs a first publication under its new path.
- [ ] **Retire the old outputs.** Remove the superseded Docs collection and Search artifacts from Working, Preview and the tracked site. Retire only the identified old Context R2 keys as part of the authorised migration. Publish cannot infer removals for a collection that has left the configuration. Keep drafts out of public output.
- [ ] **Prepare the reader.** Regenerate both browser configurations with [build_browser_config.py](../../docs-viewer/build/build_browser_config.py). Update current guidance and working links. Run `bin/site-code-update`, inspect the tracked site changes, then run `bin/site-code-update --check` and `bin/site-validate`. Complete focused lint and the [code and redundancy review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review).

## Acceptance and release

- [ ] **Manage.** Check Context browsing, **Insert doc link**, the *doll components* draft and its Image Catalogue **Used in** links. Check Selected, Recent, collection and Portfolio Search, a Concept link and a Catalogue backlink. Confirm the queue covers the new public destinations and contains no retired owner.
- [ ] **Author handoff.** Report the prepared changes and any outstanding site code Git actions. The author runs **Publish** immediately. Its backups cover Docs data and site content. Review, commit and push approved runtime and configuration changes separately so both code and content are on `main` before deployment.
- [ ] **Public.** Check the published snapshot with `bin/site-preview` and `bin/site-validate`. The author runs **Deploy Public** immediately and checks the live collection, a document link, images, thumbnails, Search and a Catalogue backlink. Confirm successful publication and backups, empty publish queues and retirement of the old Docs locations. [Publish and deploy](../guide/Publish_And_Deploy.md)
