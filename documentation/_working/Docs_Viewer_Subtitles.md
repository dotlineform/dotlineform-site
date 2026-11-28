---
draft: false
doc_id: d-20261128-123229-a63aaf
title: Docs Viewer Subtitles
added_date: "2026-11-28 12:32:29"
last_updated: "2026-11-28"
summary: Give Docs Viewer documents an authored subtitle with independent reading-page and list styles, and review existing Library titles for suitable splits.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Docs Viewer Subtitles

Keep the main heading short on the reading page while giving readers the full title and subtitle in collection lists. Store the subtitle wording once and let each surface control typography and spacing.

## Current examples

- **Library.** *Jung × I Ching* already has a short H1 and a `<small>` line beneath it. The front-matter title joins the two with an em dash. This is a good pilot for a long subtitle. [Jung × I Ching — Synchronicity & Archetypes over Select · Change · Reconstruct](/docs/?collection=library&doc=d-20261121-190054-070cca)
- **Texts.** *nerve (abattoir)* has the short H1, `<small>compressed</small>` beneath it, and `compressed` appended in the front-matter title. The qualifier describes the adaptation and reads as part of a single work’s label. [nerve (abattoir)](/docs/?collection=texts&doc=d-20261128-115624-f71821)

Library has mixed title structures, including older documents with no `<small>` line. Use the relationship between the list title, H1 and any subtitle line to find candidates for editorial review. [Library and Book Style Guide](Library_Editing/doc_styles.md#titles-subtitles-and-headings)

## Proposed authoring and rendering

```markdown
# nerve (abattoir)

[[subtitle]]
```

The author saves an optional plain-text `subtitle:` and places a standalone `[[subtitle]]` where it should appear in the body, usually beneath the authored H1. In every supported collection, the builder renders a separate line with the existing `<small>` treatment. The list renders the main title and subtitle within one link and sorts A–Z by the main title. Keep subtitle words discoverable in collection filters and applicable Search scopes when they move out of `title:`. [Collection behaviour](../reference/Collections_And_Books.md) · [Search scopes](../reference/Reader_Discovery_And_Return.md#scope-and-eligibility)

Enable the same field and directive in **Living Memory chapters**. Add `subtitle:` to the metadata copied alongside the body so a copied `[[subtitle]]` renders in the chapter. Use the chapter’s `title:` alone as its navigation label in the flat List, Book Tree and TOC. [Library-to-Book copy](../../docs-viewer/services/docs_book_copy.py) · [TOC projection](../../docs-viewer/services/docs_book_toc.py)

## Confirmed collection scope and list default

The delivery covers documents and standard collection lists in Library, Texts, Context, Concepts and Moments. Library and Texts provide the first editorial pilots. Living Memory is included for chapter subtitles as described above. Catalogue is outside this delivery.

Use a spaced em dash in the standard list row when a subtitle is present, as in `Title — Subtitle`. Use the existing row typography for both parts. This is the shared default in Texts too.

## Confirmed document-level list choice

| List treatment | Example |
| --- | --- |
| Em dash (default) | Jung × I Ching — Synchronicity & Archetypes over Select · Change · Reconstruct |
| Inline italics | nerve (abattoir) *compressed* |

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

The setting controls the list label. In both cases, `[[subtitle]]` uses the same `<small>` treatment on the reading page.

## Shared Subtitle modal

Offer the same **Source → Directives → Subtitle** modal in every collection that supports `[[subtitle]]`, including Living Memory chapters. The author edits the wording and previews both list treatments with the current title. Show **Em dash** selected for a new subtitle and show the saved treatment when editing. Choosing **Em dash** clears the style override.

**Apply** updates the Source buffer and places `[[subtitle]]` at the selected position when adding it. The normal **Save** persists the fields and generates the updated document and list metadata. [Source directives](../reference/Source_Editing.md#directives)

## Confirmed Search result labels

Use the same title and subtitle treatment in Search results as in the document’s collection list. The result uses the em dash default or the document’s inline italics choice. Living Memory results use the main title, consistent with its flat List, Tree and TOC. Keep subtitle words searchable in the existing scopes.

Carry the optional subtitle in the existing Search index entry, using the subtitle metadata already prepared for the collection. Include `subtitle_list_style: inline-italic` only in entries that use inline italics. For em dash rows, omission of the style field selects the default. The result renderer applies the shared label rule to the loaded row. [Search index builder](../../docs-viewer/build/build_search.py) · [Result renderer](../../docs-viewer/runtime/js/shared/docs-viewer-render.js)

## Delivery steps and acceptance

- [x] Agree that Search results use the same label treatment as collection lists.
- [ ] Implement the optional field and directive through the shared builder and project the subtitle into the agreed lists and Search surfaces. Check that an unlabelled document retains its ordinary row and heading spacing, and that a subtitle containing `&` renders correctly.
- [ ] Convert the Jung and *nerve (abattoir)* pilots. Review the compact H1s, subtitle layout, list wrapping at wide and narrow widths, and title sort in Manage. Search for a word moved into each subtitle and compare the result label with the collection row. Review ready output in public preview and complete the required public runtime projection and validation. [Verification](../development/Verification.md#docs-viewer-site-code-projection)
- [ ] Verify the shared Subtitle modal is available in each supported collection. Preview both list treatments for *nerve (abattoir)* and save inline italics. Check that both pilot reading pages use `<small>` and that the Jung row uses the em dash. Confirm that reopening the modal shows the saved choice and that choosing the em dash clears the inline style override.
- [ ] Verify the directive on the reading page and the shared list label in Context, Concepts and Moments.
- [ ] Check a Library-to-Book copy with a subtitle. Verify the subtitle on the reading page and the main title alone in the flat List, Book Tree, TOC and Search result label.
- [ ] Run a read-only Library scan comparing `title:`, the first H1 and any adjacent `<small>` line. Group clear matches, ambiguous splits and long H1s without a subtitle. Review candidates in context and preserve wording, headings that belong to the outline, and `<small>` used for other purposes.
- [ ] Complete the [code review](#code-review) after the pilot checks and before applying Library corrections.
- [ ] Apply agreed Library corrections in batches after the pilot. Rebuild the changed documents and preview them. Prepare Search through its existing refresh action when the subtitle changes are ready to publish.

## Code review

Trace a new subtitle, a style-only edit and a document without a subtitle through the changed code and reused helpers. Use the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review).

- **Source and generation.** Follow modal Apply, Source Save, targeted generation and fresh display in order. Check that Apply edits the buffer and that Save carries the resolved document and parsed front matter through generation. Look for repeated file loads, parsing, validation and rebuilds, including calls hidden inside reused helpers.
- **Collection lists and Search.** Check that list rendering uses the loaded manifest row, and that Search takes subtitle metadata from the prepared collection output on the existing explicit refresh. Trace one query through result rendering and check that it uses the loaded index row. Look for work repeated during rendering or performed earlier than it is needed.
- **Copy to Book.** Check that the copy carries the subtitle from the Library source it has already opened and completes the chapter write before generation. Verify that the chapter renderer uses the copied field and Book navigation uses the title supplied by its existing metadata.
- **Review findings.** Challenge extra validation, scans, fallbacks and read-backs. Record the changes made and why each retained safeguard is needed at its boundary. Rerun the checks affected by review fixes.
