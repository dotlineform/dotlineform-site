---
draft: false
doc_id: d-20261218-163320-560b5e
title: Concept Associations
added_date: "2026-12-18 16:33:20"
last_updated: "2026-12-18"
summary: How passage assignments changed Concept discovery, backlinks and Media View, with doll components as the worked example.
ui_status: done
parent_id: d-20260930-195002-b3417e
---
# Concept Associations

## Outcome

**Closed and deployed on 18 December 2026.** Searching for `grid` in [Project Notes](/docs/?doc=d-20261204-144322-afb19b) used to find *balance machine*. The report gave every Series reached by [*doll components*](/docs/?collection=context&doc=d-20261212-182453-acad09) all 45 Concepts in the essay. The two mentions of *grid* belong with the opening print and *mesh*. The recording belongs with *map* and *signal*.

The author accepted the passage rules after editing the essay in Working. The release also simplified Related Links, added direct Concept tiles to Work and Gallery Media View, retired Hidden references and brought the spacing of both captions into line.

| Project Notes filter for `grid` | Folders | Notes | Galleries |
|---|---:|---:|---:|
| Before migration | 17 | 15 | 18 |
| Rebuilt Working report | 5 | 6 | 5 |

The matches were *grid cells*, *grid dissection*, *grid fields*, *grid theory* and *doll*. The *balance machine* row retained both Context documents, *doll components* and *videos*, with only *map* and *signal*. [Project Notes matching](../reference/Collections_And_Books.md#project-notes)

## Passage rules

The [Source editors](../reference/Source_Editing.md#concept-links) offer **Automatic**, **Document** and **None** for each visible Concept occurrence. Automatic uses every distinct visible Work and Gallery in the passage, or the document if there are none. Document always assigns the document. None keeps the link clickable without recording an association. **Related Links only** always assigns the document and requests a row.

An H1, H2, horizontal rule or explicit image Title starts a passage. The opening text counts, and a titled image belongs to the passage it starts. The standalone `[[title]]` heading counts as H1. H3, H4, captions, summaries and untitled images leave the passage intact. An inline reference can come before or after the Concept. A pictured Work and its separate destination can both qualify. Generated rows and Related Links-only selections never supply passage targets.

A Work’s Catalogue document and its Media View share one identity. The author chooses which opens. Testing each presentation separately and both together for Work `05332` produced the same assignments and one backlink to the essay. [Source syntax](../reference/Document_And_Catalogue_References.md#concept-links) · [Relationship design](../design/Media_View_And_Document_Relationships.md#why-the-passage-matters)

## Worked example · doll components

### The photograph of the print

The opening photograph shows a physical print and opens [Work 00876, *doll components*](/docs/?collection=catalogue&doc=00876). Its two visible tiles associate *catalyst* and *grid* with the print. The author added separate **Related Links only** occurrences and `[[links|]]` to list both Concepts on the essay too. The occurrence of *grid* beside *mesh* independently associates it with Work `05450`.

### What the passages contribute

| Passage | Visible Catalogue references | Final assignment |
|---|---|---|
| *mannequin* | The image and the prose both refer to Work `00055` | *frame* and *absence* apply once each to that Work. |
| *curve* | Work `00197` and Gallery `022`, *book of curves* | *vessel* and *line* apply to both. |
| *hand form* | Work `00463` and a link to Work `00007`, *skeletal* | *surface* and *dissection* apply to both Works. |
| *signals* | A Doc image and an audio link to [Work 05332, *balance machine 1*](/docs/?collection=catalogue&doc=05332) | Only *signal* and *map* reach *balance machine* through this essay. |
| *water* | A Doc image and Gallery `141`, *water* | *memory* and *surface* apply to the Gallery. |
| *bird wing* | The image opens its own detail | The author chose **None** for *chance*, *bird* and *absence*. The three tiles remain clickable. |

In the original Automatic trial, 59 visible occurrences across 26 populated passages produced 13 document-level Concepts and 50 distinct Work and Gallery assignments. The *bird wing* edit removed three document assignments. Adding *catalyst* and *grid* brought the final count to **12 document-level Concepts and 50 passage assignments**. The essay retained all 45 visible Concept destinations.

The two *absence* occurrences illustrate why the choice belongs to each occurrence. Removing the document assignment at *bird wing* left *absence* associated with Work `00055` at *mannequin*. The [Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-d5851d) keeps the question of a Series for [*bird wing*, Work 05200](/docs/?collection=catalogue&doc=05200) separate from the essay.

## Related Links and Media View

[Related Links](../reference/Related_Links.md) lists incoming links and deliberate **Related Links only** selections. A reciprocal visible link never suppresses a backlink. The section and pinned panel share the same deduplicated list, with Concept tiles first and icon-prefixed titles below. Empty results have no section or pin. On *grid*, the Context essay and the print both read *doll components*. Collection icons and accessible names distinguish the two destinations.

A passage association counts as incoming at both destinations. In [Media View](../reference/Catalogue_Media_View.md#what-links-appear), Gallery membership transfers no Concept tiles in either direction. A Gallery can still list an essay that refers to a member Work.

| Passage in *doll components* | Work Media View | Gallery Media View |
|---|---|---|
| *signals* names only the recording | Work `05332` shows *map* and *signal*. | Gallery `375`, *balance machine (soundtrack)*, gains neither tile from the recording. |
| *water* names only the Gallery | Its member Works gain no tiles from this passage. | Gallery `141` shows *memory* and *surface*. |
| *curve* names both destinations | Work `00197` shows *line* and *vessel*. | Gallery `022`, *book of curves*, independently shows *line* and *vessel*. |

The author spotted an extra line before Gallery document links in Manage and site-preview. It came from Gallery-specific padding. The final stylesheet puts the larger gap below the title whenever links are present. At default sizing, browser measurements at 1400px and 820px widths showed 44px before the first link or tile, 10px between link rows and 14px before the catalogue number on *eyes*. The same first-link gap held on *water* and *lipseyes*. Captions without links retained their previous spacing.

## Migration and verification

With editing paused, five Gallery references changed from `:visible=false` to `:related=media` in four documents. Their IDs, row labels and Media View destinations were preserved. No hidden Work or paired reference needed conversion. Both parsers retired the two visibility spellings without aliases.

| Document | Gallery ID | Row label |
|---|---|---|
| [*kylie*](/docs/?collection=context&doc=d-20261109-191549-f0d87d) | `084` | kylie structures |
| [*nerve (abattoir)*](/docs/?collection=texts&doc=d-20261128-115624-f71821) | `309` | nerve abattoir |
| [*drunken vultures*](/docs/?collection=texts&doc=d-20261128-235947-981fe0) | `365` | writing |
| [*mouse story*](/docs/?collection=texts&doc=d-20261210-221032-12cefb) | `104` | mouse story |
| [*mouse story*](/docs/?collection=texts&doc=d-20261210-221032-12cefb) | `365` | writing |

After rehearsals in disposable workspaces, the migration cleared only 431 replaceable version-5 Links records. Full Working Build completed without warnings and produced 321 version-6 records. Of 218 previous Work endpoints, the build processed 169 current endpoints and a one-time dependency pass checked the remaining 49. None of those 49 needed a changed page. The original migration queued 68 pages and the Concepts manifest. Author edits brought the first publication selection to 71 pages and the Concepts and Context manifests, with no withdrawals.

Refresh projects and Links completed. The Links report listed 295 documents with document edges. The pre-publication Broken Links check found zero issues and zero unavailable sources. Isolated checks covered parser round trips, the editors, Save, exact Rebuild, multiple contributors, draft and branch changes, renames, Regenerate, deletion, the pinned list, Search text, Export source rendering and a standalone Review build. No persistent tests were added.

### Engineering review

- The browser owns the editor choices, the Project Notes joins and Media View matching. The [passage collector](../../docs-viewer/build/docs_builder/passages.py) locates active occurrences and anchors in one Markdown pass. Working retains source contributions separately from the document edges and display readers.
- Removed the per-Context record reads in Refresh projects and the whole-document Concept join. Exact generation groups affected IDs by collection, carries loaded records and rendering inputs forward, and excludes supplied pages. A record change alone does not trigger rendering. Dependency-only pages enter the Docs queue on changed output or restoration. One operation completes the publication handoff.
- Kept active-source parsing, path confinement, escaped labels and exact destination identity checks at their existing owners. A trial Save after deletion exposed a missing-page handoff failure. Resolution now uses the existing source lookup to leave missing destinations to Broken Links without recreating dependencies. No new corpus audit, automatic repair or Publish-time validation was added.

The [Builder](../reference/Builder.md#document-relationship-maintenance) establishes eligible origins before rendering shared pages. Manage retains all assignments. A shared passage row or public Concept target survives while at least one contributor qualifies. Ordinary authored backlinks kept their existing visibility rules. A first **None** occurrence records its display dependency without rebuilding the destination.

Focused Python and JavaScript lint, the public projection check and site validation passed. The final spacing adjustment changed only the shared stylesheet and its tracked projection. The [Document Graph](../_working/Document_Graph.md) remains separate.

## Release evidence

The [published content](https://github.com/dotlineform/dotlineform-site/commit/d9292b08f46753ab8eecd41df77d900df2175d6e) and [implementation](https://github.com/dotlineform/dotlineform-site/commit/97e13506350d3429dbf472741f39c263908f0122) preceded the [final spacing change](https://github.com/dotlineform/dotlineform-site/commit/02b2b31d5fc4332736bd3d87a6d52db529f0bbd2). [Public site run 109](https://github.com/dotlineform/dotlineform-site/actions/runs/50385280384) completed both validation and deployment. The Docs publication queue and both Catalogue queues were empty at closeout.

The [live essay route](https://www.dotlineform.com/?collection=context&doc=d-20261212-182453-acad09) responded successfully. Its published page data listed *catalyst* and *grid*. The recording’s data listed *map*, *signal* and *doll components*. The served stylesheet contained the doubled title gap.

The author reviewed Manage and site-preview. Browser checks covered desktop and tablet widths. Physical iPad tap targets and touch navigation remain unconfirmed. The checks did not cover a complete Book editing session or full export packages.
