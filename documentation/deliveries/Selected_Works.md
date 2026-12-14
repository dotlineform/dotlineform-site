---
draft: false
doc_id: d-20261214-190640-317f2a
title: Selected Works
added_date: "2026-12-14 19:06:40"
last_updated: "2026-12-14"
parent_id: d-20260419-000000-d2e47b
---
# Selected Works

The [Studio Work editor](../reference/Catalogue_Work_Editor.md#star-a-work) and Docs Manage share one star per Catalogue document. The [Catalogue report](../reference/Reader_Discovery_And_Return.md#catalogue-collection-browsing) filters its manifest by the five-digit Work IDs in [Selected Documents](../reference/Source_Organisation.md#selected-documents).

## Implementation review

Studio includes availability and star state with the single Work lookup. Dispatching API reads before the media route avoids a second workspace resolution. The exact confined document path determines whether the star can be used. The Studio write route fixes the collection and delegates identity, boolean, source and queue handling to the Docs service. The Work draft stays independent.

Catalogue reads membership on first use or restored selection. Manage reads again on explicit re-entry to pick up Studio changes. The retained document owns the subscription for Manage edits. The browser uses the current manifest and skips Gallery searches for Selected Works. A 70-Work check exposed a paging restriction to saved Galleries. Media View now uses the displayed grid for page navigation and slices each page once.

## Verification

Isolated Studio browser checks covered star, reload, removal, a dirty title, a missing Catalogue document, unchanged Markdown and the Selected queue entry. Invalid identities, additional fields and non-boolean states were rejected. Manage and public preview used temporary selection responses for search, sort, paging, navigation, Media View, empty results, Shuffle and grid restoration. A simulated Manage removal updated the retained list. Both readers displayed all 70 selections across Media View pages of 64 and 6.

Focused Python and JavaScript lint, public code projection and site validation passed. No actual selections, publication, deployment or persistent tests were involved. Normal-use visual acceptance remains with the author after restarting Studio.

## Library and Context follow-up

The private report now sorts by collection or title. [Library](../reference/Reader_Discovery_And_Return.md#library-collection-browsing) shares the star filter with Catalogue. Context uses one ordinary list. The existing Manage star action covers authored collection documents. Project Notes stays private because publication copies the shared selection unchanged.

### Redundancy and defensive behavior review

Library filters the loaded manifest in the browser. It reads membership only when first needed and applies committed Manage changes while the list is retained. The existing saved-sort reader checks the Shuffle seed when restoring tab state. Removing the Context setting also removed its selection read, row partition, separate keyboard path and retained checkboxes. Python still owns star persistence. No extra document reads, validation passes or storage formats were needed.

Manage and public preview checks used 24 temporary Library selections and covered empty results, sorting, page boundaries, document navigation, reload and return to the original order. A simulated Manage removal updated the retained list. Context loaded without reading Selected. Catalogue search, paging, Media View and Shuffle return passed. The targeted Working build updated the report introduction and related links. The four saved selections were unchanged.
