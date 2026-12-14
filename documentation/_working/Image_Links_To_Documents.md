---
draft: false
doc_id: d-20261213-120251-d4ad64
title: Image Links to Documents
added_date: "2026-12-13 12:02:51"
last_updated: "2026-12-14"
summary: The unified Source editor, shared image fields, reader changes and completed Working migration. Desktop and physical iPad acceptance remain open.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Image Links to Documents

**Active delivery · 13 December 2026.** One **Insert image or link** button replaces **Add image**, **Add Catalogue reference** and **Insert doc link** on the Source toolbar. The same editor handles pictures, inline links, references shown only in Related Links and hidden Catalogue associations.

**Current state.** The author accepted [Stage 1](#stage-1-with-the-existing-reader) after using the desktop editor. [Stage 2](#stage-2-with-new-image-capabilities) is implemented locally. The [approved image conversion](#one-time-migration) and targeted regeneration are complete. The [inline link follow-up](#editable-inline-links) and conversion of 134 document links are complete in Working. See [Source Editing](../reference/Source_Editing.md#insert-image-or-link) for the current controls.

**Next step.** Restart the local services with `bin/local-all` and reload Manage before saving. Review the desktop and iPad experience. Changes to captions, titles and destinations belong to the [editorial review](#separate-editorial-review). Release the reader code and published data together once accepted.

## Delivery boundary

The three previous dialogs served as proofs of concept. The new editor shares one draft across four sections. It reuses the search, list, keyboard and Source writing behaviour that fits this workflow.

| Area | Stage 1 · New modal with current capabilities | Stage 2 · Additional image capabilities |
|---|---|---|
| Doc image | Static or **Image detail**, with authored alt text, caption and summary. Default new images to Image detail. | Also open a Work, Gallery, Catalogue document or other document. |
| Work image | Open the pictured Work in Media View or its Catalogue document. Keep the Work title caption option and summary. | Also open [another Work in Media View](#another-work-in-media-view) or a document and allow a custom caption. |
| Presentation | Full, Left and Right. For both sides retain Below image, Wrap around image and In a column. Left has 50%, 33% and Thumbnail. Right uses the existing half width. | Add the separate semibold Title, put small italic captions under the picture and offer 33% and Thumbnail on the right. |
| Other references | Reproduce inline links, Related Links only and hidden associations, including Work and Gallery pairs. Preserve ordinary Markdown. | Keep these source forms and reader behaviours. |
| Source and output | Use the current parsers and writers. Save and reopen through the existing generation and reader paths. | Introduce `opens` and `image_size`, extend generation and rendering, then convert existing image tokens once within the agreed scope. |

Stage 1 kept the existing grammar through desktop acceptance. It preserved previously paired Work images during layout edits while omitting Gallery from the choices for new Work images.

Stage 2 uses one current image grammar. The reader and Working output changed together. The [migration table](#one-time-migration) records the previous spellings.

## One button, four questions

The following sections describe the finished editor. The [delivery boundary](#delivery-boundary) defines the subset available at first acceptance.

In [*doll components*](/docs/?collection=context&doc=d-20261212-182453-acad09), the author wants to show a detail of *forest* and let the reader open the whole Work. The crop is a picture in its own right. Its caption describes what the reader sees. The title introduces the commentary alongside it.

| Section in **Insert image or link** | The *forest* example |
|---|---|
| **1. What do you want to create?** | Image |
| **2. What does it describe?** | Doc image · `doll-components-08.webp` from the Image Catalogue |
| **3. What does it link to?** | Work in Media View · [00392 · forest 1](/docs/?collection=catalogue&doc=00392) |
| **4. What does it look like?** | Title **forest**, caption *detail from forest*, Left, 33%, Fill available width, In a column |

The saved *forest* crop retains its caption, left third and column layout. Its separate text link still opens Gallery `059`. Updating the essay itself belongs to the [editorial review](#separate-editorial-review).

Show the questions together in one modal. Let the author revise any answer in place. Show only relevant choices, state a fixed destination once and omit sections that have no purpose. Summarise the result using the selected names and IDs, for example **doll-components-08.webp → Work 00392 · forest 1 in Media View**. The commentary and Concept tiles remain ordinary Markdown after the image.

**The Source editor and its pickers are desktop only.** Give the modal enough width to show related choices side by side with full labels and comfortable spacing. The iPad and mobile layout checks apply to the published reader.

**Use visible option groups for fixed choices.** Show the available reference types, subjects, destinations, **Layout**, **Image width** and **Body text** as labelled radio groups. Keep **Fill available width** and **Use Work title and year as caption** as independent checkboxes.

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
| Image | Work | **This Work in Media View** by default, **This Work’s Catalogue document**, **Another Work in Media View** or **Document**. Omit Gallery from Work image destinations. |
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

#### Another Work in Media View

When a detail already has its own Catalogue number, choose **Image → Work** and use that Work directly. For example, show [03058 · *kylie structure 1.1*](/docs/?collection=catalogue&doc=03058) in the passage and open [00520 · *kylie structure 1*](/docs/?collection=catalogue&doc=00520) when the reader taps it. This needs no extra copy in the Image Catalogue.

1. In section 2, choose the pictured Work. It supplies the image, alt text and optional title and year caption.
2. In section 3, select **Another Work in Media View**. Show **Search Works…** beside that option. The first two Work choices use the pictured Work directly and need no search.
3. Reuse the [Work picker](../../docs-viewer/runtime/js/management/source-editor/reference-picker.js), its loaded targets, thumbnails and [search ranking](../../docs-viewer/runtime/js/management/source-editor/catalogue-media-targets.js). Start with the search used to choose the picture. If it was an exact Work ID or there is no previous search, start with the pictured Work’s title. Focus and select the query so the author can shorten or replace it. Omit the pictured Work from the results and require an explicit choice.
4. **Choose** returns the destination to section 3. Show its ID, title and **Change…** there. **Cancel** returns to the draft without changing either Work. Keep **Insert** or **Apply** unavailable until the required destination is selected. Show the result as **03058 · kylie structure 1.1 → 00520 · kylie structure 1 in Media View**.

Keep search text only for this editor session. Reopening a saved token restores the two exact Works by ID. Changing the destination leaves the picture and its layout intact. Switching back to **This Work in Media View** removes the separate target on Apply.

The search is a convenience. With the current Catalogue, `kylie structure 1.1` places the full Work second, immediately after the detail. A search for `kylie structure 1.2` misses it. Shortening the query to `kylie structure 1` brings the full Work to the top. Leave the visual relationship to the author. Do not infer a parent Work from punctuation, numbering or shared Series.

### 4. What does it look like?

For **Inline link**, offer **Link text**, **Small text** and **Show destination icon**. Both checkboxes start off and remain independent. Use selected prose or the destination title as the starting point and preserve authored wording. For **Related Links only**, a Work can have its own row label. A document uses its current title. **Hidden** needs no presentation section. Preserve stored Catalogue labels used for associations and Gallery rows.

For **Image**, keep **Title** and **Caption** together, followed by **Layout**, **Image width**, **Body text** and **Fill available width**. Put Doc image alt text and the optional summary in the expandable area. A Work supplies its own alt text. These choices belong to this occurrence.

| Element | Purpose and treatment |
|---|---|
| **Title** | Optional plain text naming the subject of this passage. Render at body size in semibold before any summary or commentary. Let long titles wrap. Use ordinary text markup so the title creates no heading, outline entry or break in the column. |
| **Caption** | Omit it or write a custom identification or attribution for either kind of image. Always small, italic, regular weight and left-aligned directly beneath the picture, within its displayed width. |
| **Summary** | Optional accompanying text. Both image types share [inline formatting](../reference/Document_And_Catalogue_References.md#image-summary-formatting) with any body text choice. |
| **Body text** | Ordinary Markdown following the token. The author can write several paragraphs and include credits, links or Concept tiles. |

Suggest the display name as a Doc image caption. For a Work, select **Use Work title and year as caption** by default. Show the same *title · year* in the Work results and the read-only **Caption** field. With it off, the caption can be empty or custom. Reopen with the saved choice. The optional semibold **Title** remains independent.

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
- **Work.** Open the pictured Work in Media View or its Catalogue document. To reveal a whole Work from a detail, use **Another Work in Media View** for a catalogued detail such as *kylie structure 1.1*, or **Work in Media View** for a Doc image such as the *forest* crop.
- **Document.** The destination should open with that same picture, visible immediately. Use a text link or Concept tile for a more indirect connection.
- **Gallery.** Use a screenshot of the Gallery as a Doc image so that the reader recognises the arrangement on arrival. A named Gallery link in the prose is another way in.

The author judges the visual connection and the value of the enlargement. The editor and reader need no pixel threshold, destination inspection or automatic change of behaviour based on screen size.

### Examples to review

| Picture | Suggested action | Reason |
|---|---|---|
| First image in [*3 symbols*](/docs/?collection=context&doc=d-20260801-212422-df11f3) | Review its existing Catalogue entry link for Work `00638` | The next picture opens its own Work in Media View. Decide whether a separate Gallery link would be helpful. |
| *3 primary symbols* in the same essay | Compare the full-width illustration with Image detail | Its largest prepared picture is 800 × 273 pixels. The reader may already see most of what it offers. |
| [*a doll story - doll 12*](/docs/?collection=catalogue&doc=00652) on the [opening page](/docs/?doc=d-20260426-164043-e14f49) | Keep opening Work `00652` | To lead to *doll components* instead, use the component grid and put that picture at the start of the essay. |
| *mannequin* in *doll components* | Review the enlargement and keep the [*frame*](/docs/?collection=concepts&doc=d-20260727-225608-f9d97a) tile | The Concept opens with prose. The tile expresses the association. |
| *forest* in *doll components* | Open Work `00392` | The reader can locate the detail in the whole picture. |

## Source and relationships

### How the editor chooses a source form

Keep one draft with four answers per occurrence. The browser holds the kind of reference, the subject and its identity, the destination or association, and the presentation. On **Insert** or **Apply**, one function chooses the [source form](../reference/Document_And_Catalogue_References.md#supported-source-forms) from those answers. Opening a supported token restores the same draft. The editor writes a token for every inline link it creates. Existing Markdown links remain editable directly in Source.

| Selection | Source written by the editor |
|---|---|
| Doc image, including a detail that opens a Work | `[[image:…]]` with the document’s logical media path |
| Work image, including one that opens a different Work or an essay | `[[catalogue:image:work:…]]` with the pictured Work ID |
| Inline link to a document or a Work’s Catalogue entry | `[[doc:inline:…|label]]` with the exact document identity and the author’s words |
| Inline Media View link or hidden Work or Gallery association | `[[catalogue:media:…]]` with the selected identities and existing visibility rules |
| Related Links only · Work | `[[catalogue:media:work:…]]` with `:related=entry` and the authored row label |
| Related Links only · Document | `[[doc:related:…]]` with the document identity |

The picture determines the image token. The Doc image path identifies the file for saved usage, media preparation and packaging. The Work ID supplies Catalogue renditions, metadata and the Work association. Changing where a picture opens leaves its identity intact. A universal reference token would still need all these distinctions.

### Shared image fields

The [image reference](../reference/Document_And_Catalogue_References.md#catalogue-image) describes the shared Stage 2 fields.

Use one set of image controls and one implementation of the common field parsing and writing in each language. Share text handling, field order, encoding, placement, width, fill and the rules for allowed destinations across both image families. Share figure layout and styling wherever the rendering paths meet.

- **Common fields.** Use optional `title`, `caption` and `summary`, followed by `placement`, `fill_width`, optional `image_size` and `opens`. Omit blank text. Use `image_size=third` or `image_size=thumbnail` on either side. Omit the size for half width or Full.
- **Doc image.** Keep the media path and authored `alt`. The displayed picture and the target Work can have different identities.
- **Work image.** Keep the pictured Work ID and `use_work_title_caption`. When true, the Work supplies the caption. When false, use the custom caption if present. The Work supplies its own alt text.

### One image destination

Both image tokens use a single `opens` field for question 3. Changing the answer replaces the entire value. Keep labels such as a Gallery title separate from the destination ID. Non-image link and association syntax stays unchanged.

The saved spelling makes every image choice explicit, including defaults. These values are shown before percent encoding.

| Destination | Doc image | Work image |
|---|---|---|
| Image detail | `opens=detail` (default) | — |
| No link | `opens=none` | — |
| Work in Media View | `opens=work:00392` | `opens=work` (default) |
| Work’s Catalogue document | `opens=entry:00392` | `opens=entry` |
| Another Work in Media View | Use **Work in Media View** above | `opens=work:00520` |
| Gallery in Media View | `opens=gallery:005` | — |
| Ordinary document | `opens=doc:d-20260426-164043-e14f49` | Same form |
| Document in a collection | `opens=doc:context:d-20260801-212422-df11f3` | Same form |

For a Work image, `work` and `entry` use the pictured Work ID. Use `work:<id>` for a different Work in Media View, exactly as for a Doc image opening a Work. If the two IDs coincide after changing the picture, show **This Work in Media View** and write `opens=work`. The token needs no additional field. When a picker offers the same Catalogue entry by two routes, write the same entry form for that target. Resolve reader URLs from the identities at render time.

For example, replacing Work `00392` with a Doc image of the *forest* detail while retaining the destination changes `opens=work` to `opens=work:00392`. The picture changes and the reader still reaches the same Work.

### Proposed source examples

Use the existing UTF-8 percent encoding for field values, so a colon within `opens` becomes `%3A`. The examples show the opening Work, a diagram that enlarges, a Work leading to the *3 symbols* essay, the *forest* crop and the catalogued *kylie structure 1.1* detail.

```text
[[catalogue:image:work:00652|use_work_title_caption=false&placement=wrap-left&fill_width=true&image_size=third&opens=work]]

[[image:docs/collections/context/img/d-20260801-212422-df11f3/symbol-matrix.webp|alt=symbol%20matrix&placement=left&fill_width=true&opens=detail]]

[[catalogue:image:work:00638|use_work_title_caption=false&placement=left&fill_width=true&opens=doc%3Acontext%3Ad-20260801-212422-df11f3]]

[[image:docs/collections/context/img/d-20261212-182453-acad09/doll-components-08.webp|alt=doll%20components%2008&title=forest&caption=detail%20from%20forest&placement=column-left&fill_width=true&image_size=third&opens=work%3A00392]]

[[catalogue:image:work:03058|use_work_title_caption=true&placement=left&fill_width=true&opens=work%3A00520]]
```

### Relationships

Record a chosen document as an explicit link with the usual incoming backlink, whether or not either page contains `[[links|]]`. Apply the [normal Related Links rules](../reference/Related_Links.md#authoring-decision). Keep the pictured Work’s association or the Doc image’s saved use. A Work image linking to an essay creates two relationships from the referring document. It creates no relationship between the Work and the essay. For Media View destinations, reuse the existing [Work and Gallery associations](../reference/Catalogue_Media_View.md#what-links-appear). A title or caption alone creates no relationship.

For a Work image opening another Work, associate the referring document with both Works. Each Catalogue document gets the usual incoming backlink. For Context and Texts, include both IDs once in the Media View backlink data. This creates no Work-to-Work relationship and adds no explicit Catalogue document rows to the referring page. Changing the destination retains the pictured Work’s association and any independent references to the former destination.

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
| Work image opens another Work | Reuse the existing separation of pictured `work_id` and opening `target` in [generated references](../../docs-viewer/build/docs_builder/source_tokens.py). Prepare the rendition from `03058`, target Work `00520` and record both associations. | The [Work renderer](../../docs-viewer/runtime/js/shared/docs-viewer-catalogue-rendering.js) keeps the detail’s alt and caption. Name the button “Open kylie structure 1” and use the existing Media View action. [Static export](../../docs-viewer/services/docs_catalogue_static.py) must use the destination Work’s primary image for the link while displaying the detail. |
| Work image opens another document | Carry the chosen document separately from the pictured Work. Record the explicit document link alongside the Work association. | Extend Work rendering and [static output](../../docs-viewer/services/docs_catalogue_static.py) to link the picture to that document and label the action correctly. |
| Title, custom Work caption and caption position | Separate the picture and its caption from the title and summary in Doc figures. Supply equivalent presentation data for Work images. | Update Work markup and [figure styles](../../docs-viewer/static/css/docs-viewer.css). Keep the caption with the picture and the title with the commentary in wrapped, column and stacked layouts. Check existing captions too. |
| Widths on the right | Allow both sides in the parsers. Select the rendition by width for Doc images and [Work images](../../docs-viewer/services/docs_catalogue_projection.py). | Update the Work renderer, shared layout rules and static output. Verify the right column, wrap, grouped rows and thumbnail width. |

Extend the [Links builder](../../docs-viewer/build/docs_builder/links_builder.py) and Catalogue target collection for new relationships. Check Review, export and Broken Links against the supported outputs. Coordinate changed generated content with the projected public reader and styles.

### Decisions before Stage 2

The author approved both Stage 2 implementation and the following conversion on 13 December 2026.

1. **Changing subjects.** Keep compatible choices and authored text. When a different image cannot use the previous destination, require a choice before applying the change.
2. **Multiple Doc images.** Offer Image detail for each picture by default, or No link. Edit individual occurrences for titles or other destinations.
3. **Existing Work images opening Galleries.** The active sources contain no remaining pairs. Keep the Gallery choices for Doc images, inline links and hidden associations.
4. **Migration scope.** Convert only the 272 active image occurrences in the 166 identified documents. Keep the current wording, picture, placement, size and destination. Regenerate those documents without media production, Search or publication.

### One-time migration

Convert both image families together, leaving examples and inactive source untouched.

| Previous image | Converted source |
|---|---|
| Doc image with `detail=true` | `opens=detail` |
| Static Doc image | `opens=none`, preserving the author’s existing choice |
| Work image opening the pictured Work | `opens=work` |
| Work image with `open_entry=true` | `opens=entry` |
| Work image paired with a Gallery | No active occurrences at conversion. |
| Either image with `left_size` | Rename to `image_size` with the same value, alongside the destination change. |

Converted 272 active tokens in 166 Working documents on 13 December 2026. The two ordinary documents, 91 Library, 37 Moments, 21 Project Notes, 11 Context, two Concepts and two Texts documents were regenerated by exact ID with `build_docs.py --stage working --write --only-doc-ids … --skip-media-builds` and the appropriate collection option. All seven builds reported zero warnings and zero relationship changes.

Checked all 166 by-ID results against the new source. The 214 Doc image uses include 125 opening Image detail and 89 static pictures. Of the 58 Work images, 53 open the pictured Work and five open its Catalogue entry. Source comparison preserved the existing uncommitted *kylie* edit, inactive examples, whitespace and original file endings. The Working publication queue changed through generation. Search, publication and release remain untouched.

## Separate editorial review

Existing captions now sit below their pictures. Review representative pages before release for passages that need a separate introductory title.

1. In *3 symbols*, review the opening Work’s Catalogue entry link and the seven static Doc images. Compare the full-width *3 primary symbols* with the half-width *symbol matrix* on iPad. Consider what each tap reveals before enabling Image detail on existing pictures.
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
- **Desktop acceptance.** The author reported successful edits in ordinary use and approved continuing to Stage 2.

#### First acceptance

- [x] The isolated editor checks covered all nine combinations, option groups, keyboard access and resizing. The author accepted the modal after making desktop edits.
- [x] Filter by collection, **All images** and **Unused**, search within a filter and select one or several images. Verify the picker has no import or management menu, including on right-click and Shift+F10. Confirm those actions remain available in the Image Catalogue.
- [x] Cancel each picker and recover the draft and focus. Cancel the editor without changing Source. Apply a batch in one edit, then edit one occurrence independently. New Doc images default to their own **Image detail**. Explicit **No link** and existing static images reopen unchanged.
- [x] Insert ordinary Markdown links, inline Media View links, Related Links-only references and hidden associations. Verify selected prose, labels, IDs and Gallery membership. Switch between a Work image and an inline link without reselecting the Work. Reopen supported tokens at the caret and by exact selection.
- [x] The first-stage checks covered in-memory Save and reopening, the supported placements and the original left widths. The author’s desktop edits confirmed ordinary use. The next layout checks use the Stage 2 reader.
- [x] On an isolated copy of the opening token in *3 symbols*, change only the first image’s layout. Verify Work `00638` still opens Gallery `005` and the association survives an in-memory Save and reopen. Check that a new Work image offers only the Work and its Catalogue document. Reopen the *forest* crop in its existing left column.
- [x] **Accept the modal in ordinary desktop use before starting Stage 2.**

### Stage 2 with new image capabilities

- [x] **Scope.** Confirm the [decisions and migration scope](#decisions-before-stage-2).
- [x] **Work selection.** Add [Another Work in Media View](#another-work-in-media-view) to section 3 for Work images. Let the browser reuse the section 2 search and return the second selection to the destination field. Keep the existing Catalogue lookup service.
- [x] **Source forms.** Share image field parsing and writing across both image families within JavaScript and within Python. Add `opens`, `image_size`, Title and custom Work captions. Keep the established picture identities and non-image forms.
- [x] **Generation, reader and export.** Implement the [reader changes](#reader-changes-for-stage-2) with their generation and relationship updates. Check both figure paths, neighbour updates, Catalogue target collection, Review, static export and [Broken Links](../reference/Broken_Links.md#inputs-and-destination-checks). Enable each new option when its complete path works.
- [x] **Verification.** Exercise the final acceptance cases and conversion on isolated examples. Run focused diagnostics. Project changed shared files with `bin/site-code-update`, inspect the tracked `site/` delta, then run `bin/site-code-update --check` and `bin/site-validate`.
- [x] **Code review.** Complete the [review for this stage](#review-for-each-stage) before converting authored documents.
- [x] **Migration.** Coordinate the [separately approved conversion](#one-time-migration) and regeneration with the new parsers and reader. Record the scope and results separately from caption and destination edits.
- [x] **Reference.** Update the authoring, [Builder](../reference/Builder.md#document-relationship-maintenance), Generated Data, Broken Links, Review and Export references.
- [ ] **Closeout.** Record ordinary Stage 2 Source Save acceptance after restart and physical iPad observations.

#### Stage 2 checks and review

- **Image summaries, 14 December.** Both image types use one inline formatter, including for Review’s text-only presentation. The parser recognises paired typography tags separately from escaped text, code and maths. Only four exact tag pairs can supply markup, keeping other HTML and unmatched tags literal. Source keeps the existing plain text field and token encoding. There are no new lookups, save-time scans or reader parsers. Isolated checks covered editing, reopening, generation, Review, reader output, HTML export and package rendering.
- **Work captions, 14 December.** The picker reuses the display year from the Working Catalogue manifest. Image preparation uses the pictured Work already loaded for its rendition. Both paths preserve the Catalogue’s year wording without a separate lookup, date parsing or a change to Source syntax. The browser check covered switching Works, an independent destination, restoring custom text and reopening the token. The reader, HTML export and package checks covered the prepared caption. Publish the regenerated documents alongside the reader change.
- **Verification.** Checked 200 Source combinations across JavaScript writing, reopening, Python parsing and representative relationship updates. Isolated Chromium checked the two Work searches, selection and cancellation, route choices, keyboard and pointer activation, and both image families in 72 side, width and stacking cases. Isolated generation checked all ten destination choices, including Review output, static export and selected document link rewriting. Checked duplicated and removed references, renames, saved image use and separate Broken Links findings for unavailable targets.
- **Redundancy and defensive behaviour.** The browser owns draft transitions, search and exact selections. Both Work pickers use one Catalogue read and shared thumbnail settings for the editor session. Each language has one image writer and one parser. A single canonical round trip rejects malformed or repeated fields. Removed the duplicate encoding check. The Source range and revision check protects the buffered edit. Generation uses the current relationship summaries for destination labels. The rendered anchor collector skips links already diagnosed from image tokens. Export uses the displayed primary where it is also the destination, loading a different primary only when needed. No compatibility grammar, background scan, publication change or extra validation of prepared files was added.
- **Delivery checks.** Focused lint passed for ten JavaScript and eleven Python files. Checked the five projected files against their canonical copies. The projection check and site validation passed.
- **Local reader.** A read-only session displayed all 26 pictures and 25 columns in *doll components*. Browser-only examples used the local reader and real Catalogue data. Enter opened `00520` from `03058`, and emulated taps opened `00392` from a Doc crop and `059` from a Doc image. Back restored the pictured detail or crop. Both types of picture opened the selected document and supported browser Back. A separate check exercised light and dark SVG targets. No authored destinations were changed for these checks.
- **Saved draft.** On reopening the author’s *kylie* image in a read-only Manage session, **Search Works…** started with *kylie structure 1.1* and returned `00520` first. Choosing it displayed **03058 · kylie structure 1.1 → 00520 · kylie structure 1 in Media View**. Cancel left the Source buffer unchanged.

#### Final acceptance

- [x] Write and reopen every supported image destination. Verify JavaScript and Python agree on encoded values, leading zeros, collection identities and a single `opens` value. Changing only the destination preserves the picture and presentation. Changing a Work image to a Doc image of a detail can retain the Work as its destination.
- [x] Show `03058` and open `00520`. Check a reused title query, an ID search, narrowing and broadening results, Cancel, Change and reopening both selections. Verify the detail’s rendition and caption, the full Work’s accessible opener and Media View, Back to the passage and the exported link. Check both backlinks and Broken Links, then switch to **This Work in Media View** and verify the old destination drops out only if no other reference uses it.
- [x] Add, edit and clear titles, captions and summaries independently. Check a custom Work caption and the Work title option. Verify the small italic caption stays below the picture and the semibold title precedes the commentary without creating a heading. Check long captions, empty fields, real heading boundaries and grouped rows.
- [ ] Switch sides with each width and body text mode. Verify proportions, responsive renditions, thumbnail sizing, theme-aware SVG selection and narrow stacking. Check desktop and iPad portrait and landscape, including whether Image detail gives a substantially better view.
- [x] Check one activation by touch, pointer or keyboard on the picture alone, with no icon above it. Verify Back to the passage. Use examples where the *forest* crop opens the full Work and a Doc image opens the Gallery.
- [x] Check an image link to a document, the independent Work association, duplicate destinations, additions, removals, renamed and unavailable targets, with and without a Related Links section. Verify selected document links in static export.
- [ ] During desktop acceptance, save and reopen a Stage 2 example. Check a draft destination and the editorial connection between the picture and the opening of the chosen document.
- [x] Verify the conversion against saved behaviour. Static Doc images stay static, widths survive and every Work and Gallery pairing follows its agreed decision. Check saved image uses, associations and generated results. Leave masters, unrelated occurrences, non-image references, ordinary Markdown and literal examples untouched.

### Editable inline links

- [x] **Authoring.** The desktop editor restores inline links by caret or exact selection. A Catalogue document reopens as a Work with **This Work’s Catalogue document** selected. Keep [Concept tile and current-title links](../reference/Document_And_Catalogue_References.md#concept-links) in the Concept editor.
- [x] **Presentation.** Share optional `:small` and `:icon` suffixes across [inline links](../reference/Document_And_Catalogue_References.md#inline-links). Make the icon and text one control. Keep the authored label independent of destination renames, including in Search.
- [x] **Ownership and review.** The browser selects identities and writes the token. Removed the Markdown writer, the Source URL callback and per-document URL construction from the picker. Reopening a document uses its saved identity. A Catalogue entry uses the Work picker’s existing membership lookup. Generation builds the URL or Media View slot and derives any icon from the destination. Literal label escaping, exact identity parsing and source ranges keep markup safe and prevent duplicate Broken Links findings. Reused document edges for backlinks without adding a Media View association. No new compatibility form, routine source scan or rebuild.
- [x] **Isolated checks.** Chromium exercised selected prose, insertion, both checkboxes, sizing, caret and range editing, escaping, cancellation, the Work destination switch, paired Galleries, hidden and Related Links-only forms, and the icon hit area. In-memory generation covered Search labels, literal examples, graph additions and removals, Related Links, Review and static HTML export. Focused lint passed for seven JavaScript and six Python files. Only the Catalogue renderer changed in the tracked projection for this follow-up. Projection check and site validation passed.
- [x] **Document link migration · 13 December 2026.** Converted 134 direct Markdown links in 46 Working documents to `doc:inline`, including 97 links to Catalogue documents. Kept both `catalogue-search` URLs as Markdown. Preserved the saved wording and appearance in *doll components*, including the author’s *formaldehyde* edit, the small *doll movement* link and the smaller phrase “detail from form symbol (superimposed)”. Existing Media View tokens and icon choices were unchanged.
- [x] **Regeneration and verification.** Regenerated four ordinary, five Library, five Context, six Concepts and 26 Project Notes documents by exact ID with media builds skipped. All five builds completed without warnings or changes to relationships. All 46 generated bodies matched their preceding HTML after excluding the new inline link marker, including all 79 tables. Search and publication were outside the conversion.
- [ ] **Author acceptance.** After restarting local services and reloading Manage, Save and reopen a link in normal use. Check icon spacing on desktop and iPad. Release remains a separate decision.

### Review for each stage

After focused verification, complete the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review) for that stage. Check for duplicate picker loads, destination reads, validation, nested controls and unintended relationships. Record findings, justify retained safeguards and rerun affected checks.

[Editorial changes](#separate-editorial-review), publication, deployment and the [Document Graph](Document_Graph.md) remain separate work.
