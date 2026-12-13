---
draft: false
doc_id: d-20261213-084729-80da2a
title: Concept Links
added_date: "2026-12-13 08:47:29"
last_updated: "2026-12-13"
summary: Insert and edit a Concept as an inline symbol, its current title or a Related Links-only reference.
parent_id: d-20261118-235100-64ad2e
---
# Concept Links

Implemented in [Source](../reference/Source_Editing.md#concept-links). The 8 × 8 grid uses A–Z order and existing Palace colours without a sort control. Tile, Text link and Related Links only share the [document identity](../reference/Document_And_Catalogue_References.md#concept-links). Ordinary Markdown links retain authored wording.

- [x] Use the Concepts manifest for browser selection and edit the captured token in place. Save keeps its existing persistence boundary.
- [x] Render current relationship metadata even without a Related Links section. Preserve reciprocal links and one entry per destination.
- [x] Check the picker, Save, Search and export paths, review the implementation, update Reference and validate the tracked public projection.
- [ ] Restart the grouped local services and force a browser reload. Review the grid, Save and inline tile fit in normal use, including touch spacing in the reader.

## Implementation review

The browser reuses the title-ordered manifest within one mounted Source session. This removed a request per subsequent open and a redundant sort. The picker needs no general document lookup or per-tile request. The existing captured range and revision guard protect the intended edit. The source parsers keep examples literal and restrict the new presentations to Concepts. DOM text and escaped HTML keep authored labels literal.

Python uses the selected relationship records for rendering and the existing Search selection for indexing. A standalone Review package has only the saved label. Broken Links checks the source occurrence once and skips its generated anchor. No new SVGs, identity store, reconciliation or publication steps were introduced.

Chromium exercised six opens with one manifest request, insertion, editing, keyboard selection, cancellation and preservation of selected prose. The grid fit at 1280 and 768 CSS px. The inline and Related Links tiles measured 26.4 px each. Browser writes were blocked. A disposable workspace exercised Source Save, a reciprocal link, a rename updating both inline presentations without a section, section deduplication and queue selection. Focused checks covered inactive examples, Search text, plain text, HTML link rewriting and the rendered audit. Changed-source lint, projection check and site validation passed. No real document was changed or published.
