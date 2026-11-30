---
draft: false
doc_id: d-20261130-150044-0b8942
title: Concept Title Heading
added_date: "2026-11-30 15:00:44"
last_updated: "2026-11-30"
summary: Records the published Concept reading-page headings and the Safari correction for clipped title text.
ui_status: done
parent_id: d-20260607-222033-704641
---
# Concept Title Heading

**Closed on 30 November 2026 after the user published and accepted the headings.**

## Outcome

A Concept’s `[[title]]` shows its short symbol in a small tile with a theme-coloured border, followed by its assigned hexagram and authored title. Each prefix appears when supplied. The heading shows both forms together, independently of the grid’s symbol toggle. [Title directive](../reference/Source_Editing.md#title) · [Grid symbol toggle](Concept_Numbers_And_Hexagrams.md#source-projection-and-tile-toggle)

![Mockup of the trace heading with Tr in a small outlined tile, the Return hexagram and the title trace above the opening sentence.](assets/Concept_Title_Header.png)

The mockup illustrated *trace* with Return before the draw. The published *trace* carries hexagram 11, Peace (䷊). The all-broken figure appears on *unseen*, which drew hexagram 2, The Receptive (䷁). [Draw roster](Concept_Numbers_And_Hexagrams.md#draw-roster)

## Rendering And Review

The H1 takes its accessible name from the title. The hexagram’s English name and book number supply its accessible description. An authored subtitle appears beneath the heading and can stand alone when the title is empty. [Title directive](../reference/Source_Editing.md#title)

The builder prepares the heading in the by-ID document body. Shared reader CSS owns spacing, the thin tile border and wrapping at narrow widths. Document labels in lists and Search come from their existing title metadata. [By-ID payload contract](../reference/Generated_Data_Contracts.md#by-id-payload-contract)

- [x] Rebuild the Working Concepts. All 64 by-ID bodies changed and matched their assigned symbols. The collection manifest needed no write. The complete build and the exact-document dry run for *unseen* reported zero warnings. The title renderer also produced the expected headings with either or both symbols absent, retained an optional subtitle under an empty title and escaped authored text.
- [x] Compare *trace* with the mockup in both appearances. The tile, figure, title and subtitle follow the illustrated order. Chromium exposed “trace” as the H1 name and “Peace · Hexagram 11” as its description in both readers.
- [x] Inspect layout at 390 × 844, 1024 × 768 and 1440 × 900 in light and dark appearances. Public fit the heading at all three sizes. A temporary long title wrapped to four lines at phone width. Manage fit at desktop and landscape iPad widths. At 390 px its existing side panels left a zero-width reading column. The Public check supplied the queued *trace* body to a browser session using the projected site reader.
- [x] Correct the clipped first “c” in *cell* reported during Safari Manage review. Safari dropped one device pixel from its left curve when the centered reading column had a fractional width. Rounding the Concept reading measure to a whole CSS pixel restored the curve at window widths of 1024, 1440, 1441, 1727 and 1728 px. The Manage shell requests the updated stylesheet on reload.
- [x] Complete focused code review, lint the five changed Python paths and inspect the single projected CSS delta. `bin/site-code-update --check` and `bin/site-validate` passed. [Verification](../development/Verification.md)
- [x] Confirm the published result. All 64 by-ID files matched byte for byte across Working, Preview and the tracked site. The Docs publication queue contained zero pending Concept writes. In local public preview, the reader fetched the tracked *trace* body and displayed Tr, ䷊ and *trace*, followed by its authored subtitle. The H1 had the accessible name “trace” and description “Peace · Hexagram 11”. [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

**Implementation review.** Full collection generation supplies the lookup it just loaded for the manifest. Exact builds and Source Save use the table already in the merged manifest. The standalone title directive uses that table when it renders a Concept heading. Source validation owns the book-number range, and HTML escaping happens where fields enter markup. The reader needs only the generated heading and shared CSS. Search and document-package text continue to use their existing title inputs. [Source editing](../reference/Source_Editing.md#title) · [By-ID payload](../reference/Generated_Data_Contracts.md#by-id-payload-contract)
