---
draft: false
doc_id: d-20261230-150052-11e9eb
title: Themes Index
added_date: "2026-12-30 15:00:52"
last_updated: "2026-12-30"
summary: Six essays with six pictures each, a wider selection of Works and a way to explore what any two Themes have in common.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Themes Index

**Proposed.** Keep the [Themes index](/docs/?doc=d-20261215-200610-d8dcea) as a companion to the searchable Catalogue. [Six ways in](/docs/?collection=context&doc=d-20261230-123754-ba0f86) describes how a question about travelling between 64 Concepts led to six possible essays. What happens when two of those essays lead to the same picture?

**Agreed direction.** Six Themes, six Work images in each essay and an index rebuilt from those images. Explore the wider selection by one Theme or by a pair. The six words are *vessel*, *element*, *fragment*, *code*, *dream* and *conditions*.

**Current position.** The landing page is a draft. Its six existing documents still use the earlier titles. The [current report](../reference/Collections_And_Books.md#context-and-themes) already opens essays and Works. The local study in **Concept drawings → Prototypes → themes-index.html** uses the actual thumbnails and provisional assignments from **Selected works.xlsx**. Its covers, six illustrations per essay and individual Work readings are examples. Implementation and editorial changes await agreement.

## A way through the pictures

1. **In the essays** opens with six columns in A–Z order. The circular image and title open the essay. The six small pictures below follow its reading order. Focusing or hovering over a picture picks out its other occurrences. The same Work can make quite different points in two essays. There are 36 places to fill, possibly fewer than 36 different Works.
2. **All 47** beneath *element* opens a full-width contact sheet of its 47 Works. **All 193 works** opens the entire selection, once per Work, in the saved series order. Here the six headings act as filters. Keep the two views visibly distinct.
3. With *element* selected, the other five counts give the number of Works shared with it. Choose *dream* and three pictures remain. They are *home is where the light is (still)*, *particles 1* and *rose signals*. The lamp, the cat and the rose have become neighbours. Neither essay has to explain why.
4. Release *element* to see all of *dream*. Release both or choose **Show all** to return to the whole selection. As in the study, choosing a third heading starts again with that Theme. Give the pair and its result count in words. Leave a clear way back even for an empty result.
5. **Open a picture** in either view using the existing [Media View](../reference/Catalogue_Media_View.md). Its catalogue number leads to the full Work entry. Back restores the view, choices, scroll position and invoking thumbnail. The prototype's selected Work page stands in for this interaction. No additional panel or set of Work summaries is needed.

The provisional selection has 193 Works and 320 assignments. There are 69 Works with a single Theme, 121 with two Themes and 3 with three Themes. All 15 pairs have something in common. Derive the counts from the reviewed selection. A Work shared by three Themes belongs to three different pairs and appears only once in any result.

## What changes when the writing changes?

The existing [manifest](../reference/Generated_Data_Contracts.md) records distinct Work references in first appearance order in `catalogue_targets.work_ids`. It includes text links, Related Links-only references and image destinations. Those references still matter for backlinks. They cannot tell us which pictures the reader saw.

During normal essay generation, take the **pictured Work ID** from each [Catalogue Work image](../reference/Document_And_Catalogue_References.md#catalogue-image) in body order. If the picture opens another Work, count the picture alone. Ignore the circular cover, Doc images, inline links and Related Links-only entries. A Gallery link contributes no pictures. Carry that ordered list separately through Save, the retained Manage index and the public manifest. Reordering two pictures and saving should immediately swap their positions in the column.

Propose six distinct pictured Works per finished essay, each included in that Theme's wider selection. During drafting, show the actual pictures and flag a shortfall, surplus, repeat or missing assignment in Manage. Keep Save available. Never silently cut the list at six, fill a gap or change a tick. Review the six columns before marking the collection ready. The essays themselves remain the sole choice of highlights.

## A retrospective selection

**Editorial decision.** The six essays can bring the enquiry begun in *nerve* to a close. Leave that connection for readers to discover. The pictures, their sequence and the links between them can carry much of the argument. There is no need to find more writing to fill six essays.

Take the [Selected Works stars](../reference/Source_Organisation.md#selected-documents) as the starting point for one interpretation of the portfolio. Once the reviewed selection is in place, later changes to the stars leave it intact. New work can have its own Context. The essays, pictures, links and wider selection all remain open to deliberate revision.

| Owner | Responsibility |
| --- | --- |
| Author | Review the six tick columns on **Works**, including the 23 rows marked **Revisit**. Agree the six essay identities and which earlier drafts to retain. |
| Docs Viewer source | Seed one small file, proposed `working/source/collections/themes/selection.json`, from the agreed sheet. Record each five-digit Work ID once in series order with its Theme document IDs. Use stable identities through title changes. An occasional deliberate edit and Themes rebuild is sufficient. |
| Docs generation | Project the ordered membership into the Themes manifest for Manage and the eligible public subset. Keep draft routes and private notes out of public output. Preserve the selection on targeted essay builds. The manifest is replaceable output. |
| Browser | Derive the grid, counts, intersections and return state from those IDs. Reuse existing lazy Catalogue thumbnails. The 193 files total about 272 kB before request overhead. Mount the wider grid on demand, without reading 193 Work records or six essay bodies. |

At import check IDs against the chosen essays and Catalogue, resolve duplicate or unticked rows with the author and preserve leading zeroes. Keep the workbook as working material. No ongoing spreadsheet sync, Studio classification field or assignment editor is proposed. A future replacement picture outside the selection calls for a deliberate amendment. Adding an assignment alone creates no essay backlink, Concept link or change to the Catalogue stars.

## Choose Concept links by hand

In *particles 1* (01491) the cat may be sending or receiving signals. Its proposed Themes are *element* and *dream*. The suggested Concepts are *signal* and *unseen*. The two decisions answer different questions.

The workbook has 334 **Suggested Concepts** pairings. At the time of the study, five of the 193 Works already had direct Concept tiles in Media View, covering 12 pairings. Use the reviewed sheet as a prompt. Check **Linked Concepts** and add the chosen links by hand with the existing [Insert Concept link](../reference/Source_Editing.md#concept-links) control. The one-off import covers Theme membership only. Keep the image token and editor unchanged.

In [doll components](/docs/?collection=context&doc=d-20261212-182453-acad09), *bird wing* is a Doc image. The small **Tile + text** links to *chance*, *bird* and *absence* have **Association → None**. They invite a reader to follow a thought without recording an association. A titled Work image can already start a passage, with [Automatic](../reference/Related_Links.md#concept-associations) assigning a Concept to **every** visible Work and Gallery in that passage.

## Delivery and acceptance

**Next editorial step.** Review the workbook and choose six pictures per essay. Decide whether each of the six must be a different Work within that essay and which earlier drafts to reuse.

- [ ] Check the [report](../../docs-viewer/runtime/js/shared/docs-collection-report.js), [collection presentation](../../docs-viewer/runtime/js/shared/docs-collection-browsing.js), Save and publication paths against these two lists. Resolve essay identities before changing titles or sources.
- [ ] Seed the reviewed selection once. Generate the membership and pictured IDs separately. Check a targeted save, a reorder and a full Themes rebuild against the same source. Preserve other backlinks, Manage actions and draft visibility.
- [ ] Deliver the two views in Manage and Public. Check one Work shared by two essays, all Works once, a pair, a cleared filter and return from Media View on wide and narrow screens with keyboard and touch.
- [ ] Review the six finished essays against their columns. Confirm a star change leaves this edition intact. Check the [public projection and validation](../development/Verification.md), complete the [implementation review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review) and update Reference. Publication remains a separate decision.
