---
draft: false
doc_id: d-20261229-221507-28a378
title: Concept Diagrams
added_date: "2026-12-29 22:15:07"
last_updated: "2027-01-01"
summary: Explore the 64 Concepts in Graph through drawings of links, distances and shared entrances, with the reader alongside.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concept Diagrams

**Direction, 1 January 2027.** Keep these drawings together as a [view in Graph](Document_Graph.md#six-ways-in). This supersedes the December suggestion of a Diagram button on the public Concepts index. The coloured grid keeps its own purpose. Can a drawing invite us to explore whilst making it easy to find and read something?

The illustrated essays [*concept fragments*](/docs/?collection=context&doc=d-20261229-201834-f10ca5) and [*concepts map*](/docs/?collection=context&doc=d-20261230-123754-ba0f86) describe the drawings. The interactions below are studies for Graph. [Start with the Context writing](Document_Graph.md#where-to-start) before implementing Graph.

## What happens when I choose a dot?

In Graph, try *Five returns*, leave the names off and pick a dot. It turns out to be *bird*. Its three lines lead to *vessel*, *line* and *purify*. Choose **Open bird** to read the question about how many birds it takes to show how a bird flies. Follow the line to *line*. You can now see the title of the next Concept whilst still reading about birds. Open it and find the family of swans.

```text
Graph       Concept diagrams      Five returns ▾      Names  □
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
- **Return** restores the drawing, order, labels, selection and focus. Try keeping all points in place whilst highlighting search matches. Removing non-matches would change distances and could break the routes being described.
- **Change drawing** carries the selected Concept by document ID wherever it occurs. In a partial drawing, say which words are shown and offer a route back to all 64. Keep the open document in place.

## One set of links, five ways to read it

The first collection of drawings uses the 64 fragment assignments and their 81 undirected connections from 29 December 2026. Each connection was authored once as a related-only link. The five earlier inline links, links from the essay and future additions have different histories. Keep an explicit selection for this drawing. Reconstructing it from every current Related Links tile would quietly change the work.

| Drawing | What can I select? | What does the arrangement tell me? |
| --- | --- | --- |
| Five returns | A word or one of its neighbours | Two groups of 32 with 76 links across and 5 outside. Change the order within each group by fragment number, hexagram number, title or distance from *time*. |
| On a grid | A point in an eight by eight array | Each curve is one link. Changing the point order changes the drawing whilst keeping the neighbours. Compare with the familiar grid. |
| Two places | One of 64 strands | A strand is a Concept. Its ends give the distances from *boundary* and *composite*. Selecting *noise* gives 5 and 5. The ends are measurements, so opening either end should lead to *noise*. |
| Three and six | One of 20 words in two matching drawings | Compare the three-step routes with the six-step detours. The other 44 Concepts remain available through the wider views. |
| [Six ways in](Document_Graph.md#six-ways-in) | An entrance, a word or a curve to a nearest entrance | Compare *moment* with *dream*. Reveal the steps behind a curve. How can *beauty* and *noise* share the centre when they are six steps apart? |

A crossing has no destination unless there is a point there. Allow the reader to hide lettering, retain an accessible name for each target and reveal the selected name. The full grid remains a useful way to find a known title quickly.

## Ownership and cost

**Graph and reader.** Use the same identities and [selection and opening behaviour](Document_Graph_Model.md#selection) as the star view. The browser owns layout, highlighting, selection and panel state. Try SVG paths, gradients, a few layered strokes, text and generous transparent hit areas. Try a subtle change in the line as it approaches a dot. If a particle treatment proves important, compare a single Canvas drawing behind the interactive targets with the simpler SVG on an iPad.

**Data and generation.** Preserve the selected IDs and connections, fragment order and choices such as the two groups or the six entrances. Use the [Graph generation boundary](Document_Graph_Model.md#working-graph-and-drawing) for any preparation and persistence. Reuse the chosen arrangements. Exploring a drawing should never require trying all the possible partitions or sets of entrances again.

**Public scope.** Graph starts in Manage. Any later public drawing needs a separate decision about eligible destinations and associations. Removing a point can change the result of the calculation. Review the composition before offering a changed drawing.

## Questions to try in Graph

- Can you follow *bird* to *line* and back using touch or a keyboard, with the names hidden and the reader open? Try the adjacent reader on a wide screen and a single pane on a narrow one.
- Can you keep your place across changes of order, ties, crossings and a drawing that shows only some of the words?
- Select *unseen* in *Six ways in*. Can you find *light* on the way to *dream* and return to the same point in the drawing?

## Separate uses

- **Living Memory.** A later Book view could place chapters on one side and recurring ideas on the other. The Book supplies its own order, destinations and associations. A reader might choose an idea to reveal several chapters. Reuse a demonstrated selection and reading interaction whilst leaving the table of contents and chapter sequence intact.
- **Print.** The unlabelled prints can become Catalogue Works. The labelled figures belong in Image Catalogue. For [Processing and Ink Engine](Graph_Drawings_In_Processing.md), keep the raw nodes and edges separate from the positions and curves of one drawing. An offline sketch could start from either, or from random data, and vary momentum, particles, ink, pencil and the amount of chance. Record the seed and realised geometry where a particular result matters. A Processing reader, shared format, print export and Catalogue integration remain independent decisions.
