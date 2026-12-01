---
draft: false
doc_id: d-20261201-130433-2485a8
title: Concept Paired Readings
added_date: "2026-12-01 13:04:33"
last_updated: "2026-12-01"
summary: Records the paired headings and readings for all 64 Concepts, their migration and the accepted reader layout.
ui_status: done
parent_id: d-20260602-160839-6d3cbb
---
# Concept Paired Readings

## Outcome

**Closed on 1 December 2026 with the author’s approval.** All 64 paired readings are in the tracked public site. The author accepted the published layout on iPad and the one-third Catalogue image in *emergence* in Manage. Physical iPhone review was deferred.

On *boundary*, the left heading shows **[Bo] boundary** and the right heading shows **䷡ The Power of the Great**. Both are H1s displayed at the reader’s H2 size. Each mark stays centred on the first line when its title wraps. A 22px gap separates the equal columns. On narrower panes the Concept opening comes first and the hexagram reading follows. [Boundary](/docs/?collection=concepts&doc=d-20260727-225608-cbb3d7)

The draw fixed each of the 64 Concept document IDs to one hexagram number. The numbered seeds preserve the initial two paragraphs for each assignment. The first draws on lived experience, the second on processes, forces or patterns. Subsequent edits belong in the individual Working Concept. [Seed readings](Concept_Hexagram_Seed_Readings.md) · [Draw and lookup](Concept_Numbers_And_Hexagrams.md)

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
6. [x] One Working Concepts build with media skipped wrote 64 documents and the Manage manifest, with zero warnings. All 75 generated Related Links targets matched their pre-build values in order. The build queued 64 Concept writes and the collection manifest. The shared stylesheet was projected and the public projection check and site validation passed. [Verification and public projection](../development/Verification.md)

## Column Styling And Acceptance

The paired opening uses the normal 80ch document width. Write two short passages of roughly equal length in the reader’s small type (0.875rem). Continue a longer essay after `[[/concepts_titles]]` in full-width, normal-size body text (1rem), before Related Links. [Source authoring](../reference/Source_Editing.md#concept-paired-readings)

Manage and Public use the same centred reading pane. Pinned Info sits below the Index so navigation stays in one place even on a wide desktop. On iPad in landscape, the document sits beside that navigation and the Concepts grid has eight columns. In portrait, the collapsed Index and grid filter sit above pinned Info, followed by the document or the four-column grid. [Accepted iPad layouts](Mobile_Layouts.md)

On *absence*, first-line alignment held at passage widths of 392px (one-line title) and 304px (wrapped title). Browser checks found equal passage widths in Manage and site-preview at 1715px desktop (392px each), 1180px landscape (390px each) and 820px portrait (381px each). Both readers stacked the passages at 920 × 820, where the pane could no longer fit two 18rem passages and their gap. The author also confirmed the side-by-side landscape layout in site-preview.

Manage and Public now use the same two panel mounts under one sidebar. The browser handles placement, pinning and compact Index disclosure. No extra data read or service call accompanies resizing or pinning. The Working hierarchy groups the 13 management reports under one excluded parent. A targeted build wrote the parent and 13 child payloads with zero warnings. All report IDs were absent from the prepared public tree. [Info panel](../reference/Info_Panel.md#reader-workflow)

## Images In Either Passage

Each passage owns the available width for Docs-owned images and Catalogue slots. A read-only render put a Docs figure before a Catalogue slot in the Concept passage and in reverse order in the hexagram reading. Both Docs figures carried the supplied alt and caption. Both Catalogue references carried the one-third left wrap and Catalogue entry destination. Live image acceptance covered the Catalogue example below. The other placements and image-detail actions were outside that live check. [Supported image tokens and placements](../reference/Document_And_Catalogue_References.md#wrap-body-text)

The author added Catalogue Work `01603` to the hexagram passage of *emergence* with **Wrap left, 33%**. In Manage, the image measured about 123px in both the 392px desktop passage and the 390px iPad landscape passage. The tide paragraph wrapped alongside it. In a 274px passage the image kept its authored proportion and the paragraph started underneath. The essay continued below both passages at all three sizes. [Emergence](/docs/?collection=concepts&doc=d-20260727-225608-55e44d)

The author chose to retain the 800, 1200 and 1600px Catalogue image widths. For Work `01603`, the published 800px WebP was 8,722 bytes. A 400px sample encoded from the original at the same settings was 3,502 bytes, a saving of about 5 KB on a first load. [Catalogue media policy](../reference/Catalogue_Media_Pipeline_Config.md)

## Implementation Review

The saved number owns the assignment. Complete generation uses the table loaded for the manifest, and exact generation uses the table already in the merged manifest. The Markdown rule groups complete top-level marker paragraphs from the document’s existing parse. Ordinary Markdown handles code examples and passages outside a complete pair. Escaping happens where authored values enter the headings. The browser lays out prepared sections and uses the existing image controls and destinations. [Redundancy and defensive behaviour review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)

Search extraction omits the structural markers and retains the reading and fenced examples. Package rendering reuses the selected manifest’s table when present and gives text exports the heading names without decorative symbols. This preserves the package exporter’s ability to omit the document’s own title from its headings list. Focused Python and JavaScript lint passed. [Source authoring](../reference/Source_Editing.md#concept-paired-readings) · [Reader behaviour](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)
