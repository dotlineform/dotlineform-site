---
draft: false
doc_id: d-20261130-150044-0b8942
title: Concept Title Heading
added_date: "2026-11-30 15:00:44"
last_updated: "2026-11-30"
summary: Show a Concept's short symbol and assigned hexagram alongside its title in the reading-page heading.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concept Title Heading

## Outcome

Extend `[[title]]` for Concepts so the reading-page H1 shows the short symbol in a small outlined tile, followed by the assigned hexagram and the authored title. Use a neutral border drawn from the reader theme. The grid offers a choice of tile symbols, and the document heading shows both available forms together. [Current Title directive](../reference/Source_Editing.md#title) · [Grid symbol toggle](../deliveries/Concept_Numbers_And_Hexagrams.md#source-projection-and-tile-toggle)

![Mockup of the trace heading with Tr in a small outlined tile, the Return hexagram and the title trace above the opening sentence.](assets/Concept_Title_Header.png)

The mockup uses the saved title, symbol and opening sentence of *trace*. Return illustrates how an assigned figure would look after the draw.

## Rendering And Review

Have the existing title renderer use the Concept's `title` and optional `concept_symbol` from front matter and resolve the hexagram from `hexagram_number` through the shared lookup. Render the available prefix elements inside the H1 when a title is present. Put an authored subtitle on the line beneath the heading. Use the title itself as the H1's accessible name and make the hexagram's name and book number available to assistive technology. The reading panel gives those details a place in the essay. [Concept numbers](../deliveries/Concept_Numbers_And_Hexagrams.md#reading-the-six-bits) · [Concept reading panel](Concept_Hexagram_Panels.md)

The builder prepares the heading in the by-ID document body. Shared reader CSS owns spacing, the thin tile border and wrapping at narrow widths. Document labels in lists and Search come from their existing title metadata. [By-ID payload contract](../reference/Generated_Data_Contracts.md#by-id-payload-contract)

- [ ] After the hexagram lookup is available, build a numbered Concept with both symbols and compare the heading to the mockup. Check a long title, an optional subtitle, an empty title and Concepts with either symbol absent. Include hexagram 2, The Receptive, with its `000000` pattern.
- [ ] Review heading legibility, spacing, wrapping and accessible reading order in Manage and public preview at phone, desktop and landscape iPad widths in both appearances.
- [ ] Complete focused review and the required public runtime projection and validation. Project the generated body through the existing Publish workflow. [Verification](../development/Verification.md) · [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)
