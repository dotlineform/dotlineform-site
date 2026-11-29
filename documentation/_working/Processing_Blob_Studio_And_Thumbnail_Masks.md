---
draft: false
doc_id: d-20261129-120859-d3b996
title: Processing Blob Studio and Thumbnail Masks
added_date: "2026-11-29 12:08:59"
last_updated: "2026-11-29"
summary: Bring selected Blob Studio SVG exports into the website and use them to shape thumbnail artwork in Media View galleries.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Processing Blob Studio and Thumbnail Masks

## Outcome

Import an explicitly selected SVG export from Blob Studio and use it to shape individual raster thumbnails in a Media View gallery. The Concepts grid is a later candidate for the same presentation and can also use exported SVGs directly as symbols. [Media View gallery presentations](../reference/Catalogue_Media_View.md#gallery-presentations) · [Concepts symbolic browsing](Concepts_Grid_Follow_Ons.md#symbolic-browsing)

## Existing Material

The retained project folder is `dotlineform/processing/blob studio/` in iCloud Drive. It contains two starting references.

- **`portable.html`** contains the archived design *Processing Blob Studio for Web Gallery Shapes*. It covers seed-based organic shapes, adjustable geometry, image previews, editable JSON presets, standalone SVG and normalised path exports. Its website examples apply SVG clip paths to thumbnails. It also sketches organic gallery boundaries and packing thumbnails inside them, which can be evaluated as a later layout delivery.
- **`form particles.jpg`** is a visual reference for the effect. It arranges images inside organic silhouettes, including shapes with holes and separate pieces. The Catalogue identifies the square print as Work `01199`. [Form particles in the Catalogue](/docs/?collection=catalogue&doc=01199)

## Producer And Website Handoff

Blob Studio has its own proposed delivery in `dotlineform-processing` at `documentation/Blob_Studio_Delivery.md`. That repository owns the sketch, generator, editable presets, artwork preview and export, along with its own checks and source release. It supplies a manually selected SVG as the first handoff. The site already has a separate Studio path for selecting finished Processing renders as Catalogue Work media. This delivery uses a Processing export to shape artwork in the reader. [Processing project boundary](../reference/Source_Tree_Ownership.md#processing)

The website delivery owns import, thumbnail assignment and browser presentation. Use the existing raster rendition for the first trial. The browser applies the approved shape to the thumbnail artwork inside the item, using Media View’s gallery layout, Work links and reading order. Concepts has its own **Thumb** workflow for raster artwork, and the symbolic browsing follow-on can decide how to associate a standalone SVG with a Concept ID. [Media View data and consumers](../reference/Catalogue_Media_View.md#data-and-consumers) · [Assigned document thumbnails](../reference/Media_And_Asset_Handling.md#assigned-document-thumbnails)

The website reviews a selected export through its own import and preview. Site runtime projection, content Publish where applicable and Deploy Public follow the website’s release workflow. [Publish and deploy](../guide/Publish_And_Deploy.md)

## Next Steps And Completion Gates

- [ ] Take forward a reviewed export supplied by the Processing delivery. Use one real gallery to decide how shapes are assigned and whether the selected silhouettes are best delivered as CSS masks or SVG clip paths. Retain the relevant SVG checks at the import boundary.
- [ ] Import the chosen SVGs and add the agreed presentation to the trial gallery. Review a silhouette with a hole or a detached piece, checking legibility at thumbnail size, thumbnail links, keyboard focus, gallery order and Back.
- [ ] Complete the focused runtime review, project and validate the public runtime, and review the result in Manage and site preview. Close the website delivery against that acceptance evidence. [Verification and projection](../development/Verification.md#docs-viewer-site-code-projection)
