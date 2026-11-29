---
draft: false
doc_id: d-20261129-175815-a04be5
title: Concepts Short Labels and Landscape Grid
added_date: "2026-11-29 17:58:15"
last_updated: "2026-11-29"
summary: Fit the Concepts grid in the iPad landscape reading pane with short labels above full titles, and explore six-bit Concept codes.
ui_status: proposed
parent_id: d-20261129-154743-0136f2
---
# Concepts Short Labels and Landscape Grid

## Outcome

Fit the complete 64-Concept grid in the document pane of an 11-inch iPad in landscape, with Index and pinned Related Links in their current places. The preferred tile pairs a periodic-table-style short label, such as **Ab**, with the full title beneath it. Review a handful of long titles so they can fit on one line while their essay seeds and exact document identities carry forward. [Initial grid delivery](../deliveries/Concepts_Collection_Grid.md) · [Current Concepts browsing](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

## Layout Mockups

The 1180 × 820 reference layout has about 802 px in the reading pane with the 20rem Index and Related Links sharing the left rail. Eight columns with 8 px gaps give tiles about 93.25 px wide. The mockups kept the 48 px tile height and the wide A–Z order down each column. The browser should choose the layout from the width actually available to the report.

| Mockup | Tile treatment | What the review showed |
| --- | --- | --- |
| Full titles | 10.5 px regular, 8 px side padding | The font estimate put the longest title near a 10.7 px limit. This shows how small the whole grid would need to read at the original padding. |
| Less padding | 12 px regular, 3 px side padding | More room for the titles with the same tile geometry. The longest words are close to the width limit. |
| Short labels | 14 px provisional two-letter labels | Gives the compact periodic-table treatment. Readers would need to learn the labels to identify the Concepts. |
| **Short label + title** | **14 px medium-weight short label above a 12 px regular title**, with 3 px side padding | **Preferred.** Both labels are visible together. The author observed *transformation* wrapping in the reviewed mockup, so title fit remains an acceptance check. |

Keep the regular A–Z reading sequence, exact links, filtering and Back restoration. Use eight columns where the reviewed two-line treatment fits and retain the four- and two-column reflows for smaller panes. Check both the target iPad and wider readers before fixing the minimum pane width or deciding whether the wider word-only presentation should also adopt the paired labels. [Report layout](../../docs-viewer/static/css/docs-viewer-reports.css) · [Reader navigation](../reference/Reader_Discovery_And_Return.md#collection-previous-and-next)

## Title Review

The title changes below are applied in Working. They retain their `doc_id` values, and the `[[title]]` directive takes the updated heading from front matter. A–Z positions follow the new titles. [Title authoring](../reference/Source_Editing.md#title)

| Previous title | Working title | Essay seed for body review |
| --- | --- | --- |
| transformation | **transform** | A change of form can carry some things across and make others impossible to recover. |
| architecture | **structure** | The arrangement of rooms, edges and parts shapes what can happen. Keep the architectural examples and their particular sense of place. |
| dissolution | **dissolve** | An outline can guide attention while slowly losing its coherence. |
| embodiment | **embody** | Bodily position, touch and movement shape what can be known and what feeling is attributed to a figure. |
| entanglement | **entangle** | Connections can leave traces after the parts separate. Keep the precise quantum-mechanical sense in the reading note. |
| distillation | **purify** | Reduction can clarify a form, and what it removes or leaves behind can tell another part of the story. Connect this to residue in the body review. |

Keep **dissection** for the analysis and its result, and **emergence** for its connection to emergent properties. Check **dissection** and the other longer titles for wrapping in the actual pane.

## Essay Seed Pass

- [x] Revise all 64 files in `working/source/collections/concepts/documents/` so the opening gives a definition or observation a reader can use after arriving from a Work. Use concrete or hypothetical detail and bullets where they help. Keep attributed sources in the reading note, Catalogue Work entries in Related Links and other seed associations under **Writing prompts**. [Related Links](../reference/Related_Links.md#authoring-decision)
- [x] Run one targeted Working `build_docs.py` pass for the 64 Concept IDs with `--skip-media-builds`. Check the generated HTML and Publish queue. All 64 rendered with zero warnings and queued for Publish. The rendered documents retain all 204 original link targets and 58 Catalogue Work backlinks.
- [ ] Develop the seeds into narrative essays and review any proposed merge against a specific example that can carry both ideas. Use the linked works as prompts for later references from Context and other documents.

## Short Label Assignment

Use the title to suggest a two-letter label during an explicit editorial pass, then save the reviewed choice. This lets readers learn the labels and lets an author keep a label when a Concept is renamed. The mockup assignments are provisional.

1. Reserve any saved labels first. Work through the remaining Concepts in the reviewed A–Z order, breaking equal-title ties by document ID so a batch produces repeatable suggestions.
2. For suggestion purposes, normalise accents to their base letters and read the title as letters. Start with its first two letters, in initial-uppercase and second-lowercase form. If that pair is taken, keep the initial and try later letters of the title in order, skipping duplicate candidates.
3. If the title has too few letters or all its candidates are taken, flag it for the author to choose an unused pair. Review recognizable alternatives and collisions together before writing. For example, use **Ab** for *absence*. *Trace* and *transform* both suggest **Tr**, so the editor might keep **Tr** for *trace* and choose **Tf** for *transform*.
4. Store the accepted pair literally. Later title edits carry it forward by default. Suggest replacements only during a deliberate assignment or label edit.

### Source, Manifests And Reader

Propose `short_label` as an optional Concepts front-matter string. An example source and its corresponding manifest row would look like this.

```yaml
title: "absence"
short_label: "Ab"
```

```json
{"doc_id":"d-20260727-225608-579c27","title":"absence","short_label":"Ab"}
```

- The editorial assignment pass owns the reviewed set and collection-wide uniqueness. If labels are later edited directly in Manage, the authoring boundary should check the proposed two-letter form and an edited pair's availability from the collection metadata it already has. Share the field rule with any import path that accepts it. Resolve the authoring surface before implementation. [Source Save](../reference/Source_Editing.md#post-docssourcesave)
- The collection builder carries the saved field into Working `manage-manifest.json`. Public preparation includes it on eligible Concepts rows in `manifest.json` through the existing field projection. Carry it through the committed document record so a retained Manage collection reflects a completed label edit. The server's work is the existing source persistence, manifest generation and prepared publication handoff. [Collection manifest](../reference/Generated_Data_Contracts.md#collection-manifest-ownership) · [Public metadata projection](../../docs-viewer/services/docs_publication_metadata.py) · [Committed document record](../../docs-viewer/services/docs_management_document_target.py)
- The shared report reads the literal field from its loaded rows and chooses the layout from the available pane width. A row without a label can show its normal title tile. Give the tile the full title as its accessible name and keep the existing full-title and subtitle filter, sort and exact document URL. The reader uses the finished metadata and needs neither a separate label request nor a lookup per tile. [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js) · [Browsing projector](../../docs-viewer/runtime/js/shared/docs-collection-browsing.js)

## Optional Six-Bit Codes

The set of 64 also fits a six-bit code. The decimal values **0–63** display in binary as **`000000`–`111111`**. Decide what the code should identify before assigning or saving it.

| Meaning | Design option |
| --- | --- |
| A Concept | Assign each Concept one reviewed integer in 0–63, optionally saved later as `concept_code` and formatted to six binary digits when displayed. The code follows the document through renames, reordering, filtering and shuffle. The document ID still owns links and storage. |
| A cell position | Derive the code from the current complete 8 × 8 layout. With zero-based column `x` and row `y`, `x * 8 + y` produces three column bits followed by three row bits. The code stays with the cell when shuffle changes its occupant. |

Both meanings can be explored, with distinct labels if both are ever shown. A connection to a particular *I Ching* ordering would need its own mapping decision. Keep the codes at proposal stage for this delivery and evaluate their use separately after the paired labels are accepted. [Selection and shuffle proposals](Concepts_Grid_Follow_Ons.md#shuffle-and-selected-positions)

## Delivery Steps And Acceptance

- [ ] Review the title list against the essay seeds, settle the label format and authoring path, and review all 64 proposed assignments before writing.
- [ ] Add the saved field and project it through exact and full collection builds, committed Manage updates and prepared public rows. Review the resulting Working and preview manifests against the supplied labels.
- [ ] Implement the paired tile and responsive placement in the shared browser report. On an 11-inch iPad in landscape with Index and Related Links visible, confirm eight columns, readable full titles on one line, clear focus, column-first navigation, filtered results and Back. Check wider and narrower layouts and confirm **Last added** and Manage checkbox actions.
- [ ] Complete the focused code review and public runtime projection and validation. Confirm the source and release plan for the title edits, including any explicit Search and Recent refresh agreed with the author. Apply Content Publish and Deploy Public through their own release steps. [Verification](../development/Verification.md#docs-viewer-site-code-projection) · [Publish and deploy](../guide/Publish_And_Deploy.md)
