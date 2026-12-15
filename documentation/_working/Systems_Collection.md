---
draft: false
doc_id: d-20261214-235748-b4b445
title: Systems Collection
added_date: "2026-12-14 23:57:48"
last_updated: "2026-12-14"
summary: Proposed Docs Viewer collection for writing about the site as a conceptual artwork, beginning with two published essays and the graph drafts and illustrations.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Systems Collection

**Proposed · 14 December 2026.** Systems is the working name. No collection has been created and no material has moved. Resume with the read-only review below, confirm the name before creating public addresses and agree the implementation scope.

## Purpose

Give the ideas behind the site a place in Docs Viewer. Why does the source of the randomness matter when shuffling the Catalogue? What follows from pairing the Concepts with hexagrams by chance? How might following links through the site produce a drawing? These choices are part of the site as a conceptual artwork.

Use one collection for published essays and ideas still taking shape. The author can develop a document alongside its diagrams in Manage and choose when it is ready for readers. Docs Viewer owns that writing. As ideas become development work, the repository holds the delivery plans and current technical reference. Neither needs a parallel copy of the essay or a maintained link to it.

## Starting material

| Material on 14 December | Intended outcome |
|---|---|
| *catalogue randomness* · `d-20261113-101744-c4dd8f` | Move from Context, keep published. Preserve both quantum bit images, the thumbnail, the link to *chance* and the Media View backlink from *qrnt* (Work `00383`). |
| *concept hexagrams* · `d-20261130-215408-c3ede8` | Move from Context, keep published. Preserve the Palace SVG, thumbnail and link to *catalogue randomness*. Retarget **About concept hexagrams** beside the Concepts grid sort control. |
| `Document_Graph.md` and `Document_Graph_Model.md` in `documentation/_working/` | Proposed first Systems drafts. Retain the ideas and examples, adapt repository links and review which material belongs in development notes. |
| Nine `assets/Document_Graph_*.svg` illustrations alongside the model | Import under Systems in Image Catalogue and insert as Doc images in the model. All nine passed in-memory SVG preparation. Import and display still need checking. |

## Decisions before implementation

- **Identity and placement.** Propose display title **Systems** and collection ID `systems`. Choose an icon and position for its ordinary Index host. Moving the essays preserves their IDs but changes the `collection=context` part of their URLs. Existing external bookmarks would stop resolving. Confirm that consequence before moving them.
- **Publication.** Use a normal public collection with document media enabled. Keep the graph documents in **Draft** until the graph is available and the author has decided how to describe it. The current Unpublishable list applies to ordinary pages. Excluding the host would withhold both published essays too. Check what public Related Links reveal about drafts.
- **Discovery.** Propose retaining the essays' Portfolio Search and Recent eligibility. Decide whether Systems needs its own Search scope. Identify any consequences for Context-specific reports, including Projects, before extending their remit.
- **Editorial scope.** Confirm the draft selection and treatment of the repository originals. Leave other graph proposals in place unless selected. An introduction on the site as artwork, the graph application and a new per-document exclusion control are separate possibilities.

## Delivery sequence

1. [ ] **Review on resumption.** Check [collection ownership](../reference/Source_Organisation.md#collection-deliveries), the [workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json), both source documents, incoming references, Selected entries, media uses and pending publication work. Recheck the starting material against current files. Confirm how to establish the first Systems manifest while retaining prior Context membership for withdrawals. Resolve conflicting work before switching ownership.
2. [ ] **Register and expose Systems.** Create the configured host, Index placement, standard collection report and source, generated and media locations. The browser owns browsing, selection, authoring, Draft/Ready and image choices. Reuse the existing collection and [Image Catalogue](../reference/Media_And_Asset_Handling.md#image-catalogue-import) controls. Check explicit support for `[[title]]`, thumbnails, link pickers, navigation, discovery and [Media View backlinks](../reference/Catalogue_Media_View.md#what-links-appear). Python owns persistence, media preparation, manifest and relationship generation and publication selections.
3. [ ] **Move the two essays.** Preserve document IDs, dates, prose and Ready state. Update exact routes and document-owned media paths, including thumbnails and image records. Reassign `catalogue-quantum-bits`, `catalogue-quantum-bits-thumb` and `eight-palaces-themed` in `images.json`. Carry their uses from Context to Systems in `document-uses.json`. Keep shared originals and prepared files in place.
4. [ ] **Bring in the agreed drafts.** File the diagrams under Systems, preserve their order and alt text, and check the examples and links in the rendered drafts. Confirm the new originals before retiring any repository copies.
5. [ ] **Prepare and review.** Regenerate browser settings and reconcile Working, Search and Recent for the collection change. Check both manifests, affected neighbours and the exact queued additions and former Context removals. Follow [Verification](../development/Verification.md#docs-viewer-site-code-projection) for static checks, public projection, tracked delta and site validation. Complete the [redundancy and defensive behavior review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review) and record findings and retained safeguards.
6. [ ] **Coordinate release.** Restart affected local services before acceptance. Coordinate [Publish and deployment](../guide/Publish_And_Deploy.md) with the runtime changes and Git backups. Carry the former Context by-ID removals on the [same document selections](../../docs-viewer/services/docs_publication_queue.py) as the new Systems outputs. Keep the old media available to the live reader until the new routes work. Limit any approved cleanup to the two moved documents. Context stays active.

## Completion gates

- [ ] In Manage, find and edit both essays and the graph drafts. The Systems filter shows the intended images and **Used in** reaches the correct documents. All nine sketches render.
- [ ] After authorised Publish, use `bin/site-preview` to reach both essays through Systems and Search. Check the Concepts info button, essay-to-essay link, *qrnt* backlink, both thumbnails and the Palace diagram in light and dark modes. Confirm the drafts and their illustrations remain unpublished.
- [ ] After separately authorised deployment, verify the new live routes and media, the remaining Context collection and the agreed withdrawals. Record outstanding manual checks and update the relevant Reference pages at closeout.
