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

Give a Concept's hexagram reading a visible place in the document body. Use one full-width bordered panel after the essay and before Related Links. The reader can encounter the essay first and then consider the figure assigned by chance. This gives the Library's proposed panel directive a concrete first use. [Library panel proposal](Library_Editing/doc_styles.md#proposed-panel-layout-and-authoring) · [Concept numbers and hexagrams](Concept_Numbers_And_Hexagrams.md)

## First Concept Reading

Show the glyph, hexagram name, book number and six-bit numeral. Add a short authored summary, an optional question about how the figure and essay might be read together, and a link to the chosen text or commentary. For a Concept that drew hexagram 24, the panel could read as follows. [Reading the six bits](Concept_Numbers_And_Hexagrams.md#reading-the-six-bits)

> **䷗ Return · Hexagram 24**
>
> A single solid line sits beneath five broken lines. What comes back first when something begins again?
>
> **`000001`** · [Read the received text](https://zhouyi.sdu.edu.cn/en/info/1046/1194.htm)

The **Hexagrams** grid toggle chooses the symbol readers see while browsing. Readers who open the Concept from either tile mode encounter the panel in the document body. [Tile toggle proposal](Concept_Numbers_And_Hexagrams.md#source-projection-and-tile-toggle)

## Shared Authoring And Rendering

Start with the Library's paired `:::panel` directive for a full-width block. The panel accepts ordinary Markdown, including paragraphs, lists and links. An optional title is a label inside the border. In Manage, **Source → Directives → Panel** wraps the selected Markdown blocks in the editor, and ordinary **Save** persists and generates the document. The Library style guide holds the proposals for wrapped side panels and rows of panels for later trials. [Source Directives workflow](../reference/Source_Editing.md#directives) · [Library panel layouts](Library_Editing/doc_styles.md#proposed-panel-layout-and-authoring)

For the Concept use case, the author chooses the panel's position and writes the summary. An explicit hexagram insert inside the panel asks the builder to display the saved `hexagram_number` and resolve its glyph, name and six-bit pattern. Choose the insert syntax during implementation. Share the hexagram reference data with the grid so both surfaces use the same mapping. Concepts source validation owns the requirement for a saved number when the insert is used. The generic panel renderer wraps Markdown blocks for any collection.

The builder resolves any hexagram insert while preparing the by-ID document body. Shared reader CSS styles the panel in Manage and Public. The tile toggle stays a browser view choice, and Save and Publish use the existing document generation and transfer path. [By-ID payload contract](../reference/Generated_Data_Contracts.md#by-id-payload-contract) · [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

## Next Steps And Completion Gates

- [ ] Agree the full-width source form and select one Concept from the completed draw as the first real reading. Review its short summary and reading link with the assigned hexagram.
- [ ] Implement the shared panel directive and its Source authoring action. Prepare the Concept's by-ID body from the saved number and authored Markdown. Check an ordinary paragraph and list inside the border.
- [ ] Review the first Concept in Manage and public preview at phone, desktop and landscape iPad widths. Compare its glyph with the tile and its received number with the hexagram reference. Check the bordered content, the reading link and placement before Related Links. Open the document from each tile symbol mode and by direct link.
- [ ] Complete the focused runtime review, required public code projection and static validation, and check the prepared document through the existing Publish workflow. [Development checklist](../development/Development_Checklist.md) · [Verification](../development/Verification.md)
