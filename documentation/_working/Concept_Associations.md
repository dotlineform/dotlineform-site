---
draft: false
doc_id: d-20261218-163320-560b5e
title: Concept Associations
added_date: "2026-12-18 16:33:20"
last_updated: "2026-12-18"
summary: How to associate a Concept with a document, Work or Gallery, follow the association in either direction or offer a link without recording an association.
ui_status: active
parent_id: d-20261118-235100-64ad2e
---
# Concept Associations

**Implemented in Working · 18 December 2026.** In [doll components](/docs/?collection=context&doc=d-20261212-182453-acad09), the author places *signal* and *map* beside a waveform and a link to *balance machine 1*. The two references to *grid* occur elsewhere, beside the opening print and *mesh*. Why did a search for `grid` in [Project Notes](/docs/?doc=d-20261204-144322-afb19b) find *balance machine*?

The old report gave every Series reached by the essay all 45 of its Concepts. [Project Notes](../reference/Collections_And_Books.md#project-notes) now follows each Concept’s own Work and Gallery associations. The `grid` result in Working is **5 folders · 6 notes · 5 galleries**.

**Next steps.** Review the [Working results](#implementation-and-handoff) on desktop and touch, then complete the separately authorised Git, Publish and deployment steps. The four implementation stages and the five source conversions are complete. The public site still serves the previous release.

## Choosing how a link appears

The author chooses where readers can follow a link. Its destination and passage determine which associations it creates. Offer three choices in [Insert image or link and Edit image or link](../reference/Source_Editing.md#insert-image-or-link).

| Choice | Available subjects | Where readers find it |
|---|---|---|
| **Image** | Doc image, Work | A picture in the document, with the chosen destination if any. |
| **Inline link** | Document, Work, Gallery | A link in the text. |
| **Related Links only** | Document, Work, Gallery | An entry in the document’s generated Related Links section. |

**Related Links only → Document** opens the selected document. **Work** opens its Catalogue document and **Gallery** opens the selected Gallery in Media View. Retire **Hidden** and [convert its existing uses](#retiring-hidden). The Concept picker keeps its tile, text and **Related Links only** choices.

### One Work, two ways to open it

**A Work has one identity and two reader presentations, its Catalogue document and Media View.** The author’s choice determines what opens when the reader follows the link. Both presentations establish the same document-to-Work relationship, with the same backlinks, Concept associations and discovery results.

For example, the *signals* passage in *doll components* could link to [*balance machine 1*, Work 05332](/docs/?collection=catalogue&doc=05332) through its Catalogue document, Media View or both. Each link opens as authored. In all three cases the essay has one relationship with Work `05332`. Both views show one backlink to the essay and the same two Concept tiles, *map* and *signal*.

## Choosing an association

Add **Association** to [Insert Concept link and Edit Concept link](../reference/Source_Editing.md#concept-links). Each visible occurrence has its own choice, independent of its appearance as a tile, tile with text, title or linked words in a sentence.

| Choice | What this occurrence contributes |
|---|---|
| **Automatic** (default) | Associate the Concept with every visible Work and Gallery referenced in the passage. If there are none, associate it with the document. |
| **Document** | Associate the Concept with the document, even when the passage contains Works or Galleries. |
| **None** | Keep the visible, clickable link. Record no association with a document, Work or Gallery. |

A **Related Links only** Concept always belongs to the document and requests a tile in its [Related Links](#what-related-links-displays), wherever the reference sits in Source. It needs no choice of association.

Each occurrence has exactly one outcome. A Concept can occur again with a different outcome, even in the same passage. To associate a Concept with both a Work and the document, leave the visible occurrence on **Automatic** and add a separate **Related Links only** reference. Choosing **Document** on the visible occurrence would move that assignment to the document.

## Passage rules

1. Treat opening text before the first marker as a passage. Start a new passage at an H1 or H2 heading, a Doc or Work image with an explicit `title`, or a horizontal rule. The standalone [`[[title]]` directive](../reference/Source_Editing.md#title) produces an H1. A titled image belongs to the passage it starts.
2. Continue to the next boundary or the end of the document. H3 and H4 headings, ordinary paragraphs, untitled images, captions and summaries leave the passage intact. **Use Work title and year as caption** supplies a caption. Only the image's separate [Title field](../reference/Document_And_Catalogue_References.md#catalogue-references) starts a passage.
3. Collect the distinct Works and Galleries referenced visibly anywhere in that passage, before or after the Concept. Include inline links, pictured Catalogue Works and explicit Work or Gallery destinations of images. Count a visible link to a Work’s Catalogue document as a reference to that Work. An ordinary Doc image that opens its own detail contributes no Catalogue identity. **Related Links only** references and generated rows never supply passage targets.
4. Apply the choice to each Concept occurrence, then combine repeated associations to the same destination for listing. A Gallery link associates the Concept with the Gallery itself. Membership alone gives its individual Works no assignment.

Several images can therefore share a commentary and one group of Concepts. In [3 symbols](/docs/?collection=context&doc=d-20260801-212422-df11f3), the two captioned Works under *3 symbols (cards)* share a passage. An Automatic Concept after the H3 *symbols, states and transformations* would apply to both.

## Worked example · doll components

### The photograph of the print

The opening image is a photograph of the physical 2005 print. It has a caption and opens [Work 00876, *doll components*](/docs/?collection=catalogue&doc=00876). The H1 begins the passage and the horizontal rule ends it. **Automatic** correctly associates both *catalyst* and *grid* with the Work. The author can keep the photograph, its destination and both visible tiles exactly as composed.

To list *catalyst* and *grid* on the essay as well, add a separate **Related Links only** occurrence for each and insert `[[links|]]`. The visible *grid* beside *mesh* independently associates it with Work `05450`.

### What the passages contribute

| Passage | Visible Catalogue references | Automatic result |
|---|---|---|
| *mannequin* | The image and the prose both refer to Work `00055` | *frame* and *absence* apply once each to that Work. |
| *curve* | Work `00197` and Gallery `022`, *book of curves* | *vessel* and *line* apply to both. |
| *hand form* | Work `00463` and a link to Work `00007`, *skeletal* | *surface* and *dissection* apply to both Works. |
| *signals* | A Doc image and an audio link to [Work 05332, *balance machine 1*](/docs/?collection=catalogue&doc=05332) | Only *signal* and *map* reach *balance machine* through this essay. |
| *water* | A Doc image and Gallery `141`, *water* | *memory* and *surface* apply to the Gallery. |
| *bird wing* | The image opens its own detail | *chance*, *bird* and *absence* belong to the document. |

The two occurrences of *absence* illustrate **exclusivity per occurrence**. The one beside *mannequin* associates it with Work `00055`. The one beside *bird wing* gives the Concept a backlink to the essay. Readers of the essay can follow the visible tile in the *bird wing* passage.

### Leaving a choice open

[Work 05200, *bird wing*](/docs/?collection=catalogue&doc=05200) is used in the *composites (book, 2023)* Gallery and the [*bird wing* Moment](/docs/?collection=moments&doc=d-20261024-074029-d10856). It currently belongs to [unsolved equations](/docs/?collection=project-notes&doc=d-20261204-144454-2ad285) because it has no Series of its own. The [*bird wing and nest* Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-d5851d) reminds the author to bring the related photographs together and consider a Series.

While that decision is open, the author could choose **None** for *chance*, *bird* and *absence*. Readers could still follow all three links. The essay would lose its *absence* association and the *mannequin* Work would keep its own. If the original image later opens Work `05200`, changing the three choices back to **Automatic** would associate them with that Work. Changing its Series alone would leave **None** in effect.

The same editorial choice arises in *lace*, *fire*, *moon*, *touch*, *threads* and *equations*. Keep the document association where it makes sense, choose **None**, link the existing image to a Work or Gallery, or use a Catalogue image. A decision to catalogue a new Work can be made independently.

### What would change in Project Notes

A read-only simulation of the 18 December Working source found 26 populated passages and 59 visible Concept occurrences. With every occurrence on **Automatic**, 44 occurrences in 19 passages give 36 Concepts a total of 50 distinct associations with Works or Galleries. The other 15 occurrences in seven passages associate 13 Concepts with the document. *Absence*, *dissection*, *nerve* and *residue* occur in both groups through separate references, giving 45 distinct Concepts overall. The [earlier Related Links study](Related_Links_And_The_Graph.md#what-doll-components-revealed) describes a different draft.

| Project Notes filter for `grid` | Folders | Notes | Galleries |
|---|---:|---:|---:|
| Before migration | 17 | 15 | 18 |
| Rebuilt Working report | 5 | 6 | 5 |

The four name matches are *grid cells*, *grid dissection*, *grid fields* and *grid theory*. The fifth folder is *doll*, reached through the print and *mesh*. These figures precede any editorial changes.

## What Related Links displays

For each document, `[[links|]]` shows **all qualifying incoming links** plus **outgoing links deliberately added as Related Links only**. A visible outgoing link never suppresses a backlink. List each destination once, even when it qualifies both ways.

Assume both documents have the directive and these are their only links.

| Authored links | Related Links on A | Related Links on B |
|---|---|---|
| A links visibly to B | Empty | A |
| A and B link visibly to each other | B | A |
| A adds B as **Related Links only** | B | A |
| A adds B as **Related Links only** and B links visibly to A | B once | A once |

Visible text links and image destinations alone add no outgoing rows. A **Related Links only** Work or Gallery contributes both its direct association and its requested row. Generated rows create no further links.

The [section directive](../reference/Related_Links.md#authoring-decision) controls display. A document can give another document a backlink even if the first has no directive. Omit the section and pin when the directive is absent or the list is empty.

Keep [Related Links](../reference/Related_Links.md) identical in the document and the pinned Info panel. Show Concept tiles first, then one alphabetical list of titles with collection icons. Works use the Catalogue icon and Galleries use the Gallery icon. Keep any heading the author supplies and add no group headings.

## Following an association in either direction

**Document backlinks.** A visible Concept assigned to the document by **Automatic** or **Document** gives the Concept a backlink to the essay. The essay lists the Concept only if it receives a backlink from that Concept or the author adds a **Related Links only** occurrence. **None** leaves only the clickable link in the passage.

Under **Automatic**, 13 Concepts link back to *doll components*. The essay itself has no incoming links, **Related Links only** entries or section directive. Adding `[[links|]]` alone would display nothing. Adding the two **Related Links only** references from the print example would then show exactly two tiles, *catalyst* and *grid*.

**Passage associations.** When an essay associates a Concept with a Work or Gallery, the association counts as incoming at both ends. From the Concept’s list, a Work title opens its Catalogue document and a Gallery title opens [Media View](../reference/Catalogue_Media_View.md#what-links-appear). The Work shows the Concept tile in Related Links and Media View. The Gallery shows the Concept tile in Media View because it has no document. The passage gives the Concept no backlink to the essay.

**References in a Concept’s own writing.** A direct Work or Gallery reference gives that destination a Concept tile, including when the reference is **Related Links only**. The Concept page lists the destination if it qualifies through an incoming link, a passage association elsewhere or **Related Links only**.

Keep distinct destinations with the same title. For example, [*grid*](/docs/?collection=concepts&doc=d-20260727-225608-723889) would offer the Works *doll components* and *doll still life 1 (mesh)*. Adding *grid* to the essay as **Related Links only** would add a second *doll components* row on *grid*. The Context icon identifies the essay and the Catalogue icon identifies the print.

From [*signal*](/docs/?collection=concepts&doc=d-20260727-225608-c11b96), follow *balance machine 1* to Work `05332`. Its *map* and *signal* tiles lead back to those Concepts. Its existing Context link to *doll components* remains because the essay explicitly links to the recording.

## Concept tiles in Media View

Show **direct associations only** for the Work or Gallery currently open. A Concept qualifies when its own essay references that exact Work or Gallery, or when a passage assigns it to that exact destination. Gallery membership transfers no Concepts in either direction. Keep the existing document backlink rules, which allow a Gallery to show writing about a member Work.

| Passage in *doll components* | Work Media View | Gallery Media View |
|---|---|---|
| *signals* names only the recording | Work `05332` shows *map* and *signal*. | Gallery `375`, *balance machine (soundtrack)*, gains neither tile from the recording. |
| *water* names only the Gallery | Its member Works gain no tiles from this passage. | Gallery `141` shows *memory* and *surface*. |
| *curve* names both destinations | Work `00197` shows *line* and *vessel*. | Gallery `022`, *book of curves*, independently shows *line* and *vessel*. |

Place the [same clickable tiles as Related Links](../reference/Related_Links.md#concept-symbol-tiles) first in the links area under the title, with no heading. Show each Concept once in alphabetical order by title. Keep the existing icon-prefixed links below the tiles and preserve the Work’s credit and catalogue number at the end. Omit the tile row when there are no direct associations.

## Other uses

- **Project Notes** follows Work and Gallery associations to their Series. A document-only Concept never spreads to every Series the document mentions. A Work or Gallery linked directly from a Concept's own essay is already an explicit association.
- **[Document Graph](Document_Graph.md#what-earns-a-line)** can show the chosen association and identify the passage that explains it. A passage assignment adds no extra link between the source document and the Concept. **None** contributes no graph connection. Existing references from the essay to Works and Galleries remain intact.
- **Reader and editor** keep visible links navigable under all three choices. A link with **None** still needs its destination, current title or symbol and ordinary broken-link checks.

## Implementation readiness

**Review outcome.** Deliver the authoring changes, relationship generation, Related Links, Media View and Project Notes together. The browser owns the author’s selections and how readers follow them. Working generation owns passage assignment and supplies the same result to all consumers. The proposed Document Graph interface and any wider change to ordinary draft backlinks remain separate.

### Agreed source syntax

The [browser parser and serializer](../../docs-viewer/runtime/js/management/source-editor/source-token-parser.js) and [build parser](../../docs-viewer/build/docs_builder/source_tokens.py) must agree on these forms. The first three examples are alternative settings for the same visible occurrence of *absence*.

```text
[[doc:tile-text:concepts:d-20260727-225608-579c27:small|absence]]
[[doc:tile-text:concepts:d-20260727-225608-579c27:association=document:small|absence]]
[[doc:tile-text:concepts:d-20260727-225608-579c27:association=none:small|absence]]
```

- **Automatic** omits the modifier. Returning to Automatic removes the override. Existing visible tokens stay unchanged.
- **Document** and **None** use `:association=document` and `:association=none` immediately after the Concept ID, before any supported `:small` and `:icon` modifiers. This applies to `tile`, `tile-text`, `text` and selected text (`inline`) targeting Concepts. Retain the [existing label and appearance rules](../reference/Document_And_Catalogue_References.md#concept-links). Plain Markdown links to Concepts and images opening Concepts retain their document relationships.
- **Related Links only** takes no association override. Keep `doc:related` for documents and Concepts and `:related=entry` for Works. Use `:related=media` on a direct Gallery reference with its authored row label. The Gallery opens in Media View.

```text
[[doc:related:concepts:d-20260727-225608-579c27|absence]]
[[catalogue:media:work:01981:related=entry|nerve (abattoir)]]
[[catalogue:media:gallery:084:related=media|kylie structures]]
```

**Editor behaviour.** Show Association for a visible Concept in both editors, including an inline Concept selected as a document. Restore the saved choice when reopened. A change of appearance retains it while the reference stays a visible Concept. Omit the control and modifier for other targets and **Related Links only**. **Apply** replaces only the captured occurrence in the buffer. **Cancel** leaves it untouched. **Save** persists the result.

**Parser checks.** Both parsers accept the overrides on the four visible Concept forms and the Gallery row modifier. The editor round-trips escaped labels and omits the modifier on return to Automatic. Both parsers reject the retired visibility spellings.

### One edit from Automatic to None

Change only *absence* beside *bird wing*. The link must still open *absence* and reflect a later change to its symbol or title. The essay loses one document association. *Mannequin* keeps its assignment to Work `00055`. No Work or Gallery assignment changes in this edit.

| Owner | What happens at this step |
|---|---|
| [Source](../../docs-viewer/runtime/js/management/source-editor/source-toolbar.js) | The browser already identifies the exact occurrence. The [Concept picker](../../docs-viewer/runtime/js/management/source-editor/concept-link-modal.js) edits tiles and titles. Selected text reopens in [Edit image or link](../../docs-viewer/runtime/js/management/source-editor/reference-draft.js). Apply writes `:association=none` on the second *absence* token only. |
| [Source Save](../../docs-viewer/services/docs_management_source_service.py) | Persist the selected Markdown and carry the prepared document through [exact generation](../../docs-viewer/services/docs_write_rebuild.py). Await generation, queue handoff and fresh display. No additional request to assign Concepts. |
| [Links builder](../../docs-viewer/build/docs_builder/links_builder.py) | Determine passages from active Markdown blocks and [source occurrences](../../docs-viewer/build/docs_builder/source_tokens.py) before token removal and destination deduplication. Compare the source’s previous and new contributions. Remove the essay backlink from *absence* and retain the Work association. |
| [Rendering](../../docs-viewer/build/docs_builder/related_links.py) | Keep the display dependency for the title and symbol independently of the association. The essay and *absence* need fresh output. Work `00055` needs none for this edit. |
| [Refresh projects](../../docs-viewer/services/docs_project_notes.py) | The [folder index](../../docs-viewer/runtime/js/management/docs-viewer-project-folders.js) should still show *absence* through Work `00055`. For comparison, setting *signal* to **None** removes it from Work `05332` and leaves *map*. The next explicit refresh should show that difference. |

### What the temporary copy established

The Source and build parsers identified the same two *absence* occurrences. The trial applied **None** to the second occurrence in memory and added a real **Related Links only** token for *grid* to a disposable copy. The initial readiness trial used the previous section renderer with modelled destinations. Media View used injected tiles and local image substitutes. The [implementation checks](#implementation-and-handoff) below used saved output.

- [x] Setting *absence* to **None** reduced the essay’s distinct document Concepts from 13 to 12. The 50 Work and Gallery associations stayed intact. Adding *grid* as **Related Links only** restored the count to 13 and kept both *grid* Works.
- [x] Chromium showed separate Context and Catalogue links for *doll components* on *grid* and in the pinned list. Following the pinned print link and its *grid* tile returned to the Concept. The initial trial exposed identical accessible names. The implemented list adds the destination type to matching names.
- [x] Followed *signal* to the recording and back, and *line* to Gallery `022` and back. Checked all three Media View examples, including opening Work `05332` from Gallery `375` and a member of *water*. The soundtrack Gallery retained its existing essay backlink without gaining the recording’s tiles.
- [x] With the modelled assignments, the existing Project Notes row filter returned **5 folders · 6 notes · 5 galleries** for `grid`. *Balance machine* retained both Context documents and only *map* and *signal*.

### Applying the display rule to existing writing

A read-only check of the 18 December Working sources and saved backlinks modelled the proposed selection with the previous [section renderer](../../docs-viewer/build/docs_builder/related_links.py).

| Context document | Before migration with a directive | After migration with a directive |
|---|---|---|
| *doll components* (directive added for comparison) | 51 | None |
| [*doll*](/docs/?collection=context&doc=d-20260801-212422-3a2da4) | The *catalyst* and *fragment* tiles and a visible Gallery destination | The two **Related Links only** tiles |
| [*kylie*](/docs/?collection=context&doc=d-20261109-191549-f0d87d) | The Gallery *kylie structures* (`084`) | The same Gallery after conversion to **Related Links only** |

[*Emergence*](/docs/?collection=concepts&doc=d-20260727-225608-55e44d) pictures [*return 3*, Work 01603](/docs/?collection=catalogue&doc=01603). Its current behaviour already fits the rule. The Work shows the Concept tile and the image alone adds no outgoing row on *emergence*. The author can list the Work there with **Related Links only**.

### Retiring Hidden

Before conversion the 18 December Working sources contained five **Hidden** references across four documents. All five named Galleries and already appeared in their documents’ generated lists. There were no hidden Work or combined Work–Gallery references. Retiring **Hidden** removes the option to record a Catalogue association while deliberately excluding it from both the body and an existing Related Links section.

The migration converted these five occurrences in place to **Related Links only → Gallery**. Each retained its Gallery ID, authored row label and Media View destination. Work references and section directives stayed intact.

| Document | Gallery ID | Row label |
|---|---|---|
| [*kylie*](/docs/?collection=context&doc=d-20261109-191549-f0d87d) | `084` | kylie structures |
| [*nerve (abattoir)*](/docs/?collection=texts&doc=d-20261128-115624-f71821) | `309` | nerve abattoir |
| [*drunken vultures*](/docs/?collection=texts&doc=d-20261128-235947-981fe0) | `365` | writing |
| [*mouse story*](/docs/?collection=texts&doc=d-20261210-221032-12cefb) | `104` | mouse story |
| [*mouse story*](/docs/?collection=texts&doc=d-20261210-221032-12cefb) | `365` | writing |

Remove **Hidden** from the [editor](../../docs-viewer/runtime/js/management/source-editor/reference-draft.js). Replace `:visible=false` with `:related=media` on the five Gallery tokens above. Retire both `:visible=false` and the redundant Gallery spelling `:visible=true` in both parsers. No Working Markdown used `:visible=true` on 18 December. Ordinary visible links omit the visibility modifier. Visible links that name both a Work and a Gallery continue to record both identities. Keep no compatibility alias or automatic conversion on read.

### What Working records

The [Links builder](../../docs-viewer/build/docs_builder/links_builder.py) owns assignment. Use the active Markdown blocks and ordered source occurrences already available during generation. Resolve Work identities before applying the [passage rules](#passage-rules), then combine repeated destinations. Preserve the pictured Work and any separately selected destination. Ignore inactive examples, comments and generated content. The [Catalogue Entry](../../docs-viewer/services/docs_catalogue_work_record.py) on a Work’s own page supplies no self-link.

In a read-only trial, the [three versions of the *balance machine 1* link](#one-work-two-ways-to-open-it) each gave the Links builder one Work edge and the passage model the same *map* and *signal* assignments. Only the Catalogue document link on its own missed Work `05332` in the [previous Media View target collection](../../docs-viewer/build/docs_builder/source_tokens.py). Carry the resolved Work ID into the source’s Catalogue targets for either presentation. Keep each occurrence’s opening choice for rendering.

Working uses version 6 of the private [Links records](../reference/Builder.md#document-relationship-maintenance) in `working/generated/documents/links-by-id/`. Keep three kinds of information distinct.

| Information | What to retain and why |
|---|---|
| Document relationships | Keep distinct incoming and outgoing destinations with their summaries. Only document assignments connect the essay to a Concept. A Work uses its Catalogue document identity. |
| Passage contributions | On the source, retain the passage location, Concept ID and exact Work or Gallery identity. Group contributions by source at the affected Concept and Work so one edit can replace just that source’s contribution. Keep Gallery IDs and labels with the association. A Gallery needs no synthetic document. |
| Display dependencies | Keep the Concept title and symbol available to visible references and retain the inverse references needed for changes. A tile with **None** can require a record even when both document link lists are empty. Selected prose keeps its authored wording. |

The [record format](../../docs-viewer/build/docs_builder/links_schema.py) retires `explicit_doc_link`, which combined visible and deliberately listed links. Collect **Related Links only** selections and their labels from the actual occurrences before omitting them from the body. Merge these with incoming links and qualifying passage destinations by exact identity. Preserve the deliberately supplied row label when a destination also occurs visibly. The [Links report](../../docs-viewer/services/docs_workspace_links.py) projects document relationships explicitly so private passage details and display dependencies stay out of the report.

### What an edit updates

On Save or exact Rebuild, compare the selected source’s previous and new contributions. Update the affected records once and carry the changed display inputs into [generation](../../docs-viewer/services/docs_generation.py). A record write alone is insufficient reason to render a page. Combine affected IDs by owner, reuse prepared inputs and exclude pages already supplied. Complete the required writes, publication handoff and fresh display before reporting success. Routine edits need no collection-wide source scan or Search rebuild.

| Change | Required result |
|---|---|
| Move a rule, retitle an image or change a link | Re-evaluate passages in the edited source. Remove obsolete contributions and add new ones. Changing only which view opens leaves Work associations intact. |
| Set *signal* beside *balance machine 1* to **None** | Keep the clickable tile, remove the passage contribution at both ends and retain *map*. Update the Concept targets even if the Concept has no Related Links section. |
| Remove one of several contributors or delete the essay | Use saved contributions even when the source is gone. Recalculate each direction separately. If only a visible link from the Concept to the Work remains, the Work keeps its tile and the Concept loses the passage-supplied row. |
| Rename a Concept or edit its symbol | Update dependent tiles and generated titles, including visible **None** references. Refresh matching manifest metadata. Deletion clears saved assignments and leaves broken authored links available to [Broken Links](../reference/Broken_Links.md). |
| Retitle or delete a Work | [Catalogue Regenerate](../../docs-viewer/services/docs_catalogue_regeneration.py) now carries the exact affected Concept and document IDs through to dependent output. Preserve independent associations. |
| Change publication eligibility alone | Recompute the eligible contribution set for affected origins even when the Markdown and document edges are identical. Refresh both ends and the public Concept targets where the result changes. |

Dependency-only Work pages reuse the adopted Work data and go through the Docs queue. Catalogue Regenerate retains ownership of Work adoption, media and Catalogue selections. Keep existing phase and target reporting if generation or handoff fails.

### Public and private results

Working retains every contribution. A passage can supply a shared Related Links entry or a public Media View tile only while its originating document is eligible. If two essays contribute the same pair, withdrawing one leaves the association visible while the other qualifies. [Working and publication share the same document body](../../docs-viewer/services/docs_publication_paths.py), so the embedded list in Manage follows this rule too. Keep [ordinary authored document backlinks](../reference/Related_Links.md#generated-data-and-freshness) under their existing rules.

**Order matters.** [Generation](../../docs-viewer/services/docs_generation.py) now asks [Public metadata](../../docs-viewer/services/docs_publication_metadata.py) for membership before rendering. A full build selects membership for all contributing collections first. The same eligible contributions inform the shared bodies and public Concept targets. Manage retains the complete set. [Publication preparation](../../docs-viewer/services/docs_publication_preparation.py) queues the finished outputs. Publish transfers them unchanged.

Use the membership changes already known for drafts, [hierarchy and host changes](../../docs-viewer/services/docs_write_rebuild.py) and [Book web edition changes](../../docs-viewer/services/docs_book_tree.py). Carry withdrawals and restorations into association updates before those selections are consumed. A change to an ancestor can affect several contributing documents without touching their sources. Keep Manage-only origins private.

### Reader and report inputs

- **Media View.** Add direct [`catalogue_targets`](../../docs-viewer/build/docs_builder/collection_metadata.py) to Concept manifest rows alongside title and symbol. [Media View](../../docs-viewer/runtime/js/shared/docs-viewer-media-detail.js) reads the appropriate Concepts manifest once and matches the selected kind and ID exactly. Keep the existing member-Work lookup for ordinary Gallery backlinks separate. Make changed rows available on the next opening after Save without requiring a browser reload.
- **Project Notes.** [Refresh projects](../../docs-viewer/services/docs_project_notes.py) already loads Context and Concepts Manage manifests. With Work identities complete in the Context targets, drop the per-Context Links file reads and the document-wide `concept_ids` join. The [browser folder index](../../docs-viewer/runtime/js/management/docs-viewer-project-folders.js) joins Context and Concepts independently through its Work–Series and explicit Gallery–Series mappings. A Series can have Concepts without a Context essay. Preserve distinct matches and existing folder, note and Gallery filtering.
- **Visibility check.** The 18 December prepared public membership includes *doll components* and excludes *kylie*. Check the converted *kylie structures* row in Manage. Use an isolated draft change in *doll components* to check withdrawal and restoration of passage associations without changing the live essay.

## Delivery plan

### Implementation order

1. [x] Update both parsers, the serializer and both editors together. Exercise insert, edit, cancel and reopen on disposable sources. Check all four visible Concept forms, modifier order, escaped labels, Related Links-only references and inactive examples.
2. [x] Implement passage assignment, the new private Links records and the explicit report projection. Use the same assignment logic for exact generation and a complete rebuild. Separate display dependencies from associations before removing the old outgoing flag. Rehearse the [one-time migration](#migration-and-release) on disposable data, including a Work losing its last incoming link.
3. [x] Resolve eligibility before rendering. Connect changed contributions, display dependencies and membership changes to exact generation, deletion, Catalogue Regenerate and publication preparation. Exercise the [edit cases](#what-an-edit-updates) with isolated data.
4. [x] Deliver Related Links and pinned display, both Media Views and the independent Project Notes join. Run the reader and report checks below with generated output. Complete the code review before converting Working sources.

### Migration and release

**Agreed operating conditions.** Site editing is suspended during migration. Working can be rebuilt as needed. The public site can continue serving the previous version until the final Publish and deploy. No interim publication, parallel readers, compatibility syntax or live transition between record formats is required.

1. [x] With editing paused, apply the [five Gallery conversions](#retiring-hidden) to the four named Working sources. Keep the authored IDs, labels and other content unchanged. Use the new editor, builder and reader together.
2. [x] Retain the previous Work IDs from the five-digit `links-by-id` filenames for this migration. All 218 such IDs on 18 December matched the Catalogue manifest. The [current full rebuild](../../docs-viewer/services/docs_working_rebuild.py) reads existing records through the Links updater. Replace only the generated Links records so the new builder starts with empty relationship state and needs no version 5 reader. Preserve saved public membership, publication queues, adopted Work data and other generated inputs.
3. [x] Run [Full Working Build](../reference/Builder.md#working-rebuild) with `python3 docs-viewer/build/rebuild_working.py --write`. It includes Search and Recent and excludes bulk Catalogue generation. Render each Work in the union of previous and new endpoints once, including Works losing their last link. The [standard Work source](../../docs-viewer/services/docs_catalogue_work_record.py) contains its own Entry and a Related Links directive. Use existing adopted Work data and queue changed pages as Docs effects.
4. [x] Refresh projects and the Links report explicitly. Run Broken Links and inspect the completed build, selected document changes, withdrawals, shared manifests and discovery outputs. Reload the local reader and complete the migration checks. If a phase fails, keep editing paused, identify the failed target and completed effects, correct the cause and repeat the required build work before release.
5. [ ] At the authorised [final Publish and deploy](../guide/Publish_And_Deploy.md), publish the prepared content and verify the matching runtime and data together with `bin/site-preview` and `bin/site-validate`. Include the reviewed code changes through their separate Git workflow. Deploy the complete snapshot and check the affected public routes. Publish, Git actions and deployment remain separate from readiness approval.

### Completion checks

- [x] **Relationships.** Exercise both ways to open [*balance machine 1*](#one-work-two-ways-to-open-it) separately and together. Expect one document relationship, one essay backlink in each view, the *map* and *signal* tiles and identical discovery results. Check multiple contributors, removal of the last contribution, *emergence* and the visible **None** tile after a rename.
- [x] **Reader.** Check the [one-way and reciprocal examples](#what-related-links-displays), exact destination deduplication, distinct accessible names for matching titles, the pinned list and no section or pin for an empty result. Repeat the [three Media View cases](#concept-tiles-in-media-view). Verify that Related Links-only Works and Galleries never supply passage targets.
- [x] **Migration and discovery.** Verify all five Gallery labels, destinations and Media View backlinks in Working. Confirm both visibility modifiers are gone from active source. Against the unchanged example data, compare the 13 document Concepts, 50 Work and Gallery associations and **5 folders · 6 notes · 5 galleries** for `grid`. Confirm *balance machine* retains its Context documents and only *map* and *signal*. Exercise a Series with Concept targets and no Context document.
- [x] **Eligibility and updates.** Compare exact Save, exact Rebuild and full generation for the same input. Check draft, host and branch withdrawal and restoration, including two contributors with different eligibility. Inspect the shared by-ID pages and public Concept manifest alongside the full Manage results. Check Search text, Broken Links, [Export](../reference/Export.md) and [Review](../reference/Docs_Review.md).
- [x] **Engineering review.** Run [focused lint, site code projection and validation](../development/Verification.md#docs-viewer-site-code-projection). Inspect the tracked projection. After implementation checks, perform the [redundancy and defensive behaviour review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review). Challenge duplicate parsing, broad reads, repeat renders, extra refreshes and fallback paths. Record removals and reasons for retained safeguards, including source parsing, output confinement and safe rendering.
- [ ] **Closeout.** Update Source editing and reference syntax, Related Links, Builder, Media View, Project Notes and author guidance. Record desktop and touch acceptance and final release evidence.

## Implementation and handoff

**Working migration · 18 December 2026.** Editing was paused. The five replacements above were the only source edits. The *doll components* essay stayed unchanged. After rehearsing on disposable copies, the migration retained 218 Work IDs and cleared only the 431 generated version-5 records. `python3 docs-viewer/build/rebuild_working.py --write` completed without warnings. It produced 321 version-6 records and processed the 169 current Work endpoints. A separate dependency pass over the remaining 49 previously recorded Works found no rows or changed pages. This one-time selection leaves no migration reader or compatibility aliases.

The Docs queue gained 68 current pages (41 Concepts, 22 Catalogue, three Context, one Library and one Texts), the Concepts manifest and no withdrawals. Both Catalogue queues stayed empty. Search and Recent were unchanged. Refresh projects and Links completed. Links lists 295 documents with document edges. Broken Links found zero issues and zero unavailable sources.

**Verified outcomes.** The saved essay has 45 Concept display dependencies, 13 document-level Concepts and 50 passage assignments. The Project Notes filter and folder data confirmed the counts above. *Balance machine* retained *doll components* and *videos*, with only *map* and *signal*. A temporary local Manage reader opened the pinned *signal* tile and its link to Work `05332`. Chromium showed *map* and *signal* on the recording and *memory* and *surface* on Gallery `141`. Isolated reader checks covered no inheritance on Gallery `375`, both destinations in *curve*, the five Gallery backlinks and identical pinned lists.

Disposable Working copies exercised the editors, exact Save and Rebuild, independent contributors, draft and host changes, branch membership, renames, Regenerate, deletion and a subsequent Save with broken authored references. The checks also covered Search text, the Export source renderer and a standalone Review build. No persistent tests were added. Book web membership uses the same eligibility path. A full Book editing session and complete export packages were outside these checks.

### Engineering review

- The browser owns the editor choices, the Project Notes joins and Media View matching. The [passage collector](../../docs-viewer/build/docs_builder/passages.py) locates active occurrences and anchors in one Markdown pass. Working retains source contributions separately from the document edges and display readers.
- Removed the per-Context record reads in Refresh projects and the whole-document Concept join. Exact generation groups affected IDs by collection, carries loaded records and rendering inputs forward, and excludes supplied pages. A record change alone does not trigger rendering. Dependency-only pages enter the Docs queue on changed output or restoration. One operation completes the publication handoff.
- Kept active-source parsing, path confinement, escaped labels and exact destination identity checks at their existing owners. A trial Save after deletion exposed a missing-page handoff failure. Resolution now uses the existing source lookup to leave missing destinations to Broken Links without recreating dependencies. No new corpus audit, automatic repair or Publish-time validation was added.
- Focused Python and JavaScript lint passed. `bin/site-code-update` projected the two shared Media View modules and reader stylesheet. The tracked delta was inspected. `bin/site-code-update --check` and `bin/site-validate` passed. No publication or Git action was run.

### Remaining acceptance

- [ ] On desktop and touch, check the two Association controls, tile wrapping and tap targets, the pinned list, and return navigation between the worked examples. Check the next Media View opening after a normal Save.
- [ ] Complete the [release step](#migration-and-release) with the matching code and prepared content. Verify the public routes after deployment and record the outcome before closeout.
