---
draft: false
doc_id: d-20261213-120251-d4ad64
title: Image Links to Documents
added_date: "2026-12-13 12:02:51"
last_updated: "2026-12-13"
summary: Let an Image Catalogue image or a Catalogue Work open a chosen document. Three modal mockups show how to choose the destination while keeping the picture and its associations intact.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Image Links to Documents

**Proposed delivery · 13 December 2026.** Choose where a particular use of an image takes the reader. The same picture could open a Gallery on one page, an essay on another and a Concept on a third.

**Next step** · Review the three mockups and the proposed behaviour for multiple images. Implementation and editorial changes are separate decisions.

## A way in

The [opening page](/docs/?doc=d-20260426-164043-e14f49) never mentions *doll* in the prose. Its uncaptioned image, [*a doll story - doll 12*](/docs/?collection=catalogue&doc=00652), currently opens the Work in Media View. Imagine touching it and finding yourself in [*doll components*](/docs/?collection=context&doc=d-20261212-182453-acad09), with 25 components and routes into 47 Concepts. Now touch the picture of the mannequin and arrive at [*frame*](/docs/?collection=concepts&doc=d-20260727-225608-f9d97a).

Each picture has one destination. The complexity comes from what the reader finds when they arrive.

These examples use real images and documents. The proposed choices below are illustrations. *Doll components* is currently a draft in Working. Choosing it for the public home page would depend on making the essay available to public readers.

## Suggested modals

### 1. Edit Catalogue reference

Keep the existing **Opens** list for a Work. When **Display** is **Image**, add **Document** between **Catalogue entry** and the Work’s Galleries. Keep **This Work in Media View** as the default. Here the image, its 33% width, text wrap and suppressed title caption all stay as they are on the opening page.

![Edit Catalogue reference for a doll story - doll 12. Document is selected alongside the existing Work, entry and Gallery choices. The destination is Context / doll components.](assets/Image_Links_Catalogue_Work.png)

Only **Image** gains this choice. Switching to **Inline link**, **Related Links only** or **Hidden** restores that mode’s existing choices. Selecting a Gallery directly continues to offer its existing link options.

### 2. Edit image

In **Add image** and **Edit image**, replace the **Image detail** checkbox with an **Opens** dropdown in the same position. Offer **None** (the current static image default), **Image detail** and **Document**. Existing images with `detail=true` reopen with **Image detail** selected.

![Edit image for doll-components-02.webp. The caption remains mannequin, while Opens is set to Document and the destination is Concepts / frame.](assets/Image_Links_Docs_Image.png)

The caption still reads *mannequin*. The adjacent *frame* tile and the picture now offer two ways to follow the same connection. The image keeps its own alt text. **Choose image** replaces the picture while retaining the destination.

### 3. Choose document

Both editors use the same **Destination** row, visible only for **Document**. With no selection it offers **Choose document…**. Once chosen, show the collection and title with **Change…**. For an ordinary document show its title alone. Allow long titles to wrap.

![Choose document filtered to Context. Searching for doll returns doll and doll components, with doll components selected. The actions are Cancel and Choose.](assets/Image_Links_Choose_Document.png)

Reuse the [Insert doc link picker](../reference/Source_Editing.md#get-docsdocument-link-targets) with its collection filter, title or ID search, result rows and keyboard navigation. Omit its **Display** field. The image already determines how the link appears.

1. **Choose document…** or **Change…** temporarily replaces the image modal with the chooser. Keep the image settings, captured source range and previous destination in the browser. Only one modal is active at a time.
2. **Choose** returns the selected document to the image modal. **Cancel** or Escape returns with the previous selection intact. Restore focus to the destination control.
3. **Add** or **Apply** requires a choice when **Document** is selected. It writes one image token to the source buffer. Switching **Opens** to another choice drops the document fields from the resulting token. Cancelling the image modal leaves Source unchanged.
4. **Save** follows the existing document generation and queue workflow. Reopening the token restores the destination. Load the picker results only when choosing or changing a document.

**Multiple images · proposed decision.** Follow the Image Catalogue’s existing shared settings. In **Add 3 images**, label the field **Opens for all images**. One selection applies to all three, with each token independently editable afterwards. For a visual index with different destinations, set each link individually. This avoids a sequence of pickers during a batch insert.

## What a click means

Use one ordinary document link around the picture. Leave its caption and summary outside the link. Keep the image’s alt text and give the link an accessible name that identifies its destination. Use the normal link cursor, keyboard focus, navigation, Back and open-in-new-tab behaviour. No added badge, visible title or second click target is needed.

| Authored occurrence | Relationships from the containing document | Reader action |
|---|---|---|
| Opening image today | Home → Work `00652` | Open the Work in Media View |
| Opening image with the proposed destination | Home → Work `00652` and Home → *doll components* | Open the essay directly |
| Mannequin image and existing *frame* tile | *doll components* → *frame* once | Either opens the Concept |

The opening page makes two independent choices. Showing a Work and linking to an essay on the same page creates **no inferred connection between the Work and the essay**. To make *doll components* discoverable from the Work’s Media View too, the essay can separately reference Work `00652`, visibly or through a [hidden Work reference](../reference/Catalogue_Media_View.md#what-links-appear).

Record the document destination as an explicit link, with the usual incoming backlink, whether or not either page contains `[[links|]]`. Where the section exists, apply the [normal Related Links rules](../reference/Related_Links.md#authoring-decision). Keep the pictured Work’s existing association and Media View backlink rules. A Docs image contributes its saved image use. Only the chosen document contributes a document link in that case.

## Proposed source

Extend both [existing image forms](../reference/Document_And_Catalogue_References.md#catalogue-image) with the same optional destination. Store the exact `open_doc` and, for a collection member, `open_collection`. Keep titles and reader URLs out of the identity. Resolve the display name from the document information already available to the builder and editor.

```text
[[catalogue:image:work:00652|use_work_title_caption=false&placement=wrap-left&fill_width=true&left_size=third&open_collection=context&open_doc=d-20261212-182453-acad09]]

[[image:docs/collections/context/img/d-20261212-182453-acad09/doll-components-02.webp|alt=doll%20components%2002&caption=mannequin&placement=wrap-left&fill_width=true&left_size=third&open_collection=concepts&open_doc=d-20260727-225608-f9d97a]]
```

One occurrence can open only one thing. A document destination excludes `detail=true`, `open_entry=true` and a paired Gallery destination. Keep the existing syntax for all current choices. No bulk rewrite, new Catalogue field or change to the master image is proposed.

## Delivery plan

- [ ] **Readiness.** Trace one example of each kind through Source, Save, generation, reader and static export. Confirm how Edit and the accessible link name obtain the current title without loading every document. Check title changes, drafts, unavailable destinations and how the picker handles choosing the pictured Work’s own entry. Reuse ordinary document-link policy. Settle multiple-image behaviour before coding.
- [ ] **Source and selection.** Share destination parsing and writing across the two image forms in the editor and builder. Separate choosing a document from inserting a prose link in the [existing picker](../../docs-viewer/runtime/js/management/source-editor/document-link-contribution.js). The browser owns selection, modal transitions, cancellation and the single buffered edit. Reuse the current target service.
- [ ] **Generation and relationships.** Python parses the saved destination, carries it into the rendered figure or Work presentation and records it in the [Links builder](../../docs-viewer/build/docs_builder/links_builder.py). Reuse `working/generated/documents/links-by-id/<doc_id>.json` and ordinary neighbour updates. A destination-only edit leaves [image usage](../reference/Media_And_Asset_Handling.md#using-a-catalogue-image) and Work media unchanged.
- [ ] **Reader and export.** Use the normal internal document route in Working and Public. Keep responsive renditions, thumbnail sizing and theme-aware SVG selection. Check static HTML link rewriting, [Broken Links](../reference/Broken_Links.md#inputs-and-destination-checks) and inactive token examples. Reuse existing checks and publication ownership.
- [ ] **Verification.** Exercise the cases below with isolated data. Run focused diagnostics, project changed public runtime files with `bin/site-code-update`, inspect the tracked delta and run `bin/site-code-update --check` and `bin/site-validate`. Record any required generation and manual checks.
- [ ] **Code review.** Review the two flows together, including the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review). Check for duplicate picker loads, destination reads, validation, nested controls and accidental edges. Record findings and rerun affected checks.
- [ ] **Reference and closeout.** Update [Source Editing](../reference/Source_Editing.md), [Image Detail](../reference/Document_Image_Detail.md), [Document and Catalogue References](../reference/Document_And_Catalogue_References.md) and [relationship maintenance](../reference/Builder.md#document-relationship-maintenance) where behaviour changes. Record acceptance and remaining limits.

## Completion gates

- [ ] Both editors can add, change, remove, cancel and reopen document destinations without losing presentation settings. The picker returns to the right image. The agreed batch behaviour works.
- [ ] Both examples open the intended document in one action by pointer, touch or keyboard. Back returns to the passage. Long titles and controls remain usable at desktop and iPad widths.
- [ ] The home page keeps its Work relationship. Changing or removing the essay link updates its backlink. Removing just one of the two *frame* links leaves the other relationship intact. Repeat without a Related Links section.
- [ ] Existing static images, Image detail, Work Media View, Catalogue entry, Gallery pairs and non-image references retain their behaviour. No destination change alters a master or another occurrence of the image.
- [ ] Review, projection, validation and relevant reader and export checks are recorded. Editorial use of the examples, publication and the [Document Graph](Document_Graph.md) remain separate work.
