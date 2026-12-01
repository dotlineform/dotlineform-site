---
draft: false
doc_id: d-20261201-130433-2485a8
title: Concept Paired Readings
added_date: "2026-12-01 13:04:33"
last_updated: "2026-12-01"
summary: Pair each Concept essay with two readings of its assigned hexagram, drawing on lived experience and on processes and patterns.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Concept Paired Readings

## Outcome

**Active, 1 December 2026.** All 64 paired readings were built in Working and queued for Publish. The normal document width and small passage type are agreed. H2-sized headings are ready for review. The gap, divider and background comparison, Public phone presentation and live image authoring checks remain open.

Open a Concept and read two passages together. On the left, an H1 shows the short symbol tile and Concept title. On the right, a second H1 shows the hexagram glyph and its English name. For *boundary*, the headings are **[Bo] boundary** and **䷡ The Power of the Great**. The glyph belongs only to the hexagram heading. Both sections have equal width and align at the top. The visual treatment between them is a decision for review on the implemented page. When the reading pane is too narrow, stack the complete sections in source order, essay first. Related Links follows both at full width. [Boundary](/docs/?collection=concepts&doc=d-20260727-225608-cbb3d7)

The draw fixed each of the 64 Concept document IDs to one hexagram number. The saved assignment is an authoring fact. Docs Viewer can render the pair directly from the existing fields and lookup. Each numbered section in the seed document holds the two paragraphs for that assignment. The first draws on lived experience, the second on processes, forces or patterns. Section 34 includes the full reading moved from *boundary*, followed by its companion. [Seed readings](Concept_Hexagram_Seed_Readings.md) · [Draw and lookup](../deliveries/Concept_Numbers_And_Hexagrams.md)

## Markdown Source

Keep the two passages in the same Working document. The front matter supplies `title`, `concept_symbol` and `hexagram_number`. The builder gets the glyph and English name from the lookup for that number. This abbreviated excerpt shows the source for *boundary*.

```md
[[concepts_titles]]

A boundary marks a change in what can happen. Some boundaries are only apparent after the crossing.

[[hexagram_reading]]

What has been building now has the power to move.

A taut sail can draw a boat across the wind. What the force of the wind can do depends on the angle at which it meets the cloth.

[[/concepts_titles]]

[[links|]]
```

Each marker occupies its own top-level block. `[[concepts_titles]]` opens the pair and the Concept section. `[[hexagram_reading]]` starts the hexagram section. Each passage accepts ordinary Markdown blocks. `[[/concepts_titles]]` returns subsequent content to the full reading width. An author revises the reading between the second and third markers and uses ordinary Source Save.

## Implementation And Migration

1. [x] The builder renders the two sections and H1s into the by-ID body. An empty Concept title leaves the essay and assigned hexagram heading in place. Shared reader CSS sizes and stacks the passages. [By-ID body](../reference/Generated_Data_Contracts.md#by-id-payload-contract)
2. [x] Concepts Source authors edit the front matter and both passages directly. The live Manage toolbar and Directives menu on *boundary* showed the image authoring controls and omitted **Title**. [Source authoring](../reference/Source_Editing.md#concept-paired-readings)
3. [x] The former subtitle of *trace* opens its essay. All 64 Working Concepts are free of `subtitle` and `subtitle_list_style` fields. [Trace](/docs/?collection=concepts&doc=d-20260727-225608-7893a2)
4. [x] Migrated all 64 sources. Comparison with their pre-migration source confirmed each original essay, assignment and Related Links marker, with the paired markers, reading and edit timestamp as the changes.
5. [x] Matched all 128 generated reading paragraphs to the numbered seeds. Hexagram 34 on *boundary* carries the full thunder and ram passage followed by the sail. Hexagram 11 on *trace* carries the decision and circulation passages under *Peace*. [Concept Hexagram Seed Readings](Concept_Hexagram_Seed_Readings.md)
6. [x] One Working Concepts build with media skipped wrote 64 documents and the Manage manifest, with zero warnings. All 75 generated Related Links targets matched their pre-build values in order. The queue contains 64 Concept writes and the collection manifest. The shared stylesheet was projected and the public projection check and site validation passed. [Verification and public projection](../development/Verification.md)

## Column Styling And Acceptance

Keep the reader’s normal 80ch document width and established responsive layout. Write two short opening passages of roughly equal length. A longer essay continues after `[[/concepts_titles]]` as full-width, normal-size body text, before Related Links. [Source authoring](../reference/Source_Editing.md#concept-paired-readings)

Use an ordinary document in the same reader at the same viewport as the width reference. On desktop, paired readings use the standard centred document pane in Manage and Public. The author’s five iPad Safari screenshots from the last deployment are the Public tablet reference. In landscape, Index and pinned Info share the left column, a document uses the space to their right up to its usual width, and the Concepts grid reads down eight columns. In portrait, the collapsed Index sits above full-width pinned Info, followed by the document or the four-column grid. On the grid, its filter sits alongside the collapsed Index. [Accepted iPad layouts](../deliveries/Mobile_Layouts.md)

The local Public preview reproduced those arrangements with *absence* pinned while navigating and rotating. At 1180 × 820, *absence* and *3 symbols* each used an 802px pane, with the image and caption side by side in *3 symbols*. At 820 × 1180, *clarity* occupied 784px below the pin. These checks used the published document bodies. Review the new paired body on the physical iPad once it is available there.

In Manage, *absence* at a 1715px viewport had two 392px passages with a 22px gap. At the smaller heading size, “Development (Gradual Progress)” fitted on one line. At a 1350px viewport, the passages were 304px wide and the same heading wrapped to two lines. The glyph and symbol tile were vertically centred on their respective first lines at both widths. The grid stacks essay-first when the pane can no longer fit two 18rem passages and the gap.

- [ ] **Column treatment.** At the same type size, compare a gap alone, a thin dividing line in the gap, and a pale grey background behind the hexagram section. Check the treatment on *boundary* and on a longer essay beside two short seed paragraphs, including when the sections stack.
- [x] **Body size.** Both passages use the reader’s small type (0.875rem), including when stacked. The surrounding document uses normal body type (1rem).
- [ ] **Heading size.** Review the reader’s H2 size (1.25rem) on both H1s. First-line alignment is verified for single-line and wrapped titles.
- [x] Confirm essay-first stacking and clearance below the longer passage in Manage. Complete the focused implementation review below.
- [ ] Confirm the stacked reading on Public at phone width and review line lengths on a landscape iPad.

## Images In Either Passage

Each passage owns the available width for Docs-owned images and Catalogue slots. A read-only render put a Docs figure before a Catalogue slot in the essay and in reverse order in the hexagram reading. Both Docs figures carried the supplied alt and caption. Both Catalogue references carried the one-third left wrap and Catalogue entry destination. The checks below cover live authoring and display. [Supported image tokens and placements](../reference/Document_And_Catalogue_References.md#wrap-body-text) · [Reader stylesheet](../../docs-viewer/static/css/docs-viewer.css)

- [ ] In Source, add and edit a Docs-owned image and a Catalogue Work image using their existing controls. Save and check both token families in both passages. Confirm the figures appear in the authored order with their alt text and captions. Where enabled, open Docs Image Detail and the Catalogue image’s selected destination. [Source editing](../reference/Document_And_Catalogue_References.md#source-editing) · [Document Image Detail](../reference/Document_Image_Detail.md)
- [ ] In Manage and Public, check a full-width image against the edges of its own column. Exercise left/right placement and wrapped prose as the available width changes. Image, caption and prose must stay within the passage, including when the other column is shorter. Confirm narrow columns stack the image and text, and Related Links begins below both passages.
- [ ] Try a Catalogue Work image with `placement=wrap-left` and `left_size=third` in the hexagram passage. A 33% image takes one third of that column’s available width. Read the small prose beside or below the image at desktop and landscape iPad widths. The current wrap threshold is 36rem. Use this example to decide how narrow the column can be before the text reads better below the image.

After delivery, the author can develop the seeded readings at their own pace. Revisit the type sizes, gutter, divider and background as readings grow and images are added.

## Implementation Review

The saved number owns the assignment. Complete generation uses the table loaded for the manifest, and exact generation uses the table already in the merged manifest. The Markdown rule groups complete top-level marker paragraphs from the document’s existing parse. Ordinary Markdown handles code examples and passages outside a complete pair. Escaping happens where authored values enter the headings. The browser lays out prepared sections and uses the existing image controls and destinations. [Redundancy and defensive behaviour review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)

Search extraction omits the structural markers and retains the reading and fenced examples. Package rendering reuses the selected manifest’s table when present and gives text exports the heading names without decorative symbols. This preserves the package exporter’s ability to omit the document’s own title from its headings list. Focused Python and JavaScript lint passed. [Source authoring](../reference/Source_Editing.md#concept-paired-readings) · [Reader behaviour](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)
