---
draft: false
doc_id: d-20270101-224709-4a8579
title: Marginalia
added_date: "2027-01-01 22:47:09"
last_updated: "2027-01-02"
summary: Try a 25% right margin for quiet notes in dream.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Marginalia

> memories reveal our purpose in this world

In [*dream*](/docs/?collection=themes&doc=d-20261215-200610-de1598), a heading or italics would give this sentence extra emphasis. The margin lets the reader pass it by. Try it here first, with *Living Memory* in mind.

## First version

- In Source, select one or more paragraphs and choose **Margin** to wrap them in `[[margin]]` and `[[/margin]]`. Choose it again to unwrap them in place. Preserve paragraph and line breaks, italics and bold. Keep images, links, other formatting and document tokens in the body.
- At 44rem or wider, give the body 72% of the reading pane, the gutter 3% and the right margin 25% throughout a document containing notes. Leave the space empty between notes. Use smaller text, upright by default, without boxes, rules or numbers.
- Let the prose flow continuously. If notes meet, move the later note down. Keep the footer below both columns.

## Where marginalia appears

If there is no margin, there are no margin notes. The essay must make sense without them.

| Where | Marginalia |
| --- | --- |
| Wide reading pane | Visible in the right margin |
| Narrow reading pane | Omitted entirely. The body takes the full width. |
| Ordinary Search | Excluded from the index |
| [Future local Graph research](Graph_Observations_And_Search.md#search-everything-locally) | Fully searchable and identified as marginalia |
| [Future public Graph](Graph_Observations_And_Search.md#a-private-observation-and-a-public-line) | Only connections the author deliberately establishes |

## Attachment

The note belongs to the following body paragraph. Place it immediately before that paragraph in Source and align their first lines where space allows. In *dream* the sentence stays where it was written, beside “but this is not a negative thing”, where “these memories” picks up the thought. Moving the block changes its attachment.

Use one note per body paragraph. A note can contain several paragraphs. If an image comes first, put the note after the image. Never skip a heading, picture or page break to find an attachment.

## Delivery and acceptance

[Implemented locally](../reference/Source_Editing.md#margin-notes). An isolated Source Save and generation kept all six Work references. Once the memories line moved to the margin, a test Themes index found “purpose” in *code* and *vessel* only. HTML export kept the sentence once. Removing the note restored the original HTML.

Manage and public preview agreed at nine Chromium sizes, including panes of 703px and 704px. Checked consecutive notes, image columns, page breaks, the footer and [third-width images](../reference/Document_And_Catalogue_References.md#wrap-body-text). Moving image wrapping into CSS removed a resize loop. The reader only measures notes and paragraphs in annotated documents.

The [review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review) kept validation before Save and at the independent Markdown build boundary. Both use the same grammar. Search skips note HTML generation. No migration or separate note storage is needed. Source lint, `bin/site-code-update --check` and `bin/site-validate` passed.

The remaining check is editorial. Try *dream* on the iPad and read the paragraph sequence with and without the parallel fragments.
