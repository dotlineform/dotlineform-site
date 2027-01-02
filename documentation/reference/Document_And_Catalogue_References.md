---
draft: false
doc_id: d-20260725-153656-516b61
title: Semantic Tokens
added_date: "2026-07-25 15:36:56"
last_updated: "2027-01-02"
summary: Document links, Concept tiles, Catalogue references and images in Source and the reader.
parent_id: d-20260424-000000-50b63f
---
# Document and Catalogue References

Choose **Insert image** for a Doc or Work image and **Insert link** for an inline link or Related Links-only reference. Both open the [same editor](Source_Editing.md#insert-images-and-links). Source stores the exact identities and the author’s presentation choices. **Insert Concept link** offers the symbol tile, the current title, both together, the selected prose or a Related Links-only reference. [Related Links](Related_Links.md)

## Supported Source Forms

### Inline links

**Insert link** records the exact destination and the words that appear in the prose. Placing the caret in the token or selecting it exactly reopens the same editor. A document link uses `[[doc:inline:<collection>:<doc_id>|<label>]]`. Omit the collection for a scope-level document. The required single-line label escapes backslashes, pipes and closing brackets. It stays as written when the destination title changes, including for a Concept.

```text
[[doc:inline:context:d-20260801-073846-e0a9ec|nerve]]
[[doc:inline:context:d-20260801-073846-e0a9ec:small:icon|nerve]]
[[doc:inline:catalogue:00888:icon|doll formaldehyde form]]
[[catalogue:media:work:00888:small:icon|doll formaldehyde form]]
```

**Small text** adds `:small` and **Show destination icon** adds `:icon` after the complete identity, in that order when both are selected. Both start off. The same choices apply to inline Media View links, including a Work followed by `:gallery:<id>`. The icon and label form one link or button. The icon follows [Related Links](Related_Links.md) conventions. A Work uses the Catalogue icon, a Gallery uses the Gallery icon and a document uses its collection icon. Scope-level documents use the document icon except for the Catalogue host. Ordinary Markdown links continue to work and are edited directly in Source.

### Related Links only

**Insert link → Related Links only → Document** includes the selected document’s title in Source, for example `[[doc:related:concepts:d-20260727-225608-3bf2bc|fragment]]`. A scope-level reference omits the collection. The label after the pipe records the title at insertion and escapes backslashes, pipes and closing brackets. An untitled document uses the ID-only form, which is valid for any destination. The reference can sit within prose or on its own line. Build omits it from the body and resolves the ID for Related Links, so a renamed document appears there under its current title.

### Concept links

These five presentations all address the same Concept document.

```text
[[doc:tile:concepts:d-20260727-225608-3bf2bc|fragment]]
[[doc:tile-text:concepts:d-20260727-225608-3bf2bc:small|fragment]]
[[doc:text:concepts:d-20260727-225608-3bf2bc|fragment]]
[[doc:inline:concepts:d-20260727-225608-3bf2bc|a piece of the whole]]
[[doc:related:concepts:d-20260727-225608-3bf2bc|fragment]]
```

Only Concepts support `tile`, `tile-text` and `text`. The reader shows the **Fg** tile, the tile and **fragment** together as a single link, or **fragment** alone. These three presentations use the current destination metadata at generation, independently of `[[links|]]`. The label after the pipe helps the author read Source. A rename updates the rendered link while the saved source keeps its original label until the author edits the token. A missing symbol leaves a title link. A deleted destination retains a link with its saved label for the author to correct.

**Association** applies independently to each visible Concept. **Automatic** omits the modifier. For **Document** or **None**, put `:association=document` or `:association=none` immediately after the ID and before appearance modifiers. **Related Links only** always assigns the document and takes no override. Ordinary Markdown links and images opening Concept documents remain document links. [Passage rules](Related_Links.md#concept-associations)

```text
[[doc:tile-text:concepts:d-20260727-225608-3bf2bc:association=document:small|fragment]]
[[doc:inline:concepts:d-20260727-225608-3bf2bc:association=none:small:icon|a piece of the whole]]
```

**Small text** adds `:small` after the ID and any association modifier for `tile-text`, `text` or `inline`. Generation wraps the link in `<small>` and the symbol keeps its usual size. The picker selects this option by default for new **Tile + text** links. Tokens without the suffix keep their normal label size. Any surrounding Markdown or HTML formatting remains independent.

**Selected text** uses the [inline document form](#inline-links). Its label is the authored phrase, including when the Concept is renamed. The Concept grid inserts it and **Edit link** edits it.

HTML snapshots keep the inline tile. Text and Markdown conversions of rendered package content use the full title. Standalone Review has no Working relationships and uses the saved label for visible references. [Concept picker](Source_Editing.md#concept-links) · [Relationship maintenance](Builder.md#document-relationship-maintenance)

### Catalogue references

```text
[[catalogue:media:work:00638|3 symbols]]
[[catalogue:media:work:00638:related=entry|3 symbols]]
[[catalogue:media:gallery:179|details]]
[[catalogue:media:gallery:179:related=media|details]]
[[catalogue:image:work:00638|use_work_title_caption=true&placement=left&fill_width=true&opens=work]]
[[catalogue:image:work:00638|use_work_title_caption=true&placement=left&fill_width=true&opens=entry]]
[[catalogue:image:work:03058|use_work_title_caption=true&placement=left&fill_width=true&opens=work%3A00520]]
[[catalogue:image:work:00638|use_work_title_caption=false&title=Symbols&caption=3%20symbols&placement=column-right&fill_width=true&image_size=third&opens=doc%3Acontext%3Ad-20260801-212422-df11f3]]
[[catalogue:media:work:03188:gallery:005|Explore the Gallery]]
[[catalogue:entry:work:00638]]
```

Use a five-digit Work ID. A Gallery ID has three digits or at least four digits with no leading zero. The required Media View label is literal single-line text. The serializer escapes backslash, pipe and closing bracket. Append `:gallery:<id>` to an inline Work identity to open one of its Galleries and retain both associations. Gallery images, Series and Detail targets, numeric Concept IDs and the old three-part Catalogue text form are retired. Document Subjects and **Use document subject** are retired. [Subject retirement](../deliveries/Subject_Retirement.md)

**Inline link → Work → This Work’s Catalogue document** writes a document link such as `[[doc:inline:catalogue:00638|3 symbols]]`. A Catalogue document link reopens with the Work selected, so you can switch to Media View. Both choices name the same Work for backlinks, passage assignments and Project Notes. Using both still counts once. [Media View backlinks](Catalogue_Media_View.md#what-links-appear)

**Related Links only → Work** shows **This Work in Media View**. Source keeps `:related=entry` because the Catalogue document owns the relationship and the thumbnail’s link address. **Related Links only → Gallery** writes `:related=media` on a direct Gallery reference and opens that Gallery in Media View. The **Row label** supplies the thumbnail title or Gallery text wherever the source has a `[[links|]]` directive. Both choices retain the association and omit the inline control. Neither supplies a passage target. [Related Links](Related_Links.md#authoring-decision)

## Catalogue Image

Choose the pictured Work in section 2. It supplies the image and alt text. **Use Work title and year as caption** is selected by default. The read-only **Caption** shows the pictured Work’s title and display year, for example *kylie structure 1.1 · 2023*, even when the image opens another Work. Source saves `use_work_title_caption=true` and Build supplies the wording. Switch it off to enter a custom caption or leave the picture uncaptioned. Toggling the option preserves custom wording while the editor is open. **Title** introduces the commentary independently of the caption.

Section 3 starts with **This Work in Media View** (`opens=work`). Choose **This Work’s Catalogue document** (`opens=entry`), **Another Work in Media View** (`opens=work:00520`) or **Document**. When the pictured Work is a detail, **Search Works…** reuses the picture search and omits the selected Work. An exact ID search starts the second picker with the pictured Work’s title. A destination matching the picture uses `opens=work`. For a Gallery, use a separate inline link or a Doc image showing the Gallery.

### Shared image fields

After the picture identity and pipe, start with `alt` for a Doc image or `use_work_title_caption` for a Work. Write optional `title`, `caption` and `summary` in that order, then `placement`, `fill_width`, optional `image_size` and the required `opens`. Omit blank optional text. Use canonical UTF-8 percent encoding with uppercase escapes in field values, including `%3A` for a colon. A Doc image opening a Gallery also carries its selected `gallery_label` after `opens`. [Source writer](../../docs-viewer/runtime/js/management/source-editor/image-token-parser.js) · [Build grammar](../../docs-viewer/services/docs_image_tokens.py)

Use **50%** (default), **33%** (`image_size=third`) or **Thumbnail** (`image_size=thumbnail`) with **Left**, **Centre** or **Right**. Full and half width omit `image_size`. A thumbnail uses `fill_width=false` and hides **Fill available width**. It normally displays at 96 CSS pixels.

**Centre** (`placement=centre`) centres the picture and its caption together at the chosen width, including on narrow screens. The title, summary and body follow below. Switching back to either side before applying restores the previous **Body text** choice.

**Fill available width** enlarges a small image to fill the space allocated by the layout. Leave it unticked to keep a smaller image at its original width. Larger images shrink to fit in either case.

The caption sits directly under the picture in small italic type at regular weight. Only the picture opens the destination. The optional title uses semibold body text before the summary. It leaves the document outline and paragraph grouping intact. An ordinary heading still ends a column.

### Image summary formatting

The **Summary** field accepts the same [inline formatting](../guide/Source_Editor_Help.md#inline-formatting) for a Doc image and a Catalogue Work. Type it directly into the field. Line breaks are preserved.

Use `sup`, `sub`, `small` and `del` in matching lowercase pairs without attributes. Backticks keep examples literal. Links, images, document tokens, other HTML and block structures stay as text. Put links and longer passages in the body alongside the image. The title and caption remain plain text. [Summary formatter](../../docs-viewer/build/docs_builder/summary_formatting.py) · [Math syntax](Source_Editing.md#math)

### Body text beside an image

For a document or Catalogue image, choose **Left** or **Right** and set **Body text**. Put each image token on its own line with a blank line before the first paragraph. The title and optional summary sit beside the picture and caption when space allows. The summary aligns right beside a right-hand picture and left when stacked below it. **Full** places the title and summary underneath and hides the side controls.

| Body text | Reading layout | Source placement |
| --- | --- | --- |
| **Below image** | The body starts below the complete figure. | `left`, `right` |
| **Wrap around image** | Prose follows the title and summary, then flows under the picture and caption at full width. | `wrap-left`, `wrap-right` |
| **In a column** | The title, summary and following paragraphs stay together beside the picture and caption, even when the text extends below it. | `column-left`, `column-right` |

With **In a column**, write as many paragraphs as you need, including source credits and Concept links. The next image, heading, horizontal rule, list, table or other non-paragraph block ends the column. To resume full-width prose after a column or wrapped image, put [`[[clear]]`](Source_Editing.md#ending-a-wrap) on its own line between blank lines. Use `---` for a visible horizontal rule. Below 36rem of available reading width, the image comes first and the text stacks underneath. Reading pages and paired Concept passages each keep their own boundaries. [Reader grouping](../../docs-viewer/runtime/js/shared/docs-viewer-image-rows.js)

### Wrap Body Text

With **Wrap around image** selected, prose flows beside a single 96px thumbnail in reading columns at least 18rem wide. In a [paired Concept](Source_Editing.md#concept-paired-readings), each passage supplies its own reading width. A single left or right image set to **33%** in a Concept passage also wraps at 18rem and takes one third of the passage width after the gutter. Below 18rem the prose starts underneath. A single **33%** image also keeps wrapping while [margin notes](Source_Editing.md#margin-notes) narrow the body. The other wrapped layouts use a 36rem threshold.

To give each image its own description, put one or more paragraphs after each wrapped image. Long descriptions continue below the image. The next wrapped image and its text start together below the preceding image, caption and prose. No manual break is needed. The **Related Links** section and **Previous** and **Next** navigation span the full reading width below the final image and text.

Consecutive images with **Wrap around image** on the same side share a row in source order. You can mix document images and Catalogue images. Each caption sits under its image, followed by the optional title and summary in the same column. The row uses the chosen widths where space allows and shrinks the columns to fit, with an 8px gap between them. Thumbnails keep their size. A narrow reading column lets items continue on the next line. Following prose can wrap beside a partial row. A paragraph, heading, unwrapped image or change of side ends the group.

### Docs-Owned Images

```text
[[image:docs/img/example.jpg|alt=Evening%20light&placement=full&fill_width=true&opens=detail]]
[[image:docs/img/real-museums.webp|alt=Wall%20quotation%20by%20Orhan%20Pamuk&placement=full&fill_width=true&opens=url%3Ahttps%3A%2F%2Fen.wikipedia.org%2Fwiki%2FOrhan_Pamuk]]
[[image:docs/collections/context/img/d-20261212-182453-acad09/doll-components-08.webp|alt=Green%20rectangle&title=forest&caption=detail%20from%20forest&placement=column-left&fill_width=true&image_size=third&opens=work%3A00392]]
```

Choose an existing picture from the Image Catalogue. Keep [Image detail](Document_Image_Detail.md) to enlarge it, or choose **No link** to keep it static. To show a crop and reveal the whole artwork, choose **Work in Media View**. Choose **Work’s Catalogue document** for its entry. A screenshot can open the corresponding **Gallery in Media View**. For a **Document**, use a page that opens with the picture so readers can recognise where they have arrived.

For one Doc image, **External URL** accepts a complete HTTP or HTTPS address without credentials. Paste the address as it appears in the browser. The editor encodes the entire `url:` destination as one `opens` value, preserving any query string and fragment. The picture opens an ordinary link in the current tab. Its alt text supplies the link name and the reader adds the [external link cue](Reader_Discovery_And_Return.md#reader-discovery-and-return). The URL creates no document or Catalogue association. Standalone Review keeps the picture without the link.

Keep the registered `img` or `svg` path with literal slash separators and an independent alt description. The [shared fields](#shared-image-fields) record the layout and destination. **Thumb** separately assigns [document thumbnails](Media_And_Asset_Handling.md#assigned-document-thumbnails).

| Destination | Doc image value before encoding | Work image value before encoding |
|---|---|---|
| Image detail or No link | `detail` (default) or `none` | — |
| Work in Media View | `work:00392` | `work` (default) or `work:00520` for another Work |
| Catalogue document | `entry:00392` | `entry` for the pictured Work |
| Gallery in Media View | `gallery:059` followed by the separate `gallery_label` field | — |
| Ordinary document | `doc:d-20260426-164043-e14f49` | Same |
| Collection document | `doc:context:d-20260801-212422-df11f3` | Same |
| External URL | `url:https://en.wikipedia.org/wiki/Orhan_Pamuk` | — |

## Source editing

Place the caret strictly inside a supported token or select its exact range to reveal **Edit image** or **Edit link**. Editing loads stored fields. For new inline links or Catalogue row labels, selected source text supplies the label. Otherwise the destination title follows the selection until the author edits it. Edit treats reopened text as authored, even when it matches the previous title. A saved Gallery outside current direct membership stays selected until the author changes it. Apply uses the captured range, buffer revision and mounted editor to update only the dirty source. Cancel leaves the buffer intact. Save writes the complete source and awaits exact generation and fresh display. Inline, fenced and indented code, preformatted HTML and comments are inactive. Unsupported forms remain literal. [Image and link editor](../../docs-viewer/runtime/js/management/source-editor/reference-editor.js) · [Source editor ownership](Source_Editing.md)

## Catalogue Target Lookup

Choose **Work** or **Gallery** in the editor, then search by title or ID. When more than 100 targets match, the picker shows how many are visible. Use **Show more** to reveal up to 100 additional matches and move keyboard focus to the first new result. Changing the query starts again at the top of the ranked list.

Manage's `/docs/catalogue-media-targets` returns exact Work IDs, titles and `year_display` from the Working Catalogue `manage-manifest.json` and Gallery titles and direct memberships from Studio’s `galleries/report-search.json`. The `docs_catalogue_media_targets_v2` response includes `targets` and `gallery_ids_by_work`. The browser uses the same Work data for search results and the caption preview. The year is display-only. Matching, ranking and automatic link labels still use the original title and identity. Thumbnail previews use the shared rendition policy. The Source editor and Build parsers define the supported forms and exact ID syntax. [Lookup service](../../docs-viewer/services/docs_catalogue_media.py) · [Picker search](../../docs-viewer/runtime/js/management/source-editor/catalogue-media-targets.js) · [Source editor parser](../../docs-viewer/runtime/js/management/source-editor/source-token-parser.js)

## Build and Runtime Resolution

Regenerate owns the identity-only Entry. Build permits one Entry in the matching Catalogue Work document. Entry has no Source action. Build prepares ordered Catalogue references and rendering slots using adopted Work data, and the reader activates exact Work or Gallery presentations on demand. Visible Work images and inline Catalogue links use slots. A Doc image retains its own generated figure and optional destination. Build collects the pictured Work and any selected Catalogue targets and omits body slots for Related Links-only references. Export uses prepared static content. [Generated data contracts](Generated_Data_Contracts.md#catalogue-reference-and-presentation) · [Media View](Catalogue_Media_View.md) · [Token parser and renderer](../../docs-viewer/build/docs_builder/source_tokens.py)

## Catalogue Identity and Document Associations

Catalogue owns Work and Gallery identities. Work occurrences can link to exact Catalogue documents. Gallery occurrences can open Media View and contribute Gallery rows to Related Links. Context, Themes, Texts and Concepts manifest rows supply direct Work and Gallery targets for Media View. Projects follows typed Catalogue references to explicit Series and project-folder associations. These uses keep media identity and document relationships distinct. [Related Links](Related_Links.md) · [Media View link sources](Catalogue_Media_View.md#what-links-appear) · [Projects inputs](../deliveries/Subject_Retirement.md#existing-reference-inputs-for-projects)

## Document Relationships and Audit

The relationship builder handles authored document endpoints. Broken Links separately diagnoses exact document and Catalogue/media availability. Docs Media uses parsed image occurrences for asset ownership. Search excludes active Docs image tokens and Related Links-only references from ordinary text extraction. The former usage-index report is retired. [Relationship and freshness](Related_Links.md#generated-data-and-freshness) · [Broken Links](Broken_Links.md) · [Search source boundary](Reader_Discovery_And_Return.md#source-boundary)
