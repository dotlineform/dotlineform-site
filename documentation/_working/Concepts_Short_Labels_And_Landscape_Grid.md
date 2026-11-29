---
draft: false
doc_id: d-20261129-175815-a04be5
title: Concepts Short Labels and Landscape Grid
added_date: "2026-11-29 17:58:15"
last_updated: "2026-11-29"
summary: Fit the Concepts grid in the iPad landscape reading pane with Concept symbols above full titles, and explore six-bit Concept codes.
ui_status: active
parent_id: d-20261129-154743-0136f2
---
# Concepts Short Labels and Landscape Grid

## Outcome

Fit the complete 64-Concept grid in the document pane of an 11-inch iPad in landscape, with Index and pinned Related Links in their current places. The preferred tile pairs a periodic-table-style Concept symbol, such as **Ab**, with the full title beneath it. Review a handful of long titles so they can fit on one line while their essay seeds and exact document identities carry forward. [Initial grid delivery](../deliveries/Concepts_Collection_Grid.md) · [Current Concepts browsing](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

## Layout Mockups

The 1180 × 820 reference layout has about 802 px in the reading pane with the 20rem Index and Related Links sharing the left rail. Eight columns with 8 px gaps give tiles about 93.25 px wide. The mockups kept the 48 px tile height and the wide A–Z order down each column. The browser should choose the layout from the width actually available to the report.

| Mockup | Tile treatment | What the review showed |
| --- | --- | --- |
| Full titles | 10.5 px regular, 8 px side padding | The font estimate put the longest title near a 10.7 px limit. This shows how small the whole grid would need to read at the original padding. |
| Less padding | 12 px regular, 3 px side padding | More room for the titles with the same tile geometry. The longest words are close to the width limit. |
| Short labels | 14 px provisional two-letter labels | Gives the compact periodic-table treatment. Readers would need to learn the labels to identify the Concepts. |
| **Short label + title** | **14 px medium-weight short label above a 12 px regular title**, with 3 px side padding | **Preferred.** Both labels are visible together. The author observed *transformation* wrapping in the reviewed mockup, so title fit remains an acceptance check. |

The paired grid uses the regular A–Z reading sequence, exact links, filtering and Back restoration. Eight columns fit the wider reading pane, with four and two columns on narrower panes. [Report layout](../../docs-viewer/static/css/docs-viewer-reports.css) · [Reader navigation](../reference/Reader_Discovery_And_Return.md#collection-previous-and-next)

The paired treatment uses an 800 px report breakpoint for eight columns. At 800 px, each tile is 93 px wide after the 8 px gaps, with 85 px of text space after padding and borders. A local 12 px font measurement put the widest current title, *melancholy*, at 64 px in San Francisco and 63 px in Helvetica. Check real iPad layout and larger text sizes before accepting the breakpoint.

### Grid-only Browsing

Public presents the A–Z grid with **Filter Concepts** as its browsing control. Manage uses the sort button to switch the same grid between A–Z and **Recent**. Recent uses the existing addition dates, newest first, with A–Z ties. The current order supplies tile focus and Previous and Next.

Manage **Select** shows the existing checkbox controls centred above the tiles and carries the checked IDs into the collection actions. The separate control gives selection and opening the Concept distinct click targets. The grid keeps its order and filter during selection. Both orders and selection use the rows already loaded in the browser.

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

## Concept Symbol Assignment

Use the title to suggest a two-letter symbol during an explicit editorial pass, then save the reviewed choice. This lets readers learn the symbols and lets an author keep a symbol when a Concept is renamed.

1. Reserve any saved labels first. Work through the remaining Concepts in the reviewed A–Z order, breaking equal-title ties by document ID so a batch produces repeatable suggestions.
2. For suggestion purposes, normalise accents to their base letters and read the title as letters. Start with its first two letters, in initial-uppercase and second-lowercase form. If that pair is taken, keep the initial and try later letters of the title in order, skipping duplicate candidates.
3. If the title has too few letters or all its candidates are taken, flag it for the author to choose an unused pair. Review recognizable alternatives and collisions together before writing. For example, use **Ab** for *absence*. *Trace* and *transform* both suggest **Tr**, so the editor might keep **Tr** for *trace* and choose **Tf** for *transform*.
4. Store the accepted pair literally. Later title edits carry it forward by default. Suggest replacements only during a deliberate assignment or label edit.

### Initial Assignments

The 64 current Working titles have a saved set of unique symbols. The first pass used the rule above. The editorial pass reserved **Sl** for *sleep*, gave *silence* **Se**, distinguished *form*, *fragment* and *frame* as **Fm**, **Fg** and **Fr**, and used the distinctive letters in **Eg**, **Mt**, **Tf** and **Tl**.

| A–E | E–I | K–R | S–W |
| --- | --- | --- | --- |
| absence **Ab** | emergence **Eg** | kindness **Ki** | scale **Sc** |
| ambiguity **Am** | entangle **En** | light **Li** | signal **Si** |
| attention **At** | field **Fi** | line **Ln** | silence **Se** |
| balance **Ba** | fold **Fo** | melancholy **Me** | sleep **Sl** |
| boundary **Bo** | form **Fm** | memory **Mm** | snow **Sn** |
| bridge **Br** | fragment **Fg** | model **Mo** | structure **St** |
| chance **Ch** | frame **Fr** | moiré **Mi** | surface **Su** |
| clarity **Cl** | freedom **Fe** | mortality **Mt** | symbol **Sy** |
| constraint **Co** | gesture **Ge** | nerve **Ne** | trace **Tr** |
| crack **Cr** | ghost **Gh** | noise **No** | transform **Tf** |
| dissection **Di** | grid **Gr** | particle **Pa** | translation **Tl** |
| dissolve **Ds** | happiness **Ha** | pattern **Pt** | uncertainty **Un** |
| divination **Dv** | home **Ho** | purify **Pu** | unfinished **Uf** |
| doll **Do** | hope **Hp** | question **Qu** | vessel **Ve** |
| dream **Dr** | interval **In** | repair **Re** | voice **Vo** |
| embody **Em** | intuition **It** | repetition **Rp** | waiting **Wa** |

### Source, Manifests And Reader

`concept_symbol` is an optional Concepts front-matter string. An example source and its corresponding manifest row are below.

```yaml
title: "absence"
concept_symbol: "Ab"
```

```json
{"doc_id":"d-20260727-225608-579c27","title":"absence","concept_symbol":"Ab"}
```

- Review future symbol changes against the saved set and edit the field in Source or in Working Markdown followed by exact generation. The editorial pass owns uniqueness. Source Save and the source reader apply the same format rule to their inputs. [Source Save](../reference/Source_Editing.md#post-docssourcesave)
- The builder carries the saved field into Working `manage-manifest.json`. Public preparation includes it on eligible Concepts rows in `manifest.json`. The committed document record carries the same field for a retained Manage collection after an edit. The server uses the existing source persistence, manifest generation and prepared publication handoff. [Collection manifest](../reference/Generated_Data_Contracts.md#collection-manifest-ownership) · [Public metadata projection](../../docs-viewer/services/docs_publication_metadata.py) · [Committed document record](../../docs-viewer/services/docs_management_document_target.py)
- The browser renders the saved symbol from the loaded collection row and CSS chooses the layout from the report's width. A row without a symbol shows its title. The full title supplies the accessible name, and the same row supplies filtering, sort and exact navigation. [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js) · [Report styles](../../docs-viewer/static/css/docs-viewer-reports.css)

## Optional Six-Bit Codes

The set of 64 also fits a six-bit code. The decimal values **0–63** display in binary as **`000000`–`111111`**. Decide what the code should identify before assigning or saving it.

| Meaning | Design option |
| --- | --- |
| A Concept | Assign each Concept one reviewed integer in 0–63, optionally saved later as `concept_code` and formatted to six binary digits when displayed. The code follows the document through renames, reordering, filtering and shuffle. The document ID still owns links and storage. |
| A cell position | Derive the code from the current complete 8 × 8 layout. With zero-based column `x` and row `y`, `x * 8 + y` produces three column bits followed by three row bits. The code stays with the cell when shuffle changes its occupant. |

Both meanings can be explored, with distinct labels if both are ever shown. A connection to a particular *I Ching* ordering would need its own mapping decision. Keep the codes at proposal stage for this delivery and evaluate their use separately after the paired tiles are accepted. [Selection and shuffle proposals](Concepts_Grid_Follow_Ons.md#shuffle-and-selected-positions)

## Delivery Steps And Acceptance

- [x] Review the 64 unique pairs and save `concept_symbol` to the Concept sources. The changes affect only their front matter presentation field.
- [x] Project the field in collection builds and committed Manage records. Run a complete Concepts-only Working build with `--skip-media-builds` and compare all 64 pairs in both manifests. Working queued the shared Concepts manifest for Publish.
- [x] Implement the paired tile and responsive placement in the shared browser report.
- [x] Review the exact rebuild merge and retained Manage update. Both carry the committed row through the existing path. Shape validation stays with source inputs, and the editorial set supplies uniqueness. Focused Python and JavaScript lint, public runtime projection and site validation passed.
- [x] Keep all Concepts results in the grid. Public uses A–Z. Manage toggles A–Z and Recent and puts selection checkboxes above the tiles.
- [ ] On an 11-inch iPad in landscape with Index and Related Links visible, confirm eight columns, readable full titles on one line, clear focus, column-first navigation, filtered results and Back. Check wider and narrower layouts and confirm Manage Recent and tile selection actions.
- [ ] Apply the Concepts manifest through Content Publish. Commit the reviewed site code and release the tracked site through Deploy Public. [Verification](../development/Verification.md#docs-viewer-site-code-projection) · [Publish and deploy](../guide/Publish_And_Deploy.md)
