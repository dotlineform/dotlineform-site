---
draft: false
doc_id: d-20261130-150044-0b8942
title: Concept Title Heading
added_date: "2026-11-30 15:00:44"
last_updated: "2026-11-30"
summary: Show a Concept's short symbol and assigned hexagram alongside its title in the reading-page heading.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Concept Title Heading

## Outcome

Extend `[[title]]` for Concepts so the reading-page H1 shows the short symbol in a small outlined tile, followed by the assigned hexagram and the authored title. Use a neutral border drawn from the reader theme. The grid offers a choice of tile symbols, and the document heading shows both available forms together. [Current Title directive](../reference/Source_Editing.md#title) · [Grid symbol toggle](../deliveries/Concept_Numbers_And_Hexagrams.md#source-projection-and-tile-toggle)

![Mockup of the trace heading with Tr in a small outlined tile, the Return hexagram and the title trace above the opening sentence.](assets/Concept_Title_Header.png)

The mockup uses the saved title, symbol and opening sentence of *trace*. The completed draw assigned *trace* hexagram 11, Peace (䷊). Use that figure when comparing the generated heading to the mockup. Use *unseen* for hexagram 2, The Receptive (䷁). [Draw roster](../deliveries/Concept_Numbers_And_Hexagrams.md#draw-roster)

## Rendering And Review

Have the existing title renderer use the Concept's `title` and optional `concept_symbol` from front matter and resolve the hexagram from `hexagram_number` through the shared lookup. Render the available prefix elements inside the H1 when a title is present. Put an authored subtitle on the line beneath the heading. Use the title itself as the H1's accessible name and make the hexagram's name and book number available to assistive technology. The reading panel gives those details a place in the essay. [Concept numbers](../deliveries/Concept_Numbers_And_Hexagrams.md#reading-the-six-bits) · [Concept reading panel](Concept_Hexagram_Panels.md)

The builder prepares the heading in the by-ID document body. Shared reader CSS owns spacing, the thin tile border and wrapping at narrow widths. Document labels in lists and Search come from their existing title metadata. [By-ID payload contract](../reference/Generated_Data_Contracts.md#by-id-payload-contract)

- [x] Rebuild the Working Concepts. All 64 by-ID bodies changed and matched their assigned symbols. The collection manifest needed no write. The complete build and the exact-document dry run for *unseen* reported zero warnings. The title renderer also produced the expected headings with either or both symbols absent, retained an optional subtitle under an empty title and escaped authored text.
- [x] Compare *trace* with the mockup in both appearances. The tile, figure, title and subtitle follow the illustrated order. Chromium exposed “trace” as the H1 name and “Peace · Hexagram 11” as its description in both readers.
- [x] Inspect layout at 390 × 844, 1024 × 768 and 1440 × 900 in light and dark appearances. Public fit the heading at all three sizes. A temporary long title wrapped to four lines at phone width. Manage fit at desktop and landscape iPad widths. At 390 px its existing side panels left a zero-width reading column. The Public check supplied the queued *trace* body to a browser session using the projected site reader.
- [x] Correct the clipped first “c” in *cell* reported during Safari Manage review. Safari dropped one device pixel from its left curve when the centered reading column had a fractional width. Rounding the Concept reading measure to a whole CSS pixel restored the curve at window widths of 1024, 1440, 1441, 1727 and 1728 px. The Manage shell requests the updated stylesheet on reload.
- [x] Complete focused code review, lint the five changed Python paths and inspect the single projected CSS delta. `bin/site-code-update --check` and `bin/site-validate` passed. [Verification](../development/Verification.md)
- [ ] Reader acceptance and Publish. The 64 Working bodies are queued. After Publish, open *trace* from the tracked public preview to confirm the transferred body. [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

**Implementation review.** Full collection generation supplies the lookup it just loaded for the manifest. Exact builds and Source Save use the table already in the merged manifest. The standalone title directive uses that table when it renders a Concept heading. Source validation owns the book-number range, and HTML escaping happens where fields enter markup. The reader needs only the generated heading and shared CSS. Search and document-package text continue to use their existing title inputs. [Source editing](../reference/Source_Editing.md#title) · [By-ID payload](../reference/Generated_Data_Contracts.md#by-id-payload-contract)
