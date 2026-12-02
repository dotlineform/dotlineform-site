---
draft: false
doc_id: d-20261129-112715-efa282
title: Concepts Collection Grid
added_date: "2026-11-29 11:27:15"
last_updated: "2026-12-02"
summary: Present the 64 Concepts as an alphabetical word grid, with eight columns on wide panes and a reading order that adapts to smaller screens.
ui_status: done
parent_id: d-20260602-160839-6d3cbb
---
# Concepts Collection Grid

## Outcome

Closed on 29 November 2026 after the user confirmed that browser **Back** restores the 8 × 8 grid and approved closeout. The grid presents the 64 Concepts as a word index, echoing the 64 hexagrams of the *I Ching*. Working and the published data in site preview contained the same 64 Concept IDs during delivery. [Current Concepts browsing](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

## Implementation Decisions

The wide layout uses an **8:3** design target of **128 × 48 px** tiles with **8 px** gaps. Desktop review showed that reserving space for Info and requiring the full 1,080 px target could produce four columns. The report now uses the pane beside Index when Info is closed. Eight columns fit from 952 px with tiles as narrow as 112 px. The first wide column runs from *absence* to *chance*, and the second starts with *clarity*. [Report styles](../../docs-viewer/static/css/docs-viewer-reports.css) · [Desktop reader layout](../../docs-viewer/static/css/docs-viewer.css)

The shared report uses the loaded, filtered manifest rows and renders normal links in their existing order. CSS places the links, and the same sequence supplies keyboard focus order and reader **Previous** and **Next**. Manage continues to use its checkbox list for checked-document actions. Switching in and out of selection replaces the result rows and reuses the toolbar and selection owner. [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js) · [Manage contribution](../../docs-viewer/runtime/js/management/docs-viewer-management-collection-default-contribution.js)

Safari initially kept the ordinary document width after returning to the retained report, although the restored report matched the wide layout selector. The report now supplies its layout to the document controller, which projects it on the reader shell when the document becomes active. The reader reuses the retained mount and its filter and focus restoration. [Document controller](../../docs-viewer/runtime/js/shared/docs-viewer-document-controller.js)

## Delivery Checks

- Focused JavaScript lint, projection review, `bin/site-code-update --check`, `bin/site-validate` and `git diff --check` passed for the implementation. [Public projection](../development/Verification.md#docs-viewer-site-code-projection)
- Safari verified the 1,080 px, eight-column grid after opening *absence* and using browser **Back** in Manage and site preview. Site preview also restored the `tion` filter and focus on *transformation*. The four- and two-column reflows and the Manage checkbox handoff have code review evidence.
- The review traced populated and empty results, selection changes and return to the retained report. The empty state keeps the report measure so the filter stays in place. The browser decides the layout with its loaded rows, keeps the layout with the retained mount and applies it when the mount becomes active. The existing manifest and exact document reads supply the data. [Redundancy and defensive behaviour review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)

## Release And Follow-ons

The subsequent landscape delivery added Concept symbols, grid-only browsing and Manage selection on tiles. The follow-on record covers the hexagram view and how readers follow Palace order through the documents. [Landscape grid delivery](Concepts_Short_Labels_And_Landscape_Grid.md) · [Concepts Grid Follow-ons](Concepts_Grid_Follow_Ons.md)
