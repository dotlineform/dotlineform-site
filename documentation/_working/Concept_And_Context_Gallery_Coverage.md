---
draft: false
doc_id: d-20261202-133851-494367
title: Concept and Context Gallery Coverage
added_date: "2026-12-02 13:38:51"
last_updated: "2026-12-13"
summary: How to recognise Gallery routes in Concept and Context documents, and whether a Gallery should nominate a primary Work.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Concept and Context Gallery Coverage

**Scoping discussion, 13 December 2026.** Which Concept and Context documents give readers a route into a Work or Gallery, and where are those routes missing? The [Document Graph](Document_Graph.md#what-earns-a-line) raises a second question. Which associations has the author made, including ones a reader may never see on the page?

The [Concept and Context Links report](../deliveries/Concept_And_Context_Links.md) lists document relationships. Catalogue Works have document identities and can appear under **Links to**. Galleries open in Media View. A Context document can therefore offer a Gallery opener even when its **Links to** cell shows a dash. Related Links collects authored Gallery openers when rendering the section. [Related Links generation](../reference/Related_Links.md#generated-data-and-freshness)

## The kylie example

In Working Manage, open [kylie](/docs/?collection=context&doc=d-20261109-191549-f0d87d) and follow *kylie structures* under **related**. It opens Gallery `084` in Media View. In [Concept and Context Links](/docs/?doc=d-20261202-132518-09af4b), select **Context**. The row reads **kylie | — | —**. Both results were observed in the local reader on 13 December 2026.

The source hides the Gallery opener in the body. Its ID survives in the Context manifest and the Related Links section offers the Gallery. The two dashes correctly describe the document relationships. Refreshing that report alone cannot supply a Gallery column.

The body also offers the same [Catalogue search for kylie](/docs/?doc=d-20260916-161504-f8c947&catalogue-search=kylie) as the home page. The Working Catalogue search returned 75 Works, three Galleries by title (*kylie structures*, *kylie wax model*, *kylie wax model iterations*) and four through matching member Works (*colours*, *composites (book, 2023)*, *maps*, *video*). The author explicitly chose one of those Galleries. The search can change as the Catalogue grows. [Catalogue collection browsing](../reference/Reader_Discovery_And_Return.md#catalogue-collection-browsing)

## Recorded associations in Working

The following count uses the current per-document Links records for outgoing Catalogue Work destinations and the [source token parser](../../docs-viewer/build/docs_builder/source_tokens.py) for active Gallery references, including hidden and paired references. Each document counts once. The table describes authored associations on 13 December 2026. A document in the last column can still offer a search or link to other writing.

| Collection | Work and Gallery | Work only | Gallery only | Neither | Total |
|---|---:|---:|---:|---:|---:|
| Concepts | 0 | 1 | 0 | 63 | 64 |
| Context | 3 | 5 | 1 | 2 | 11 |

The four Context documents provide nine distinct Gallery destinations and cover several ways of making the connection.

| Document | Gallery choices | What to preserve |
|---|---|---|
| *3 symbols* | `005` *3 symbols* | Work `00638` supplies the picture. Its paired Gallery supplies the opening destination. Keep both. |
| *doll* | `037` *doll* | A Gallery link in the prose is independently useful alongside a Work reference. |
| *doll components* | *book of curves*, *forest*, *fragments*, *petri*, *water*, *lipseyes* | The *forest* link pairs Work `00392` with Gallery `059`. Count the Gallery once even if it also appears in Related Links. |
| *kylie* | `084` *kylie structures* | The route exists without a Work reference. The Gallery's 24 direct members do not become 24 authored links. |

## A primary Work for a Gallery

Suppose an author links to *kylie structures* and wants the connection to reach a particular image among the 24. Who chooses that image, and what happens if the choice changes?

The earlier [primary Work field](../deliveries/UAC_4_Catalogue_Data_And_Editors.md#schema-changes) belonged to a Series. It was removed with the old Series publication constraints. A [Gallery](../reference/Catalogue_Source_Model.md#relationships-and-identity) can span Series, share members with other Galleries or be empty. An optional primary Work would be an editorial choice for that Gallery, independent of publication and display order.

### One passage can already make a specific choice

The first line below is the current hidden link in *kylie*. The second is an alternative using [paired reference syntax](../reference/Document_And_Catalogue_References.md#catalogue-references). Work [00520, *kylie structure 1*](/docs/?collection=catalogue&doc=00520), is an example from the Gallery, with no designation implied.

```text
[[catalogue:media:gallery:084:visible=false|kylie structures]]
[[catalogue:media:work:00520:gallery:084:visible=false|kylie structures]]
```

In an in-memory builder check both forms kept the same Gallery opener and left the prose untouched. The second also established a direct document relationship to Work `00520`. This is useful when the writer has a particular image in mind. A later change of emphasis in the Gallery should leave that authored reference intact.

### One choice across many documents

Alternatively, Studio could let the author choose a single direct member to represent the Gallery. There are two useful ways to put that choice to work.

| Approach | What happens when linking to the Gallery? | If its primary Work changes |
|---|---|---|
| Suggest a Work at insertion | The picker offers the primary Work. Accepting it writes the existing Work and Gallery pair. The author can choose another member or the Gallery alone. | Saved references retain the Work chosen at insertion. Earlier Gallery-only links stay as they were. |
| Follow the Gallery's current choice | Keep the Gallery reference. The graph can follow a second line from the Gallery to its primary Work and show the connection as *via kylie structures*. | All Gallery-only routes lead to the new representative when the Catalogue data is updated. No referring Markdown needs rewriting. |

The second approach gives existing Gallery-only references a concrete route with one editorial decision. It also preserves a distinction worth seeing in the graph. A passage that names a Work directly says something different from one that reaches it through the Gallery. A thumbnail alone would suggest a representative visually without providing a navigable connection.

Work `00520` belongs to both *kylie structures* (`084`) and *composites (book, 2023)* (`331`). Two Galleries could choose the same image for quite different reasons. Retaining the Gallery identities lets a reader see how they arrived there. Membership in `331` alone says nothing about the essay's relationship to that book.

**Decisions to try with real examples**

- Should the primary Work supply a graph connection, an insertion suggestion, a thumbnail, or some combination? A Gallery link should still open its Gallery. The representative Work should be independently reachable.
- If the connection is derived, should the Work page also show a backlink labelled *via this Gallery*? An ordinary document backlink would imply a direct reference the writer never made.
- What should happen when the representative leaves the Gallery? One proposal is to clear that designation as part of the Studio edit, keeping the Gallery valid and its links usable. A change of title, Track ID or sort order should never silently select a different image.
- Where a passage already names a different Work, can the graph reveal both the specific choice and the Gallery's representative without confusing the two?

**Suggested experiment.** Compare a hidden Gallery-only link in *kylie* with the explicit pair in *3 symbols*. Change the hypothetical representative on paper. Which connections would the author expect to move? That answer determines whether this is primarily a picker convenience or a live relationship owned by the Gallery.

## What each view should answer

| View | Question | Suggested treatment |
|---|---|---|
| Concept and Context Links | Which documents have I connected? Which Galleries have I chosen? | Keep **Linked from** and **Links to** for documents. Try a separate **Galleries** column alongside them, retaining rows with no associations. |
| Reader coverage | Where can a reader actually go from this page? | Distinguish openers in the body, openers available through Related Links and associations hidden in both places. Identify the reader surface being assessed. |
| Author's graph | What relationships exist across the work? | Include explicitly chosen Galleries as distinct destinations, even when hidden. Make it possible to follow the connection back to the referring documents. |

## Data and decisions

Build already [collects Gallery IDs](../../docs-viewer/build/docs_builder/source_tokens.py) before suppressing hidden references. [Generation](../../docs-viewer/services/docs_generation.py) retains `catalogue_targets` on Context and Texts manifest rows for [Media View backlinks](../reference/Catalogue_Media_View.md#what-links-appear). Concepts and ordinary documents lack that manifest projection. Reuse the IDs already resolved during generation. A gallery-aware graph needs coverage beyond Context and Texts. Extending the author’s view does not by itself change the collections displayed in Media View backlinks.

The saved IDs establish an association. Determining whether a reader can follow it also depends on the visible occurrence, the presence of the Related Links section and any future selection. The draft *kylie* is the useful test. With its section it has one visible Gallery route. Without the section the hidden Gallery association would survive, while the Catalogue search would still be available.

**Next decision.** Is the extra **Galleries** column enough for editing, or would the more useful check be a separate view of available reader routes into Works and Galleries, including pages with neither? Try the four examples above before committing to either report. The graph can use the same authored choices whichever report is preferred.
