---
draft: false
doc_id: d-20261130-144845-a45c88
title: Concept Numbers and Hexagrams
added_date: "2026-11-30 14:48:45"
last_updated: "2026-11-30"
summary: Assign each of 64 Concepts a hexagram by chance using the Wilhelm–Baynes numbering and offer it as a tile symbol.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concept Numbers and Hexagrams

## Outcome

Give each of 64 selected Concepts one persistent `hexagram_number` from 1 to 64. Use the traditional King Wen sequence as numbered in the Wilhelm–Baynes translation, so the saved number is the one the author can look up in the book. A **Hexagrams** toggle in the Concepts grid lets readers show the assigned figure in the symbol position. The date and bit source record how chance made the pairing, and readers can explore the hexagram alongside the essay. The grouped sort separately supplies the Concept's rank in the complete ordered grid. [Wilhelm–Baynes contents and first hexagram](https://pup-assets.imgix.net/onix/images/9780691097503/9780691284576.pdf?fm=pdf) · [Canonical grid numbers](Concepts_Colour_Groups.md#sorting-and-canonical-grid-numbers) · [Existing Concept symbols](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md#concept-symbol-assignment)

## One-Time Assignment

1. Select the 64 participating Concepts by exact `doc_id` and sort those IDs ascending for the draw. Before drawing, record the ordered IDs, the exact quantum random bit generator (QRBG) source and the starting offset.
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

The builder uses the table to render headings and reading panels into the by-ID body. It also projects the table as a top-level `hexagrams` object in the Working Concepts `manage-manifest.json` and the prepared Public Concepts `manifest.json`. The grid uses the same manifest read to load the lookup and the Concepts' `hexagram_number` values. Write the panel's short reading as Markdown in the Concept document. [Collection manifests and by-ID payloads](../reference/Generated_Data_Contracts.md#collection-manifest-ownership)

Publish carries the prepared manifest, including `hexagrams`, to Preview and `site/assets/data/docs/concepts/manifest.json`. Deploy Public serves the committed site snapshot. [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

## Source, Projection And Tile Toggle

For a Concept that draws The Creative, save the book number as an integer.

```yaml
hexagram_number: 1
```

Concepts source validation accepts an optional integer in 1–64. The initial assignment pass owns the set-wide uniqueness check. The builder carries that number alongside `concept_symbol` in Working `manage-manifest.json` and in the committed Manage record after a source edit. Public preparation carries the same number on eligible Concept rows in `manifest.json`, and Publish transfers the prepared artifacts through the existing workflow. The browser resolves the hexagram and its reading label from the loaded number. [Concept symbol projection](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md#source-manifests-and-reader) · [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

Use a single **Hexagrams** toggle in the shared Manage and Public grid. With the toggle off, use the saved short symbol. With it on, use the numbered Concept's hexagram in that position and show the title alone for an unnumbered Concept. The browser owns the toggle as grid view state. Both modes use the selected grouping and palette, exact document links and titles. Use the Concept title as the tile's accessible name, with the hexagram name and received number available as a description in Hexagrams mode. [Concepts grid](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

In Info, try a reading label such as **䷀ The Creative · Hexagram 1 · `111111`**. Carry the book number from the collection row when opening a Concept from the grid. For a direct opening, use the existing collection manifest when Info needs the number. The label gives the reader both the book reference and the derived bit pattern.

The same hexagram reference supports a [bordered reading panel](Concept_Hexagram_Panels.md) and a [document heading with both Concept symbols](Concept_Title_Heading.md).

## Next Steps And Completion Gates

- [ ] Identify the exact QRBG input and agree the 64-Concept roster. Draw the book numbers 1–64, verify the complete permutation and record its provenance and date/time before saving the assignments.
- [ ] Carry the book number through source validation, targeted generation, the Manage row and prepared Public manifest. Check the lookup in both manifests and verify it reaches the published Public manifest. Check that 1 gives The Creative with `111111` and 2 gives The Receptive with `000000`. Spot-check an unnumbered Concept and both mixed patterns for line orientation.
- [ ] Implement the shared **Hexagrams** toggle and review Info, accessible descriptions, exact links and symbol legibility at phone, desktop and landscape iPad tile sizes. Check both tile modes with a grouped view and with plain A–Z.
- [ ] Complete the focused runtime review and public projection and validation. Review the queued content in the existing Publish and Public preview workflow. [Development checklist](../development/Development_Checklist.md) · [Verification](../development/Verification.md)
