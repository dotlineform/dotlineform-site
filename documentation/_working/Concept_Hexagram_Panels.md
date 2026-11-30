---
draft: false
doc_id: d-20261130-145509-9f24f3
title: Concept Hexagram Panels
added_date: "2026-11-30 14:55:09"
last_updated: "2026-11-30"
summary: Deliver a shared bordered Markdown panel and use it first for a Concept's hexagram reading.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concept Hexagram Panels

## Outcome

Give a Concept's hexagram reading a visible place in the document body. The author writes it after the essay and wraps it in a full-width bordered block. If the document includes Related Links, they follow the reading. This gives the Library's proposed panel directive a concrete first use. [Library panel proposal](Library_Editing/doc_styles.md#proposed-panel-layout-and-authoring) · [Concept numbers and hexagrams](../deliveries/Concept_Numbers_And_Hexagrams.md)

## First Concept Reading

Show the glyph, hexagram name, book number and six-bit numeral. Add a short authored summary, an optional question about how the figure and essay might be read together, and a link to the chosen text or commentary. For a Concept that drew hexagram 24, the proposed Markdown source could look like this. [Reading the six bits](../deliveries/Concept_Numbers_And_Hexagrams.md#reading-the-six-bits)

```md
:::panel
**䷗ Return · Hexagram 24**

A single solid line sits beneath five broken lines. What comes back first when something begins again?

**`000001`** · [Read the received text](https://zhouyi.sdu.edu.cn/en/info/1046/1194.htm)
:::
```

The **Hexagrams** grid toggle chooses the symbol readers see while browsing. Readers who open the Concept from either tile mode encounter the panel in the document body. [Grid symbol toggle](../deliveries/Concept_Numbers_And_Hexagrams.md#source-projection-and-tile-toggle)

## Shared Authoring And Rendering

Start with the Library's paired `:::panel` directive for a full-width block. The panel accepts ordinary Markdown, including paragraphs, lists and links. An optional title is a label inside the border. In Manage, **Source → Directives → Panel** wraps the selected Markdown blocks in the editor, and ordinary **Save** persists and generates the document. The Library style guide holds the proposals for wrapped side panels and rows of panels for later trials. [Source Directives workflow](../reference/Source_Editing.md#directives) · [Library panel layouts](Library_Editing/doc_styles.md#proposed-panel-layout-and-authoring)

For a Concept, the author takes the figure, name, book number and six-bit pattern from the assigned entry and writes them in the Markdown source with the interpretation and reading link. The builder renders the enclosed Markdown into the by-ID document body and wraps those blocks in a panel element. Shared reader CSS draws the border in Manage and Public. The same directive can wrap ordinary Markdown in any collection. [By-ID payload contract](../reference/Generated_Data_Contracts.md#by-id-payload-contract) · [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

## Next Steps And Completion Gates

- [ ] Agree the full-width source form and select one Concept from the completed draw as the first real reading. Review its short summary and reading link with the assigned hexagram.
- [ ] Implement the shared panel directive and its Source authoring action. Wrap an existing Markdown passage, save it and check that the generated body retains its text, emphasis, paragraphs, lists and links inside the border.
- [ ] Review the first Concept in Manage and public preview at phone, desktop and landscape iPad widths. Compare the authored glyph, name, book number and six-bit pattern with the assigned entry. Check the border, the reading link and placement after the essay. Open the document from each tile symbol mode and by direct link.
- [ ] Complete the focused runtime review, required public code projection and static validation, and check the prepared document through the existing Publish workflow. [Development checklist](../development/Development_Checklist.md) · [Verification](../development/Verification.md)
