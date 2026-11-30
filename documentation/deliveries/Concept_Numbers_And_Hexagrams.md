---
draft: false
doc_id: d-20261130-144845-a45c88
title: Concept Numbers and Hexagrams
added_date: "2026-11-30 14:48:45"
last_updated: "2026-11-30"
summary: Records the one-time draw pairing 64 Concepts with King Wen hexagrams and the grid control that displays the assignments.
ui_status: done
parent_id: d-20260602-160839-6d3cbb
---
# Concept Numbers and Hexagrams

**Closed on 30 November 2026 with the user's approval.** The draw took place at 21:26:02 UTC that day. All 63 draws were accepted, consuming bytes 0–251 of `01.bin`. The roster preserves the pairings in draw order. [Draw roster](#draw-roster)

## Outcome

Each of the 64 selected Concepts has a persistent `hexagram_number` in the traditional King Wen sequence as numbered in the Wilhelm–Baynes translation. Manage and Public readers can switch between the short symbols and the assigned figures while keeping the tile titles in place. [Wilhelm–Baynes contents and first hexagram](https://pup-assets.imgix.net/onix/images/9780691097503/9780691284576.pdf?fm=pdf) · [Concept symbols](Concepts_Short_Labels_And_Landscape_Grid.md#concept-symbol-assignment)

The Context draft lists the assignments in book-number order, with each Concept's short symbol, linked title, hexagram figure and English name. Its introduction records the draw time and explains how the Catalogue's quantum-random stock supplied the shuffle. All 64 rows were verified in the rendered document. [Concept Hexagram Assignments](/docs/?collection=works&doc=d-20261130-215408-c3ede8)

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

The reference table holds all 64 figures keyed by the Wilhelm–Baynes / King Wen book number. Each entry contains the English name, Unicode glyph and six-bit pattern. Here is the first entry. [Shared lookup](../../docs-viewer/config/hexagrams.json) · [Wilhelm–Baynes contents](https://shapeless.org/chou_i/chou_i.html)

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

The shared Manage and Public grid has one icon button. In the short-symbol view it displays hexagram 62 (䷽) with the action **Show hexagrams**. In the hexagram view it displays the **Qu** SVG with the action **Show symbols**. The browser remembers the view in the tab. Both modes use the current sort order, filter, titles and exact document links. An unnumbered Concept shows its title alone in hexagram view. The tile keeps its accessible name, including “Untitled Concept” and its document ID for an empty title. In hexagram view the assigned figure's name and book number supply an accessible description. [Concepts grid](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

## Related Deliveries

The heading delivery owns the two-symbol document heading. The panel delivery owns the first reading written directly in a Concept's Markdown and the `:::panel` directive that puts a border around it. The colour groups delivery owns groupings, palettes, grid ranks and review of the toggle in a grouped view. Each has its own implementation and acceptance steps. [Concept Title Heading](../_working/Concept_Title_Heading.md) · [Concept Hexagram Panels](../_working/Concept_Hexagram_Panels.md) · [Concepts Colour Groups](../_working/Concepts_Colour_Groups.md#sorting-and-canonical-grid-numbers)

## Implementation And Verification

1. [x] Record the 64 participating Concepts in draw order and the agreed Catalogue stock file `01.bin` at byte offset 0. [One-time assignment](#one-time-assignment) · [Draw roster](#draw-roster)
2. [x] Implement the 64-entry lookup, source validation, Manage row and eligible Public projection. Checked every six-bit pattern against the six rendered lines in its Unicode glyph, including the opposite orientations of 23 and 24.
3. [x] Draw once and save the assignments. The recorded pairs cover the 64 selected source IDs and use each book number once.
4. [x] Run the one-time complete Concepts build with `python3 docs-viewer/build/build_docs.py --stage working --collection concepts --skip-media-builds --write`. All 64 documents rendered, their by-ID bodies already matched, and the build reported zero warnings. It prepared and queued the Concepts manifest with the complete lookup and all 64 assigned rows.
5. [x] Exercise ordinary Source Save on *nerve* by moving the assigned number beside its short symbol in front matter. The live endpoint returned book number 10 on the committed record, completed exact generation and queued the document. Both manifests still matched the full draw after Save.
6. [x] Exercise the toggle in Manage and in the projected Public reader with the prepared manifest. Manage retained its Recent sort, filter and checked *nerve* tile through both symbol modes. Public opened *unseen* from the filtered grid and restored the filter and hexagram view on Back. A disposable preview using the pre-draw Public row for *nerve* showed its title alone in hexagram view and `Ne` in short-symbol view.
7. [x] Update the generated-data and reader references, lint the six changed Python files and the shared report JavaScript, inspect the projected JavaScript and CSS, and pass `bin/site-code-update --check` and `bin/site-validate`. [Generated data](../reference/Generated_Data_Contracts.md#collection-manifest-ownership) · [Reader behavior](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)
8. [x] Check layout at desktop, landscape tablet and phone viewport sizes. In local Public preview at 1440 × 900, 1024 × 768 and 390 × 844, the sampled 22 px figure fit inside its 48 px tile. All 64 Manage titles kept their exact positions when switching views. The recorded evidence covers browser viewports. Physical-device review was unconfirmed at closeout.
9. [x] Verify the transferred manifest and open the grid in public preview. The prepared Working, Preview and tracked site manifests matched byte for byte and contained all 64 recorded pairs. In the local preview served from `site/`, clicking **Show hexagrams** changed *question* from Qu to ䷽. Pressing Space on **Show symbols** restored Qu. Live Pages deployment is a separate release action. [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

**Implementation review.** The browser uses the loaded lookup and updates the mounted symbols and accessible descriptions in place, retaining links, selection controls and sort order. The complete builder reads the reference file once. Exact builds reuse the saved table, and Public preparation projects it with eligible rows. Source validation rejects non-integers and values outside 1–64. The draw owns the collection-wide permutation check. [Development checklist](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)

## Draw Roster

The shuffled book numbers were paired with these 64 Working document IDs from top to bottom. Titles identify the essays as named on 30 November 2026.

| Document ID in draw order | Concept title | Assigned book number |
| --- | --- | ---: |
| `d-20260624-204534-ecfc12` | nerve | 10 |
| `d-20260727-225608-0d540d` | clarity | 61 |
| `d-20260727-225608-0d87ce` | body | 48 |
| `d-20260727-225608-124217` | surface | 46 |
| `d-20260727-225608-12c5ee` | transform | 12 |
| `d-20260727-225608-169780` | memory | 41 |
| `d-20260727-225608-2dd29d` | space | 1 |
| `d-20260727-225608-31a370` | curve | 18 |
| `d-20260727-225608-3bf2bc` | fragment | 21 |
| `d-20260727-225608-43e86d` | symbol | 42 |
| `d-20260727-225608-51df31` | nature | 31 |
| `d-20260727-225608-520788` | unknown | 23 |
| `d-20260727-225608-55e44d` | emergence | 33 |
| `d-20260727-225608-579c27` | absence | 53 |
| `d-20260727-225608-708a9e` | repetition | 27 |
| `d-20260727-225608-723889` | grid | 44 |
| `d-20260727-225608-7893a2` | trace | 11 |
| `d-20260727-225608-85a70e` | line | 24 |
| `d-20260727-225608-8be4b8` | map | 40 |
| `d-20260727-225608-8d753d` | chance | 28 |
| `d-20260727-225608-ba99c7` | gesture | 4 |
| `d-20260727-225608-c11b96` | signal | 59 |
| `d-20260727-225608-c844db` | certainty | 13 |
| `d-20260727-225608-c913bf` | field | 57 |
| `d-20260727-225608-cbb3d7` | boundary | 34 |
| `d-20260727-225608-ecb7a9` | cell | 60 |
| `d-20260727-225608-f3f980` | form | 56 |
| `d-20260727-225608-f5791d` | rule | 63 |
| `d-20260727-225608-f9d97a` | frame | 16 |
| `d-20261128-000355-0197c3` | dream | 51 |
| `d-20261128-000355-19fbf0` | moment | 6 |
| `d-20261128-000355-232e45` | silence | 9 |
| `d-20261128-000355-3926cd` | place | 25 |
| `d-20261128-000355-3e656f` | balance | 52 |
| `d-20261128-000355-4e215f` | ghost | 14 |
| `d-20261128-000355-4ed4ae` | time | 55 |
| `d-20261128-000355-70e623` | composite | 58 |
| `d-20261128-000355-c1544e` | doll | 43 |
| `d-20261128-000355-cfb1e3` | model | 45 |
| `d-20261128-000355-d571fe` | vessel | 3 |
| `d-20261128-234848-86b804` | particle | 54 |
| `d-20261129-111733-0374b9` | harmony | 15 |
| `d-20261129-111733-0c16df` | dot | 17 |
| `d-20261129-111733-186e27` | element | 35 |
| `d-20261129-111733-1d46ee` | dissection | 7 |
| `d-20261129-111733-2065ec` | entangle | 19 |
| `d-20261129-111733-298290` | noise | 26 |
| `d-20261129-111733-2e1535` | bird | 8 |
| `d-20261129-111733-354b22` | feeling | 39 |
| `d-20261129-111733-3cfeb0` | residue | 64 |
| `d-20261129-111733-451669` | beauty | 38 |
| `d-20261129-111733-4864c2` | origin | 47 |
| `d-20261129-111733-621259` | death | 29 |
| `d-20261129-111733-6a56d5` | unseen | 2 |
| `d-20261129-111733-7e802e` | waiting | 37 |
| `d-20261129-111733-7f5858` | sleep | 36 |
| `d-20261129-111733-8ec968` | intuition | 30 |
| `d-20261129-111733-93d6eb` | reflect | 32 |
| `d-20261129-111733-93d968` | question | 62 |
| `d-20261129-111733-9c61ee` | structure | 22 |
| `d-20261129-111733-af73af` | code | 20 |
| `d-20261129-111733-b2983d` | freedom | 5 |
| `d-20261129-111733-e40146` | light | 50 |
| `d-20261129-111733-e40a80` | purify | 49 |
