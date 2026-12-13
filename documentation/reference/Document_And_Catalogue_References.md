---
draft: false
doc_id: d-20260725-153656-516b61
title: Semantic Tokens
added_date: "2026-07-25 15:36:56"
last_updated: "2026-12-13"
summary: Document links, Concept tiles, Catalogue references and images in Source and the reader.
parent_id: d-20260424-000000-50b63f
---
# Document and Catalogue References

Source stores exact targets and the author's presentation choices. Use **Insert doc link** for an inline document link or a document shown only in Related Links. **Insert Concept link** offers the symbol tile, the current title, both together or a Related Links-only reference. Use **Add Catalogue reference** for a Work image, a Work or Gallery link, or a hidden Work/Gallery association, and **Add image** for a Docs-owned image. [Source editor](Source_Editing.md#directives) · [Related Links](Related_Links.md)

## Supported Source Forms

**Insert doc link → Related Links only** includes the selected document’s title in Source, for example `[[doc:related:concepts:d-20260727-225608-3bf2bc|fragment]]`. A scope-level reference omits the collection. The label after the pipe records the title at insertion and escapes backslashes, pipes and closing brackets. An untitled document uses the ID-only form, which is valid for any destination. The reference can sit within prose or on its own line. Build omits it from the body and resolves the ID for Related Links, so a renamed document appears there under its current title. **Inline link** writes the usual Markdown link.

### Concept links

These four presentations all address the same Concept document.

```text
[[doc:tile:concepts:d-20260727-225608-3bf2bc|fragment]]
[[doc:tile-text:concepts:d-20260727-225608-3bf2bc|fragment]]
[[doc:text:concepts:d-20260727-225608-3bf2bc|fragment]]
[[doc:related:concepts:d-20260727-225608-3bf2bc|fragment]]
```

Only Concepts support `tile`, `tile-text` and `text`. The reader shows the **Fg** tile, the tile and **fragment** together as a single link, or **fragment** alone. Each inline presentation uses the current destination metadata at generation, independently of `[[links|]]`. The label after the pipe helps the author read Source. A rename updates the rendered link while the saved source keeps its original label until the author edits the token. A missing symbol leaves a title link. A deleted destination retains a link with its saved label for the author to correct.

HTML snapshots keep the inline tile. Text and Markdown conversions of rendered package content use the full title. Standalone Review has no Working relationships and uses the saved label for visible references. [Concept picker](Source_Editing.md#concept-links) · [Relationship maintenance](Builder.md#document-relationship-maintenance)

### Catalogue references

```text
[[catalogue:media:work:00638|3 symbols]]
[[catalogue:media:work:00638:visible=false|3 symbols]]
[[catalogue:media:work:00638:related=entry|3 symbols]]
[[catalogue:media:gallery:179|details]]
[[catalogue:media:gallery:179:visible=false|details]]
[[catalogue:image:work:00638|use_work_title_caption=true&placement=left&fill_width=true]]
[[catalogue:image:work:00638|use_work_title_caption=true&placement=left&fill_width=true&open_entry=true]]
[[catalogue:image:work:03188:gallery:005|use_work_title_caption=true&placement=full&fill_width=true&gallery_label=3%20symbols]]
[[catalogue:media:work:03188:gallery:005|Explore the Gallery]]
[[catalogue:media:work:03188:gallery:005:visible=false|3 symbols]]
[[catalogue:entry:work:00638]]
```

Use a five-digit Work ID. A Gallery ID has three digits or at least four digits with no leading zero. The required Media View label is literal single-line text. The serializer escapes backslash, pipe and closing bracket. Append `:gallery:<id>` to a Work identity to select the Gallery that opens. Media links are visible by default. **Hidden** adds `:visible=false` after the complete identity and retains every selected association. Direct Gallery links also accept their existing `:visible=true` spelling. Gallery images, Series and Detail targets, numeric Concept IDs and the old three-part Catalogue text form are retired. Document Subjects and **Use document subject** are retired. [Subject retirement](../deliveries/Subject_Retirement.md)

For a Work, **Display → Inline link** with **Opens → Catalogue entry** writes an ordinary Markdown link such as `[3 symbols](</docs/?collection=catalogue&doc=00638>)`. It uses the entered **Link text**. Applying it while editing a Catalogue token replaces that token with the Markdown link. To pair a visible entry link with a Work Media View backlink, retain a separate hidden Work reference. [Media View backlinks](Catalogue_Media_View.md#what-links-appear)

**Display → Related Links only** fixes the destination to **Catalogue entry** and writes `:related=entry` on the Work reference. The entered **Link text** labels its row wherever the source has a `[[links|]]` directive. This display choice retains the Work association and omits the inline control. [Related Links](Related_Links.md#authoring-decision)

## Catalogue Image

Work image fields use canonical percent encoding and field order. The required fields are `use_work_title_caption`, `placement` and `fill_width`. Optional `summary` follows the caption choice. Left placements may append `left_size=third` or `left_size=thumbnail` after `fill_width`. A thumbnail requires `fill_width=false`. Omitted size uses half width on the left. The caption and alt come from the pictured Work. A paired image ends with `gallery_label`, the Gallery title captured on selection. The Gallery row and opener use this saved label until the author reselects the destination. **Include Work metadata** was retired and migrated out of Working source. Full metadata belongs to Entry.

**Opens → Catalogue entry** appends `open_entry=true` to a Work image. The image links to the pictured Work's exact Catalogue document. A Work image without that field opens in Media View. A Gallery-paired image uses its Gallery as the Media View destination.

### Body text beside an image

For a document or Catalogue image, choose **Left** or **Right** and set **Body text**. Put each image token on its own line with a blank line before the first paragraph. The caption and optional summary sit beside the image when space allows. **Full** places them underneath and hides the body text choices.

| Body text | Reading layout | Source placement |
| --- | --- | --- |
| **Below image** | The body starts below the complete figure. | `left`, `right` |
| **Wrap around image** | Prose starts below the caption and summary, then flows under the image at full width. | `wrap-left`, `wrap-right` |
| **In a column** | The caption, summary and following paragraphs stay together beside the image, even when the text extends below it. | `column-left`, `column-right` |

With **In a column**, write as many paragraphs as you need, including source credits and Concept links. The next image, heading, horizontal rule, list, table or other non-paragraph block ends the column. A horizontal rule (`---` on its own line between blank lines) lets you resume full-width prose. Each image starts its own section without opening or closing column tokens. Below 36rem of available reading width, the image comes first and the text stacks underneath. Reading pages and paired Concept passages each keep their own boundaries. [Reader grouping](../../docs-viewer/runtime/js/shared/docs-viewer-image-rows.js)

Both image families render optional summary emphasis and escapes with the restricted summary formatter. Docs-owned image summaries also render inline TeX. Links, HTML and other Markdown in image summaries are literal. [Summary formatter](../../docs-viewer/build/docs_builder/summary_formatting.py) · [Math syntax](Source_Editing.md#math)

### Wrap Body Text

With **Wrap around image** selected, prose flows beside a single 96px thumbnail in reading columns at least 18rem wide. In a paired Concept, each passage supplies its own reading width. A single left image set to **33%** in a Concept passage also wraps at 18rem and takes one third of the passage width after the gutter. Below 18rem the prose starts underneath. The other wrapped layouts use a 36rem threshold. [Concept paired readings](Source_Editing.md#concept-paired-readings)

To give each image its own description, put one or more paragraphs after each wrapped image. Long descriptions continue below the image. The next wrapped image and its text start together below the preceding image, caption and prose. No manual break is needed. The **Related Links** section and **Previous** and **Next** navigation span the full reading width below the final image and text.

Consecutive images with **Wrap around image** on the same side share a row in source order. You can mix document images and Catalogue images. Each caption sits under its image, followed by its optional summary in the same column. The row uses the chosen widths where space allows and shrinks the columns to fit, with an 8px gap between them. Thumbnails keep their size. A narrow reading column lets items continue on the next line. Following prose can wrap beside a partial row. A paragraph, heading, unwrapped image or change of side ends the group.

### Docs-Owned Images

```text
[[image:docs/img/example.jpg|alt=Evening%20light&placement=full&fill_width=true]]
```

In **Add image** or **Edit image**, choose **Left** to set **Image width** to **50%** (the default), **33%** or **Thumbnail**. All three support the [body text choices](#body-text-beside-an-image). **Thumbnail** caps the displayed image at 96 CSS pixels wide and hides **Fill available width**. Turn on **Image detail** to let readers open the same asset at a larger size. [Document image detail](Document_Image_Detail.md)

Use the exact registered `img` or `svg` logical path under the document's owner. Slash separators stay literal. Segments and fields use canonical UTF-8 percent encoding with uppercase escapes. Field order is required `alt`, optional `caption`, optional `summary`, required `placement`, required `fill_width`, optional `left_size` and optional `detail=true`. The placements `left`, `wrap-left` and `column-left` accept `left_size=third` or `left_size=thumbnail`. Thumbnail uses `fill_width=false`. The default half width omits `left_size`. Optional text fields are independent. Build emits an escaped figure with no caption block when both optional text fields are empty. **Thumb** separately assigns document thumbnails. [Image grammar](../../docs-viewer/services/docs_image_tokens.py) · [Media and asset handling](Media_And_Asset_Handling.md#assigned-document-thumbnails)

## Source editing

Invoke the matching Add action with the caret strictly inside a supported token or with its exact range selected to open Edit. Editing loads stored fields. For new text or hidden links, selected source text supplies the label. Otherwise the destination title follows the selection until the author edits it. Edit treats reopened text as authored, even when it matches the previous title. A saved Gallery outside current direct membership stays selected until the author changes it. Apply uses the captured range, buffer revision and mounted editor to update only the dirty source. Cancel leaves the buffer intact. Save writes the complete source and awaits exact generation and fresh display. Inline, fenced and indented code, preformatted HTML and comments are inactive. Unsupported forms remain literal. [Catalogue modal](../../docs-viewer/runtime/js/management/source-editor/catalogue-media-modal.js) · [Source editor ownership](Source_Editing.md)

## Catalogue Target Lookup

In **Add Catalogue reference** and **Edit Catalogue reference**, search by Work or Gallery title or ID. When more than 100 targets match, the picker shows how many are visible. Use **Show more** to reveal up to 100 additional matches and move keyboard focus to the first new result. Changing the query starts again at the top of the ranked list.

Manage's `/docs/catalogue-media-targets` returns exact Work IDs and titles from the Working Catalogue `manage-manifest.json` and Gallery titles and direct memberships from Studio’s `galleries/report-search.json`. The `docs_catalogue_media_targets_v2` response includes `targets` and `gallery_ids_by_work`. The browser searches those targets, ranks Gallery ahead of Work for equal scores and uses the selected identity on Apply. Thumbnail previews use the shared rendition policy. The Source editor and Build parsers define the supported forms and exact ID syntax. [Lookup service](../../docs-viewer/services/docs_catalogue_media.py) · [Picker search](../../docs-viewer/runtime/js/management/source-editor/catalogue-media-targets.js) · [Source editor parser](../../docs-viewer/runtime/js/management/source-editor/source-token-parser.js)

## Build and Runtime Resolution

Regenerate owns the identity-only Entry. Build permits one Entry in the matching Catalogue Work document. Entry has no Source action. Build prepares ordered Catalogue references and rendering slots using adopted Work data, and the reader activates exact Work or Gallery presentations on demand. Visible occurrences emit a slot. Build collects both associations before suppressing hidden slots. On a paired image the Work supplies renditions and caption, and the saved Gallery supplies the opening destination. Export uses prepared static content. [Generated data contracts](Generated_Data_Contracts.md#catalogue-reference-and-presentation) · [Media View](Catalogue_Media_View.md) · [Token parser and renderer](../../docs-viewer/build/docs_builder/source_tokens.py)

## Catalogue Identity and Document Associations

Catalogue owns Work and Gallery identities. Work occurrences can link to exact Catalogue documents. Gallery occurrences can open Media View and contribute Gallery rows to Related Links. Work and Gallery references supply backlink target IDs in the Context and Texts manifests. Projects follows typed Catalogue references to explicit Series and project-folder associations. These uses keep media identity and document relationships distinct. [Related Links](Related_Links.md) · [Media View link sources](Catalogue_Media_View.md#what-links-appear) · [Projects inputs](../deliveries/Subject_Retirement.md#existing-reference-inputs-for-projects)

## Document Relationships and Audit

The relationship builder handles authored document endpoints. Broken Links separately diagnoses exact document and Catalogue/media availability. Docs Media uses parsed image occurrences for asset ownership. Search excludes active Docs image tokens and all hidden Catalogue tokens from ordinary text extraction. The former usage-index report is retired. [Relationship and freshness](Related_Links.md#generated-data-and-freshness) · [Broken Links](Broken_Links.md) · [Search source boundary](Reader_Discovery_And_Return.md#source-boundary)
