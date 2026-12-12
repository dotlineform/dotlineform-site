---
draft: false
doc_id: d-20261202-131126-ae39e7
title: Concept and Context Links
added_date: "2026-12-02 13:11:26"
last_updated: "2026-12-02"
summary: A Working Manage report showing incoming and outgoing document links for every Concept and Context document, including gaps.
ui_status: done
parent_id: d-20260513-105343-6de36b
---
# Concept and Context Links

**Accepted and closed on 2 December 2026.** [Concept and Context Links](/docs/?doc=d-20261202-132518-09af4b) sits alongside [Links](/docs/?doc=d-20260910-214604-f9e841). It answers two questions about each Concept or Context document. Which documents point here? Which documents does it point to? Like Projects, the report starts with the complete list so the gaps are visible.

Links already has an introduction, collection filters and sorting for individual directed links. A separate report gives the coverage question its own starting view and needs only a Concepts/Context switch and Refresh.

## Report examples

Open on **Concepts**. Show one row per Concept in title order, including Concepts with no links in either direction. **Linked from** lists documents that link to the row document. **Links to** lists documents the row document links to. Each title opens its document. A dash means there are no document links in that direction in the saved report.

Prefix each entry in **Linked from** and **Links to** with the linked document’s collection icon. The icon and title form one link, with the collection name available on hover and to screen readers. Within each cell, stack one entry per line, ordered first by collection display name A–Z and then by document title A–Z within that collection. Use the same collection names and icons as Links, including **Index** and its document icon for ordinary documents. [Collection icons](../reference/Source_Organisation.md#collection-icons)

| Concept | Linked from | Links to |
| --- | --- | --- |
| [absence](/docs/?collection=concepts&doc=d-20260727-225608-579c27) | — | — |
| [certainty](/docs/?collection=concepts&doc=d-20260727-225608-c844db) | [<img src="../../docs-viewer/static/icons/dlf-concept.svg" width="16" height="16" alt="Concepts" title="Concepts"> chance](/docs/?collection=concepts&doc=d-20260727-225608-8d753d) | — |
| [chance](/docs/?collection=concepts&doc=d-20260727-225608-8d753d) | [<img src="../../docs-viewer/static/icons/dlf-context.svg" width="16" height="16" alt="Context" title="Context"> catalogue randomness](/docs/?collection=context&doc=d-20261113-101744-c4dd8f) | [<img src="../../docs-viewer/static/icons/dlf-concept.svg" width="16" height="16" alt="Concepts" title="Concepts"> certainty](/docs/?collection=concepts&doc=d-20260727-225608-c844db) |

Switch to **Context** for the same view over every Context document. For *catalogue randomness*, its Catalogue Work (*qrnt*) comes first, its Concept (*chance*) second and its Index document (*Catalogue*) third. For *doll*, the two Concepts sit together in title order. Both tables use the saved Working report from 2 December 2026.

| Context | Linked from | Links to |
| --- | --- | --- |
| [catalogue randomness](/docs/?collection=context&doc=d-20261113-101744-c4dd8f) | [<img src="../../docs-viewer/static/icons/dlf-context.svg" width="16" height="16" alt="Context" title="Context"> concept hexagrams](/docs/?collection=context&doc=d-20261130-215408-c3ede8) | [<img src="../../docs-viewer/static/icons/dlf-catalogue.svg" width="16" height="16" alt="catalogue" title="catalogue"> qrnt](/docs/?collection=catalogue&doc=00383)<br>[<img src="../../docs-viewer/static/icons/dlf-concept.svg" width="16" height="16" alt="Concepts" title="Concepts"> chance](/docs/?collection=concepts&doc=d-20260727-225608-8d753d)<br>[<img src="../../docs-viewer/static/icons/dlf-doc.svg" width="16" height="16" alt="Index" title="Index"> Catalogue](/docs/?doc=d-20260916-161504-f8c947) |
| [doll](/docs/?collection=context&doc=d-20260801-212422-3a2da4) | — | [<img src="../../docs-viewer/static/icons/dlf-catalogue.svg" width="16" height="16" alt="catalogue" title="catalogue"> a doll story - doll glass 22](/docs/?collection=catalogue&doc=00689)<br>[<img src="../../docs-viewer/static/icons/dlf-concept.svg" width="16" height="16" alt="Concepts" title="Concepts"> catalyst](/docs/?collection=concepts&doc=d-20261128-000355-c1544e)<br>[<img src="../../docs-viewer/static/icons/dlf-concept.svg" width="16" height="16" alt="Concepts" title="Concepts"> fragment](/docs/?collection=concepts&doc=d-20260727-225608-3bf2bc) |

## Data and refresh

The browser takes row membership and titles from the selected collection’s complete Working management manifest (`concepts` for Concepts, `works` for Context). It matches each row to its saved Links record by collection and document ID. The record’s incoming and outgoing lists supply the two cells, including neighbours from other collections. A document with no matching record still gets a row. Distinct documents with the same title keep their own rows and destinations. [Collection manifest ownership](../reference/Generated_Data_Contracts.md#collection-manifest-ownership)

Opening reads the saved data. Refresh uses the existing Links service to aggregate the current per-document relationships. The browser pairs the returned data with current collection membership and redraws the selected view. Both reports share this one saved relationship snapshot. [Report inputs and refresh owners](../reference/Reports.md#current-reports)

## Delivery steps and acceptance

1. [x] Registered the Manage report and placed its Working host immediately after Links under Reports. The exact host build wrote one document and updated the Index with zero warnings. Reports supplies the inherited publication exclusion.
2. [x] Implemented the two views, collection icons, sorted link stacks and Refresh. The complete management manifests supplied 64 Concepts and 9 Context documents when checked on 2 December 2026.
3. [x] Checked the live Manage report. Both counts matched the manifests. *Absence* showed two dashes and *chance* showed the expected incoming and outgoing links. The Context examples showed the expected collection and title order. Refresh completed in Context, following *chance* opened its Concept document, and Back restored Context.
4. [x] Completed [Code review](../development/Development_Checklist.md#end-of-delivery-review), including the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review). The report reads the shared Links snapshot once on entry and reuses each visited collection’s table until Refresh. Only explicit Refresh performs aggregation. Titles use DOM text, link routes and icons use their existing owners, and late reads cannot replace a newer view or a disposed mount. Both changed JavaScript modules passed focused lint.
5. [x] The author requested the main Index’s icon alignment. The report now uses the same inline alignment, verified on the *chance* row after a normal reload. The author approved closeout. [Current report behaviour](../reference/Reports.md#inspection-and-consumption-boundaries)

The [Gallery coverage proposal](../_working/Concept_And_Context_Gallery_Coverage.md) carries the follow-on editorial question.
