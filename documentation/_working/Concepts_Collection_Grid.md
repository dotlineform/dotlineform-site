---
draft: false
doc_id: d-20261129-112715-efa282
title: Concepts Collection Grid
added_date: "2026-11-29 11:27:15"
last_updated: "2026-11-29"
summary: Present the 64 Concepts as an alphabetical word grid, with eight columns on wide panes and a reading order that adapts to smaller screens.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concepts Collection Grid

## Outcome

Present the 64 Concepts together as a word index. The complete collection forms an 8 × 8 grid on a wide pane, echoing the 64 hexagrams of the *I Ching*. A reader can see the collection as a whole and open any Concept from its word tile. Working and the published data in site preview both contain all 64 entries. The grid delivery is proposed. The author is holding Deploy Public while the Concepts and grid are reviewed.

## Layout And Reading Order

| Pane | Layout | A–Z reading order |
| --- | --- | --- |
| Wide | 8 columns and 8 rows for the complete collection | Down each column, then right to the next. The first column runs from *absence* to *chance*, and the second starts with *clarity*. |
| Intermediate | 4 columns | Left to right across each row, then down. |
| Compact | 2 columns | Left to right across each row, then down. |

Use **8:3 width to height** as the design target, starting at **128 × 48 px** with **8 px** gaps. At those dimensions the complete grid is about **1,080 × 440 px**. Keep cells at least 48 px high. Let available content-pane width choose the column count, sizing for the full label *transformation* and its horizontal padding at the normal text size. The grid needs a wider measure than the current report cap to reach eight columns at the target size. Verify the label and focus treatment in the actual pane. [Current report styles](../../docs-viewer/static/css/docs-viewer-reports.css)

Show the main Concept title in each tile. Show every match on one grid and keep the existing filter. The grid opens the same exact document routes as the collection list. Keyboard focus follows the displayed A–Z reading order at each width, and Back returns to the invoking tile and retained filter. [Collection browsing and return](../reference/Reader_Discovery_And_Return.md#collection-list-preparation)

## Proposed Scope And Ownership

Use the same A–Z grid for browsing in Public and Manage. Keep **Last added** available through the existing list in both readers. Manage can use its existing list for authoring actions on checked documents. Confirm the list treatment when approving implementation. [Standard collection actions](../reference/Collections_And_Books.md#standard-collection-actions)

The shared browser-side collection report owns the grid. It can use the manifest and sorted, filtered rows it already has, together with the available pane width and existing navigation state. The work consists of rendering and styling and needs no server persistence, processing or transfer. [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js) · [Browsing projector](../../docs-viewer/runtime/js/shared/docs-collection-browsing.js)

## Grid Implementation

Use one flat, ordered array of the Concept entries supplied by the report after sorting and filtering. Each entry already carries the document ID, title and exact reader URL. The array index describes the entry’s place in the current view. The document ID identifies the Concept when it moves to another cell or when a reader opens it.

Both coordinates start at zero. `x` counts columns from the left and `y` counts rows from the top. Look up the occupant as `concepts[index]`, with the index derived from the active layout.

| Layout | Cell index |
| --- | --- |
| Wide, filling down each eight-cell column | `x * 8 + y` |
| Intermediate, filling across each four-cell row | `y * 4 + x` |
| Compact, filling across each two-cell row | `y * 2 + x` |

In the complete wide grid, `(0, 0)` opens *absence*, `(0, 7)` opens *chance*, and `(1, 0)` opens *clarity*. Render only the entries in the current array, so a filtered grid can end with a partial column or row.

Render tiles as normal links in array order and use CSS Grid to place them down columns or across rows. Register the same sequence with the existing collection navigation so tab order and **Previous** and **Next** agree. Opening a tile uses its entry’s URL, and Back restores the invoking link and collection state through the existing reader path. [Collection previous and next](../reference/Reader_Discovery_And_Return.md#collection-previous-and-next)

The click-to-open version derives positions in the browser. Later, Shuffle can reorder the array, symbols can follow the document IDs, and Select can hold the marked coordinates for the current layout in memory. **Show selected** can resolve those coordinates to the Concept entries occupying them when invoked. How marks behave when the layout reflows is a decision for the selection follow-on.

## Delivery Checks

- [ ] Confirm the remaining scope decisions and check report layout, collection controls and navigation against their current owners.
- [ ] Add the responsive Concepts grid using the existing A–Z sequence. Carry the same filtered order into document navigation and keep the applicable list actions in their existing path.
- [ ] Review focused runtime changes and complete the [redundancy and defensive behaviour review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review). Project the shared runtime with `bin/site-code-update`, inspect the tracked delta, then run `bin/site-code-update --check` and `bin/site-validate`. [Public projection](../development/Verification.md#docs-viewer-site-code-projection)
- [ ] Review the complete set in Manage and `bin/site-preview`. Use Safari for the wide 8 × 8 presentation and simulated device widths for initial checks of the 4- and 2-column reflows. Check readable full labels and visible focus. Filter the grid, open a Concept and go Back. Verify A–Z focus order and the agreed list actions.
- [ ] Update the current reader reference after acceptance and retain the completed delivery record. Content Publish and Deploy Public follow their existing release steps. [Publish and deploy](../guide/Publish_And_Deploy.md)

## Potential Uses For Multi-Selection

Tile selection is a shared reader follow-on for Public and Manage. In **Browse**, clicking a word opens its Concept. In **Select**, clicking anywhere on a tile toggles its selection, and a count shows how many Concepts are selected.

**Show selected** opens a temporary list in the Index results pane. Pick words to think about together, such as *crack*, *repair* and *trace* when exploring what a repair leaves visible. The list captures the exact Concepts in grid reading order when the action is used. Open any one from the list and use **Previous** and **Next** to read through that group. [Reader navigation from Index results](../reference/Reader_Discovery_And_Return.md#search-previous-and-next)

Keep the grid arrangement, marked cells and displayed group in browser memory for the current reader session. A fresh session starts in A–Z with an empty selection.

## Symbolic Browsing

As a follow-on, give each Concept a symbol or thumbnail and offer three display modes, **Words**, **Words + Symbols**, and **Symbols**. Keep each Concept in the same grid position and preserve the current order when the display mode changes. The combined mode helps readers associate a mark with its word. In Symbols mode, the Concept title remains the tile’s accessible name.

Start with a small SVG above the word in the combined mode. This gives long labels such as *transformation* the full tile width. Keep the word-only target at **128 × 48 px** and try **128 × 72 px** for a symbol and word together. An overlay is another option when the symbol is designed with a clear area for the text.

Try a few marks with a shared vocabulary of lines, gaps, loops and arcs. *Fold* could be a line that doubles back, *trace* a line that breaks into faint marks, and *happiness* a marked arc drawn from the Catalogue’s degree sequence. Review whether each mark has a meaningful connection to its Concept and remains recognisable at tile size.

The grid could use a standalone SVG symbol or a raster thumbnail shaped by an SVG. The website thumbnail delivery records the manual handoff from the separate Blob Studio delivery and the proposed first use in Media View galleries. [Website thumbnail masks delivery](Processing_Blob_Studio_And_Thumbnail_Masks.md)

## Shuffle And Selected Positions

**Shuffle** could rearrange the Concepts in the grid, following the Catalogue’s use of shuffle for discovery. In **Browse**, this gives readers a different arrangement of words or symbols to explore. In **Select**, the marked cell positions stay fixed. Whichever Concepts land in those cells become the selected set. [Catalogue shuffle](../reference/Catalogue_Shuffle_Randomness.md)

Mark three cells and shuffle to get a chance grouping of three Concepts while keeping their positions in the grid. **Show selected** takes the Concepts occupying those cells at that moment.
