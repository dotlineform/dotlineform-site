---
draft: false
doc_id: d-20261130-144845-a45c88
title: Concept Numbers and Hexagrams
added_date: "2026-11-30 14:48:45"
last_updated: "2026-11-30"
summary: Assign each of 64 Concepts a hexagram by chance using the Wilhelm–Baynes numbering and offer it as a tile symbol.
ui_status: planned
parent_id: d-20261118-235100-64ad2e
---
# Concept Numbers and Hexagrams

**Ready for implementation.** The draw inputs were agreed on 30 November 2026. Implementation starts with the shared hexagram lookup and Concepts source field.

## Outcome

Give each of 64 selected Concepts one persistent `hexagram_number` from 1 to 64. Use the traditional King Wen sequence as numbered in the Wilhelm–Baynes translation, so the saved number is the one the author can look up in the book. Record the date and bit source for the draw. Deliver the assignments, the shared 64-figure lookup and a **Hexagrams** toggle that shows each assigned figure in the symbol position on the existing Manage and Public grids. [Wilhelm–Baynes contents and first hexagram](https://pup-assets.imgix.net/onix/images/9780691097503/9780691284576.pdf?fm=pdf) · [Existing Concept symbols](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md#concept-symbol-assignment)

## One-Time Assignment

1. Use the 64 Working Concepts recorded below, in ascending `doc_id` order. Read the existing Catalogue shuffle stock file `01.bin` from byte offset **0**. The selected file is 32,768 bytes and its Git blob ID is `d196f15eee404c2f6351f07e067e18f285d7ba07`. [Draw roster](#draw-roster) · [Selected stock file](../../site/assets/data/catalogue-shuffle/01.bin) · [Stock provenance](../reference/Catalogue_Shuffle_Randomness.md#stock-and-serving)
2. Start with the book numbers 1 through 64 in ascending order. Use the QRBG bits to shuffle that list once and pair the resulting book numbers with the ordered document IDs. Use the documented Catalogue Fisher–Yates rule with unsigned 32-bit big-endian draws and rejection sampling for each remaining range. Every figure has one place in the draw. [Catalogue shuffle method](../reference/Catalogue_Shuffle_Randomness.md#draws-and-permutations)
3. Check that the completed pairing covers the selected IDs and uses each book number once. Save the first pairing, including unexpected associations, as integer `hexagram_number` front matter on each selected Concept. Record the draw provenance with the delivery. The number follows the essay through renames, changes in family and changes in grid position. A Concept outside the drawn set starts unnumbered.

Chance gives the reader a second text to consider alongside the essay. A pairing may suggest an analogy, a tension or a question. The received hexagram number and name let the reader find its judgment, lines and commentaries for their own reading. The Library already explores how a random input can acquire meaning through interpretation. [QRNG × I Ching](/docs/?collection=library&doc=d-20261123-154751-c8b4a4)

## Reading The Six Bits

The six-bit pattern describes the figure. A `0` gives a broken yin line and a `1` gives a solid yang line. Start at the bottom with the rightmost, least-significant bit and work up to the leftmost bit. The Library's trigram table lists lines bottom to top from left to right, so reverse that line-list order when writing the numeral used here. [Library trigram table](/docs/?collection=library&doc=d-20261123-181515-984e38) · [Unicode hexagram chart](https://www.unicode.org/charts/PDF/U4DC0.pdf)

| Saved `hexagram_number` | Figure and name in Wilhelm–Baynes | Derived pattern | Value of that pattern in decimal |
| --- | --- | --- | --- |
| 1 | ䷀ The Creative | `111111` | 63 |
| 2 | ䷁ The Receptive | `000000` | 0 |
| 23 | ䷖ Splitting Apart | `100000` | 32 |
| 24 | ䷗ Return (The Turning Point) | `000001` | 1 |

The Creative is book number 1 and its six solid lines yield `111111`, whose decimal value is 63. The two mixed patterns check orientation. Return has one solid line at the bottom, and Splitting Apart has one solid line at the top. [Wilhelm–Baynes contents and first hexagram](https://pup-assets.imgix.net/onix/images/9780691097503/9780691284576.pdf?fm=pdf) · [Zhouyi text and translation](https://zhouyi.sdu.edu.cn/en/info/1046/1194.htm)

## Shared Hexagram Lookup

Proposed source file `docs-viewer/config/hexagrams.json` holds the reference table of all 64 figures, keyed by the Wilhelm–Baynes / King Wen book number. Each entry contains the name, Unicode glyph and six-bit pattern. Here is the first entry.

```json
{
  "1": {
    "name": "The Creative",
    "glyph": "䷀",
    "bits": "111111"
  }
}
```

The complete Concepts build reads the table and writes it as a top-level `hexagrams` object in the Working Concepts `manage-manifest.json`. Public preparation projects that object alongside the eligible `docs` rows in the prepared Concepts `manifest.json`. The grid gets the lookup and each Concept's `hexagram_number` in the same manifest read. Later exact document builds merge selected rows into the saved Working manifest, carrying its lookup forward. [Collection manifest ownership](../reference/Generated_Data_Contracts.md#collection-manifest-ownership) · [Targeted collection merge](../../docs-viewer/build/docs_builder/collection_metadata.py)

Publish carries the prepared manifest, including `hexagrams`, to Preview and `site/assets/data/docs/concepts/manifest.json`. Deploy Public serves the committed site snapshot. [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

## Source, Projection And Tile Toggle

For a Concept that draws The Creative, save the book number as an integer.

```yaml
hexagram_number: 1
```

Concepts source validation accepts an optional integer in 1–64. The initial assignment pass owns the set-wide uniqueness check. The builder carries that number alongside `concept_symbol` in Working `manage-manifest.json` and in the committed Manage record after a source edit. Public preparation carries the same number on eligible Concept rows in `manifest.json`, and Publish transfers the prepared artifacts through the existing workflow. The browser uses the loaded lookup to display the tile glyph and its accessible description. [Concept symbol projection](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md#source-manifests-and-reader) · [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

Use a single **Hexagrams** toggle in the shared Manage and Public grid. With the toggle off, use the saved short symbol. With it on, use the numbered Concept's hexagram in that position and show the title alone for an unnumbered Concept. The browser owns the toggle as grid view state. Both modes use the current sort order, filter, titles and exact document links. Preserve the tile's accessible name, including “Untitled Concept” and its document ID for an empty title. In Hexagrams mode the assigned figure's name and book number supply an accessible description. [Concepts grid](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

## Related Deliveries

The heading delivery owns the two-symbol document heading. The panel delivery owns the first reading written directly in a Concept's Markdown and the `:::panel` directive that puts a border around it. The colour groups delivery owns groupings, palettes, grid ranks and review of the toggle in a grouped view. Each has its own implementation and acceptance steps. [Concept Title Heading](Concept_Title_Heading.md) · [Concept Hexagram Panels](Concept_Hexagram_Panels.md) · [Concepts Colour Groups](Concepts_Colour_Groups.md#sorting-and-canonical-grid-numbers)

## Implementation Steps And Completion Gates

1. [x] Record the 64 participating Concepts in draw order and the agreed Catalogue stock file `01.bin` at byte offset 0. [One-time assignment](#one-time-assignment) · [Draw roster](#draw-roster)
2. [ ] Create the lookup and check its 64 entries against the reference figures. Use 1 and 2 to check the all-solid and all-broken patterns, and 23 and 24 to check top and bottom line orientation. Implement the optional integer field in Concepts source validation, manifest rows and committed Manage records. Extend Public preparation to carry the lookup and each eligible row's saved number.
3. [ ] Draw once using the recorded inputs. Verify that the pairing covers the roster and uses each book number once. Record the date, time and resulting pairs, then write the assignments to the selected Working sources.
4. [ ] **Run one complete, docs-only Working build of Concepts** after the projection changes and assignments are in place. From the repository root, use the project Python to run `python3 docs-viewer/build/build_docs.py --stage working --collection concepts --skip-media-builds --write`. This initial build establishes the top-level lookup that targeted builds carry forward. Inspect the Working `manage-manifest.json` and prepared Public `manifest.json` for the 64-entry lookup and the assigned numbers on their respective rows. Check that the shared Concepts manifest is queued for Publish.
5. [ ] Use ordinary Source Save for a subsequent edit to one numbered Concept. Check that its committed Manage record and updated row carry its assigned number, and that the Working and prepared Public manifests retain the complete lookup after exact generation.
6. [ ] Implement the browser toggle using the loaded manifest. Check both symbol modes in Public A–Z and Manage A–Z/Recent, including a filtered grid and an unnumbered Concept. Verify exact links, accessible names and descriptions, and Manage selection when switching modes. Review legibility on desktop and at Public phone and landscape iPad tile sizes.
7. [ ] Update the generated-data and reader references, complete the focused code review and run the public runtime projection and validation. Record the prepared output. At Publish, verify that the transferred Concepts manifest includes the lookup and review the published grid in public preview. [Development checklist](../development/Development_Checklist.md) · [Verification](../development/Verification.md)

## Draw Roster

These are the 64 Working Concepts selected on 30 November 2026. Pair the shuffled book numbers with the document IDs from top to bottom. Titles identify the essays as named on that date.

| Document ID in draw order | Concept title |
| --- | --- |
| `d-20260624-204534-ecfc12` | nerve |
| `d-20260727-225608-0d540d` | clarity |
| `d-20260727-225608-0d87ce` | body |
| `d-20260727-225608-124217` | surface |
| `d-20260727-225608-12c5ee` | transform |
| `d-20260727-225608-169780` | memory |
| `d-20260727-225608-2dd29d` | space |
| `d-20260727-225608-31a370` | curve |
| `d-20260727-225608-3bf2bc` | fragment |
| `d-20260727-225608-43e86d` | symbol |
| `d-20260727-225608-51df31` | nature |
| `d-20260727-225608-520788` | unknown |
| `d-20260727-225608-55e44d` | emergence |
| `d-20260727-225608-579c27` | absence |
| `d-20260727-225608-708a9e` | repetition |
| `d-20260727-225608-723889` | grid |
| `d-20260727-225608-7893a2` | trace |
| `d-20260727-225608-85a70e` | line |
| `d-20260727-225608-8be4b8` | map |
| `d-20260727-225608-8d753d` | chance |
| `d-20260727-225608-ba99c7` | gesture |
| `d-20260727-225608-c11b96` | signal |
| `d-20260727-225608-c844db` | certainty |
| `d-20260727-225608-c913bf` | field |
| `d-20260727-225608-cbb3d7` | boundary |
| `d-20260727-225608-ecb7a9` | cell |
| `d-20260727-225608-f3f980` | form |
| `d-20260727-225608-f5791d` | rule |
| `d-20260727-225608-f9d97a` | frame |
| `d-20261128-000355-0197c3` | dream |
| `d-20261128-000355-19fbf0` | moment |
| `d-20261128-000355-232e45` | silence |
| `d-20261128-000355-3926cd` | place |
| `d-20261128-000355-3e656f` | balance |
| `d-20261128-000355-4e215f` | ghost |
| `d-20261128-000355-4ed4ae` | time |
| `d-20261128-000355-70e623` | composite |
| `d-20261128-000355-c1544e` | doll |
| `d-20261128-000355-cfb1e3` | model |
| `d-20261128-000355-d571fe` | vessel |
| `d-20261128-234848-86b804` | particle |
| `d-20261129-111733-0374b9` | harmony |
| `d-20261129-111733-0c16df` | dot |
| `d-20261129-111733-186e27` | element |
| `d-20261129-111733-1d46ee` | dissection |
| `d-20261129-111733-2065ec` | entangle |
| `d-20261129-111733-298290` | noise |
| `d-20261129-111733-2e1535` | bird |
| `d-20261129-111733-354b22` | feeling |
| `d-20261129-111733-3cfeb0` | residue |
| `d-20261129-111733-451669` | beauty |
| `d-20261129-111733-4864c2` | origin |
| `d-20261129-111733-621259` | death |
| `d-20261129-111733-6a56d5` | unseen |
| `d-20261129-111733-7e802e` | waiting |
| `d-20261129-111733-7f5858` | sleep |
| `d-20261129-111733-8ec968` | intuition |
| `d-20261129-111733-93d6eb` | reflect |
| `d-20261129-111733-93d968` | question |
| `d-20261129-111733-9c61ee` | structure |
| `d-20261129-111733-af73af` | code |
| `d-20261129-111733-b2983d` | freedom |
| `d-20261129-111733-e40146` | light |
| `d-20261129-111733-e40a80` | purify |
