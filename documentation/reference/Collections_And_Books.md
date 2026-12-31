---
draft: false
doc_id: d-20260728-113139-763354
title: Sub-Scope Index Architecture
added_date: "2026-07-28 11:31:39"
last_updated: "2026-12-31"
summary: Collection host ownership, exact actions, Book placement, editions and publication.
parent_id: d-20260424-000000-50b63f
---
# Collections and Books

A configured collection owns its document and media storage. The ordinary Index host provides an entry to that collection, and each member opens through the common reader. Manage supplies the authoring controls. [Reader browsing and return](Reader_Discovery_And_Return.md#collection-list-preparation) · [Report composition](Reports.md)

## Collection Identity

[Workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json) binds each exact `collection` to its `report_host_doc_id`, display title, icon and storage settings. The host is an ordinary document with its own source and place in `index-order.json`. A typical host declares `docs_collection` and the configured collection in its body. Living Memory uses the ordinary host as its TOC. In Manage, the host and members share a persistent side pane for Book curation or the Project Notes folder index. [Collection pane](../../docs-viewer/runtime/js/management/docs-viewer-collection-pane.js) · [Report source](Reports.md#source-contract)

Ordinary document targets use `{doc_id}`. Collection targets use the exact `{collection, doc_id}`, also expressed in the reader URL. Selection carries the configured collection and explicit checked document IDs. The displayed document supplies document actions. The collection host supplies its own actions and is the destination of a member's **index** shortcut. [Source organisation](Source_Organisation.md#document-and-collection-identity) · [Runtime action policy](Docs_Viewer_Runtime.md#document-action-policy)

## Reachability Is Not Ownership

Moving the host in the ordinary Index changes its placement. The collection still owns its existing sources, member IDs, media and manifest. Draft or inherited exclusion on the configured host withholds the collection's public documents and manifest entries. Working keeps the collection usable. An ordinary Delete removes its selected ordinary source subtree. Any collection withdrawals follow the host eligibility change, while removing member sources requires a collection-owned operation. The report implementation remains registered independently of which document uses it. [Eligibility and queue](Builder.md#publish-preparation) · [Host reparenting evidence](../deliveries/Sub_Scope_Report_Reparenting.md)

## Standard collection actions

The shared `docs_collection` report owns the results, while the configured provider opens the exact document by ID. Manage supplies one explicit contribution for selection, applicable collection actions and updates from completed writes. **Select** changes the checked set. **Collection Actions** offers workflows appropriate to that owner, including New, Import, Prepare package and Export where enabled. Export and Prepare package use exact checked IDs. Import chooses the displayed collection for an ordinary incoming file, while a trusted returned package retains its manifest-owned destination. Confirmed document Delete uses the displayed exact document. Book additionally supports a confirmed batch in its pane. [Manage contribution](../../docs-viewer/runtime/js/management/docs-viewer-management-collection-default-contribution.js) · [Docs Import](Docs_Import.md) · [Prepare package](Document_Packages.md) · [Media cleanup](Media_And_Asset_Handling.md#document-delete-media-cleanup)

In selection mode, **Save results** saves the checked documents in report order to a named JSON file in `working/source/saved-searches/`. The report retains the checked rows. The file gives analysis a list of exact Working documents and can also be loaded from the Index's **Saved results** picker. With pagination off, the checkboxes cover the current full report list. [Saved results format and reader workflow](Reader_Discovery_And_Return.md#saved-results-in-manage)

## Collection subtitles

Library, Texts, Context, Themes and the [Moments text list](Reader_Discovery_And_Return.md#moments) show an optional subtitle within the title link. The default label is `Title — Subtitle`. A document with `subtitle_list_style: inline-italic` uses a space followed by the subtitle in italics. `subtitle_list_style: no-subtitle` gives the document a title-only label in the collection list and Search. Use `[[title]]` in these collections to display the heading and optional small subtitle on the reading page. A–Z sorts by the main title, and Search can find words in the subtitle with any list style. Concepts uses the full title on each tile, its filter can find words in the subtitle, and the reading page uses paired headings. [Title authoring](Source_Editing.md#title) · [Concept paired readings](Source_Editing.md#concept-paired-readings)

Living Memory chapters support the same `[[title]]` directive. Copy to Book carries the Library subtitle wording with the body. The Living Memory List, Tree and TOC use the main title alone.

## Context and Themes

**Context** (`context`) describes how particular works or related projects were conceived and made. **[Themes](/docs/?doc=d-20261215-200610-d8dcea)** (`themes`) follows recurring questions across the portfolio. Each essay is a Markdown document in the collection. The author chooses which Works, Galleries, Concepts and other writing to link.

Themes follows Context in the Index. The six columns follow the reading order *dream → conditions → code → vessel → fragment → element*. Select a circular cover or title to read the essay. The six pictures below each title follow its chosen sequence. Select a picture to open the Work in Media View. The button with two overlapping circles beneath each column opens that Theme’s [contact sheet](Reader_Discovery_And_Return.md#themes). The covers now select Themes. Release the last selected Theme to return to the essays.

The six circular covers show the hexagrams and [Palace colours](Reader_Discovery_And_Return.md#concepts-collection-browsing) of the Concepts with the same titles. This visual connection creates no document link or backlink. If a rename breaks the exact title match, the index uses the essay’s own thumbnail again. The saved thumbnail file is untouched.

The index is a fixed edition. **Save** changes the essay and its authored links, including Media View backlinks. The order of its pictures in the index and membership of the wider selection are separate editorial choices. Changing a star or editing the original spreadsheet leaves both intact. The essay titles and Catalogue images for the chosen IDs stay live.

To revise the index, edit [the edition](Generated_Data_Contracts.md#themes-edition) in the Docs workspace at `working/source/collections/themes/selection.json`. Change the appropriate `essays` sequence, the wider `works` list or both. Keep leading zeroes and check any replacement against the intended Series and Concept links. Rebuild the full Themes collection with `python3 docs-viewer/build/build_docs.py --stage working --write --collection themes --skip-media-builds` and reload Themes. An exact essay rebuild preserves the saved edition.

In Manage, choose **Actions → New** above the report to start another draft. Use **Document actions → Mark ready** on each finished essay and separately on the Themes landing page. While the landing page is a draft, Manage lists all the essays and publication excludes them. [Search and Recent](Reader_Discovery_And_Return.md#scope-and-eligibility) · [Catalogue backlinks](Catalogue_Media_View.md#what-links-appear)

## Texts

**Texts** (`texts`) owns standalone web editions of written works. Its ordinary Index host sits next to Catalogue. Manage uses the standard collection actions and offers both **A–Z** and **Last added**. The public collection report lists editions by title in **A–Z** order. Each edition has its own document ID and can link to the corresponding Catalogue Work. [Text edition workflow](../deliveries/Publish_A_Text_Edition.md)

## Project Notes

Open **Project Notes** in Manage. The compact index shows a thumbnail, **Project** and the **Series** icon beside the displayed note and its Source editor. **Expand Project Notes pane** adds **Notes**, **Galleries**, **Context** and **Concepts** in that order. Both views keep the same selection, filter, sort order and reading position. At narrow screen widths the collection host shows the index and a note opens on its own. Use **Return to collection** to see the index again.

The index starts in project name order. Select a heading to sort ascending (▲) and select it again to reverse the order (▼). The **Series** and **Notes** icons in the header sort by title, keeping each project together. To find folders that still need a note, sort by the file-and-pen icon in ascending order. Empty cells come first.

| Column | Action |
| --- | --- |
| Thumbnail | Click the image to select the project just as you would by name. The unlabelled column shows the first starred Work in the Series, in saved Selected Documents order. It stays blank when the Series has no starred Work. |
| Project | Click anywhere in the cell to read the note. For a project with several notes, such as *nerve (2)*, compact view offers a choice of titles. Expanded view opens the first note or keeps the current note if it belongs to that project. A muted name opens *no Project Note for this folder*. |
| Series | Hover over the icon to see the Series name. Click to browse its Works in Studio. An empty cell means no Series matched. |
| Notes | Each file-and-pen icon opens one note. Hover to see its title. For projects with several notes, a border marks the open note. Select mode adds a checkbox beside each icon. A folder with a blank Notes cell has no note yet. |
| Galleries | Each title opens [Media View](Catalogue_Media_View.md#gallery-presentations). The number in parentheses counts Works directly assigned to that Gallery, including zero. **Back to document** returns to the same note or empty folder. Sort by title to bring empty cells to the top. |
| Context | Click a title to read or edit the Context document beside the Project Notes index. |
| Concepts | Click a hexagram to open the Concept beside the index. Hover over a hexagram for its title or the ellipsis for the full count. The Concept heading sorts by the number of distinct Concepts, with gaps first in ascending order. |

The first Series click opens a Studio tab. Further clicks reuse that tab and switch the Series list without reloading Studio. The open Work and any unsaved edits stay in place. Command-click opens a separate tab. If you close the remembered tab or reload Docs Viewer, the next ordinary click opens a new one. Project Notes leaves independently opened Studio tabs alone.

When a Context document or Concept appears against several projects, the highlight and Finder button follow the row you clicked. **Source** edits the original document. Browser Back returns to the preceding document or empty folder and restores the selection. Click a note icon to return to a Project Note. Opening the link in a new tab or reloading its URL opens the document in its own collection. At narrow screen widths the document opens on its own.

Concepts reach a Series through an associated Work or an explicitly related Gallery. The association can come from a [passage](Related_Links.md#concept-associations) or a reference in the Concept’s own document. A document-only Concept does not spread to the Series mentioned by an essay. A Series can have Concepts without a Context essay. The index counts each Concept once per Series, shows the first three in title order and adds an ellipsis for more. A Concept without a hexagram uses the Concept icon.

The expanded index lists the Galleries for each Series in title order. Only explicit Series–Gallery associations in Studio place a Gallery beside a project. A Gallery without an association has its own row with the other cells blank, even when its name matches a folder or it contains Works from that Series. A Series without a matching folder also has its own row. These extra rows appear only when expanded. The Gallery total counts each visible Gallery once, even when it appears beside several folders.

To associate a Gallery with a Series, use [Series view in Studio](Catalogue_Work_Editor.md#gallery-and-series-definitions). Choose the Series, edit the Gallery, check **Relates to all works in this series** and save. Run **Refresh Catalogue** in Studio, then **Refresh projects** in Project Notes.

The thumbnail uses the Catalogue list image at half size (32 × 32 pixels). Adding or removing a star in this Manage tab or its remembered Studio tab updates the matching rows as soon as the change is saved. The first starred Work stays visible until you remove its star. The next starred Work then appears, or the cell clears if none remain. Use **Refresh projects** to pick up changes from a separate Studio tab.

Right-click anywhere on a row in either view and choose **Copy starred Work**. If the Series has several stars, **Copy 2 starred Works** (or the corresponding count) copies them all in Selected Documents order, starting with the thumbnail Work. Paste into **Source** to insert one [default Work image](Source_Editing.md#insert-image-or-link) per star, separated by a blank line. Each image opens its own Work in Media View and can be edited separately. Copying leaves the current note open. Rows without starred Works keep the browser menu.

The folder icon beside the **Project** heading opens the highlighted row’s top-level folder in Finder. Hover to see the folder name. The button stays available for a selected folder without a note. It is disabled when no folder is selected, the note has no matching folder or the filter hides the row.

To create a note, select a folder without a note or open an existing note for the same folder. **Actions → New doc…** requires a selected folder. The folder name supplies the initial title. Change the title if needed. The new draft opens in Source with its folder already assigned.

To reassign a note, edit `project_folder` in its front matter and save. Use the top-level folder name alone, for example `project_folder: nerve` for both *drunken vultures* and *nerve (abattoir)*. The assignment is independent of the note title and any Finder links in its body. A missing or unmatched folder leaves the note accessible for correction. Compact view shows **No folder** and the note title. Expanded view shows the title with the other cells blank. New, Save and Delete update the mounted list from completed document changes.

**Filter projects** matches the displayed rows by note, folder, Series, Gallery, Context or Concept title. It includes Concepts beyond the first three. Matching one Gallery keeps the project's other Galleries visible. The main Index searches the full collection, including draft bodies. Use **Refresh Search and Recent** when you want edits included in Search. Use **Source → Insert image or link → Inline link** to link a Work or Gallery. [Search scopes](Reader_Discovery_And_Return.md#scope-and-eligibility)

**Refresh projects** updates the folder index after folder, Catalogue, Context or Concept changes. Opening Project Notes reads the saved snapshot through `GET /docs/project-notes`. If there is no snapshot, use Refresh projects. The empty-object `POST /docs/project-notes` scans top-level Projects folders except names beginning with `.` or `_` and reads the saved Catalogue relationships and the Context and Concepts Manage manifests. It saves and returns `working/generated/collections/project-notes/metadata.json`. There is no separate Links report refresh to run. [Refresh service](../../docs-viewer/services/docs_project_notes.py) · [Catalogue inputs](Catalogue_Indexes_And_Payloads.md#shared-private-report-inputs)

Each manifest supplies its own `catalogue_targets`. The snapshot keeps Context documents and Concepts separately, with titles and assigned glyphs for Concepts. The browser joins each set to Series independently. For example, filtering for `grid` finds the *doll* folder through the print and *mesh*. The recording *balance machine 1* shares the *doll components* essay and has only *map* and *signal*.

The browser matches notes by `project_folder`. Work assignments identify the single Series for a folder. A Series can cover several folders. Each matching folder lists a Context document or Concept once, even when several references lead to it. [Folder matching](../../docs-viewer/runtime/js/management/docs-viewer-project-folders.js) · [Project Notes pane](../../docs-viewer/runtime/js/management/docs-viewer-project-notes.js)

Manage is the editing home. The original Markdown files are archived under `projects/_old notes/` with their project-relative paths. The `manage-only` collection type keeps the host, member pages and Search index in Working. It also excludes the notes from the public Selected list and from Related Links on shareable pages.

## Flat Book Collections

**Library** is a configured `book-collection` with a flat list and its own Index search scope. It holds independent source documents and can supply working copies to a curated Book. Public paginates the Library list. Manage offers a pagination toggle and starts with pagination off. **Living Memory** is the configured `curated-book`. Its curated order is separate from the flat storage. [Workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json) · [Reader discovery](Reader_Discovery_And_Return.md#collection-list-preparation)

### Book Curation In Manage

The desktop Book pane follows the configured host or page. **List** searches the full Working inventory. **Tree** shows **Opening pages** (including the ordinary TOC), Root chapters, Parts, Sections and **Back matter**. Use **Position…** to place the selected page. The Tree owns heading controls and the placement for new drafts. To bring a private Section to the top of the Tree, select its heading and choose **Edit section → Placement → Before Opening pages**. Sections placed there follow their saved sibling order in the Tree and Manage’s previous/next navigation. Choose **Top level** to return a Section to the main group of headings, or select a Part to nest it. A Book page’s **Table of contents** control opens the ordinary host. Write the host’s prose as ordinary Markdown and place `[[toc]]` where its generated web list belongs. [TOC authoring](Builder.md#book-table-of-contents)

The collection's `working/source/collections/<collection>/index-order.json` supplies `front`, `root`, `tree` and `back`. The ordinary TOC host appears exactly once in `front`. A Part can contain chapters directly and contain Sections. A Section holds private working pages. A top-level Section with `before_opening: true` appears above **Opening pages** in Manage. **Book settings → Link Part headings to their first ready document** saves `link_part_headings` in the order file. Working uses the first ready web chapter directly under an eligible Part. The heading represents that chapter and the remaining chapter links follow below it. [Placement and Save](../../docs-viewer/services/docs_book_tree.py) · [TOC projection](../../docs-viewer/services/docs_book_toc.py)

**Library → Select → Actions → Copy to Book…** copies the chosen sources as new drafts at Root or in a selected Section, adopts their owned body media and keeps Library ID/title provenance. The picker can also create a draft chapter at that placement or add the selected provenance records to an existing chapter. Clearing Library's copied indicators is a separate action. New, Import, Copy and Delete supply their saved placement changes to generation. [Book copy service](../../docs-viewer/services/docs_book_copy.py) · [Source and provenance](Source_Organisation.md#book-source-and-provenance)

### Book Editions

**Edit document → Edition…** sets **Both**, **Web only** or **Export only** on a front- or back-matter page. An omitted `book_edition` means Both. Moving a single-edition page out of front or back matter resets it to Both, including a move into a Section. Draft is the separate readiness flag.

| Saved placement | Web edition | Resolved export order |
| --- | --- | --- |
| Ready opening or back matter | Both or Web only | Both or Export only |
| Ready Root chapters and chapters directly under a Part | Included | Included |
| Sections, including those inside Parts | Private in Manage | Private in Manage |
| Draft pages | Private in Manage | Private in Manage |

For example, move a ready Root chapter into a Section. Book Save persists the placement, Working recomputes the web manifest and TOC, and the change queues that page's withdrawal. The page retains its ID, source and Draft status. Moving it back to Root or directly under a Part restores its web membership when the host is eligible. **Publish** applies those queued changes. **Refresh Search and Recent** applies edition eligibility to discovery when explicitly run. The generated web reading sequence includes eligible pages before the TOC and after the chapters. [Edition and reading-order owner](../../docs-viewer/services/docs_book_toc.py) · [Working publication](Builder.md#publish-preparation)

**Collection Export** makes an HTML snapshot of the checked collection documents and can produce a flat A–Z index. The ordinary TOC host is outside that checked selection. The Book's resolved export order is a separate input for the proposed whole-Book PDF/EPUB delivery. [Collection Export](Export.md#input-and-eligibility) · [Export Book proposal](../_working/Export_Book.md)

## Catalogue Work Records

Catalogue's configured host is the entry to the Work documents. Studio owns its canonical Work and Gallery data. Refresh selects Working records and Regenerate owns Work-document adoption and deletion. The collection reader consumes the exact Catalogue manifest and adopted by-ID payloads. [Catalogue lifecycle](Catalogue_Save_And_Refresh.md) · [Catalogue browsing](Reader_Discovery_And_Return.md#catalogue-collection-browsing)

[Design decisions](../design/Collections_Books_And_Reports.md) · [Host and Book delivery evidence](../deliveries/Collections_Books_And_Reports_Review.md)
