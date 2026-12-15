---
draft: false
doc_id: d-20260930-195002-b3417e
title: Related Links
added_date: "2026-09-30 19:50:02"
last_updated: "2026-12-15"
summary: The Related Links directive, Concept symbol tiles, document and Gallery rows, and the relationship records used to build them.
parent_id: d-20260419-000000-d2e47b
---
# Related Links

Related Links is a generated section inside a document. It lists incoming document relationships, explicit outgoing document links, Work entries selected for the section and authored Gallery openers. Media View gets its document backlinks from the Context, Themes and Texts manifests. [Media View link sources](Catalogue_Media_View.md#what-links-appear)

## Authoring Decision

Put `[[links|]]` on its own line. Choose **Insert related links** on the Source toolbar to insert it with the caret after the pipe. An optional literal heading, as in `[[links|Further reading]]`, renders as H2 in Catalogue documents and H3 elsewhere. Empty or whitespace-only headings render without a heading. Code examples stay literal. A document without the directive, or with no qualifying links, has no generated section or pin.

For a link in the prose, **Insert image or link → Inline link → Document** lets you choose the words, size and destination icon. The generated section still uses the current title or Concept tile. An inline link to a Work’s Catalogue document counts as an explicit document link.

To relate a document without naming it in the prose, choose **Insert image or link → Related Links only → Document** and select the destination. For a Concept, use **Insert Concept link** to select from the grid. Save records the outgoing link and the destination’s incoming backlink whether or not either document contains `[[links|]]`. The directive controls where each document displays its side of the relationship.

Each exact destination appears once. Concept tiles come first, in case-folded Concept title order. The remaining entries sort by case-folded title or label. Destination identity breaks ties within each group. The first occurrence naming a Gallery supplies its row label, including a Doc image or hidden link. A Work association gives the Work’s Catalogue document an incoming backlink. On the referring page, **Related Links only** adds the entry with the first such reference’s label. Explicit links to the entry and links back from it can also qualify the same destination. A Catalogue search URL keeps its query in the original authored link. A direct link to the Catalogue report is a document relationship. [Source forms](Document_And_Catalogue_References.md#supported-source-forms) · [Section renderer](../../docs-viewer/build/docs_builder/related_links.py)

In the document body, spacing and a thin divider set off the section, and link rows use the viewer's small text size. The reader adds **Pin related links** to non-empty sections, including heading-free sections. It captures the already loaded title, optional summary and same list. Gallery buttons open Media View from the document displayed at activation. HTML Export retains the list and displays Gallery labels as text. [Info Panel](Info_Panel.md)

## Concept Symbol Tiles

Related Links shows one tile per Concept even when the prose mixes several [inline presentations](Source_Editing.md#concept-links) of the same Concept. The tile uses the authored short symbol from column one of the Concept heading. The whole tile opens the Concept, with its full title available on hover and as the link’s accessible name. The row wraps to the available width in the document and the pinned Info panel.

At the default 16 px root font size, the symbol is 12 px and the tile’s minimum tap target is **26.4 × 26.4 CSS px**. Adjacent tiles have **12 px** between them, with **7.2 px** below each tile row. In the Concept document, column one uses the same tile, column two uses a 21 px hexagram, and each mark sits 10.8 px from its heading text. [Shared reader stylesheet](../../docs-viewer/static/css/docs-viewer.css)

The 20% increase in tile size and spacing gives adjacent links more room for iPad taps. The final sizing was accepted on iPad on 1 December 2026. Changing both the title and symbol of the *doll* Concept also confirmed that Related Links updates after Save. [Relationship maintenance](Builder.md#document-relationship-maintenance)

## Selected Icons And Collection Configuration

Text rows use decorative destination icons. Collection icons come from workspace configuration, ordinary documents use the document icon and Gallery rows use `images`. The Catalogue report host uses the configured Catalogue icon. [Collection icons](Source_Organisation.md#collection-icons) · [Icon renderer](Icon_Tokens.md)

## Generated Data And Freshness

Ordinary authored document links and supported Work image, Entry and Media View tokens contribute exact document edges. A Doc image can explicitly link to a document, including a Work’s Catalogue document. A Work image can link to a document while retaining its Work association. Opening the pictured Work in Media View or its own entry keeps the usual Work association. Opening a different Work in Media View associates the referring page with both Works, with an incoming backlink on each. This creates no link between the Works or automatic outgoing entry rows on the referring page. A Work's own Entry is a self-reference and is omitted. There is no Gallery document endpoint. Gallery rows are added at section rendering from parsed Gallery references, outside the document graph. Generated rows create no authored edges. [Relationship builder](../../docs-viewer/build/docs_builder/links_builder.py)

Source Save and **Edit doc → Rebuild** update the selected saved relationships before rendering. They carry exact affected direct neighbours through generation where needed. A complete Build finishes relationship maintenance before rendering, including Catalogue's `[[links|context]]` sections. The section filters outgoing rows by `explicit_doc_link` in the refreshed or saved per-document version-5 `links-by-id` records. It combines them with incoming rows and the Catalogue choices parsed from the current source. The local Links diagnostic report uses the relationship records. The reader uses the section already embedded in by-ID JSON. [Builder](Builder.md) · [Generation owner](../../docs-viewer/services/docs_generation.py)

An automatic backlink or an authored link can expose a title and relationship before the destination is published. For example, a Context draft that refers to a Catalogue Work can appear in that Work’s Related Links. Links to Manage-only collections stay out of ordinary public-facing documents. A missing public document opens the [unavailable document notice](Reader_Discovery_And_Return.md#unavailable-documents). Publish transfers completed queued bytes. [Broken Links](Broken_Links.md) audits unresolved targets.

The standalone per-document Links view and Documents Linking Here report were retired. [Design](../design/Media_View_And_Document_Relationships.md) · [Delivery and outstanding review](../deliveries/Media_View_And_Document_Relationships_Review.md)
