---
draft: false
doc_id: d-20261130-134715-cb8b55
title: Concepts Colour Groups
added_date: "2026-11-30 13:47:15"
last_updated: "2026-11-30"
summary: Author and preview Concepts groupings and palettes in Manage, then publish selected combinations as one-click reader views.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concepts Colour Groups

## Outcome

Let authors save and try different groupings, palettes and family marks in Manage and choose which combinations readers can open in one click. A view applies its family order, tints, marks and named legend to the grid of Concept symbols and titles. Plain A–Z supports alphabetical lookup. The periodic table's family colours provide the precedent for using one tint to indicate a shared property. [Current Concepts browsing](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing) · [Concept symbols](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md#concept-symbol-assignment) · [Concepts colour theory](../design/Concepts_Colour_Theory.md)

## Proposed Groups

| Group title | First mockup colour | Guiding question | Examples from the mockup |
| --- | --- | --- | --- |
| Form & space | Teal | How are parts arranged or held in relation? | boundary, field, fold, grid, scale |
| Change & making | Orange | How does something come into being, change or leave a remainder? | dissection, emergence, purify, residue, transform |
| Signs & perception | Green | How do we notice, read or communicate something? | attention, noise, signal, symbol, trace |
| Chance & knowing | Violet | What can we know, and how do we act on what remains open? | ambiguity, certainty, chance, intuition, unknown |
| Lived experience | Pink | What does an experience feel like in a life or a body? | dream, home, memory, mortality, nerve |

Assign one primary family per grouping by reading the essay. In **Ways of attending**, *trace* concerns a mark we can read as a sign, while *residue* concerns what remains after a change. Give the two different tints in that view and use Related Links to connect them. A tile with no assignment in the active view uses the neutral presentation. [Multiple groupings and readings](../design/Concepts_Colour_Theory.md#multiple-groupings-and-readings)

![Eight-column Concepts mockup with five soft family tints and a legend. Trace is selected as Signs & perception.](assets/Concepts_Colour_Groups.png)

The mockup captures the 64 Working tiles used for the first colour study, including one untitled tile shown with a dash. It shows symbols in plain A–Z order to make the colour pattern easy to compare. The group assignments and tints are provisional.

## Sorting And Canonical Grid Numbers

For a grouped view, sort by the author's saved family order, then by Concept title A–Z within each family. Use `doc_id` to break ties and put unassigned Concepts in an A–Z block at the end. The browser sorts the loaded rows using the selected view. Different palettes for the same grouping share its order. Offer plain **A–Z** as a separate choice across the full collection. [Concepts grid reading order](../reference/Reader_Discovery_And_Return.md#concepts-collection-browsing)

The sort gives each Concept a canonical grid number within that grouping. Take its zero-based rank in the full, unfiltered order, giving **0–63** for 64 Concepts. Use the default Public view's grouping and complete eligible set if a single reference sequence is useful. A title edit, family reorder, reassignment or change in eligibility can move a Concept's rank in the next published set. Filtering and responsive layout can move the visible tile while its rank still refers to the full order. [Optional six-bit codes](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md#optional-six-bit-codes)

Leave display and storage of the grid number open. The order provides the number whenever it is useful. A later numbered display or export can include the derived rank as a field of the view. Each of the 64 Concepts has a persistent hexagram book number assigned by chance. Shuffle can also use a cell address for marked positions. [Concept numbers and hexagrams](../deliveries/Concept_Numbers_And_Hexagrams.md) · [Shuffle and selected positions](Concepts_Grid_Follow_Ons.md#shuffle-and-selected-positions)

## Authoring And Projecting Views

### Source And Saved Design

Document front matter supplies `doc_id`, `title` and optional `concept_symbol` to the grid alongside ordinary document metadata. The symbol identifies the essay in every view. Store family assignments by `doc_id` in the grouping that gives them meaning. A new Concept starts unassigned. Concept Delete owns removing that document's assignments, and Draft status controls eligibility while the grouping retains the author's assignment. [Concept symbol source and manifests](../deliveries/Concepts_Short_Labels_And_Landscape_Grid.md#source-manifests-and-reader)

Save the authoring data in one Concepts-owned source file, proposed as `working/source/collections/concepts/views.json` under the configured Docs workspace. Keep design data together so a trial palette or grouping can be saved and reused alongside existing designs. The workspace configuration resolves the Concepts source and output locations. [Working source organisation](../reference/Source_Organisation.md#storage-and-roles) · [Workspace collection configuration](../../docs-viewer/config/workspace/docs-workspace.json)

| Saved item | Content |
| --- | --- |
| Grouping | Stable ID, title, guiding question, ordered families with IDs and titles, and a `doc_id` to family ID assignment map. Each Concept can have one assignment per grouping. |
| Palette | Stable ID, title, and swatches with IDs, names and light and dark colour values. Swatch IDs belong to the palette so it can be reused with another grouping. |
| View | Stable ID, button label, grouping ID, palette ID, and the chosen swatch ID and family mark for each family. Choose marks from the supported shapes shared by the readers. |
| Public selection | Ordered list of saved view IDs. The first selection is the default. An empty selection presents the plain A–Z grid. |

### Manage Preview And Save

Working `manage-manifest.json` carries the complete Concept rows in `docs` and the saved grouping, palette, view and Public selection records in a top-level `concept_design` object. This gives Manage's designer and grid the lookups in the existing manifest read. The browser owns assignments in the editor, palette and mark choices, and live previews on the grid. Authors can duplicate a grouping or palette to try a variation alongside one used by a Public view, save experimental views, and select the saved views and order they want to offer in Public. Editing a shared grouping or palette affects the views that use it, so show those uses in the editor. [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js)

The Concepts design Save owns validating the submitted source, including IDs, references, colour values and mark choices. It persists the source file, updates the design object in the Working manifest from the saved values, and prepares any changed Public manifest as a shared effect using the existing document rows. That save works at collection metadata level. Explicit collection generation reads the saved design when rebuilding the manifest, and targeted document builds carry the design object forward with their selected row updates. [Collection manifest ownership](../reference/Generated_Data_Contracts.md#collection-manifest-ownership) · [Targeted collection merge](../../docs-viewer/build/docs_builder/collection_metadata.py)

### Public Projection And Shared Buttons

For an eligible Concepts host, Working publication preparation puts the ordered, selected views in a top-level `concept_views` array beside the eligible `docs` rows in the prepared Concepts `manifest.json`. Each view has its ID and button label, the ordered families with their IDs, titles, resolved swatch values and marks, and a membership map limited to the document IDs in the same Public manifest. The family order supplies the grouping's first sort key. Publish distributes that completed manifest through the existing shared Concepts output to Preview and `site/assets/data/docs/concepts/manifest.json`. Deploy Public serves the committed site snapshot. [Public metadata projection](../../docs-viewer/services/docs_publication_metadata.py) · [Publish and deployment boundary](../reference/Builder.md#preview-and-deployment-boundary)

Both reports use the same named view buttons. Manage shows the saved Public selection and resolves the chosen view from its loaded design and Working rows, so authors can try the reader controls before Publish. Public shows the selection in its deployed manifest and applies the prepared view data to its eligible rows. One click swaps the active order, assignments, tints, marks and legend in the browser. For example, **Ways of attending** and **What remains** can each apply their authored grouping and palette in one click. **No tint** can remain a separate reader preference that shows the same family marks and names on neutral tiles.

Individual by-ID payloads carry the Concept's document metadata and rendered body. The active view and exact `doc_id` supply the family title for the tile's accessible description and the document's Info panel. Carry that view context from the loaded grid when opening a Concept. For a direct document opening, Info can use the default view from the existing collection manifest, loading it when needed. [By-ID payload contract](../reference/Generated_Data_Contracts.md#by-id-payload-contract)

## Next Steps And Completion Gates

- [x] Capture the first colour study and record the proposed family names.
- [ ] Review the first groupings and palettes using representative essays and essays that plausibly fit two families. Choose the first views to offer. [Palette and association trials](../design/Concepts_Colour_Theory.md#editorial-trials)
- [ ] Implement the Manage designer and collection metadata Save, then connect the shared view buttons to the Working and prepared Public manifest data. Complete the focused code review and public runtime projection and validation. [Development checklist](../development/Development_Checklist.md) · [Verification](../development/Verification.md)
- [ ] Review the design-to-public handoff. Save an experimental view and two views selected for Public, verify the prepared manifest's view order and eligible memberships, and confirm the selected buttons apply the intended pairings in Manage and public preview. Check that editing a selected pairing queues the shared Concepts manifest and that the experimental view stays in Manage.
- [ ] Review Manage and public preview at desktop, phone and landscape iPad widths. Check family-first and plain **A–Z** ordering and verify the same order across palettes for one grouping. Check light and dark appearances, colour-vision simulations, **No tint**, text and mark contrast, distinct focus and selection, family names in Info and exact Concept links. [W3C text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [W3C guidance on use of colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color)
