---
draft: false
doc_id: d-20261129-154743-0136f2
title: Concepts Grid Follow-ons
added_date: "2026-11-29 15:47:43"
last_updated: "2026-11-29"
summary: Explore tile selection, symbolic browsing and shuffle for the Concepts grid.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concepts Grid Follow-ons

These proposals build on the delivered Concepts grid, its browser-owned order and exact document links. [Current Concepts browsing](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing) · [Initial delivery](../deliveries/Concepts_Collection_Grid.md)

## Landscape iPad Layout

The landscape grid delivery paired titles with two-letter Concept symbols and introduced the 800 px breakpoint for eight columns beside Index and Related Links. The delivery also records the optional six-bit code proposal. [Concepts Short Labels and Landscape Grid](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md)

## Potential Uses For Multi-Selection

Manage already has checkboxes above its tiles for collection actions. A shared reader mode could support choosing Concepts for reading together. In **Browse**, clicking a tile opens its Concept. In the proposed **Select** mode, clicking anywhere on a tile toggles its selection, and a count shows how many Concepts are selected.

**Show selected** opens a temporary list in the Index results pane. Pick words to think about together, such as *crack*, *repair* and *trace* when exploring what a repair leaves visible. The list captures the exact Concepts in grid reading order when the action is used. Open any one from the list and use **Previous** and **Next** to read through that group. [Reader navigation from Index results](../reference/Reader_Discovery_And_Return.md#search-previous-and-next)

Keep the grid arrangement, marked cells and displayed group in browser memory for the current reader session. A fresh session starts in A–Z with an empty selection. Decide how marks behave when the layout reflows before implementing selection.

## Symbolic Browsing

Give each Concept a symbol or thumbnail and offer three display modes, **Words**, **Words + Symbols**, and **Symbols**. Keep each Concept in the same grid position and preserve the current order when the display mode changes. The combined mode helps readers associate a mark with its word. In Symbols mode, the Concept title remains the tile’s accessible name.

Start with a small SVG above the word in the combined mode. This gives long labels such as *transformation* the full tile width. Keep the word-only target at **128 × 48 px** and try **128 × 72 px** for a symbol and word together. An overlay is another option when the symbol is designed with a clear area for the text.

Try a few marks with a shared vocabulary of lines, gaps, loops and arcs. *Fold* could be a line that doubles back, *trace* a line that breaks into faint marks, and *happiness* a marked arc drawn from the Catalogue’s degree sequence. Review whether each mark has a meaningful connection to its Concept and remains recognisable at tile size.

The grid could use a standalone SVG symbol or a raster thumbnail shaped by an SVG. The website thumbnail delivery records the manual handoff from the separate Blob Studio delivery and the proposed first use in Media View galleries. [Website thumbnail masks delivery](Processing_Blob_Studio_And_Thumbnail_Masks.md)

## Shuffle And Selected Positions

**Shuffle** could rearrange the Concepts in the grid, following the Catalogue’s use of shuffle for discovery. In **Browse**, this gives readers a different arrangement of words or symbols to explore. In **Select**, the marked cell positions stay fixed. Whichever Concepts land in those cells become the selected set. [Catalogue shuffle](../reference/Catalogue_Shuffle_Randomness.md)

Mark three cells and shuffle to get a chance grouping of three Concepts while keeping their positions in the grid. **Show selected** takes the Concepts occupying those cells at that moment.

Keep the Concepts in one ordered array. The document ID identifies the Concept and follows it when the array is shuffled. A mark identifies a cell. For zero-based column `x` and row `y`, a wide column-first layout uses `x * rows + y`, with eight rows per column in the complete 64-Concept grid. A row-first layout uses `y * columns + x`. Resolve the marked coordinates against the displayed order and layout when **Show selected** is invoked.
