---
draft: false
doc_id: d-20261213-120251-d4ad64
title: Image Links to Documents
added_date: "2026-12-13 12:02:51"
last_updated: "2026-12-13"
summary: Deliver Insert image or link first with the existing tokens and reader. Add new image destinations, presentation and shared image fields in a second stage.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Image Links to Documents

**Active delivery · 13 December 2026.** One **Insert image or link** button replaces **Add image**, **Add Catalogue reference** and **Insert doc link** on the Source toolbar. The same editor handles pictures, inline links, references shown only in Related Links and hidden Catalogue associations.

**Current state.** [Stage 1](#stage-1-with-the-existing-reader) is implemented locally and ready for desktop author acceptance. The [Source editor guide](../reference/Source_Editing.md#insert-image-or-link) describes the controls available now. The reader, generated formats and saved documents are unchanged.

**Next step.** Complete [first acceptance](#first-acceptance) in ordinary use, including a real Save and review of the rendered result. The [reader changes](#reader-changes-for-stage-2), new image fields and [one-time migration](#one-time-migration) remain in Stage 2.

## Delivery boundary

The three previous dialogs served as proofs of concept. The new editor shares one draft across four sections. It reuses the search, list, keyboard and Source writing behaviour that fits this workflow.

| Area | Stage 1 · New modal with current capabilities | Stage 2 · Additional image capabilities |
|---|---|---|
| Doc image | Static or **Image detail**, with authored alt text, caption and summary. Default new images to Image detail. | Also open a Work, Gallery, Catalogue document or other document. |
| Work image | Open the pictured Work in Media View or its Catalogue document. Keep the Work title caption option and summary. | Also open another document and allow a custom caption. |
| Presentation | Full, Left and Right. For both sides retain Below image, Wrap around image and In a column. Left has 50%, 33% and Thumbnail. Right uses the existing half width. | Add the separate semibold Title, put small italic captions under the picture and offer 33% and Thumbnail on the right. |
| Other references | Reproduce inline links, Related Links only and hidden associations, including Work and Gallery pairs. Preserve ordinary Markdown. | Keep these source forms and reader behaviours. |
| Source and output | Use the current parsers and writers. Save and reopen through the existing generation and reader paths. | Introduce `opens` and `image_size`, extend generation and rendering, then convert existing image tokens once within the agreed scope. |

Stage 1 includes the agreed authoring changes that the current reader can already handle. Use visible option groups and the read-only Doc image picker. Keep import and management in the Image Catalogue. Exclude Gallery as a new Work image destination. When editing an existing pairing, show and preserve its saved choice, IDs and label until the author explicitly changes it. A layout edit alone must leave that link intact.

Keep later options out of the modal until they can be saved, reopened and displayed. Use one destination choice in the draft from day one. For example, Stage 1 writes `detail=true` for **Image detail** and omits it for **No link**. Stage 2 changes how the same answers are written. Each stage has a single active grammar.

## One button, four questions

The following sections describe the finished editor. The [delivery boundary](#delivery-boundary) defines the subset available at first acceptance.

In [*doll components*](/docs/?collection=context&doc=d-20261212-182453-acad09), the author wants to show a detail of *forest* and let the reader open the whole Work. The crop is a picture in its own right. Its caption describes what the reader sees. The title introduces the commentary alongside it.

| Section in **Insert image or link** | The *forest* example |
|---|---|
| **1. What do you want to create?** | Image |
| **2. What does it describe?** | Doc image · `doll-components-08.webp` from the Image Catalogue |
| **3. What does it link to?** | Work in Media View · [00392 · forest 1](/docs/?collection=catalogue&doc=00392) |
| **4. What does it look like?** | Title **forest**, caption *detail from forest*, Left, 33%, Fill available width, In a column |

In Stage 1, reopen the existing *forest* crop with its caption, left third and column layout intact. Its separate text link still opens Gallery `059`. The example above becomes possible in Stage 2. Updating the essay itself belongs to the [editorial review](#separate-editorial-review).

Show the questions together in one modal. Let the author revise any answer in place. Show only relevant choices, state a fixed destination once and omit sections that have no purpose. Summarise the result using the selected names and IDs, for example **doll-components-08.webp → Work 00392 · forest 1 in Media View**. The commentary and Concept tiles remain ordinary Markdown after the image.

**The Source editor and its pickers are desktop only.** Give the modal enough width to show related choices side by side with full labels and comfortable spacing. The iPad and mobile layout checks apply to the published reader.

**Use visible option groups for fixed choices.** Show the available reference types, subjects, destinations, **Layout**, **Image width** and **Body text** as labelled radio groups. Keep **Fill available width** and **Use Work title as caption** as independent checkboxes.

Reserve dropdowns for search results. Keep collection filters visible in the pickers. For example, choose **Work in Media View** from the destination group, then search for the Work if the subject hasn’t already identified it.

Keep **Insert Concept link** for its symbol grid and tile options. Keep **Insert related links** for placing the generated section with `[[links|]]`. **Related Links only** in the new editor adds an individual reference. File attachments, icons, document thumbnails and Catalogue Entry retain their existing owners.

### 1. What do you want to create?

| Choice | Available subjects | Result |
|---|---|---|
| **Image** | Doc image, Work | A picture with its own layout and an optional link. |
| **Inline link** | Work, Gallery, Document | A link in the prose with editable link text. |
| **Related Links only** | Work, Document | An entry in the [Related Links section](../reference/Related_Links.md#authoring-decision) where present. The relationship also exists without the section. |
| **Hidden** | Work, Gallery | A Catalogue association with no inline control. Preserve the usual backlink and Gallery row rules. |

### 2. What does it describe?

| Subject | Where to choose it |
|---|---|
| **Doc image** | Search the **Image Catalogue** for an existing image. Show the thumbnail and image name. |
| **Work** | Search Works in the **Catalogue collection** by title or ID. A Work image uses the selected Work’s own picture and alt text. |
| **Gallery** | Search Galleries using the same [Catalogue lookup](../reference/Document_And_Catalogue_References.md#catalogue-target-lookup) for an inline link or hidden association. To open a Gallery from a picture, choose a Doc image of the Gallery in section 2 and the Gallery in section 3. |
| **Document** | Use the [document picker](../reference/Source_Editing.md#get-docsdocument-link-targets) with collection filters, title or ID search and keyboard navigation. Show the collection and title, or just the title for an ordinary document. |

The Doc image picker keeps the collection filter icons, **All images**, **Unused**, search within the filtered list, thumbnails and [multiple selection](#multiple-images). Filtering changes which pictures the author sees. Only the Image Catalogue can change an image’s collection assignment.

Remove **Import and insert** and the individual image’s right-click menu, including Shift+F10, from the picker. Keep import, detailed inspection, **Copy path**, **Show in Finder** and all other management actions in the [Image Catalogue](../reference/Media_And_Asset_Handling.md#image-catalogue-import). Studio continues to manage Works and Galleries.

### 3. What does it link to?

| Create | Subject | Destination or association |
|---|---|---|
| Image | Doc image | **Image detail** by default. Also offer a Work’s Catalogue document, a Work or Gallery in Media View, a document or **No link**. |
| Image | Work | **This Work in Media View** by default, this Work’s Catalogue document or a document. Omit Gallery from Work image destinations. |
| Inline link | Work | This Work in Media View, its Catalogue document or one of its Galleries in Media View. |
| Inline link | Gallery | The selected Gallery in Media View. |
| Inline link | Document | The selected document. |
| Related Links only | Work | This Work’s Catalogue document. |
| Related Links only | Document | The selected document. |
| Hidden | Work | Use **Associate with**. Choose the Work alone or the Work and one of its Galleries. |
| Hidden | Gallery | Associate the selected Gallery. Omit the destination question. |

For each new Doc image, including every image in a batch, start with **Image detail**. **No link** is an explicit opt-out. Apply defaults only when inserting a new image. When editing or reading, honour the saved choice, including **No link**.

Use the subject already chosen wherever possible. Switching between a Work’s Catalogue document and its Media View keeps the selected Work. Offer its Gallery memberships only for **Inline link** and **Hidden**. For a Doc image, open a target picker only when a separate selection is needed.

Keep **Change…** for the subject separate from **Change…** for the destination. For *forest*, [Image detail](../reference/Document_Image_Detail.md) enlarges the crop. **Work in Media View** reveals the whole artwork. Changing the destination keeps the displayed crop, alt text and layout.

### 4. What does it look like?

For **Inline link**, offer **Link text**. Use selected prose or the destination title as the starting point and preserve authored wording. For **Related Links only**, a Work can have its own row label. A document uses its current title. **Hidden** needs no presentation section. Preserve stored Catalogue labels used for associations and Gallery rows.

For **Image**, keep **Title** and **Caption** together, followed by **Layout**, **Image width**, **Body text** and **Fill available width**. Put Doc image alt text and the optional summary in the expandable area. A Work supplies its own alt text. These choices belong to this occurrence.

| Element | Purpose and treatment |
|---|---|
| **Title** | Optional plain text naming the subject of this passage. Render at body size in semibold before any summary or commentary. Let long titles wrap. Use ordinary text markup so the title creates no heading, outline entry or break in the column. |
| **Caption** | Omit it or write a custom identification or attribution for either kind of image. Always small, italic, regular weight and left-aligned directly beneath the picture, within its displayed width. |
| **Summary** | Optional accompanying text. Keep its existing formatting and allow it with any body text choice. |
| **Body text** | Ordinary Markdown following the token. The author can write several paragraphs and include credits, links or Concept tiles. |

Suggest the display name as a Doc image caption. For a Work, offer **Use Work title as caption**. With it off, the caption can be empty or custom. Reopen with the saved choice. The optional semibold **Title** remains independent.

Keep alt text independent of all three visible fields. A real Markdown heading still ends a column and clears a wrap. No column tokens are required.

#### Layout and width

| Layout | Image width | Body text |
|---|---|---|
| **Full** | Uses the available measure. Hide the side width control. | Below the figure |
| **Left** or **Right** | **50%** (default), **33%** or **Thumbnail** | **Below image**, **Wrap around image** or **In a column** |

Moving the picture from left to right or back preserves the selected width, fill setting, body text mode, presentation and destination. At **Right / 33% / In a column**, the commentary occupies the left two thirds and the picture and caption occupy the right third, allowing for the gutter. Keep **Thumbnail** at its existing size with **Fill available width** hidden and off. Apply the same rules to both sides in grouped rows, narrow passages and paired Concepts.

Keep the existing [body text choices](../reference/Document_And_Catalogue_References.md#body-text-beside-an-image).

- **In a column** keeps the picture and caption together on the selected side. Title, summary and consecutive body paragraphs occupy the other column. Either side can be taller.
- **Wrap around image** floats the picture and caption as one unit. The title and summary precede the prose, which can continue underneath the caption. In a grouped row, keep each caption with its own image and each title before its own summary.
- **Below image** keeps the title and summary beside the picture where space allows. Body paragraphs start below the whole figure.
- **Full** and narrow stacked layouts read in the order picture, caption, title, summary, body. Omit empty fields and their spacing.

## Inserting and editing

1. **Insert image or link** captures the Source selection. With the caret inside a supported token or its exact range selected, **Edit image or link** restores the saved choices directly. Keep ordinary inline Markdown editable as Markdown. Leave Concept tile editing with the Concept editor.
2. A picker temporarily replaces the editor. Only one modal is active. **Choose** returns a selection to the requesting field. **Cancel** or Escape in a picker returns to the previous draft with focus on the invoking control. The picker never inserts anything.
3. Keep compatible choices when changing an answer. A Work can switch between an image and an inline link without losing its identity. When swapping a Work image for a Doc image of a detail, keep the authored title, custom caption, summary and layout. The selected Work can become the detail’s explicit destination.
4. **Insert** or **Apply** makes one edit to the captured range once all necessary selections are present. Write only the active choices. Keep selected prose when adding a Related Links-only document reference after it. Cancelling the editor leaves Source and both catalogues untouched.
5. **Save** persists the document, updates its saved uses and relationships, awaits generation and queues the finished results through the existing workflow.

### Multiple images

When adding Doc images, Shift-click selects a range and ⌘-click toggles individual images. Set shared options once. Each image keeps its own alt text and can use its own display name as its caption. Insert one independently editable token per image in one operation. Editing a single occurrence replaces one picture.

## What a tap should reveal

**The reader should recognise the picture immediately and gain something by tapping it.** On an iPad, once one picture responds to a tap, readers expect the next one to respond too. Make the picture itself the single control. Keep the space above it free of opening icons. Leave the title, caption and summary outside the control. Preserve keyboard focus, an accessible name for the action and Back to the passage. Document links retain normal open-in-new-tab behaviour.

### Authoring guidance

- **Image detail.** Look at the page on an iPad in portrait and landscape. Tap the picture. Can you now read the lettering, follow the lines or examine a detail that was hard to see? A much larger view earns the tap. If it looks the same size or only slightly larger, reconsider the picture, its size in the passage, the available original or the destination.
- **Work.** Open the pictured Work in Media View or its Catalogue document. A Doc image of a detail can reveal the whole Work, as with *forest*.
- **Document.** The destination should open with that same picture, visible immediately. Use a text link or Concept tile for a more indirect connection.
- **Gallery.** Use a screenshot of the Gallery as a Doc image so that the reader recognises the arrangement on arrival. A named Gallery link in the prose is another way in.

The author judges the visual connection and the value of the enlargement. The editor and reader need no pixel threshold, destination inspection or automatic change of behaviour based on screen size.

### Examples to review

| Picture | Suggested action | Reason |
|---|---|---|
| First image in [*3 symbols*](/docs/?collection=context&doc=d-20260801-212422-df11f3) | Open Work `00638` in Media View | The next picture already opens its own Work. Give Gallery `005` a separate route if wanted. |
| *3 primary symbols* in the same essay | Compare the full-width illustration with Image detail | Its largest prepared picture is 800 × 273 pixels. The reader may already see most of what it offers. |
| [*a doll story - doll 12*](/docs/?collection=catalogue&doc=00652) on the [opening page](/docs/?doc=d-20260426-164043-e14f49) | Keep opening Work `00652` | To lead to *doll components* instead, use the component grid and put that picture at the start of the essay. |
| *mannequin* in *doll components* | Review the enlargement and keep the [*frame*](/docs/?collection=concepts&doc=d-20260727-225608-f9d97a) tile | The Concept opens with prose. The tile expresses the association. |
| *forest* in *doll components* | Open Work `00392` | The reader can locate the detail in the whole picture. |

## Source and relationships

### How the editor chooses a source form

Keep one draft with four answers per occurrence. The browser holds the kind of reference, the subject and its identity, the destination or association, and the presentation. On **Insert** or **Apply**, one function chooses the [source form](../reference/Document_And_Catalogue_References.md#supported-source-forms) from those answers. Opening a supported token restores the same draft. Ordinary prose links remain editable as Markdown.

| Selection | Source written by the editor |
|---|---|
| Doc image, including a detail that opens a Work | `[[image:…]]` with the document’s logical media path |
| Work image, including one that opens an essay | `[[catalogue:image:work:…]]` with the pictured Work ID |
| Inline link to a document or a Work’s Catalogue entry | Ordinary Markdown link |
| Inline Media View link or hidden Work or Gallery association | `[[catalogue:media:…]]` with the selected identities and existing visibility rules |
| Related Links only · Work | `[[catalogue:media:work:…]]` with `:related=entry` and the authored row label |
| Related Links only · Document | `[[doc:related:…]]` with the document identity |

The picture determines the image token. The Doc image path identifies the file for saved usage, media preparation and packaging. The Work ID supplies Catalogue renditions, metadata and the Work association. Changing where a picture opens leaves its identity intact. A universal reference token would still need all these distinctions.

### Shared image fields

The field changes and examples below apply to Stage 2. Stage 1 continues to read and write the [current image forms](../reference/Document_And_Catalogue_References.md#catalogue-image).

Use one set of image controls and one implementation of the common field parsing and writing in each language. Share text handling, field order, encoding, placement, width, fill and the rules for allowed destinations across both image families. Share figure layout and styling wherever the rendering paths meet.

- **Common fields.** Use optional `title`, `caption` and `summary`, followed by `placement`, `fill_width`, optional `image_size` and `opens`. Omit blank text. Use `image_size=third` or `image_size=thumbnail` on either side. Omit the size for half width or Full.
- **Doc image.** Keep the media path and authored `alt`. The displayed picture and the target Work can have different identities.
- **Work image.** Keep the pictured Work ID and `use_work_title_caption`. When true, the Work supplies the caption. When false, use the custom caption if present. The Work supplies its own alt text.

### One image destination

Both image tokens use a single `opens` field for question 3. Changing the answer replaces the entire value. Keep labels such as a Gallery title separate from the destination ID. Non-image link and association syntax stays unchanged.

The proposed spelling makes every image choice explicit, including defaults. These values are shown before percent encoding.

| Destination | Doc image | Work image |
|---|---|---|
| Image detail | `opens=detail` (default) | — |
| No link | `opens=none` | — |
| Work in Media View | `opens=work:00392` | `opens=work` (default) |
| Work’s Catalogue document | `opens=entry:00392` | `opens=entry` |
| Gallery in Media View | `opens=gallery:005` | — |
| Ordinary document | `opens=doc:d-20260426-164043-e14f49` | Same form |
| Document in a collection | `opens=doc:context:d-20260801-212422-df11f3` | Same form |

For a Work image, `work` and `entry` use the ID already in the token. For a Doc image they carry the chosen Work ID. When a picker offers the same Catalogue entry by two routes, write the same entry form for that target. Resolve reader URLs from the identities at render time.

For example, replacing Work `00392` with a Doc image of the *forest* detail while retaining the destination changes `opens=work` to `opens=work:00392`. The picture changes and the reader still reaches the same Work.

### Proposed source examples

Use the existing UTF-8 percent encoding for field values, so a colon within `opens` becomes `%3A`. The examples show the opening Work, a diagram that enlarges, a Work leading to the *3 symbols* essay and the *forest* crop leading to the complete Work.

```text
[[catalogue:image:work:00652|use_work_title_caption=false&placement=wrap-left&fill_width=true&image_size=third&opens=work]]

[[image:docs/collections/context/img/d-20260801-212422-df11f3/symbol-matrix.webp|alt=symbol%20matrix&placement=left&fill_width=true&opens=detail]]

[[catalogue:image:work:00638|use_work_title_caption=false&placement=left&fill_width=true&opens=doc%3Acontext%3Ad-20260801-212422-df11f3]]

[[image:docs/collections/context/img/d-20261212-182453-acad09/doll-components-08.webp|alt=doll%20components%2008&title=forest&caption=detail%20from%20forest&placement=column-left&fill_width=true&image_size=third&opens=work%3A00392]]
```

### Relationships

Record a chosen document as an explicit link with the usual incoming backlink, whether or not either page contains `[[links|]]`. Apply the [normal Related Links rules](../reference/Related_Links.md#authoring-decision). Keep the pictured Work’s association or the Doc image’s saved use. A Work image linking to an essay creates two relationships from the referring document. It creates no relationship between the Work and the essay. For Media View destinations, reuse the existing [Work and Gallery associations](../reference/Catalogue_Media_View.md#what-links-appear). A title or caption alone creates no relationship.

## Readiness review

**13 December 2026.** Stage 1 is local to Manage. The desktop editor can write all nine supported combinations with the established grammar and existing Save service. It needs no migration, public projection or reader release.

- **Browser.** The [toolbar](../../docs-viewer/runtime/js/management/source-editor/source-toolbar.js) and [caret lookup](../../docs-viewer/runtime/js/management/source-editor/source-token-lookup.js) share the active occurrence for the label and action. Related document tokens are editable here. The Concept grid also recognises related Concept tokens.
- **Selection.** The [editor](../../docs-viewer/runtime/js/management/source-editor/reference-editor.js) hands control to one [picker](../../docs-viewer/runtime/js/management/source-editor/reference-picker.js) at a time. A picker returns a selection. The [draft](../../docs-viewer/runtime/js/management/source-editor/reference-draft.js) retains the four answers and chooses one writer. Import and row actions belong to the [Image Catalogue](../../docs-viewer/runtime/js/management/docs-viewer-image-catalogue.js).
- **Source and Save.** The editor reuses the browser’s [Doc image parser](../../docs-viewer/runtime/js/management/source-editor/image-token-parser.js) and [Catalogue parser](../../docs-viewer/runtime/js/management/source-editor/source-token-parser.js) for the first stage. The existing services supply picker data, persist Source and await generation. No new picker write endpoint or publication workflow is needed.
- **Reader today.** Python [generates Doc figures](../../docs-viewer/build/docs_builder/source_tokens.py) and the [Image detail control](../../docs-viewer/runtime/js/shared/docs-viewer-image-detail.js) makes an opted-in picture tappable. The [Work renderer](../../docs-viewer/runtime/js/shared/docs-viewer-catalogue-rendering.js) builds the picture from a prepared Catalogue reference. The public reader receives these generated results. It does not parse the Source editor’s Markdown.

### Reader changes for Stage 2

Separate changes to authored syntax from changes to what the reader can display. Reuse existing document navigation, Image detail and Media View. Verify each new choice from Source through the generated result before enabling it in the editor.

| Capability | Generation and relationships | Reader and export |
|---|---|---|
| Existing destinations in the new `opens` field | Parse the new spelling and carry the same resolved target forward. | A spelling change alone needs no new reader action. Keep existing Image detail, Work and Catalogue entry behaviour. |
| Doc image opens a document or Catalogue entry | Generate a normal link around the picture and record the document relationship. Retain the displayed file’s [saved use](../reference/Media_And_Asset_Handling.md#using-a-catalogue-image). | Reuse ordinary navigation. Check figure styling, keyboard focus, Back and exported link rewriting. |
| Doc image opens a Work or Gallery | Keep the Doc image as the visible asset and supply the chosen Catalogue target and accessible label. Record the corresponding associations. | Reuse the [Media View opener](../../docs-viewer/runtime/js/shared/docs-viewer-media-detail.js). Verify that opening and returning preserves the crop and never substitutes the target Work’s picture. |
| Work image opens another document | Carry the chosen document separately from the pictured Work. Record the explicit document link alongside the Work association. | Extend Work rendering and [static output](../../docs-viewer/services/docs_catalogue_static.py) to link the picture to that document and label the action correctly. |
| Title, custom Work caption and caption position | Separate the picture and its caption from the title and summary in Doc figures. Supply equivalent presentation data for Work images. | Update Work markup and [figure styles](../../docs-viewer/static/css/docs-viewer.css). Keep the caption with the picture and the title with the commentary in wrapped, column and stacked layouts. Check existing captions too. |
| Widths on the right | Allow both sides in the parsers. Select the rendition by width for Doc images and [Work images](../../docs-viewer/services/docs_catalogue_projection.py). | Update the Work renderer, shared layout rules and static output. Verify the right column, wrap, grouped rows and thumbnail width. |

Extend the [Links builder](../../docs-viewer/build/docs_builder/links_builder.py) and Catalogue target collection for new relationships. Check Review, export and Broken Links against the supported outputs. Coordinate changed generated content with the projected public reader and styles.

### Decisions before Stage 2

The following decisions concern the new capabilities and conversion. Stage 1 can proceed independently.

1. **Changing subjects.** Confirm the treatment of source-dependent settings such as a Work-derived caption, a Gallery membership or **Image detail** when the replacement cannot use them. Preserve authored values while switching within the draft. Never silently redirect a link.
2. **Multiple Doc images.** Each new picture defaults to its own Image detail. Decide whether to offer **Opens for all images** for a shared destination, with titles left blank for later individual editing.
3. **Existing Work images opening Galleries.** Agree the replacement for each occurrence. Check whether a separate Gallery reference is needed to retain a Related Links row. Keep Gallery choices for Doc images, inline links and hidden associations.
4. **Migration scope.** Confirm the proposed `opens` spellings, field order, affected source collections and regeneration scope before changing the grammar. Explicit defaults would require visiting both image families, including images with no current destination field.

### One-time migration

In Stage 2, plan one coordinated move to the shared image fields. Obtain separate approval for the exact source changes and regeneration. Apply the agreed mapping to active image tokens only.

| Saved image today | Proposed equivalent |
|---|---|
| Doc image with `detail=true` | `opens=detail` |
| Static Doc image | `opens=none`, preserving the author’s existing choice |
| Work image opening the pictured Work | `opens=work` |
| Work image with `open_entry=true` | `opens=entry` |
| Work image paired with a Gallery | Separate editorial decision before conversion. Never silently substitute the Work or discard the Gallery association. |
| Either image with `left_size` | Rename to `image_size` with the same value, alongside the destination change. |

Preserve paths, IDs, alt text, captions, summaries and layout. Leave non-image references, ordinary Markdown and inactive examples untouched. Regenerate the agreed documents and check rendered destinations, saved image uses and relationships. Retire the previous image field spellings at the same time, with no permanent aliases or second grammar.

## Separate editorial review

The styling change will move existing side captions beneath their images even if the source stays untouched. Review representative pages before release to see which passages would lose their introductory label.

1. In *3 symbols*, review the opening Work and Gallery link and the seven static Doc images. Compare the full-width *3 primary symbols* with the half-width *symbol matrix* on iPad. Consider what each tap reveals before enabling Image detail on existing pictures.
2. Review the 25 component names in *doll components* as possible titles. Check the attribution lines individually. Leave the introductory image’s summary intact.
3. For *forest*, review moving *detail from forest* into Caption and opening the full Work. The current text link pairs Work `00392` with Gallery `059`. Decide whether to keep a separate Gallery route before removing that link.
4. Review other embedded Doc images and Work title captions in context. Record which text stays as Caption, moves to Title, belongs in the body or can be omitted. Keep distinct links and authored wording unless an editorial change is agreed.
5. Apply approved changes to the selected documents separately. Rebuild those documents and inspect layout, links and associations before publication.

## Delivery plan

- [x] **Readiness.** Identify the four questions, current owners, existing reader capabilities and changes needed for the finished design.

### Stage 1 with the existing reader

- [x] **Selection.** Return exact image, Work, Gallery and document choices to the draft. Retain search, collection filters, keyboard navigation, Work thumbnails and multiple Doc images. Leave import, inspection and management in the Image Catalogue.
- [x] **Single editor.** Replace the three actions with **Insert image or link**. Resolve the occurrence once for the toolbar label and edit action. Restore the supported answers from the current tokens. Implement option groups, defaults, the result summary, cancellation and one buffered change. Retire the old dialog flows.
- [x] **Existing output.** Write the current forms for the [Stage 1 choices](#delivery-boundary). Use the existing Save, generation and reader paths. Leave shared runtime files, generated formats and existing documents unchanged.
- [x] **Verification and review.** Exercise the first acceptance cases with isolated data. Run focused diagnostics, then complete the [code review](#review-for-each-stage) and record any remaining limits.
- [x] **Reference.** Update [Source Editing](../reference/Source_Editing.md), [Media and Asset Handling](../reference/Media_And_Asset_Handling.md), [Image Detail](../reference/Document_Image_Detail.md) and [Document and Catalogue References](../reference/Document_And_Catalogue_References.md) for the Stage 1 editor, picker boundaries and new insertion default.

#### Stage 1 checks and review

- **Evidence.** Focused lint passed for the 15 changed or new JavaScript files. In-memory checks covered 62 source examples, JavaScript token reopens, Python parsing, Doc figure output and representative document relationships with and without the Related Links section.
- **Desktop.** Isolated Chromium exercised all nine combinations, keyboard navigation, cancellation and focus, batch insertion, single edits, a changed-buffer rejection, image filters, the separate Catalogue menu and an in-memory Save and reopen. The running Manage app confirmed the toolbar, the saved *forest* crop, Work `00392` (*forest 1*), *3 symbols* in the document picker and the separate Concept grid. Live checks were read-only.
- **Redundancy and defensive behaviour.** Removed the three insertion flows and duplicate presentation controls. Picker data lasts for one editor invocation. A saved Doc image or document reference reopens from its token without loading a catalogue or scanning document metadata. Work and Gallery editing uses the selected identity and current Catalogue choices. Only a Work search loads the Catalogue thumbnail settings. The existing range and revision check protects the captured edit, and closing a Source session dismisses its modal. The existing parsers still own token syntax. No new compatibility spellings or server checks were added.
- **Remaining acceptance.** No live Save, regeneration, publication or release was run. Confirm the desktop workflow and rendered results during normal authoring. Leave the editorial examples unchanged until separately agreed.

#### First acceptance

- [ ] On desktop, use one button for all nine [reference and subject combinations](#1-what-do-you-want-to-create). Check option groups, keyboard access, zoom and resizing. Fixed destinations require no second search. **Hidden** has no layout fields. Concept tiles, the Related Links section directive and downloads remain available.
- [x] Filter by collection, **All images** and **Unused**, search within a filter and select one or several images. Verify the picker has no import or management menu, including on right-click and Shift+F10. Confirm those actions remain available in the Image Catalogue.
- [x] Cancel each picker and recover the draft and focus. Cancel the editor without changing Source. Apply a batch in one edit, then edit one occurrence independently. New Doc images default to their own **Image detail**. Explicit **No link** and existing static images reopen unchanged.
- [x] Insert ordinary Markdown links, inline Media View links, Related Links-only references and hidden associations. Verify selected prose, labels, IDs and Gallery membership. Switch between a Work image and an inline link without reselecting the Work. Reopen supported tokens at the caret and by exact selection.
- [ ] Save and reopen examples using Full, Left and Right, all current body text modes and the existing left widths. Verify the current captions, summaries, renditions, targets and relationships with and without a Related Links section. Check both image families in the unchanged reader.
- [x] On an isolated copy of the opening token in *3 symbols*, change only the first image’s layout. Verify Work `00638` still opens Gallery `005` and the association survives an in-memory Save and reopen. Check that a new Work image offers only the Work and its Catalogue document. Reopen the *forest* crop in its existing left column.
- [ ] **Accept the modal in ordinary desktop use before starting Stage 2.** No token conversion, new reader or public release is required to reach this point.

### Stage 2 with new image capabilities

- [ ] **Scope.** Resolve the [remaining decisions](#decisions-before-stage-2), including the editorial choices for existing Work images opening Galleries. Agree the exact conversion and regeneration scope.
- [ ] **Source forms.** Share image field parsing and writing across both image families within JavaScript and within Python. Add `opens`, `image_size`, Title and custom Work captions. Keep the established picture identities and non-image forms.
- [ ] **Generation, reader and export.** Implement the [reader changes](#reader-changes-for-stage-2) with their generation and relationship updates. Check both figure paths, neighbour updates, Catalogue target collection, Review, static export and [Broken Links](../reference/Broken_Links.md#inputs-and-destination-checks). Enable each new option when its complete path works.
- [ ] **Verification.** Exercise the final acceptance cases and conversion on isolated examples. Run focused diagnostics. Project changed shared files with `bin/site-code-update`, inspect the tracked `site/` delta, then run `bin/site-code-update --check` and `bin/site-validate`.
- [ ] **Code review.** Complete the [review for this stage](#review-for-each-stage) before converting authored documents.
- [ ] **Migration.** Coordinate the [separately approved conversion](#one-time-migration) and regeneration with the new parsers and reader. Record the scope and results separately from caption and destination edits.
- [ ] **Reference and closeout.** Update the authoring and reader references for the new options and the [Builder](../reference/Builder.md#document-relationship-maintenance) for relationship changes. Record acceptance, manual checks and remaining limits.

#### Final acceptance

- [ ] Write and reopen every supported image destination. Verify JavaScript and Python agree on encoded values, leading zeros, collection identities and a single `opens` value. Changing only the destination preserves the picture and presentation. Changing a Work image to a Doc image of a detail can retain the Work as its destination.
- [ ] Add, edit and clear titles, captions and summaries independently. Check a custom Work caption and the Work title option. Verify the small italic caption stays below the picture and the semibold title precedes the commentary without creating a heading. Check long captions, empty fields, real heading boundaries and grouped rows.
- [ ] Switch sides with each width and body text mode. Verify proportions, responsive renditions, thumbnail sizing, theme-aware SVG selection and narrow stacking. Check desktop and iPad portrait and landscape, including whether Image detail gives a substantially better view.
- [ ] Check one activation by touch, pointer or keyboard on the picture alone, with no icon above it. Verify Back to the passage. Use examples where the *forest* crop opens the full Work and a Gallery screenshot opens the Gallery.
- [ ] Link a Work image to a document opening with that picture. Verify the Work association and intended document backlinks when adding, changing or removing the link. Check duplicate links with and without a Related Links section, renamed, draft and unavailable destinations, and exported links.
- [ ] Verify the conversion against saved behaviour. Static Doc images stay static, widths survive and every Work and Gallery pairing follows its agreed decision. Check saved image uses, associations and generated results. Leave masters, unrelated occurrences, non-image references, ordinary Markdown and literal examples untouched.

### Review for each stage

After focused verification, complete the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review) for that stage. Check for duplicate picker loads, destination reads, validation, nested controls and unintended relationships. Record findings, justify retained safeguards and rerun affected checks.

[Editorial changes](#separate-editorial-review), publication, deployment and the [Document Graph](Document_Graph.md) remain separate work.
