---
draft: false
doc_id: d-20261129-175815-a04be5
title: Concepts Short Labels and Landscape Grid
added_date: "2026-11-29 17:58:15"
last_updated: "2026-12-02"
summary: Delivered the paired Concept symbol and title grid for the iPad landscape reading pane.
ui_status: done
parent_id: d-20261129-154743-0136f2
---
# Concepts Short Labels and Landscape Grid

## Outcome

Closed on 29 November 2026 after the user confirmed the deployed iPad presentation and approved closeout. The 64-Concept grid pairs a two-letter symbol, such as **Ab**, with the full title. It fits eight columns in the landscape target pane beside Index and pinned Related Links. [Initial grid delivery](Concepts_Collection_Grid.md) · [Current Concepts browsing](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

## Layout Mockups

The 1180 × 820 reference layout has about 802 px in the reading pane with the 20rem Index and Related Links sharing the left rail. Eight columns with 8 px gaps give tiles about 93.25 px wide. The mockups kept the 48 px tile height and the wide reading order down each column.

| Mockup | Tile treatment | What the review showed |
| --- | --- | --- |
| Full titles | 10.5 px regular, 8 px side padding | The font estimate put the longest title near a 10.7 px limit. This shows how small the whole grid would need to read at the original padding. |
| Less padding | 12 px regular, 3 px side padding | More room for the titles with the same tile geometry. The longest words are close to the width limit. |
| Short labels | 14 px provisional two-letter labels | Gives the compact periodic-table treatment. Readers would need to learn the labels to identify the Concepts. |
| **Short label + title** | **14 px medium-weight symbol above a 12 px regular title**, with 3 px side padding | **Chosen.** The mockup showed *transformation* wrapping and informed the title review below. |

The browser uses the report width to lay out eight columns from 800 px, four from 536 px and two below that. At 800 px, each tile has 85 px of text space after gaps, padding and borders. In a local 12 px font measurement, the widest accepted title, *melancholy*, measured 64 px in San Francisco and 63 px in Helvetica. [Report layout](../../docs-viewer/static/css/docs-viewer-reports.css) · [Reader navigation](../reference/Reader_Discovery_And_Return.md#collection-previous-and-next)

### Grid-only Browsing

Public presents the A–Z grid with **Filter Concepts** as its browsing control. Manage uses the sort button to switch the same grid between A–Z and **Recent**. Recent uses the existing addition dates, newest first, with A–Z ties. The current order supplies tile focus and Previous and Next.

Manage **Select** shows the existing checkbox controls centred above the tiles and carries the checked IDs into the collection actions. The separate control gives selection and opening the Concept distinct click targets. The grid keeps its order and filter during selection. Both orders and selection use the rows already loaded in the browser.

## Title Review

The title changes retained their `doc_id` values. The `[[title]]` directive takes the heading from front matter, and A–Z positions follow the new titles. [Title authoring](../reference/Source_Editing.md#title)

| Previous title | Working title | Essay seed for body review |
| --- | --- | --- |
| transformation | **transform** | A change of form can carry some things across and make others impossible to recover. |
| architecture | **structure** | The arrangement of rooms, edges and parts shapes what can happen. Keep the architectural examples and their particular sense of place. |
| dissolution | **dissolve** | An outline can guide attention while slowly losing its coherence. |
| embodiment | **embody** | Bodily position, touch and movement shape what can be known and what feeling is attributed to a figure. |
| entanglement | **entangle** | Connections can leave traces after the parts separate. Keep the precise quantum-mechanical sense in the reading note. |
| distillation | **purify** | Reduction can clarify a form, and what it removes or leaves behind can tell another part of the story. Connect this to residue in the body review. |

The title review kept **dissection** for the analysis and its result, and **emergence** for its connection to emergent properties.

## Essay Seed Pass

All 64 Working Concept sources gained an opening definition or observation, with concrete detail and bullets where helpful. Reading notes retain attribution, Catalogue Work entries sit in Related Links and other seed associations sit under **Writing prompts**. A targeted build rendered all 64 with zero warnings. The generated documents retained 204 original link targets and 58 Catalogue Work backlinks. [Related Links](../reference/Related_Links.md#authoring-decision)

Narrative expansion and proposed merges are separate editorial work. The saved work associations support later references from Context and other documents.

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

Both six-bit codes were proposals. The later draw assigned each Concept a King Wen book number, which follows the document through sorting and filtering. The follow-on record explains the decision on marked grid positions. [Hexagram assignments](Concept_Numbers_And_Hexagrams.md) · [Shuffle and selected positions](Concepts_Grid_Follow_Ons.md#shuffle-and-selected-positions)

## Verification And Release

- A complete Concepts-only Working build with `--skip-media-builds` wrote the manifests and queued the shared Concepts manifest. The tracked public manifest matched all 64 Working public rows and their unique symbols at closeout. The Working Publish queue was empty.
- Source review traced the exact rebuild merge, retained Manage records, sort order, navigation and checked-document actions. Source parsing owns pair format and the editorial assignment owns uniqueness. Focused Python and JavaScript lint, public code projection and site validation passed during delivery. [Verification](../development/Verification.md#docs-viewer-site-code-projection)
- Manage feedback favoured placing selection checkboxes above the tiles. The local shell was checked to confirm it served the updated stylesheet at a new versioned URL. [Manage styles](../../docs-viewer/static/css/docs-viewer-manage.css)
- The site snapshot contains the manifest backup in `d5ad881553` and runtime delivery in `8eb74c8074`. The user reported deploying it and testing it on iPad. [Publish and deploy](../guide/Publish_And_Deploy.md)
