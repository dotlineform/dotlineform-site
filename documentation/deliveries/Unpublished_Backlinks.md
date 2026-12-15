---
draft: false
doc_id: d-20261215-001334-249cc2
title: Backlinks from Unpublished Documents
added_date: "2026-12-15 00:13:34"
last_updated: "2026-12-15"
summary: Public document links can precede publication. An unavailable document offers a way back to the referring page or home.
ui_status: done
parent_id: d-20260728-113139-763354
---
# Backlinks from Unpublished Documents

**Implemented and checked locally on 15 December 2026.** The author chose to let a document’s title and associations appear before its contents become available. This replaces the proposal to filter incoming links and regenerate neighbouring pages on every eligibility change. Manage-only collection restrictions and the manifest-based backlinks in Media View remain in place. [Related Links](../reference/Related_Links.md#generated-data-and-freshness) · [Reader behaviour](../reference/Reader_Discovery_And_Return.md#unavailable-documents)

## Decision and review

The [route workflow](../../docs-viewer/runtime/js/shared/docs-viewer-route-workflow.js) handles a 404 only while reading an individual public document. The [document pane](../../docs-viewer/runtime/js/shared/docs-viewer-document-controller.js) uses the title already available on a Related Link, in the invoking sequence or in the Index. A direct visit can have no title. The [navigation owner](../../docs-viewer/runtime/js/shared/docs-viewer-navigation.js) knows whether there is a preceding reader entry. Back follows browser history so the retained caller restores its position. A fresh visit offers the configured home page.

The review kept server and rendering failures diagnostic and preserved the requested URL. The notice uses plain text, makes no claim about why the file is absent and performs no preflight, retry or eligibility lookup. The status renderer retains the notice for history restoration. It no longer disposes adapters on a newly created empty status element. Document mounts retain their own disposal lifecycle.

## Evidence

The local public preview showed the *kylie* notice from Catalogue Works [00520](/docs/?collection=catalogue&doc=00520) and [03058](/docs/?collection=catalogue&doc=03058). Each click made one document request. The visible Back button and browser Back both restored the Work at the same position without another document read. Direct visits to the missing Context page, the draft Themes host and its *forms* document offered Home. A simulated public 503 and a Manage 404 kept their diagnostic messages. Focused JavaScript lint, site projection and site validation passed. No document rebuild, Publish or deployment was performed for this change.
