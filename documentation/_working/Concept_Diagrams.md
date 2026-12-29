---
draft: false
doc_id: d-20261229-221507-28a378
title: Concept Diagrams
added_date: "2026-12-29 22:15:07"
last_updated: "2026-12-29"
summary: Navigate the public Concepts collection through a drawing, read a Concept alongside it and return to the same place.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concept Diagrams

**Proposed, 29 December 2026.** Add a **Diagram** button to the public Concepts collection beside the existing grid controls. A reader can choose a drawing, pick a point or follow a line and open a Concept. They can return to the coloured grid at any time. The experiment is whether the drawing can be beautiful enough to invite exploration whilst making it easy to find and read something.

**Current position.** The [collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js) renders Concept tiles, sets their document links, switches symbols and hexagrams, and controls Palace tints and ordering. The four drawings have been explored separately. The illustrated [concept fragments draft](/docs/?collection=context&doc=d-20261229-201834-f10ca5) describes the relationships. The site has no Diagram view yet. This proposal covers public navigation, with the same behaviour available for local review. Implementation awaits agreement.

## What happens when I choose a dot?

Start with the grid. Choose **Diagram**, leave the names off and pick a dot. It turns out to be *bird*. Its three lines lead to *vessel*, *line* and *purify*. Choose **Open bird** to read the question about how many birds it takes to show how a bird flies. Follow the line to *line*. You can now see the title of the next Concept whilst still reading about birds. Open it and find the family of swans.

```text
Concepts    Grid   [Diagram]      Five returns ▾      Names  □
┌───────────────────────────────┬─────────────────────────────────┐
│         vessel  ●╲            │ bird                            │
│                   ╲           │                                 │
│           line  ●──●  bird    │ How many birds do we need?      │
│                   ╱           │ 2? 200? 2000?                   │
│         purify  ●╱            │                                 │
│                               │                                 │
│ Selected   line   [Open line] │                                 │
└───────────────────────────────┴─────────────────────────────────┘
```

*Detail of a possible wide layout. The selected word and the open document can differ.*

- **Select** by tapping a point, a word or a strand, or by picking a title from a keyboard-accessible list. Identify the selection by shape and text as well as colour. Offer the relevant destinations without relying on hover or asking anyone to trace a hairline precisely.
- **Open** uses the existing Concept destination. Start with the drawing at full width. On a wide screen, try keeping it visible beside the reader once a document opens. On a narrow screen, use the whole width for each and make the return to the drawing obvious. Opening the document should work with the usual link and keyboard actions.
- **Return** restores the drawing, order, labels, selection and focus. Switching to Grid restores its search, order, tints and symbol choice. Try keeping all points in place whilst highlighting search matches in Diagram. Removing non-matches would change distances and could break the routes being described.
- **Change drawing** carries the selected Concept by document ID wherever it occurs. In a partial drawing, say which words are shown and offer a route back to all 64. Keep the open document in place.

## One set of links, four ways to read it

The first collection of drawings uses the 64 fragment assignments and their 81 undirected connections from 29 December 2026. Each connection was authored once as a related-only link. The five earlier inline links, links from the essay and future additions have different histories. Keep an explicit selection for this drawing. Reconstructing it from every current Related Links tile would quietly change the work.

| Drawing | What can I select? | What does the arrangement tell me? |
| --- | --- | --- |
| Five returns | A word or one of its neighbours | Two groups of 32 with 76 links across and 5 outside. Change the order within each group by fragment number, hexagram number, title or distance from *time*. |
| On a grid | A point in an eight by eight array | Each curve is one link. Changing the point order changes the drawing whilst keeping the neighbours. Compare with the familiar grid. |
| Two places | One of 64 strands | A strand is a Concept. Its ends give the distances from *boundary* and *composite*. Selecting *noise* gives 5 and 5. The ends are measurements, so opening either end should lead to *noise*. |
| Three and six | One of 20 words in two matching drawings | Compare the three-step routes with the six-step detours. The other 44 Concepts remain available through the wider views. |

A crossing has no destination unless there is a point there. Allow the reader to hide lettering, retain an accessible name for each target and reveal the selected name. The full grid remains a useful way to find a known title quickly.

## Ownership and cost

**Collection and browser.** Keep Grid as the ordinary entry. Use the collection’s resolved titles, IDs, links and existing [browsing state](../../docs-viewer/runtime/js/shared/docs-collection-browsing.js). The browser owns layout, highlighting, selection, panel state and opening documents. Load the extra drawing code and any required data on first use. Start with native SVG paths, gradients, a few layered strokes, text and generous transparent hit areas. Try a subtle change in the line as it approaches a dot. Avoid a continuous render loop. If a particle treatment proves important, compare a single Canvas drawing behind the interactive targets with the simpler SVG on an iPad before adding it.

**Data and generation.** The collection needs only the selected IDs and connections, fragment order and the agreed layout facts, such as the two groups. Keep public titles and routes with the collection. Compute small distance tables once per loaded selection if needed. Save the chosen division offline so readers never have to solve the partition problem. Decide where the approved selection is authored and how it reaches the static public collection during readiness. Python handles any required preparation and persistence at the existing build boundary. No runtime server, corpus scan, individual fetch per Concept or graphics engine is required.

**Public scope.** Use only destinations eligible for the public collection and associations explicitly chosen for these drawings. Keep private links, drafts and author reports out of public data. Check membership when preparing the selection. If a required Concept is withdrawn, resolve that editorial change before offering the affected drawing. Do not silently recalculate it with a missing point. Keep the grid available independently. The current essay can remain a draft.

## Delivery and review

1. [ ] **Readiness.** Check the current grid, collection links, reader history, available width and public data owner. Agree the selection source, first drawing and open/return behaviour. Stop for a decision if the existing reader cannot coexist with the diagram without a wider change to the viewing layout.
2. [ ] **First complete journey.** Try *Five returns* from the public grid through *bird* and *line* and back. Include the adjacent reader on a wide screen and a single-pane return on narrow screens. Keep selection separate from opening. Compare with the [panel study](Document_Graph_Model.md#selection).
3. [ ] **Other structures.** Try the same selection in *On a grid* and *Two places*, then a limited view in *Three and six*. Check ordering changes, ties, crossings and the way back from a word outside a partial drawing.
4. [ ] **Acceptance.** Verify click, keyboard, touch, visible focus, long and hidden names, both colour schemes, resizing, Back and Forward, and grid restoration. Check that the diagram reveals no private destinations. Compare first-load requests, initial drawing time and repeated selection on desktop and iPad. Agree the visual treatment after trying the actual reading journey. Follow [Verification](../development/Verification.md) for the shared runtime and public projection.

## Separate uses

- **Living Memory.** A later Book view could place chapters on one side and recurring ideas on the other. The Book supplies its own order, destinations and associations. A reader might choose an idea to reveal several chapters. Reuse a demonstrated selection and reading interaction whilst leaving the table of contents and chapter sequence intact.
- **Graph explorer.** The [Document Graph](Document_Graph.md) explores the wider set of relationships. Its [star and layer model](Document_Graph_Model.md) permits several occurrences of a document and a drawing that grows with a journey. Keep that separate delivery and its two-panel first experiment. Compare the shared needs for selection, opening, resizing and returning before extracting common panel behaviour. The public explorer needs its own scope decision about visible links.
- **Print.** The unlabelled prints can become Catalogue Works. The labelled figures belong in Image Catalogue. For [Processing and Ink Engine](Graph_Drawings_In_Processing.md), keep the raw nodes and edges separate from the positions and curves of one drawing. An offline sketch could start from either, or from random data, and vary momentum, particles, ink, pencil and the amount of chance. Record the seed and realised geometry where a particular result matters. A Processing reader, shared format, print export and Catalogue integration remain independent decisions.
