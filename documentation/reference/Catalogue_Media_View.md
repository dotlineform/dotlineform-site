---
draft: false
doc_id: d-20260903-154141-7c9e4b
title: Catalogue Media View
added_date: "2026-09-03 15:41:41"
last_updated: "2027-01-01"
summary: Exact Work and Gallery links, responsive images and film playback, Gallery navigation and static-consumer boundaries.
ui_status: done
parent_id: d-20260519-000000-a0da45
---
# Catalogue Media View

Media View opens an exact Catalogue Work or Gallery in the Docs Viewer main pane. Working and public use the same view and read Catalogue data for their own route. [Reader workflow](../guide/Find_And_Read_Things.md) · [Generated data contracts](Generated_Data_Contracts.md#catalogue-reference-and-presentation)

## What links appear

A Work’s optional credit appears immediately above its catalogue number in both the Catalogue document and Media View. A linked contributor name opens their website in a new tab. [Credit authoring](Catalogue_Work_Editor.md#create-and-save)

| Surface | Links and their source |
| --- | --- |
| **Work in Media View** | The caption shows the title, direct Concept tiles, Gallery links, external links, backlinks from Context, Themes and Texts, optional credit and `cat.` number, in that order. Gallery links list direct memberships first, then distinct Galleries explicitly related to the Work's Series. The invoking Gallery or Discovery grid also has a return link. The catalogue number opens the Work document in the current viewer and retains the Index search. |
| **Gallery in Media View** | The Gallery title, direct Concept tiles and member grid use the exact Gallery record. A Context, Themes or Texts document appears once if it names the Gallery through a visible reference or a Related Links-only selection, or names a Work anywhere in its member list. Each backlink uses its collection's configured icon. |
| **Work's Catalogue document** | The Work metadata lists direct Galleries first, then Series-related Galleries. Selecting a Gallery opens it in Media View. Beneath the image or film player, downloads and external links precede the `cat.` number. The generated `[[links|context]]` section shows backlinks, passage Concept tiles and any deliberate Related Links-only rows. All collections can contribute subject to the [visibility rules](Related_Links.md#generated-data-and-freshness). A reader can pin that list in Info. [Related Links](Related_Links.md) |

Concept tiles appear first in title order when a Concept document names this exact Work or Gallery, or when a [passage](Related_Links.md#concept-associations) assigns it there. Gallery membership never transfers tiles in either direction. For example, *balance machine 1* shows *map* and *signal*. Its soundtrack Gallery can list the same essay without showing either tile.

**If expected backlinks are missing**, check the referring document's collection and Catalogue target. A Work image in Context, Themes or Texts supplies the pictured Work ID. When it opens a different Work, both IDs count. A Doc image opening a Work or Gallery and a Media View token supply their selected target. A Gallery-only reference supplies the Gallery ID for that Gallery's backlinks. A link to a Work’s Catalogue document, including ordinary Markdown, counts just like a Media View link to that Work. The `context` heading on the Catalogue document names its Related Links section and places no collection filter on that list. [Document and Catalogue references](Document_And_Catalogue_References.md) · [Related Links](Related_Links.md#generated-data-and-freshness)

Save the referring source or rebuild the exact saved document. Generation writes the distinct `work_ids` and `gallery_ids` as optional `catalogue_targets` on its manifest row. Media View uses the loaded Index to choose which of the four collections to read. A draft collection appears only in Manage. Working can show draft rows and reads each included manifest once per Media View opening. Public shares lazy page-session reads of eligible rows with the collection reports. Check the publication queue and deployed snapshot for a public change, then reload the public reader. If a manifest read fails, Media View names the unavailable collection and displays matches from any successful read. The image or grid is usable while the links load. [Backlink projection](../../docs-viewer/services/docs_generation.py) · [Reader provider](../../docs-viewer/runtime/js/shared/docs-viewer-workspace-provider.js) · [Publication workflow](../guide/Publish_And_Deploy.md)

For missing **Gallery links**, check direct Work membership and the separately authored Series–Gallery association. Refresh generates the current inputs, including `series-galleries-index.json`. Regenerate adopts the affected Work's data into its Catalogue document. Open the updated presentation in Working, then follow the ordinary queue and deployment for Public. Missing image or Gallery data is a separate exact-target failure. [Catalogue Save and Refresh](Catalogue_Save_And_Refresh.md) · [Catalogue workflow](../guide/Maintain_The_Catalogue.md) · [Broken Links](Broken_Links.md)

Work and Gallery captions group all links together below the title. At the default text size, the first tile or link starts 44px below the title. Link rows have 10px between them, with 14px before a Work’s credit or catalogue number. Missing link types leave no empty rows. A caption without links keeps its ordinary title spacing. [Shared stylesheet](../../docs-viewer/static/css/docs-viewer.css) · [Examples and measurements](../deliveries/Concept_Associations.md#related-links-and-media-view)

## Authoring

On the Source toolbar, **Insert image → Work** can open that Work in Media View, its Catalogue document, another Work in Media View or a document. **Insert image → Doc image** can open a Work or Gallery in Media View while keeping the chosen crop or screenshot in the passage. **Insert link → Work** can open that Work, its entry or one of its Galleries. **Related Links only → Work** adds a thumbnail to the section and keeps the Work backlink. **Related Links only → Gallery** lists a Gallery by its row label. Both section choices keep the body clear. Save the source to update the reader. [Source forms and editing](Document_And_Catalogue_References.md#supported-source-forms)

## Related Works

The [Related Links thumbnails](Related_Links.md#work-thumbnails) supply an ordered list of Work IDs to Media View. It loads the selected Work directly, with no grid or saved Gallery. A single Work opens on its own. For a longer list the existing Work controls use that order until the reader chooses a Gallery, which supplies its own members and grid. The reader loads each Work on selection and reuses it during the document mount. [Media View runtime](../../docs-viewer/runtime/js/shared/docs-viewer-media-detail.js)

## Gallery Presentations

A Gallery reads one exact `gallery_record_v3` via `/docs/catalogue-gallery?gallery_id=…` in Working or the configured Gallery records base in Public. Music Galleries use the Track IDs assigned to their direct members in Studio. Numbered members come first in ascending numeric order. Equal positions and unnumbered members follow natural, case-insensitive title order with exact Work ID as the tie-breaker. Ordinary Galleries use the same title order for all members.

The grid and **Previous / Next** use this sequence across page boundaries. Only the active page of thumbnails is mounted, with up to 64 per page. A Work's full presentation is read by exact ID when selected. The invoking Gallery link returns to the page containing the selected Work. Empty Galleries show an empty state. An unavailable or superseded selection leaves the current view in place. [Shared Media View](../../docs-viewer/runtime/js/shared/docs-viewer-media-detail.js)

In Public, Work images and Gallery grids share a layout based on the width inside the Media View panel. At 36rem or wider, the metadata sits alongside the image or grid. In a narrower panel it follows below. Gallery thumbnails wrap to the available column width at their normal size, keeping the active page in its existing order. [Reader stylesheet](../../docs-viewer/static/css/docs-viewer.css)

The Content Detail host owns the outer **Back** and **Open in new tab** controls. Back restores the invoking document or result context, scroll and focus. A link from a pinned Related Links list opens against the document displayed when selected. [Info Panel](Info_Panel.md) · [Reader return rules](../guide/Find_And_Read_Things.md)

## Film Playback

A film playing in a Catalogue entry pauses when you return to the Catalogue index or navigate to another document. This also applies when the reader keeps the entry available for Back.

A film opens in Media View on its poster with the browser’s controls. The player preserves the poster’s aspect ratio and scales down as needed for the pane width and viewport height. One player is mounted for the selected Work. Returning to the grid, changing Works or closing Media View stops playback. If a film is playing in the underlying Catalogue document when Media View opens, it pauses. **Open in new tab** opens the film’s full-size poster. [Shared player](../../docs-viewer/runtime/js/shared/docs-viewer-catalogue-video.js) · [Media View lifecycle](../../docs-viewer/runtime/js/shared/docs-viewer-media-detail.js)

## Audio Playback

A prepared track shows its cover and a native audio control beneath it in the Catalogue entry and in Media View. Press Play to listen or use the control to seek. Opening Media View pauses playback in the underlying entry. Moving to another Work, returning to the grid or closing Media View releases its player. **Open in new tab** opens the cover. Authored listening and viewing links appear in the Media View caption for tracks and films, including Works offered through an external link alone. [Work media](Catalogue_Work_Editor.md#persistent-media)

## Discovery Grid

In the unfiltered Catalogue **List**, **Open selection in Media View** passes its displayed IDs, titles and thumbnails in order for up to 64 Works. With **Selected Works** active it passes every matching Work across report pages in the current sort order. From a Work, use **Catalogue Discovery** or **Selected Works** to return to the corresponding grid. Outer Back returns to the List opener. The rolling Catalogue Gallery opens Work documents directly. [Reader workflow](../guide/Find_And_Read_Things.md)

## Data and consumers

Media View resolves the selected Work through the adopted Catalogue by-ID payload and configured rendition roots. Build prepares inline image renditions and reference slots for rendered documents. The shared renderer uses actual rendition widths and measures the responsive slot. **Open in new tab** uses the prepared full-image target. Export and content-bearing Prepare package use the shared static preparer. Docs Review uses its package contract. [Adoption](../../docs-viewer/services/docs_catalogue_projection.py) · [Catalogue renderer](../../docs-viewer/runtime/js/shared/docs-viewer-catalogue-rendering.js) · [Export](Export.md) · [Prepare package](Document_Packages.md) · [Docs Review](Docs_Review.md)

The design explains how Media View and document relationships fit together. The delivery records cover the reader and the Source authoring workflow, including the migration and backlink checks. [Design rationale](../design/Media_View_And_Document_Relationships.md) · [Reader delivery](../deliveries/Media_View_And_Document_Relationships_Review.md) · [Media View link authoring](../deliveries/Media_View_Link_Authoring.md)
