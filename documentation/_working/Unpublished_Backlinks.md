---
draft: false
doc_id: d-20261215-001334-249cc2
title: Backlinks from Unpublished Documents
added_date: "2026-12-15 00:13:34"
last_updated: "2026-12-15"
summary: Let authors link freely from drafts while keeping automatic backlinks to excluded documents out of publishable Related Links.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Backlinks from Unpublished Documents

**Proposed · 15 December 2026.** An author writing a draft should be able to refer to a Concept, essay or Work without creating a link for readers to a page they cannot open. This applies across collections and can be addressed independently of [Systems](Systems_Collection.md).

**Next step.** Review when the builder knows which documents are eligible and how it refreshes their neighbours. Confirm the local display trade-off below before implementation.

## A current example

The Context draft [*kylie*](/docs/?collection=context&doc=d-20261109-191549-f0d87d) shows Work [03058](/docs/?collection=catalogue&doc=03058) and opens Work [00520](/docs/?collection=catalogue&doc=00520). Both Works correctly record an incoming relationship. On 15 December both Catalogue documents in the tracked site contained a Related Links entry for *kylie*. The public Context manifest and document files omitted the draft. Neither Work had an outgoing document link to the essay.

## Proposed rule

Keep the full [Working relationships](../reference/Builder.md#document-relationship-maintenance). When preparing a publishable document, include an automatic backlink only if the referring document is also eligible for publication. Use the membership being prepared for the next Publish. This covers Draft, inherited exclusions, excluded collection hosts and Book web membership.

| What the author does | Working relationships | Related Links on both publishable Works |
|---|---|---|
| Save *kylie* as a draft | Keep each outgoing reference and its matching incoming record. | Omit *kylie*. |
| Mark it Ready under an eligible host | The references stay the same. | Show *kylie* once on each Work. |
| Return it to Draft or exclude its host | The references stay the same. | Remove both backlinks. |

**Local display.** Manage and Public share the prepared body. The author would see the same omissions on a publishable page in Manage, including when pinning its list. Withheld pages can retain their current Working presentation. The [Links report](../reference/Reports.md#current-reports) after Refresh and the proposed graph in Manage can still show all the relationships.

**Scope.** Filter the incoming contribution before combining it with independently authored outgoing choices. If a Work also explicitly links to *kylie*, that choice still stands. Links written into publishable prose or deliberately selected for Related Links need separate editorial consideration. Keep current Gallery rows, [Media View backlinks](../reference/Catalogue_Media_View.md#what-links-appear) and Manage-only restrictions. This proposal introduces no new publication state or link syntax.

## Delivery sequence

1. [ ] **Review the existing owners.** Trace Draft/Ready, ordinary branch and host changes, Book edition changes and full builds through [generation](../../docs-viewer/services/docs_generation.py) and [public membership](../../docs-viewer/services/docs_publication_metadata.py). Collection bodies currently render before publication preparation. Establish how to supply the new membership in time, including across collections in one build.
2. [ ] **Prepare the list once.** Python supplies the eligibility decisions to [Related Links rendering](../../docs-viewer/build/docs_builder/related_links.py). Reuse the existing membership owner and loaded relationship records. The browser displays and pins the resulting list. Publish transfers finished files unchanged.
3. [ ] **Handle status changes.** Use actual membership changes and saved outgoing references to identify affected destinations even when no link text changed. Include pages whose own eligibility changed. Render each affected page once with the final inputs. A Catalogue document changed solely by a backlink goes through the Docs queue. Leave Work media and Catalogue Regenerate untouched. Avoid a corpus scan on Save.
4. [ ] **Verify and review.** Exercise the cases below on disposable data. Follow [Verification](../development/Verification.md) and record the [redundancy and defensive behavior review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review), particularly repeated metadata reads, duplicate rendering and unchanged saves.
5. [ ] **Reconcile existing output.** Identify the appropriate one-off build for the shared rendering change, explicitly covering existing Catalogue pages as well as ordinary and collection documents. Check the resulting selections. Update [Related Links](../reference/Related_Links.md#generated-data-and-freshness) and [Builder](../reference/Builder.md#publish-preparation) at closeout.

## Completion gates

- [ ] Reproduce the *kylie* sequence on a disposable copy without editing either destination. Leave the real draft untouched. Check exclusion and restoration through a branch, a collection host and Book web membership.
- [ ] Check an ordinary document, Concept tile, pictured Work and reciprocal link. Removing the final entry leaves no empty heading or pin. Unrelated entries and the Working relationship records survive.
- [ ] Confirm the tracked public output after authorised Publish, including the two Work pages. Record local, preview and any separately authorised live checks distinctly.
