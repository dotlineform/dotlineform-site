---
draft: false
doc_id: d-20260602-160839-6d3cbb
title: Docs Viewer Search
added_date: "2026-06-02 16:08:39"
last_updated: "2027-01-01"
summary: Index, Search, Recent and collection data, browsing state and return behaviour.
parent_id: d-20260424-000000-50b63f

---
# Reader discovery and return

Manage and Public share the reader. Manage reads saved Working data through local configuration and services. Public reads the deployed `site/` snapshot plus its configured media. Each browse surface loads the data it needs for its list, then opens the selected document by exact identity. [Find and read things](../guide/Find_And_Read_Things.md) · [Generated data contracts](Generated_Data_Contracts.md)

In document text, links display their authored labels. For an external website, the reader adds “external link” to the label for screen readers. A Library title or another dotlineform reference counts as internal, even when written as a full dotlineform URL. Ordinary Markdown links open in the current tab.

## Retained Index Views

| Surface | What it reads | What opening an item does |
| --- | --- | --- |
| **Index tree** | Working's complete `index-tree.json` or the eligible public tree, in authored sibling order. | Opens the exact ordinary document or ordinary collection host. The tree highlights an ordinary page by ID and a collection detail by its host. |
| **Index Search** | One saved Search scope on demand. Manage uses `/docs/search` with `search-scope`. Public reads the corresponding deployed file. | A document row opens its exact route and passes the ranked document order. A Work or Gallery row opens Media View over the current document. |
| **Saved results** | Manage opens one named JSON file from Working source. | A document row opens its exact route and passes the file's document order. |
| **Recent** | The saved `recent.json`. It contains up to 20 eligible additions across Context, Themes, Concepts, Moments, Catalogue Galleries and Works without direct Gallery membership. | A document row opens its exact route. A Work or Gallery row opens Media View over the current document. |
| **Collection host** | The owner's `manage-manifest.json` in Manage or `manifest.json` in Public. Library and Catalogue read Selected when their star filter is active. Catalogue uses the prepared Gallery report/search data for Gallery matches. | A Work or other document link opens its by-ID payload. Collection links can carry the invoking document order. Gallery results use Media View. |

The app retains the tree independently of the current results list. In the visible tree, it opens the current row's ancestors and moves the row into view when needed. While results cover the tree it tracks the current target without expanding or scrolling it. Clearing Search, closing a saved list or toggling Recent off reveals that target. Manage Index Actions and Position are disabled while results occupy the Index. Main-pane document controls follow their own capability rules. [Workspace provider](../../docs-viewer/runtime/js/shared/docs-viewer-workspace-provider.js) · [Recent payload](Generated_Data_Contracts.md#recent-contract) · [Runtime](Docs_Viewer_Runtime.md#document-action-policy)

In side-by-side layouts, Public and Manage use the same 20rem Index width across collections, document views, Search and Recent. Both readers use a collapsible Index at viewport widths up to 820px, or up to 960px when the viewport height is below 35rem. It starts with its search row and an expand button. Search, shared search URLs and Recent open the retained list. Opening a document or collection from the list collapses it. Rotation preserves the open or closed state for the next time the compact layout is shown, and Back restores the previous disclosure state. The collection button sits above the displayed document when available. [Reader layout](../../docs-viewer/static/css/docs-viewer.css) · [Mobile layout implementation](../deliveries/Mobile_Layouts.md#how-css-and-javascript-work-together)

In Manage, select **Reports** after *about* to open its page and expand the child reports in the Index. The Index stays open on compact screens until you select a report. Selecting **Reports** again leaves the branch open. Use the triangle to collapse or expand it independently. Opening a report by link reveals its row in the tree. The [Reports branch](Reports.md#manage-only-reports) stays in Manage even when its pages are ready. [Ordinary hierarchy](Source_Organisation.md#document-and-collection-identity)

## Unavailable Documents

If an individual document request returns HTTP 404 in the public reader, the reading pane shows “This document is part of an ongoing project and may be published at a later date.” It uses the linked title when available and otherwise displays **Document unavailable**. The requested URL stays in place. Choose **← Back to previous document** to return to the preceding reader page, or **Go to dotlineform home** on a direct visit.

The message applies to missing documents regardless of the reason. Manage and Review retain their diagnostics, as do other failures in the public reader. [Related Links](Related_Links.md#generated-data-and-freshness) · [Delivery and checks](../deliveries/Unpublished_Backlinks.md)

## Choosing A Scope

The field names the active scope, and the adjacent icon names the destination of a switch. A scope switch reruns the current query. Ordinary pages and Catalogue use Portfolio as their Index search default. Catalogue has a separate Work/Gallery field. An explicit Portfolio choice persists across portfolio collections and through clearing the field. Selecting Library or Living Memory from the tree resets the preferred scope to that collection. An existing active query normally keeps its scope during document navigation. [Search controller](../../docs-viewer/runtime/js/shared/docs-viewer-search-controller.js)

### Scope And Eligibility

| Scope | File | Fields and coverage |
| --- | --- | --- |
| Portfolio | `index.json` | Titles of eligible ordinary pages, portfolio hosts, Catalogue Galleries and Works without direct Gallery membership. Titles and subtitles of documents in Context, Themes, Concepts, Moments and Texts. Reference collection hosts stay with their own scope. |
| Context, Themes, Concepts, Moments | `context.json`, `themes.json`, `concepts.json`, `moments.json` | Title, subtitle, heading, summary, body and code in the selected collection. |
| Library, Living Memory | `library.json`, `book.json` | Titles, subtitles and summaries. Living Memory uses its web edition. |
| Project Notes (Manage) | `working/generated/collections/project-notes/search/index.json` | Title, heading, summary, body and code for every note, including drafts. |

Shared discovery prunes Draft and Manage-only branches. Its collection rows require an eligible host and the selected collection's readiness or edition rules. Recent uses its own coverage and exact exclusions. Selecting Project Notes opens the private Search scope in Manage. [Eligibility owner](../../docs-viewer/services/docs_discovery_selection.py) · [Recent exclusions](Source_Organisation.md#recent-exclusions)

When the Catalogue host is eligible, Portfolio Search and Recent [select the same Catalogue entries](../../docs-viewer/services/docs_discovery_selection.py). They use Gallery titles and direct membership from `galleries/report-search.json` and include a Work from the adopted Catalogue `manifest.json` if its ID has no direct memberships in `gallery_ids_by_work`. Recent uses each entry’s original addition date. A Gallery related through the Series alone leaves the Work eligible. A single-member Gallery supplies its own result. Catalogue's dedicated search still covers every Work. After a membership change, refresh Catalogue, regenerate the affected Works and choose **Refresh Search and Recent**. [Catalogue workflow](../guide/Maintain_The_Catalogue.md)

## Index Results And Navigation

An indexed subtitle uses the same label treatment as the collection list. Living Memory result labels use the main title. Subtitle terms can match in each applicable scope. [Collection subtitles](Collections_And_Books.md#collection-subtitles)

Search loads one index per visited scope and reuses it for queries in the mounted reader. **More** reveals another batch of 50. Down from the search field applies a pending query and focuses the first result. Arrow keys move within results, Enter opens the focused item, and Escape or Up from the first result returns to the field. Recent replaces the tree and clears the active query. Typing a query switches back to Search. Known Manage deletions are suppressed in the visible saved results.

Search keeps the **No results.** message visible while the reader continues refining a query with no matches. The next completed query replaces it if the outcome changes.

Search scope and query use `search-scope` and `q` in the URL. Changing them replaces the current browser entry. Following a result keeps the current view, scope, query, paging and result scroll. Back changes the main document and aligns result selection to that document. The restored URL carries the current Index query. A fresh open or reload can reapply the URL query, beginning with the first batch. Recent mode and its scroll belong to the mounted panel. [Search controls](../../docs-viewer/runtime/js/shared/docs-viewer-search-controller.js)

### Search Previous And Next

Open an Index Search document result in the same tab to get **Previous** and **Next** below the document. They follow all ranked document matches, including those beyond **More**. Work and Gallery results open in Media View. The document links step past both. Collapsing the Index keeps the links available. Browser Back restores them with a retained document while its invoking results are active. [Search order](../../docs-viewer/runtime/js/shared/docs-viewer-search-controller.js) · [Footer projection](../../docs-viewer/runtime/js/shared/docs-viewer-document-controller.js)

Clearing Search or changing its query or scope ends that navigation and leaves the current document open at its reading position. Switching to Recent, refreshing Search or deleting a matched document also ends the sequence. Select a document in the current results to start a new sequence. A freshly loaded URL opens its exact document and restores any URL query. Selecting a result establishes its sequence in that tab. [Search controller](../../docs-viewer/runtime/js/shared/docs-viewer-search-controller.js)

### Query And Ranking

A multi-term query intersects the normalized matches. Text prefixes start at two characters. Standalone integers use exact title postings, including comma-grouped forms. Ranking uses the active scope's fields, favouring exact title, title, heading, summary, then body and code. Ties sort by title and exact identity. [Browser matcher](../../docs-viewer/runtime/js/shared/docs-viewer-search.js) · [Tokenizer](Docs_Search_Tokenizer.md)

### Payload Contract

`docs_viewer_search_index_v4` has schema/version/time/count in its header, ordered `fields`, exact `docs` rows and field-specific `terms` postings into the zero-based table. Media rows carry `kind: catalogue-work` or `kind: catalogue-gallery` and the exact target `id`. Works use the configured Catalogue icon and open directly. Galleries use the stacked pictures icon and open their grid. Summary text contributes postings rather than result-row text. The content version covers schema, fields, rows and terms. Identical builds can keep the saved bytes and timestamp. The browser constructs result routes. [Search builder](../../docs-viewer/build/build_search.py) · [Scope filenames](../../docs-viewer/services/docs_search_scopes.py)

### Source Boundary

Text scopes extract their configured fields from selected Markdown. Supported visible references contribute display text. **Tile**, **Tile + text** and **Text link** each contribute the Concept’s full title once. Search uses the current title from the Concepts selected for indexing. For a destination outside that selection, the saved label supplies the text. **Selected text** contributes the authored phrase, like any other inline document link. The producer removes registered media tokens, active Docs image tokens, Related Links-only references to documents, Works and Galleries and authored page-break directives before ordinary text extraction. Code examples keep their code-field treatment. The renderer separates readable prose, headings and code. Link destinations, media paths and markup attributes do not become prose terms. Ordinary image alt text and visible HTML text can contribute. [Tokenizer](Docs_Search_Tokenizer.md) · [Reference grammar](Document_And_Catalogue_References.md#supported-source-forms)

## Saved Results In Manage

**Saved results** sits after **Recent** in Manage. Its picker shows ten rows and scrolls when more saved lists are available. Select a row to **Load** a list or **Delete** it after confirming its name. **Save as new** captures the complete ranked document matches from a live Search, including rows beyond **More**. Work and Gallery buttons belong to live Search and stay out of saved document lists. [Manage modal](../../docs-viewer/runtime/js/management/docs-viewer-saved-searches.js)

A loaded list keeps its file order through paging and supplies that order to **Previous** and **Next**. Opening a document reads the current Working payload. Use the **X** beside the list name to close it. Closing the list, deleting it or switching the Index to a different view ends the sequence and leaves the displayed document open. A retained Back can restore the arrows while the same list remains active. A new reader session can load the saved list from the modal. [Results controller](../../docs-viewer/runtime/js/shared/docs-viewer-search-controller.js) · [Delivery and acceptance](../deliveries/Docs_Viewer_Saved_Search_Results.md#acceptance-and-release)

Manage lists the `.json` filenames in `working/source/saved-searches/` beneath the configured Docs workspace. Create or edit a UTF-8 JSON file there by hand, then load it from the modal. The file is an ordered array of objects with a unique `doc_id` or `collection` and `doc_id` pair, and a `title` for each row. Use the exact configured `collection` ID for a named-collection document. For an ordinary document, omit `collection`. A saved title is the row label. A missing document is reported by the normal reader when opened. [Working source and backup](Source_Organisation.md#storage-and-roles) · [Saved list service](../../docs-viewer/services/docs_saved_searches.py)

## Build And Publication

**Refresh Search and Recent** updates the shared Search scopes, the private Project Notes scope and Recent. Full Working Build supplies its loaded inputs to the same owners. The standalone Search command refreshes Search. Changed shared scopes and Recent queue independently. The private index stays in its collection's Working storage. Ordinary saves preserve the saved discovery files. Publish transfers queued bytes through Preview and the repository, and Deploy Public releases the new snapshot. [Working generation](Builder.md#working-rebuild) · [Discovery refresh owner](../../docs-viewer/services/docs_discovery_refresh.py)

## Collection List Preparation

A collection report loads the exact configured manifest and sorts and filters the loaded rows. Opening a direct ordinary or collection document route uses its by-ID payload independently of the list. Manage applies committed document effects to its retained lists. Authored artwork uses the document's assigned thumbnail. Catalogue thumbnails use the Work ID and the configured rendition policy. Collection lists display thumbnails as centre-cropped squares using the saved images. [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js) · [Collection manifests](Generated_Data_Contracts.md#collection-manifest-ownership) · [Thumbnail assignment](Media_And_Asset_Handling.md#assigned-document-thumbnails)

Public Library and Context start with 20 documents per page. When there is more than one page, the pagination icon switches between **Show all documents** and **Show pages**. The tab remembers the chosen mode when returning to the list. Stars in Context leave the list order and page boundaries unchanged.

### Moments

**[Moments](/docs/?doc=d-20260907-180859-c425b2)** opens as a grid of thumbnail links in Manage and Public. The grid has eight columns in a wide pane, six or four in narrower panes. Hover over a shape to see its title. The title also names the link for screen readers. A grey shape opens a Moment with no [assigned thumbnail](Media_And_Asset_Handling.md#assigned-document-thumbnails).

In the top site row, choose **Switch to List view** to read the titles as text links, or **Switch to Grid view** to return to the shapes. Manage puts **Select** and **Actions** beside the switch. Opening a Moment replaces these controls with the reading controls. Choose **index** to return to the view you were using. Both views show the whole collection in A–Z order, which **Previous** and **Next** also follow.

The 64 shapes from *forms* (Work 01196) follow A–Z position. Adding or renaming a Moment can change which shape frames it. Narrowing the pane keeps the same shape on each link. The 65th Moment starts the sequence again.

### Themes

**[Themes](Collections_And_Books.md#context-and-themes)** opens on six essay columns, arranged in two rows of three in narrow panes. A circular cover or title opens the essay. Next and Previous follow the saved order when entering from this list. Hover over a picture or focus it with the keyboard to see its title and pick out the same Work elsewhere in the six columns.

Select the overlapping circles below *element* to open its 47 Works in Series order. The tooltip and accessible name give the action, count and Theme, for example **Browse all 47 works in element**. The six headings now act as filters. A ring marks each selected Theme. Choose *dream* to see the Works shared by both. The same Work must belong to both Themes. Different pictures from one Series can belong to different Themes.

The selected names appear in bold below the gallery in the order chosen, for example **element + dream**. Hover over a picture or focus it with the keyboard to see its title on the next line.

Choose **index** at the top to clear one or both Themes and return to the six essay columns. Keyboard focus returns to the first selected Theme’s essay link. You can also choose a selected heading again to release it. Releasing the last Theme returns to the essays. Choosing a third Theme starts a new selection.

Opening a picture in either view uses Media View. **Back to document** returns to the same picture and scroll position. The tab remembers the selected Themes. Manage **Select** temporarily shows the essay checkboxes and **Done** restores the previous view.

### Concepts Collection Browsing

In Manage and Public, the info icon beside the Palace sort button is labelled **About concept hexagrams**. It opens the Context essay on the hexagram draw, tile colours and Palace order. [concept hexagrams](/docs/?collection=context&doc=d-20261130-215408-c3ede8)

Opening a Concept shows two short passages within the normal document width. The Concept opening and its hexagram reading use small type. Their H1s use the reader’s H2 size, with the symbol tile and hexagram glyph each centred on the first line of its title. The opening comes first when the pane is too narrow for two columns. A longer essay can continue below both passages at normal body size and full width, followed by Related Links. The grid’s symbol toggle applies only to the tiles. [Paired readings in Source](Source_Editing.md#concept-paired-readings)

Concepts opens in **A–Z** order with palace tints on in both Public and Manage. Each tile shows its saved symbol and title and opens its document. The title names the link, and Manage can also announce a Draft marker. Select the castle, **Sort by Palace**, to read the Concepts in the Eight Palaces order of their assigned hexagrams. Select **Sort A–Z** to return to title order. Open any tile and use **Previous** and **Next** to follow the chosen order through the documents. If **Filter Concepts** is active, the sequence includes only titles or subtitles that match. [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js)

Each hexagram has a fixed shade within its palace. Its tile keeps that shade through sorting, filtering and changes between light and dark appearance. Water and Fire use light lettering. The other six palaces use dark lettering. Select the outline swatch book, **Hide palace tints**, for neutral tiles in the current appearance. The three-colour swatch book, **Show palace tints**, brings the colours back. Returning to the grid in the same tab restores the sort, filter, tint and symbol settings. [Fixed palace table and colours](../../docs-viewer/runtime/js/shared/docs-concept-palaces.js)

Select the hexagram 62 icon (䷽), **Show hexagrams**, to see each numbered Concept's assigned figure above its title. The button then shows **Qu**, labelled **Show symbols**, to return to the authored short symbols. The short symbol and hexagram share a row, keeping the title in the same position when you switch. The figure's accessible description gives its Wilhelm–Baynes name and book number. An unnumbered Concept shows its title alone in hexagram mode. Switching symbols preserves the current filter, order and checked Manage tiles. The report remembers the choice on return in the same tab. [Concepts manifest fields](Generated_Data_Contracts.md#collection-manifest-ownership) · [Draw roster and provenance](../deliveries/Concept_Numbers_And_Hexagrams.md#one-time-assignment)

An existing Concept can have an empty title. Its whole tile still links to the document and looks blank when the selected symbol is also empty. Its accessible link name combines **Untitled Concept** with the document ID. Empty titles sort first in A–Z, using document ID to break ties.

In Manage and Public portrait layouts from 40rem to 820 px wide, Index uses its 20rem width and **Filter Concepts** sits beside it while Index is collapsed. When Index is expanded, the filter sits above the collection results. In narrower portrait layouts, Index fills the available width and the two search groups stack. [Reader layout](../../docs-viewer/static/css/docs-viewer.css)

At a report width of 800 px or more, the 64 Concepts form an 8 × 8 grid. A–Z reads down each column. Palace reads across each row, starting with Heaven and ending with Lake. From 536 px to just under 800 px, both orders read across four tiles per row. Below 536 px they read across two. Filtering closes the gaps and keeps the relative order of the matches. Keyboard focus follows the reading order at each width. On desktop the report uses the pane beside Index with Info open or closed. [Report styles](../../docs-viewer/static/css/docs-viewer-reports.css) · [Desktop reader layout](../../docs-viewer/static/css/docs-viewer.css)

In Manage, **Select** shows a separate checkbox centred above each tile and holds the current filter and order. Use the checked documents with the available collection actions. **Done** hides the checkboxes on the same grid. [Standard collection actions](Collections_And_Books.md#standard-collection-actions)

### Library Collection Browsing

Public Library defaults to A–Z. **Shuffle** orders the loaded documents randomly in the browser and returns the list to its first page. The tab snapshot stores the shuffle seed with the current page so returning from a document restores the same order for the same manifest, even when the report is rebuilt. Switch back to A–Z, then use **Shuffle** again for a new order. Manage Library offers A–Z and Last added. [Browsing projector](../../docs-viewer/runtime/js/shared/docs-collection-browsing.js)

The **Selected Documents** star filters the current Library order to IDs in [Selected Documents](Source_Organisation.md#selected-documents). The report reads membership on first use or when restoring an active filter. It reuses that list while open and applies star changes from Manage. Sorting, paging and **Previous** and **Next** use the matching documents. Turn the filter off to restore the earlier page, display mode, sort, Shuffle order and scroll position.

### Catalogue Collection Browsing

The Catalogue host accepts `catalogue-view=painting`, `video`, `writing` or `albums`. The first three links open the same Galleries in Media View as the **Painting**, **Video** and **Writing** toolbar buttons (Gallery IDs `362`, `363` and `365`). **Back to document** restores the report and returns focus to the shortcut. [Viewer routes](../../docs-viewer/runtime/js/shared/docs-viewer-router.js) · [Collection report](../../docs-viewer/runtime/js/shared/docs-collection-report.js)

The music-note **Albums** button and the Albums link show only Galleries marked Music, sorted by title. The list shares the Gallery inventory loaded on demand for Catalogue search. Selecting an album opens its Gallery in Media View. **Back to document** restores Albums. The **index** button or a second click on **Albums** restores the previous List, grid or search results. Editing the search field resumes ordinary Catalogue search.

The Catalogue host uses the Catalogue document manifest for Work IDs, titles and dates. Its **work or gallery** field searches all Works by title or Work ID and loads `galleries/report-search.json` when it needs Gallery titles and membership matches. It groups Gallery-title matches, Galleries containing matching Works, then Work results. Search pages have 20 entries. A new search defaults to **A–Z**. Within the Work results, exact title matches come first, titles starting with the query come next, and other matches follow. Each of those sets is alphabetical. **Last added** orders results by date within the two Gallery groups and the Work group. Refining a query preserves the chosen sort. [Catalogue read models](Catalogue_Indexes_And_Payloads.md#generated-read-models) · [Browsing projector](../../docs-viewer/runtime/js/shared/docs-collection-browsing.js)

Unfiltered List starts with up to 64 of the latest Works. **Shuffle** advances that mode's selection. The rolling Gallery has its own cycle, adding a column of eight and keeping up to eight columns. Switching back to List restores its displayed Works and scroll. The tab remembers the view and displayed Work IDs. A successful Manage Regenerate resets to the default List. The **Open selection in Media View** action uses the unfiltered List sequence. [Shuffle data and cycles](Catalogue_Shuffle_Randomness.md) · [Discovery grid](Catalogue_Media_View.md#discovery-grid)

**Selected Works** reads [Selected Documents](Source_Organisation.md#selected-documents) on demand. Manage reads the Working list each time you turn the filter on so that changes from Studio appear. The public report reuses the published selection during its lifetime. A retained Manage list receives star changes from Work documents. The report filters the full manifest by Catalogue ID, then shows the matching Works in the current title or Last added order. The query narrows Works by title or ID. Paging, Previous and Next, and Media View use that same Work sequence. Switching off the filter restores the previous search, page, sort, List or grid and scroll position.

The ordinary Catalogue query uses `catalogue-search` on its host URL, independently of Index `q`. An explicit Catalogue search link applies that query and opens its first page. Selected Works keeps the filter and its query in the tab's report state. A retained Back uses the report's saved page and controls. [Collection report state](../../docs-viewer/runtime/js/shared/docs-collection-report-state.js)

Manage **Copy Catalogue link** supplies relative Markdown links to the four views. **Current search** is available for a nonempty ordinary Catalogue query and disabled in Selected Works. Links to a Catalogue view or search are navigation shortcuts and do not add the Catalogue host to Related Links.

## Exact Document Navigation And Return

| Action | What is restored |
| --- | --- |
| Open an ordinary Search or Recent document result, then **browser Back** | The immediate calling document or report, its reading position and the opener when it is still visible. The Index retains its current view, query and result scroll. |
| Open a document from its collection, then choose **index** | The reader reuses the collection view you just left, including its position and loaded thumbnails. The shortcut adds a history entry, so **browser Back** returns to the document. |
| Choose **index** after arriving by direct link or from a different view | The reader opens the document’s own collection index. It can restore that collection’s saved controls from the tab. |
| Open a tile from Concepts, then **browser Back** | The grid at the available pane width, the current filter and focus on the invoking tile when it is still visible. |
| Open a Work from the Catalogue list or its search, then **browser Back** | The retained Catalogue report and its browsing state. The reader can reuse the mounted list and data. |
| Open Work A, follow **Next** to Work B, then **browser Back** | Work A. The report is now outside the retained pair. The Work's **index** shortcut opens Catalogue and restores its last-visible controls from the tab snapshot. |
| Open a Gallery result in **Media View**, then **Back to document** | The underlying document or report, scroll and invocation focus. Media View uses the current browser entry. If you follow its `cat.` or Context document link, later browser Back returns to the underlying caller. |
| Open a Context title or Concept hexagram from [Project Notes](Collections_And_Books.md#project-notes) in Manage, then **browser Back** | The preceding document or empty folder and its index selection. A same-tab link keeps the Project Notes pane beside the opened document on desktop. Its URL and Source editor identify the original Context document or Concept. |
| Open a shared URL, reload, or use browser history beyond the retained pair | The exact URL opens in a new reader session. Catalogue and other collection reports in the same tab can restore saved controls when opened. Earlier document mounts and Index result paging belong to the old session. |

### Collection Previous And Next

Same-tab collection links capture their invoking order. Previous and Next use that order across report pages, including the filtered Library sequence. Concepts uses the filtered A–Z tile order in Public and the current filtered tile order in Manage. Catalogue uses its displayed List, captured rolling grid order or matching Work sequence from its own search. Gallery results activate Media View independently. Book uses the saved Manage Tree or the generated web TOC sequence. The TOC host can supply that sequence on direct entry to the TOC. [Collection navigation](../../docs-viewer/runtime/js/shared/docs-viewer-collection-navigation.js) · [Book source and placement](Source_Organisation.md#book-source-and-provenance)

### Authored Page Breaks

Documents in Context, Themes, Concepts, Moments, Library and Texts open in paged mode when they contain authored page breaks. The document toolbar has **Go to page 1** and a pagination toggle beside **Index**. The page footer has **Go to page 1**, **Previous page**, the current position in **1 / 12** format, and **Next page**. Page navigation starts at the top of the selected page and updates `page` in the current URL without adding browser history entries. A document link without `page` opens page 1. A saved page URL remains bookmarkable, and a heading link reveals the page containing its target.

The pagination toggle's **Show all text** action shows the full document and scrolls to the start of the current authored page. **Show pages** checks the page visible at the top of the reading pane when selected and opens that page at its start. In continuous reading, **Go to page 1** scrolls to the start of the document and the URL omits `page`. Static HTML exports contain the full text in reading order. [Source page breaks](Source_Editing.md#directives) · [Reading page controller](../../docs-viewer/runtime/js/shared/docs-viewer-reading-pages.js)

### Browser History

The reader retains its active mount and one immediate caller. A new document opening pushes a browser entry and releases any older caller. Returning consumes the active return context. Same-document anchors and browse/filter changes update the existing entry. An older browser destination reloads its exact URL. The Index's loaded view is independent of that pair. [Navigation owner](../../docs-viewer/runtime/js/shared/docs-viewer-navigation.js) · [Route workflow](../../docs-viewer/runtime/js/shared/docs-viewer-route-workflow.js)

Each configured collection also saves its latest visible query, sort, page, filters, supported contribution controls and scroll per host and viewer path in tab `sessionStorage`. This snapshot restores controls against the current inventory after a remount. It does not hold payloads or mounts. A heading hash takes precedence over saved scroll. If storage is blocked, restoration is limited to the current page session. Missing targets fail at their exact route; a removed or hidden opener can leave focus on the restored view. [Tab snapshots](../../docs-viewer/runtime/js/shared/docs-collection-report-state.js) · [Media return](Catalogue_Media_View.md#gallery-presentations)

[Design rationale](../design/Reader_Discovery_And_Return.md) · [Accepted navigation evidence](../deliveries/Document_View_And_Return_Navigation_Handoff.md#acceptance-and-separate-work) · [Scoped Search evidence](../deliveries/Public_Index_Search_Scopes.md#3-verify-the-cutover-locally) · [Search result navigation acceptance](../deliveries/Docs_Viewer_Search_Result_Navigation.md#acceptance-and-release)
