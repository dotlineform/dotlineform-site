---
draft: false
doc_id: d-20260607-222033-704641
title: Source Editor Scripts
added_date: "2026-06-07 22:20:33"
last_updated: "2027-01-02"
parent_id: d-20260607-222033-647b52
---
# Source editing

Manage opens one exact Working source, keeps one complete Markdown buffer and awaits a fresh rendered document after Save. The browser owns the mounted target, draft, selection and pending files. Services own target confinement, candidate validation, writes and exact generation. [Authoring workflow](../guide/Author_And_Organise_Documents.md) · [Other document mutations](Source_Mutation_Endpoints.md)

## Follow a Save

1. **Open the target.** In the Context collection, open a document and choose **Source editor**. The edit action uses the validated detail target `{collection: "context", doc_id}`. On the collection list itself, the Source action targets its ordinary host. An invalid or loading detail cannot supply a target. The editor captures this identity at mount and retains it for reading, saving and toolbar actions.
2. **Load the complete buffer.** `GET /docs/source` resolves the configured owner and reads the exact source. The browser checks that the returned identity matches the mounted document, then sets the text and clean baseline. The rendered report remains mounted behind the editor. Source entry closes a pinned Info panel.
3. **Edit.** Change the Title, Summary or body in the same buffer. Toolbar actions use the current selection or caret. Choose existing images in Source. Import new images in the Image Catalogue. Downloads retain their native Files pending Save. **Save** becomes available when the buffer differs from the saved text or the current draft references a pending File. Undoing back to the saved text disables **Save** again once there are no pending Files referenced by the draft. On Save, the editor checks the Title field, normalizes newlines and submits the full buffer and only Files referenced by its final text. Existing Concepts accept `title: ""`. Other Source documents require a nonblank Title.
4. **Validate, persist and generate.** The service resolves the exact source, parses the candidate, prepares selected media, writes completed bytes before source, and atomically writes changed Markdown. It passes the prepared record, relationship inputs and media effects to exact generation. Generation writes the by-ID document and affected metadata, completes Links and publication handoff, and returns the committed effects.
5. **Show the result.** The management source adapter projects the committed record to Index and retained lists. The editor accepts the returned saved text as clean, including any rewritten media paths. The route owner awaits an exact fresh by-ID read and checks request, target and mode before replacing the rendered payload in the same history entry. Position stays with the document. [Source editor](../../docs-viewer/runtime/js/management/source-editor/source-editor.js) · [Save service](../../docs-viewer/services/docs_management_source_service.py) · [Committed records](../../docs-viewer/runtime/js/management/docs-viewer-management-source-adapter.js) · [Fresh display](../../docs-viewer/runtime/js/shared/docs-viewer-route-workflow.js)

## Target and session

Open **Source editor** from the displayed document's controls. In Manage, Option-clicking an eligible same-reader link also opens Source for that exact target. Catalogue Work authoring belongs to Studio and Regenerate. The mounted Source adapter owns one buffer, its clean baseline, pending Files and a buffer revision that guards modal changes. A modal opened before an intervening edit or editor replacement cannot change the new state. That revision is in memory.

**Return to doc** returns to rendered content. For a collection page, **Return to collection** resolves the configured host and can restore a matching retained caller. Dirty navigation uses the same discard decision for text and pending Files. Cancelling keeps both. While Source is open it hides the underlying rendered content without discarding its report mount. [Management action owner](../../docs-viewer/runtime/js/management/docs-viewer-management.js) · [Reader return](Reader_Discovery_And_Return.md#exact-document-navigation-and-return)

## `GET /docs/source`

Use `doc_id` and add `collection` only for a named document. The response carries `ok`, the target, complete `source_text`, a display-safe `path`, `media_options` for image/file suffixes and upload limits, and `supports_page_breaks` and `supports_title_directive` for the **Page break** and **Title** buttons.

Working resolves the exact owner, confines the direct-child Markdown path and checks the immutable front-matter ID against the request. For ordinary documents it also checks membership and parentage in `index-order.json`. Saved Draft and report rules are validated on Save, so an exactly identified source with a readiness or report problem can still be opened for correction. From the exact source the editor loads its own metadata and body together. [Target resolver](../../docs-viewer/services/docs_management_document_target.py)

## Bold

Select source text and use **Bold** on the Source toolbar. If the selection contains complete Markdown bold spans, the button removes their paired markers. It skips literal code and spans that cross a selection boundary. This works across table cells and paragraphs. To add bold, select text within one inline region, such as a paragraph, heading or table cell.

The button is disabled with no selection. After a change, Source focuses the editor and selects the edited range again. **Save** persists the edit. [Bold control](../../docs-viewer/runtime/js/management/source-editor/source-editor-bold.js)

## Centred paragraphs

Place the caret or select text within one body paragraph and choose **Centre paragraph** beside **Bold**. The button adds or removes `[[centre]]` and a space on the first line, keeping the caret or selection on the same words. [Source block detection](../../docs-viewer/runtime/js/management/source-editor/source-markdown-blocks.js) uses the same Markdown blocks as Bold and leaves front matter, headings, tables and code blocks alone.

The [Markdown renderer](../../studio/shared/python/markdown_renderer.py) applies the alignment to the paragraph before parsing inline formatting. Search reads the text without the prefix. The [shared styles](../../docs-viewer/static/css/docs-viewer-panels.css) centre the text within its available width. Combine `[[centre]]` and `[[shade]]` in either order. [Source example](../guide/Source_Editor_Help.md#body-text)

## Margin notes

The [Margin button](../../docs-viewer/runtime/js/management/source-editor/source-margin.js) wraps one or more complete paragraphs in standalone `[[margin]]` and `[[/margin]]` lines. The following body paragraph anchors the note. A second press removes the markers in place. [Source example](../guide/Source_Editor_Help.md#margin-notes)

[Source Save](../../docs-viewer/services/docs_management_source_service.py) checks the complete candidate before writing. The [same parser](../../docs-viewer/build/docs_builder/marginalia.py) checks direct builds before token resolution. Notes allow text, line breaks, Markdown italics and bold. The renderer escapes text and emits only `<br>`, `<em>` and `<strong>` inside each paragraph. Links, images, authored HTML and other directives stay in the body. Keep notes outside panels and paired Concept passages and within one page. Fenced examples stay literal. Reader HTML and static HTML exports retain each note once. [Search](../../docs-viewer/build/build_search.py) excludes the whole block on refresh.

The [reader](../../docs-viewer/runtime/js/shared/docs-viewer-marginalia.js) separates notes before grouping images. At a reading width of 44rem or more, a document with notes reserves 25% for the right margin and 3% for the gutter, including pages without notes. A long note displaces the next note while the body flows continuously. Related Links and page navigation clear both columns. Below 44rem the margin disappears and prose regains the full width. [Image wrapping](Document_And_Catalogue_References.md#wrap-body-text)

## Bullet lists

The [Markdown renderer](../../studio/shared/python/markdown_renderer.py) uses the marker that starts each unordered list to set a class on its `<ul>`. Each list, including a nested list, has its own style. The [shared styles](../../docs-viewer/static/css/docs-viewer-panels.css) give `-` the same open circle as a horizontal rule and `*` a filled disc. The `+` marker keeps the browser’s default. [Source examples](../guide/Source_Editor_Help.md#body-text)

## Shaded paragraphs

Type `[[shade]]` followed by a space at the start of a body paragraph. The [Markdown renderer](../../studio/shared/python/markdown_renderer.py) removes the prefix from the paragraph before parsing inline formatting and adds a class to the existing `<p>`. The same pass gives Search the paragraph text without the marker. Mid-paragraph mentions, headings and code examples stay literal.

The [shared styles](../../docs-viewer/static/css/docs-viewer-panels.css) tint the full paragraph in the reader, Review and static HTML. Text stays aligned with the surrounding prose. Adjacent shaded paragraphs have a smaller gap. [Source example](../guide/Source_Editor_Help.md#body-text)

## Ending a wrap

Put `[[clear]]` on its own line between blank lines to resume full-width text below a left or right image, its caption or a wrapped table. It also ends an [image column](Document_And_Catalogue_References.md#body-text-beside-an-image) before another paragraph. For example, the following list starts below the picture even when the introduction is short.

```md
A short introduction beside the picture.

[[clear]]

1. The first step
2. The second step
```

The Markdown renderer turns a standalone top-level marker into an empty block with `clear: both`. It adds no heading, visible rule or Search term and leaves Concept passage associations intact. Inline mentions and code examples stay literal.

## Horizontal rules

Place a rule on its own line with a blank line on either side. **Plain** uses Markdown `---`. The other choices use native HTML, for example `<hr data-rule="circle-fade">` for **Circle and fade**. **Short rule**, **Faded ends** and **Open circle** use `short`, `fade` and `circle` respectively.

The [chooser](../../docs-viewer/runtime/js/management/source-editor/horizontal-rule.js) recognises these five forms at the caret or on an exact selection. The samples share the [reader styles](../../docs-viewer/static/css/docs-viewer-panels.css). Each rule starts a new passage for [Concept associations](Related_Links.md#concept-associations). Use `[[clear]]` to end a wrap within the same passage.

## Math

In the document body or the **Summary** field of a Doc image or Work image, write inline TeX between single dollar signs, such as `$x^2$`. For a display equation in the body, put `$$` on the line above and the line below the TeX. Keep the expression together without an intervening blank line. Escape a literal dollar as `\$`. Use backticks to show the TeX source as inline code.

In a table cell, use `\lvert` or `\rvert` for vertical bars so the Markdown table can still separate its columns. Save or rebuild the document to generate native MathML for the reader. A conversion failure identifies the document and the expression to review. [Build design](../design/Docs_Viewer_Math_Rendering.md)

## Directives

The Source toolbar groups buttons by task. Hover over a button to see its name. When the toolbar needs another row, each group stays together.

- **Document** includes Return to doc, Return to collection when available, and Save Markdown source. A Book chapter uses Table of contents for the collection button.
- **Formatting** includes Bold, Centre paragraph, [Margin](#margin-notes), Add date and Title.
- **Media** includes Insert image, Add file and Insert icon.
- **Links** includes Insert link, Insert Concept link and Insert related links.
- **Structure** includes Insert panel, Table options, Insert horizontal rule and Page break.
- **External editor** contains Open in VS Code, which opens the saved file.
- **Help** opens [Source editor help](../guide/Source_Editor_Help.md) in a new tab. This link leaves the selection and unsaved text in place.

The local Docs service renders the guide at `/docs/help/source/` when management is enabled. Edit the Markdown in the repository and reload the help tab to see changes. No Working document or rebuild is involved.

The editor shows **Title** and **Page break** only where supported. A toolbar action captures the selection and buffer revision before opening a dialog. **Apply** updates the buffer and **Save** persists it.

| Control | Effect in source |
| --- | --- |
| **Insert image** / **Edit image** | Choose a Work or Doc image, its layout and its destination. [Image and link editor](#insert-images-and-links) |
| **Insert link** / **Edit link** | Link prose to a document, Work or Gallery, or add an individual Related Links-only reference. |
| **Add file** | Insert or edit an exact download reference. The editor holds a new File until Save. [Media intake](Media_And_Asset_Handling.md#add-a-new-image-or-download) |
| **Insert Concept link** / **Edit Concept link** | Select a Concept and choose **Tile**, **Tile + text**, **Text link**, **Selected text** or **Related Links only**. Place the caret inside a tile, title or Related Links-only Concept reference or select it exactly to change its destination or display. [Concept links](#concept-links) |
| **Insert panel** / **Edit panel** | Wrap selected Markdown or insert an empty panel. Edit the settings or remove the surrounding markers at the caret. [Panels](#panels) |
| **Table options** | Edit the selected table’s column widths and text styles, rules, header row, shading, text size and detail view. [Table options](#table-options) |
| **Insert horizontal rule** / **Edit horizontal rule** | Choose a sample to insert a rule or restyle the one at the caret. [Horizontal rules](#horizontal-rules) |
| **Insert related links**, **Insert icon** | Insert `[[links|]]` or an editable icon stem. [Related Links](Related_Links.md#authoring-decision) · [Icons](Icon_Tokens.md) |
| **Title** | Edit the title, optional subtitle and list style, and place the standalone `[[title]]` on the reading page. [Title](#title) |
| **Page break** | Insert a standalone `[[pagebreak]]` at the caret in Context, Themes, Concepts, Moments, Library or Texts. [Authored page breaks](Reader_Discovery_And_Return.md#authored-page-breaks) |

[Toolbar groups and actions](../../docs-viewer/runtime/js/management/source-editor/source-toolbar.js) · [Directive insertion](../../docs-viewer/runtime/js/management/source-editor/directive-actions.js)

Place the caret between top-level Markdown blocks before choosing **Page break**. When typing `[[pagebreak]]` by hand, put it on its own line with a blank line on either side. Keep code examples in a code block to display the directive literally.

Edit a document’s optional `summary` field in front matter and write its opening in the Markdown body. [Document summary](Builder.md#document-summary)

### Insert images and links

The picture and chain buttons open the same editor. You can change the type of reference in section 1.

- **Insert image** (picture) starts with **Image → Work → This Work in Media View** and uses the Work title and year as the caption. New images start on the **Left** at **50%** with **Fill available width** selected and body text **Below image**. Choose **Doc image** for a picture from the Image Catalogue.
- **Insert link** (chain) starts with **Inline link → Document**. Click **Choose Document…**, search by title or ID, select the result and press **Choose**, then **Insert**. Selected words supply the initial search and link text. With no selection, the link uses the document title.

Place the caret inside a token or select it exactly to restore its saved choices with **Edit image** or **Edit link**. The other button is disabled there to prevent inserting a reference inside the token.

1. **What do you want to create?** Choose **Image**, **Inline link** or **Related Links only**. The last option adds a document, Work or Gallery to the generated list and leaves the body clear. **Insert related links** separately places the generated section.
2. **What does it describe?** Choose an existing Doc image from the Image Catalogue, a Work or Gallery from the Catalogue collection, or a document. Each search opens in place of the editor. Search Works by title or ID. The results show the title and display year together, for example *kylie structure 1 · 2023*. Click a result and press **Choose**. In a document, Work or Gallery search, you can also use the arrow keys and Enter. Escape returns to the draft. Use **Change…** to replace a selection.
3. **What does it link to?** A Doc image defaults to [Image detail](Document_Image_Detail.md). Choose **No link** for a static picture, or search for a Work, Gallery or document. For a single Doc image, choose **External URL** and paste the full web address. A Work image can open the pictured Work in Media View, its Catalogue document, another Work in Media View or a document. An inline Work reference can also name one of the Work’s Galleries. A Related Links-only Work opens the Catalogue document. A Related Links-only Gallery opens Media View. Edit **Row label** for either. [All source forms](Document_And_Catalogue_References.md#supported-source-forms)
4. **What does it look like?** For an inline link, edit **Link text** and select **Small text** or **Show destination icon** independently. Leave both off for a plain prose link. For an image, **Title** introduces the commentary in semibold at body size. **Caption** sits below the picture in small italic type. **Use Work title and year as caption** shows a read-only preview for the pictured Work. Untick it to edit or clear the caption. Choose **Left**, **Centre** or **Right** for 50%, 33% or Thumbnail. **Centre** and **Full** put text below the picture. **Left** and **Right** offer three [body text layouts](Document_And_Catalogue_References.md#body-text-beside-an-image). Expand **Alt text and summary** for a single Doc image, or **Summary** for a Work.

Type formatting directly in **Summary**. For example, `3<sup>rd</sup>` raises the letters and `H<sub>2</sub>O` lowers the number. Doc images and Work images share the same [image summary formatting](Document_And_Catalogue_References.md#image-summary-formatting).

To show a catalogued detail and open the whole picture, choose **Image → Work** and find the detail, for example *kylie structure 1.1* (`03058`). Select **Another Work in Media View → Search Works…**. The picker starts with the previous search or, after an exact ID search, the detail’s title. Shorten the query if needed. Choose *kylie structure 1* (`00520`) and check the two IDs before applying. **Change…** in section 3 replaces the destination and keeps the picture in section 2. [Multiple Doc images](Media_And_Asset_Handling.md#add-a-new-image-or-download)

**Insert** or **Apply** writes one change into the captured Source range. A Related Links-only document reference follows selected prose. **Edit link** also reopens links to a Work’s Catalogue document. Existing Markdown links remain editable directly in Source. Cancel leaves the original Source untouched. **Save** persists the changes. [Editor](../../docs-viewer/runtime/js/management/source-editor/reference-editor.js) · [Draft and source choice](../../docs-viewer/runtime/js/management/source-editor/reference-draft.js)

### Title

In Library, Texts, Context, Themes, Moments and Living Memory, choose **Title** beside **Add date** on the Source toolbar. **Title** starts with the current front-matter title. Enter an optional **Subtitle** and choose **Em dash**, **Inline italic** or **No subtitle** for the list label. **List title** previews the label as you edit. **Apply** updates the front matter and inserts a new `[[title]]` on the first line of the body, just below the front matter. If the body already contains a standalone `[[title]]`, **Apply** leaves it where it is. A new `subtitle:` goes immediately below `title:`. **Save** generates an H1 from `title:` with a small line beneath it when `subtitle:` is present. [Collection labels](Collections_And_Books.md#collection-subtitles)

The **List title** preview in Living Memory shows the main title only, matching its flat list. Move the standalone `[[title]]` in Source if a piece opens with content before the heading. To convert an existing Markdown heading and subtitle in place, replace them with a standalone `[[title]]`. A handwritten Markdown heading remains available when the reading-page wording or formatting is authored independently.

### Concept links

Choose **Insert Concept link** on the Source toolbar. The 8 × 8 grid reads A–Z down each column, with the symbol, title and Palace colour from the Concepts collection. Click a tile or use the arrow keys to select it. Choose an option beneath the grid, then **Insert link**. The [picker](../../docs-viewer/runtime/js/management/source-editor/concept-link-modal.js) reads the Working Concepts manifest once on first use in this Source session.

Choose **Association** separately for each visible Concept link. **Automatic** uses all visible Works and Galleries in the passage, or the document when there are none. **Document** always creates a document association. **None** keeps the link clickable without recording an association. Edit a tile or title in the grid and an inline Concept in **Edit link**. Both restore the choice on reopening. Changing the display keeps the choice while the link remains visible.

An H1, H2, horizontal rule or image Title begins a passage. H3, H4 and image captions leave it intact. To associate a Concept with a Work in the passage and also list it on the document, keep the visible occurrence on **Automatic** and add a second occurrence as **Related Links only**. [Passage rules and backlinks](Related_Links.md#concept-associations)

**Tile** is the default. It inserts a small, neutral symbol in the line of text. **Tile + text** shows the tile followed by the Concept’s current title as one clickable link. **Text link** shows the title alone. These three choices replace selected prose. **Related Links only** preserves selected prose and adds the reference after it. It contributes to the relationship even on pages without a Related Links section.

**Small text** affects the label only. Tiles keep the same size as in Related Links. For a new link, the checkbox starts checked for **Tile + text**, unchecked for **Text link** and **Selected text**, and disabled for **Tile** and **Related Links only**. Switching displays in the open picker remembers your choice for each one. Editing an existing link restores its saved size.

To use your own words, highlight them in Source, choose **Insert Concept link**, pick a Concept and select **Selected text**. For example, select *waiting for something to happen* and pick *waiting*. The whole phrase becomes one link and keeps its wording if the Concept title changes. Surrounding spaces stay outside the link. This option is disabled at the caret, for a blank selection and when editing a token.

**Edit Concept link** restores the selection and display, including for Concept references inserted with **Insert link → Related Links only → Document**. **Apply** replaces the token in place. **Cancel** leaves the buffer unchanged. **Selected text** creates the same inline document link as **Insert link → Document**. Reopen it with **Edit link** to change the wording or destination, use small text or show the destination icon. [Source forms](Document_And_Catalogue_References.md#concept-links)

### Concept paired readings

Edit a Concept’s `title` and `concept_symbol` in front matter. Its saved `hexagram_number` supplies the glyph and English name for the second heading. An existing Concept with `title: ""` opens directly on its essay and keeps its assigned hexagram heading. The tile still opens that document by ID. [Concepts browsing](Reader_Discovery_And_Return.md#concepts-collection-browsing)

Put each marker in its own top-level paragraph, with a blank line around it. Write the Concept opening after `[[concepts_titles]]` and the hexagram reading after `[[hexagram_reading]]`. Aim for two short passages of roughly equal length so they can be read together. Both use the reader’s small type. Close the pair with `[[/concepts_titles]]`. Continue a longer essay below that marker in ordinary paragraphs, which use the full document width and normal body type. Place `[[links|]]` after the continuation.

Edit both passages and the continuation as ordinary Markdown and choose **Save**. Use **Insert image** or **Insert link** in either passage. [Images and placement](Document_And_Catalogue_References.md#body-text-beside-an-image)

### Panels

Choose **Insert panel** with the caret in the document body or with Markdown blocks selected. Set an optional plain title and choose **Full**, **50%** or **33%**. For the two smaller widths choose **Left** or **Right**. **Apply** wraps the selection or places the caret inside an empty panel. The contents remain ordinary Markdown in the editor. The caret can address both an inline reference and its enclosing panel through their respective toolbar buttons.

**Edit panel** changes the opening line. **Remove panel** unwraps the Markdown and removes the title. The browser works from the captured buffer revision. No separate request or panel record is needed. [Panel markers](../../docs-viewer/runtime/js/management/source-editor/panel-markers.js) · [Panel editor](../../docs-viewer/runtime/js/management/source-editor/panel-modal.js)

Write `:::panel` and `:::` on their own lines. The opening marker takes an optional `width=half` or `width=third`, followed by `position=left` or `position=right` (default right), then an optional double-quoted `title`. The editor escapes quotes and backslashes in titles. A complete top-level pair creates a panel. Nested pairs and unfinished markers stay literal. Titles render as text outside the outline. The Markdown pass groups consecutive panels in source order, up to three per row. An intervening block ends the row. A panel on its own uses its saved placement. [Examples](../guide/Source_Editor_Help.md#panels) · [Markdown rendering](../../docs-viewer/build/docs_builder/panels.py)

The reader, Review and static HTML use the same [panel styles](../../docs-viewer/static/css/docs-viewer-panels.css). Side panels and pairs need a reading width of 36rem, triples need 40rem. Narrower layouts stack in source order. A body heading or horizontal rule clears the float. Images inside a panel use the panel’s own width. Search keeps panel titles and contents and omits paired markers on its next build.

The [Source lookup](../../docs-viewer/runtime/js/management/source-editor/source-token-lookup.js) shares active text ranges between inline references and panel markers for each buffer revision. Fenced examples stay literal. The editor checks the captured range before replacement so an edit cannot overwrite a later change. The builder escapes the label and excludes its attributes from link and media discovery. Grouping uses the document’s existing Markdown pass. A static export reads the shared panel styles once for both HTML layouts.

### Table options

In Source, place the caret anywhere in a standalone Markdown table or select the table, then choose **Table options**. The dialog opens with the table’s existing settings.

**Table width (%)** accepts a whole number from 1 to 100, initially 100. **Placement** offers **Left** (the default), **Centre** and **Right**. Tick **Wrap text** to let the following text flow alongside a left- or right-aligned table. **Centre** disables wrapping. Switching back to either side before applying restores the checkbox’s previous setting. When the reading column is narrower than 40rem, the table uses the full available width and text follows below. Table Detail uses its own full viewport at every width.

**Caption** is optional plain text. It appears below the table in the same style as an image caption. The renderer uses an HTML `caption` inside the table so it stays with the cells in the reader and Table Detail. A separate paragraph in the source remains ordinary prose.

For **Relative widths**, enter one positive whole number per column, separated by spaces. Both `20 40 40` and `1 2 2` give the last two columns equal space within the chosen table width. A blank field uses automatic column sizing.

**Bold columns** and **Large-text columns** each accept a space-separated list of column numbers, counting from 1 on the left. Enter `2 4` to style the second and fourth columns, or leave the field blank. A column can use both styles. Bold and large text (1.375rem) apply to body cells in the reader and Table Detail. With **First row is a header** turned off, the first row also receives the column styles.

**First row is a header** starts on. Turn it off when the first row contains data. The builder renders that row as ordinary cells in the table body, preserving its text, inline formatting and column widths. In Table Detail it scrolls vertically with the other rows. **Horizontal rules only** keeps the horizontal lines and removes vertical borders, including the outside edges, in either view.

**Vertically centre body cells** centres each body cell’s contents within its row, both in the reader and in Table Detail. Leave it unchecked for the default top alignment. The header keeps its usual alignment.

**Shade first column** shades the first cell in each body row, including the first row when the header is off. **Small text** uses the reader’s small type size (0.875rem) for the inline table. Table Detail uses normal body size. Horizontal rules, shading and small text are independent and start off.

Select **Enable detail view** to give the reader an Open button. This enables **Table title**. A blank title uses “Table”. **Apply** updates the comments above this table in the current buffer. Restoring all defaults removes the table options. **Cancel** discards the modal edits. **Save** persists the buffer and rebuilds the document.

For hand editing, place the options comment immediately above the table. For example, choosing **Right** and ticking **Wrap text** on a half-width table gives `<!-- dotlineform:table width="50%" placement="wrap-right" -->`. The hexagram assignments table uses `<!-- dotlineform:table bold-columns="2" large-columns="4" small-text horizontal-rules center-body-vertically -->`.

Put the optional attributes in the order `width`, `placement`, `caption`, `widths`, `bold-columns`, `large-columns`, followed by the chosen flags from `shade-first-column`, `small-text`, `horizontal-rules`, `center-body-vertically` and `no-header`. Include the percent sign in `width`. Placement values are `left`, `center`, `right`, `wrap-left` and `wrap-right`. Use HTML entities for special characters in the caption, including `&quot;` for double quotes. Column weights use colons, such as `widths="20:40:40"`. Column numbers use spaces. The separate `<!-- dotlineform:table-detail title="Theorems" -->` comment can go immediately before or after the options.

The local editor uses the bundled markdown-it 15.0.3 block parser to locate the table and count its columns in unsaved text. The shared Python renderer owns generated output. The reader applies width and placement to a wrapper around the inline table and its Open control. Manage places its temporary resize handles on the first data row when the header is off. [Table options](../../docs-viewer/runtime/js/management/source-editor/table-options.js) · [Shared Markdown renderer](../../studio/shared/python/markdown_renderer.py)

### `GET /docs/document-link-targets`

The first document search in the shared editor makes a Working lookup. Repeating the search reuses those targets. Editing a saved document reference uses its existing ID and label until you choose a replacement. The service reads exact ordinary Index members and direct-child named collection sources to extract identity and stored title. `docs_document_link_targets_v3` supplies `collections` and `documents`, each document with its exact target and title. Generation builds the reader URL from that identity. The picker displays configured collection titles in the filter and result rows. It uses the collection ID for filtering and the selected target for insertion. Search matches the document title or ID. Drafts and excluded documents can be chosen. Source Save and Build handle the authored link and its relationship effects. [Picker service](../../docs-viewer/services/docs_document_link_targets.py) · [Picker UI](../../docs-viewer/runtime/js/management/source-editor/reference-picker.js)

### Image Catalogue

[The picker](../../docs-viewer/runtime/js/management/docs-viewer-image-picker.js) loads `GET /docs/image-catalogue` on open. The browser builds the reference from the document’s configured `img` or `svg` prefix supplied by `GET /docs/source`, its mounted document ID and the selected logical filename. The picker only selects existing images. The separate Image Catalogue owns import, inspection and management. Save records each document’s distinct uses. [Catalogue controls and storage](Media_And_Asset_Handling.md#image-catalogue-import)

The catalogue and picker filter the loaded records by one assigned collection or use the global **All images** and **Unused** lists. Search applies within that choice. A new import carries the active collection ID or an empty string. The assignment is independent of the destination document, and only the Image Catalogue offers the row menu to change it.

The [local routes](../../docs-viewer/services/docs_management_routes.py) share the `/docs/image-catalogue` prefix. `GET /preview` serves only a named prepared file. For a replacement upload, `POST /import` requires the stem and explicit replacement choice and retains the saved assignment. `POST /prepare` reads the current managed original by stem and applies the confirmed resolution choice. `POST /attach-original` stores a source for an image missing its original. `POST /metadata` updates the display name or collection. `POST /rename` changes the shared filename and `POST /delete` removes a confirmed unused entry.

**Show in Finder** uses the existing `POST /docs/open-local-target` route. Manage combines the catalogue’s Docs-relative root and the selected record’s original path into a `docs:` target. The local service resolves the target inside the configured Docs root and asks Finder to select the file. [Image change handling](../../docs-viewer/services/docs_image_changes.py)

`POST /duplicate` takes `stem` and `new_stem`. The browser checks the proposed name against the loaded catalogue. The service resolves both names against the saved catalogue and copies the selected files to new paths under the configured catalogue root before saving the new record. It performs no image processing, document reads, usage updates or publication work. The initiating tab selects the returned record and other open catalogue tabs receive the addition. [Duplicate an image](Media_And_Asset_Handling.md#duplicate-an-image)

Choose a distinct stem when importing a different image for just one occurrence. Confirming **Replace** changes all saved uses immediately, independently of the current draft. An open Source buffer keeps its text. Complete edits in affected documents before a filename or format change to avoid saving an old path. [Changing a shared image](Media_And_Asset_Handling.md#changing-a-shared-image)

### `POST /docs/source/media`

For a new download, send the exact target, `media_kind` set to `file` and the basename as JSON to receive `media_identity`. The service checks the configured media owner and filename and supplies the identity needed for the reference. Bytes stay in the browser until Save. Presentation-only editing reuses the current identity. The separate `POST /docs/thumbnail` owns list artwork. [Identity and processing service](../../docs-viewer/services/docs_source_media_service.py) · [Thumb](Media_And_Asset_Handling.md#assigned-document-thumbnails)

## `POST /docs/source/save`

Every Save uses multipart. `metadata` contains the exact target, string `source_text` and `media` array. Each download supplies `media_kind` set to `file` and boolean `replace`. Ordered `file_0`, `file_1` and subsequent parts supply bytes and basenames. Text edits and catalogue image insertions without downloads send an empty media array. Limits are 64 MiB per file and combined, 1 MiB metadata and 1 MiB multipart overhead. [Upload parsing](../../docs-viewer/services/docs_source_media_upload.py)

Candidate validation binds the parsed front matter to the fixed request identity, checks readiness and report rules, normalizes supported metadata and retains field spans. The configured owner decides collection membership. Ordinary Index placement belongs to the separate order file. Save can adopt active foreign document-owned media and use the rewritten body without parsing the front matter again. It compares the prior saved body with the final body to select media effects. Save sets `last_updated` when the normalized body, Title or Summary changes. Edits to other fields and same-identity media replacements preserve the saved timestamp when those content values stay the same. [Timestamp and identity](Document_Identity.md#date-provenance) · [Media adoption](Media_And_Asset_Handling.md#source-save-media-adoption)

The success payload includes `source_text`, `source_saved`, `generation_complete`, `publication_handoff_complete`, `committed_document` and `rebuild`, with media effects where applicable. If the saved [Image Catalogue uses](Media_And_Asset_Handling.md#using-a-catalogue-image) change, `image_use_changes` supplies the collection, document ID and new list of stems. An empty list clears an entry. Captions, alt text and placement belong to each occurrence and can change independently. Generation uses completed source/metadata and selected effects. Search and Recent retain their saved files. Publish later applies queued effects. [Exact generation and queue](Builder.md#docs-build-flow)

### If Save stops

| Last confirmed phase | What remains to do |
| --- | --- |
| Candidate validation or preparation failed | Correct the draft, file or destination. The editor retains the unsaved text and pending Files. An error during media persistence can have completed individual file effects. |
| Source saved, generation incomplete | The returned source becomes the clean baseline. Correct the generation error and use exact **Rebuild** for the saved source. |
| Local generation complete, handoff incomplete | Inspect the reported phase and completed effects. Address the queue or Working media error at its owner. Rebuild can regenerate from saved source, but it cannot reconstruct a previous before/after media comparison. |
| Save and generation confirmed, fresh read/display failed | The saved source and generated output remain complete. Reload the reader to fetch the current document. The report or list can also show a separate projection error. |

[Media failure and queue ordering](Media_And_Asset_Handling.md#saved-ownership-and-exact-removals) · [Rebuild request](Source_Mutation_Endpoints.md#post-docsrebuild-document)

## Local links and external editor

In Manage, a complete unambiguous path under a configured Projects or Docs root can paste into ordinary prose as a portable `dlf-local:` link. Literal code, mixed text and paths outside the configured roots keep ordinary paste behaviour. Paste edits the buffer. A rendered link uses `POST /docs/open-local-target`, whose confinement and existing-file checks own Finder activation. [Paste owner](../../docs-viewer/runtime/js/management/source-editor/local-folder-links.js) · [Activation owner](../../docs-viewer/services/docs_local_links.py)

**Open in VS Code** sends the exact target and `editor: "vscode"` to `POST /docs/open-source`. The opener checks the configured source path and file existence and can open a file with invalid front matter for repair. The default Markdown editor action uses the configured app or the local system opener. External Markdown edits follow explicit exact Rebuild. [Local opener](../../docs-viewer/services/docs_management_source_service.py) · [External edits](Source_Organisation.md#explicit-external-edit-and-media-rebuilds)

[Design rationale](../design/Source_Editing_And_Document_Mutation.md) · [Source acceptance and follow-ons](../deliveries/Source_Editor_And_Token_Modals_Delivery.md#later-source-handoff)
