---
draft: false
doc_id: d-20260930-195002-b3417e
title: Related Links
added_date: "2026-09-30 19:50:02"
last_updated: "2027-01-01"
summary: The Related Links directive, Concept tiles, Work thumbnails, document and Gallery rows, and the relationship records used to build them.
parent_id: d-20260419-000000-d2e47b
---
# Related Links

`[[links|]]` shows incoming links and destinations the author explicitly added as **Related Links only**. Linking visibly to a page never suppresses a link back from it. A visible link or image alone adds no row on the referring page. [Media View link sources](Catalogue_Media_View.md#what-links-appear)

## Authoring Decision

Put `[[links|]]` on its own line. Choose **Insert related links** on the Source toolbar to insert it with the caret after the pipe. An optional literal heading, as in `[[links|Further reading]]`, renders as H2 in Catalogue documents and H3 elsewhere. Empty or whitespace-only headings render without a heading. Code examples stay literal. A document without the directive, or with no qualifying links, has no generated section or pin.

If A visibly links to B, B can list A. If B also links visibly to A, both can list each other. To list B on A without waiting for a backlink, add a **Related Links only** occurrence on A. B still appears just once.

Choose **Insert link → Related Links only** and select a document, Work or Gallery. Documents use their current titles. Works and Galleries open in Media View. The first deliberate Work or Gallery row label takes precedence over any visible reference to the same destination. For a Concept, the grid also offers **Related Links only**. Save creates the association even without a section.

Each exact destination appears once. Manage and Public show Concept tiles first, then Work thumbnails, then document and Gallery links with icons. Each group follows title order. A Context essay and a Work with the same title remain separate. The accessible names include the destination type for matching titles. [Source forms](Document_And_Catalogue_References.md#supported-source-forms) · [Section renderer](../../docs-viewer/build/docs_builder/related_links.py)

In the document body, spacing and a thin divider set off the section, and link rows use the viewer's small text size. The reader adds **Pin related links** to non-empty sections, including heading-free sections. It captures the already loaded title, optional summary and same list. Gallery buttons open Media View from the document displayed at activation. HTML Export retains the list and displays Gallery labels as text. [Info Panel](Info_Panel.md)

## Concept associations

A visible [Concept reference](Document_And_Catalogue_References.md#concept-links) has one assignment per occurrence. **Automatic** uses every visible Work and Gallery in the same passage, falling back to the document if there are none. **Document** always associates the Concept with the document. **None** leaves a clickable reference with no association. A **Related Links only** Concept always belongs to the document.

The opening text forms a passage. An H1, H2, horizontal rule or image with an explicit Title starts the next one. The titled image belongs to the new passage. The standalone `[[title]]` heading counts as H1. H3, H4, untitled images, captions and summaries leave the passage intact. A Work image counts even if it opens somewhere else. Include visible links and image destinations in either order around the Concept. Exclude **Related Links only** references and generated rows.

A document association gives the Concept a backlink to the referring document. A passage association counts as incoming at both destinations. The Concept lists the Work or Gallery. The Work lists the Concept. Both Works and Galleries show direct [Media View tiles](Catalogue_Media_View.md#what-links-appear). A link written in the Concept’s own essay gives the destination a tile too. The Concept needs its own incoming link, passage association or **Related Links only** selection to list that destination.

## Concept Symbol Tiles

Related Links shows one tile per qualifying Concept with a symbol. The tile uses the authored short symbol from column one of the Concept heading. The whole tile opens the Concept, with its full title available on hover and as the link’s accessible name. The row wraps to the available width in the document and the pinned Info panel.

At the default 16 px root font size, the symbol is 12 px and the tile’s minimum tap target is **26.4 × 26.4 CSS px**. Adjacent tiles have **12 px** between them, with **7.2 px** below each tile row. In the Concept document, column one uses the same tile, column two uses a 21 px hexagram, and each mark sits 10.8 px from its heading text. [Shared reader stylesheet](../../docs-viewer/static/css/docs-viewer.css)

The 20% increase in tile size and spacing gives adjacent links more room for iPad taps. The final sizing was accepted on iPad on 1 December 2026. Changing both the title and symbol of the *doll* Concept also confirmed that Related Links updates after Save. [Relationship maintenance](Builder.md#document-relationship-maintenance)

## Work Thumbnails

The reader and pinned Info panel show each Work as a 32 px square, even for a single Work. The row wraps to the available width. Hover or use keyboard focus to see the title. Touch screens add space around the image for a 44 px tap target. A missing thumbnail leaves the title as a working link.

Select a thumbnail to open that Work directly in [Media View](Catalogue_Media_View.md#related-works). With two or more Works, **Previous** and **Next** follow the row and wrap at either end. **Back to document** restores the reading position and focus to the opening thumbnail. Use **cat.** in Media View to read the full Catalogue entry, or Command-click or Ctrl-click the thumbnail to open the entry in a new tab.

The [Related Links runtime](../../docs-viewer/runtime/js/shared/docs-viewer-related-links.js) groups the existing Catalogue anchors in the loaded section. Sections with Works share one [thumbnail settings read](../../docs-viewer/runtime/js/shared/docs-viewer-workspace-provider.js) per document mount, including any pinned copy. The browser loads the existing Catalogue thumbnails lazily. Review and HTML Export keep the generated text links.

## Selected Icons And Collection Configuration

Text rows use decorative destination icons. Collection icons come from workspace configuration, ordinary documents use the document icon and Gallery rows use `images`. The Catalogue report host uses the configured Catalogue icon. [Collection icons](Source_Organisation.md#collection-icons) · [Icon renderer](Icon_Tokens.md)

## Generated Data And Freshness

Ordinary authored document links and supported Work image, Entry and Media View tokens contribute exact document edges. A Doc image can explicitly link to a document, including a Work’s Catalogue document. A Work image can link to a document while retaining its Work association. Opening the pictured Work in Media View or its own entry keeps the usual Work association. Opening a different Work in Media View associates the referring page with both Works, with an incoming backlink on each. This creates no link between the Works or automatic outgoing entry rows on the referring page. A Work's own Entry is a self-reference and is omitted. There is no Gallery document endpoint. Gallery rows come from passage assignments and deliberate section references. Generated rows create no authored edges. [Relationship builder](../../docs-viewer/build/docs_builder/links_builder.py)

Source Save and **Edit doc → Rebuild** update the selected relationships and regenerate affected pages and manifest rows. The local Links report projects only document edges. Readers use the list already embedded in each by-ID page. Both Manage and Public show passage rows contributed by at least one eligible source because they share that page. Manage Media View and Project Notes can also use private assignments. [Builder](Builder.md#document-relationship-maintenance) · [Generation owner](../../docs-viewer/services/docs_generation.py)

An ordinary document backlink or an authored link can expose a title and relationship before the destination is published. For example, a Context draft that refers to a Catalogue Work can appear in that Work’s Related Links. Links to Manage-only collections stay out of ordinary public-facing documents. A missing public document opens the [unavailable document notice](Reader_Discovery_And_Return.md#unavailable-documents). Publish transfers completed queued bytes. [Broken Links](Broken_Links.md) audits unresolved targets.

The standalone per-document Links view and Documents Linking Here report were retired. [Design](../design/Media_View_And_Document_Relationships.md) · [Delivery and outstanding review](../deliveries/Media_View_And_Document_Relationships_Review.md)
