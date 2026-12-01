---
draft: false
doc_id: d-20261201-130433-2485a8
title: Concept Paired Readings
added_date: "2026-12-01 13:04:33"
last_updated: "2026-12-01"
summary: Pair each Concept essay with two readings of its assigned hexagram, drawing on lived experience and on processes and patterns.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concept Paired Readings

## Outcome

Open a Concept and read two passages together. On the left, an H1 shows the short symbol tile and Concept title. On the right, a second H1 shows the hexagram glyph and its English name. For *boundary*, the headings are **[Bo] boundary** and **䷡ The Power of the Great**. The glyph belongs only to the hexagram heading. Both sections have equal width and align at the top. The visual treatment between them is a decision for review on the implemented page. When the reading pane is too narrow, stack the complete sections in source order, essay first. Related Links follows both at full width. [Boundary](/docs/?collection=concepts&doc=d-20260727-225608-cbb3d7)

The draw fixed each of the 64 Concept document IDs to one hexagram number. The saved assignment is an authoring fact. Docs Viewer can render the pair directly from the existing fields and lookup. Under the hexagram heading, place two short paragraphs, one drawn from lived experience and one from processes, forces or patterns. Each table supplies two sentences, giving the reader two directions to pursue. For *boundary*, retain the full existing reading as the first paragraph and add the new second reading. [Seed readings](Concept_Hexagram_Seed_Readings.md) · [Draw and lookup](../deliveries/Concept_Numbers_And_Hexagrams.md)

## Markdown Source

Keep the two passages in the same Working document. The front matter supplies `title`, `concept_symbol` and `hexagram_number`. The builder gets the glyph and English name from the lookup for that number. This excerpt from *boundary* shows where the author writes each passage.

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

1. [ ] Extend the document builder to render the two sections and their H1s into the by-ID body, using the already resolved Concept fields and hexagram lookup. Retain the existing empty-title behaviour for the Concept heading. Shared reader CSS owns column spacing and stacking according to the available reading width. [Current title behaviour](../deliveries/Concept_Title_Heading.md) · [By-ID body](../reference/Generated_Data_Contracts.md#by-id-payload-contract)
2. [ ] Remove **Title** from the Concepts Source toolbar and Directives menu. Authors can edit the front matter and both passages in Source. The paired markers replace the Concepts use of `[[title]]`; the generic title directive belongs to the other collections that use it. [Source authoring](../reference/Source_Editing.md#title)
3. [x] The former subtitle of *trace* now opens the essay. All 64 Working Concepts are free of `subtitle` and `subtitle_list_style` fields. The proposed paired layout can render both titles directly above their passages. [Trace](/docs/?collection=concepts&doc=d-20260727-225608-7893a2)
4. [ ] Migrate all 64 Working sources. Each currently begins with `[[title]]` and ends with `[[links|]]`. Preserve the assigned number, essay and links. In *boundary*, replace the handwritten hexagram H1 with `[[hexagram_reading]]` and retain the entire reading verbatim. Place the closing marker before Related Links in every document.
5. [ ] During migration, pair the entries with the same number in the two seed tables. Put them in table order as separate paragraphs between `[[hexagram_reading]]` and `[[/concepts_titles]]`. For 34, append only the second reading to the full existing passage. [Concept Hexagram Seed Readings](Concept_Hexagram_Seed_Readings.md)
6. [ ] Regenerate the Concepts collection once with media builds skipped. Confirm both readings appear under each of the 64 assigned hexagram headings. Check *boundary* for its full existing passage followed by the new reading and *trace* for its opening essay paragraph alongside the two readings for hexagram 11, *Peace*. Project and validate the shared reader changes and update the Source and reader references. [Verification and public projection](../development/Verification.md)

## Column Styling And Acceptance

Use the implemented *boundary* page to establish a readable starting layout. Start with the existing body and H1 sizes. Review the side-by-side layout at desktop and landscape iPad widths and the stacked layout at phone width. Keep the visual choices in shared CSS so authors can write into the same two sections as the design evolves.

- [ ] **Column treatment.** At the same type size, compare a gap alone, a thin dividing line in the gap, and a pale grey background behind the hexagram section. Check the treatment on *boundary* and on a longer essay beside two short seed paragraphs, including when the sections stack.
- [ ] **Body size.** Compare the current body size in both columns, `small` in both columns, and `small` only in the hexagram column with the Concept essay at its current size. Judge line length and paragraph flow at the actual column width, then decide whether the same sizes suit the stacked page.
- [ ] **H1 size.** Compare the current H1 size with a slightly smaller size for both headings. Check how *The Power of the Great* wraps and whether the symbol tile and glyph align with the text. Record the chosen heading size separately from the body size.
- [ ] Confirm the two sections stack essay-first as the pane narrows and Related Links clears the longer passage. Complete the focused [redundancy and defensive behaviour review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review), including reuse of the loaded lookup and the ownership of the fixed assignments.

## Images In Either Passage

An author can place an existing Docs-owned image token (`[[image:…]]`) or Catalogue Work image token (`[[catalogue:image:work:…]]`) in either passage. Its placement and width refer to the containing column. The current wrapped-image CSS targets figures and Catalogue slots that are direct children of the document or reading page. The public left/right layout also measures the document mount. Give the new sections the same image layout behaviour at their own width. [Supported image tokens and placements](../reference/Document_And_Catalogue_References.md#wrap-body-text) · [Reader stylesheet](../../docs-viewer/static/css/docs-viewer.css)

- [ ] In Source, add and edit a Docs-owned image and a Catalogue Work image using their existing controls. Save and check both token families in both passages. Confirm the figures appear in the authored order with their alt text and captions. Where enabled, open Docs Image Detail and the Catalogue image’s selected destination. [Source editing](../reference/Document_And_Catalogue_References.md#source-editing) · [Document Image Detail](../reference/Document_Image_Detail.md)
- [ ] In Manage and Public, check a full-width image against the edges of its own column. Exercise left/right placement and wrapped prose as the available width changes. Image, caption and prose must stay within the passage, including when the other column is shorter. Confirm narrow columns stack the image and text, and Related Links begins below both passages.
- [ ] Try a Catalogue Work image with `placement=wrap-left` and `left_size=third` in the hexagram passage. A 33% image takes one third of that column’s available width. Set the passage prose to `small` and read the lines beside the image at desktop and landscape iPad widths. The current wrap threshold is 36rem. Use this example to decide how narrow the column can be before the text reads better below the image.

After delivery, the author can develop the seeded readings at their own pace. Revisit the type sizes, gutter, divider and background as readings grow and images are added.
