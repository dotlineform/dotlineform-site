---
draft: false
doc_id: d-20261128-123229-a63aaf
title: Docs Viewer Subtitles
added_date: "2026-11-28 12:32:29"
last_updated: "2026-11-28"
summary: Accepted Title authoring, subtitle display and Search labels, with the editorial migration completed across six collections.
ui_status: done
parent_id: d-20260602-160839-6d3cbb
---
# Docs Viewer Subtitles

Closed on 28 November 2026. The delivery stores subtitle wording once and lets the reading page, collection lists and Search apply their own display rules. [Current Source authoring](../reference/Source_Editing.md#title) · [Collection labels](../reference/Collections_And_Books.md#collection-subtitles)

## Current examples

- **Library.** *Jung × I Ching* uses `[[title]]` with a long `subtitle:`. The list uses the default em dash. [Jung × I Ching — Synchronicity & Archetypes over Select · Change · Reconstruct](/docs/?collection=library&doc=d-20261121-190054-070cca)
- **Texts.** *nerve (abattoir)* uses `[[title]]` with the subtitle `compressed` and inline italic in the list. The qualifier describes the adaptation and reads as part of a single work’s label. [nerve (abattoir)](/docs/?collection=texts&doc=d-20261128-115624-f71821)

## Authoring and rendering

```markdown
[[title]]
```

Use `[[title]]` where the reading-page heading should come from front matter. It renders `title:` as an H1 and the optional plain-text `subtitle:` as a separate `<small>` line. Use an authored Markdown heading where the reading-page wording or formatting is authored independently.

The list renders the main title and subtitle within one link and sorts A–Z by the main title. Keep subtitle words discoverable in collection filters and applicable Search scopes when they move out of `title:`. [Collection behaviour](../reference/Collections_And_Books.md) · [Search scopes](../reference/Reader_Discovery_And_Return.md#scope-and-eligibility)

**Living Memory chapters** support the same directive. Copy to Book carries `title:` and `subtitle:` alongside the body so a copied `[[title]]` generates the heading and optional subtitle. The flat List, Book Tree and TOC use the chapter’s `title:` alone. [Library-to-Book copy](../../docs-viewer/services/docs_book_copy.py) · [TOC projection](../../docs-viewer/services/docs_book_toc.py)

## Confirmed collection scope and list default

The delivery covers documents and standard collection lists in Library, Texts, Context, Concepts and Moments. Library and Texts provide the first editorial pilots. Living Memory is included for chapter subtitles as described above. Catalogue is outside this delivery.

Use a spaced em dash in the standard list row when a subtitle is present, as in `Title — Subtitle`. Use the existing row typography for both parts. This is the shared default in Texts too.

## Confirmed document-level list choice

| List treatment | Example |
| --- | --- |
| Em dash (default) | Jung × I Ching — Synchronicity & Archetypes over Select · Change · Reconstruct |
| Inline italics | nerve (abattoir) *compressed* |
| No subtitle | Title |

For the default em dash treatment, omit `subtitle_list_style:`.

```yaml
title: Jung × I Ching
subtitle: "Synchronicity & Archetypes over Select · Change · Reconstruct"
```

For inline italics, use `subtitle_list_style: inline-italic`. The list joins the main title and italic subtitle with a space.

```yaml
title: nerve (abattoir)
subtitle: compressed
subtitle_list_style: inline-italic
```

Use `subtitle_list_style: no-subtitle` for a title-only label. The list style controls only the label. The reading page displays the subtitle with the same `<small>` treatment for all three choices.

## Shared Title modal

The **Title** button beside **Add date** and **Directives → Title** open the same modal in all six supported collections. The modal prefills **Title** and **Subtitle** from front matter and shows **Em dash**, **Inline italic** and **No subtitle** with a live **List title** preview. Choosing **Em dash** clears the style override. Clearing the subtitle clears its wording and style fields.

**Apply** updates the front-matter fields in the Source buffer and inserts a new `[[title]]` on the first line of the body regardless of caret position. An existing standalone `[[title]]` keeps its position, including after being moved in Source. The normal **Save** persists the fields and generates the updated document and list metadata. The **List title** preview shows only the main title in Living Memory, matching its flat list. [Source directives](../reference/Source_Editing.md#title)

## Confirmed Search result labels

Use the same title and subtitle treatment in Search results as in the document’s collection list. Living Memory results use the main title, consistent with its flat List, Tree and TOC. Keep subtitle words searchable in the existing scopes with any list treatment.

Carry the optional subtitle in the existing Search index entry, using the subtitle metadata already prepared for the collection. Include `subtitle_list_style` for `inline-italic` or `no-subtitle` overrides. For em dash rows, omission of the style field selects the default. The result renderer applies the shared label rule to the loaded row. [Search index builder](../../docs-viewer/build/build_search.py) · [Result renderer](../../docs-viewer/runtime/js/shared/docs-viewer-render.js)

## Editorial migration

- Converted the Library and Texts pilots and the final two Library uses of `[[subtitle]]` to `[[title]]`. Retired the standalone subtitle directive.
- Converted 57 Library subtitles to the default em dash treatment. Of their list labels, 17 already used an em dash, five switched separators, and 35 gained the subtitle already present on the reading page. In a separate batch, replaced 423 matching H1s in Library, Moments, Concepts, Context and Living Memory. Exact-ID Working builds completed without warnings and the generated reading pages and Manage list rows were checked for all 480 documents.
- The user worked through the 63-document **Title and subtitle review** saved list. The final scan found `[[title]]` in 546 of 548 Working documents. The user accepted the two exceptions, [all the little cracks](/docs/?collection=moments&doc=d-20260215-000000-f5f727) in Moments and [nerve](/docs/?collection=texts&doc=d-20261127-100053-b77c4f) in Texts.

## Code review

The review traced a new subtitle, a style-only edit and a document without a subtitle through Source Save, generation, lists, Search and Copy to Book. [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)

- **Source and generation.** Apply uses the open buffer, and Save passes the prepared document through exact generation. The review removed repeated field decoding. Source Save and generation from external files validate the plain-text subtitle and list style at their respective input boundaries.
- **Collection lists and Search.** Lists use the loaded manifest row. Search uses prepared collection metadata on its explicit refresh and results use the loaded index row. The review removed an empty tokenization pass and fixed collection-filter invalidation after subtitle-only edits. The renderer escapes title and subtitle text.
- **Copy to Book.** Copy carries the subtitle from the Library source it already opened. The copied fields and body supply the chapter render, and navigation uses the main title.
- **Follow-up fixes.** The Title modal recognises an existing marker immediately followed by prose and shows the title-only list preview in Living Memory. JavaScript diagnostics covered markers next to prose and literal examples in code, comments and nested blocks.

## Acceptance and release

- The user confirmed successful Title authoring in Moments, reported extensive testing and approved closure. The recorded browser evidence covers that Moments check. The end-to-end Library-to-Book copy and the full list-style and viewport matrix are unverified.
- The two pilot reading pages generated the expected H1 and `<small>` line. Library Search found Jung by `reconstruct`, and an in-memory projection exercised the inline-italic Texts result and the title-only Book result. Search extraction preserved literal code examples. Focused Python and JavaScript lint, public runtime projection checks and site validation passed during implementation.
- At closeout the eligible title metadata matched between Working and the tracked site manifests for all six collections. All 93 Library subtitle rows matched the Working Search labels, and Working and tracked Library Search files were byte-for-byte identical. The Docs publication queue was empty. Site code still had uncommitted changes, and live Pages deployment was outside the closeout verification. [Release workflow](../guide/Publish_And_Deploy.md)
