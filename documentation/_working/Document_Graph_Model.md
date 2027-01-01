---
draft: false
doc_id: d-20261214-230829-0bc494
title: Document Graph Model
added_date: "2026-12-14 23:08:29"
last_updated: "2027-01-01"
summary: How a selection of material becomes a graph, how one graph can give rise to many drawings and how a saved drawing preserves a particular moment.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Document Graph Model

The sketches preserve the connections as they stood in December 2026. For a second way into the same model, [start with *form*](Document_Graph.md#a-row-of-thumbnails) and look for two occurrences of the same picture. The [Context writing](Document_Graph.md#what-might-context-change) has already changed where we find *fragment* in the original example.

Start with [*doll components*](/docs/?collection=context&doc=d-20261212-182453-acad09) at the centre of the graph. Follow [*catalyst*](/docs/?collection=concepts&doc=d-20261128-000355-c1544e) to [*doll*](/docs/?collection=context&doc=d-20260801-212422-3a2da4). There are now [two places in the drawing](#spoke-node) where you can find [*fragment*](/docs/?collection=concepts&doc=d-20260727-225608-3bf2bc). Which one you click determines where its star first appears.

## The underlying model

**Each node can be the centre of one star and a spoke in many others.** A star occupies a layer of its own. Together the layers make a drawing of the route taken through the documents. The [same graph can give rise to many drawings](#working-graph-and-drawing).

**At any point you can save the drawing and link to that moment.** Opening the [saved drawing](#saved-drawings) must reproduce the composition you saw, however much the graph has changed since.

| Element | Rule |
|---|---|
| [Document](#document) | One identity, however many times it appears in the drawing. A Concept or Catalogue Work is a document. |
| [Gallery](#gallery) | A group of Works with its own identity. A Work may belong to several Galleries. |
| [Star](#star) | One centre and all its immediate connections within the [scope of the graph](#graph-scope). |
| [Layer](#layer) | The drawing of one star. Earlier layers remain visible beneath the current one. |
| [Central node](#central-node) | A document or Gallery appears at most once as a centre in the drawing. |
| [Spoke node](#spoke-node) | A document or Gallery can appear once in each star to which it is connected, even when it has a star of its own. |
| [Position](#position) | Each occurrence has a position within its star. Two occurrences of the same document can be far apart. |
| [Intensity](#intensity) | The whole layer fades as you move on to other stars. |
| [Selection](#selection) | Select a node to create its star or bring its existing star forward. Opening the document is a separate action. |

The sketches below explore a desktop version in Manage. The shapes, sizes, colours and gestures are suggestions to try. [Document Graph](Document_Graph.md#what-earns-a-line) discusses which relationships to include.

### Document

![Two nodes called the watch keeper. The Moment points to Catalogue Work 04664.](assets/Document_Graph_Document.svg)

The [poem](/docs/?collection=moments&doc=d-20260215-000000-a56da5) and the [pictured Work](/docs/?collection=catalogue&doc=04664) have the same title. Each can have its own star. The collection and document ID tell them apart.

**Appearance.** Try a simple dot. Show the title and collection on hover or keyboard focus. A Concept could carry its short symbol and a Work could reveal a thumbnail.

**Action.** Inspect the line to see which document refers to the other. You can follow it in either direction.

### Gallery

![Solid lines connect kylie to Gallery 084 and two Works. Dotted lines connect those Works to their Gallery.](assets/Document_Graph_Gallery.svg)

[*kylie*](/docs/?collection=context&doc=d-20261109-191549-f0d87d) refers to *kylie structures* and to two of its 24 Works. The other 22 belong to the Gallery too. Following the Gallery gives access to all 24.

**Appearance.** Try a double ring for a Gallery. Solid lines show the essay's choices. Dotted lines show membership. This detail shows both kinds of connection for the two Works.

**Action.** Select the Gallery to see its members and the documents that refer to it. Select a Work to explore its other Galleries. The open icon enters [Gallery Media View](../reference/Catalogue_Media_View.md#gallery-presentations).

### Star

![At the same radius, three stars have one, four and 69 spokes respectively.](assets/Document_Graph_Star.svg)

The [graph-star icon](../../docs-viewer/static/icons/graph-star.svg) suggests the first view. Start with the immediate neighbours, including incoming links and hidden references. Three passages linking to *entangle* give *doll components* one spoke for that Concept. An isolated document begins with a single dot.

**Geometry.** Try varying the radius, the angle of the first spoke, the spacing between spokes and the line weight. The three examples use the same radius. The dense star shows all 66 document connections and three Galleries in Working on 14 December 2026.

**Action.** Zoom in to distinguish close neighbours. Can you find and select *entangle* without having to display all 69 titles at once?

### Layer

![Three superimposed stars. Doll components recedes behind catalyst, with doll and its four connections in front.](assets/Document_Graph_Layer.svg)

Read from left to right. Only five spokes of *doll components* are shown here and in the following sketches. Both essays link to *catalyst*. Following one of those lines back from the Concept brings you to *doll*.

**Appearance.** Keep each earlier drawing in place. Allow the stars to overlap. The top layer contains the centre, its spokes and their lines. Here it includes another occurrence of *catalyst*.

**Action.** Try stepping Back through the layers. Each step should restore the drawing and viewpoint you saw at that point in the journey.

### Central node

![Selecting the catalyst spoke of doll brings the earlier catalyst star to the front at its original position.](assets/Document_Graph_Central_Node.svg)

**Appearance.** Try a larger, filled dot for a centre. Its size tells you its role in this star. Even the faintest layer retains its centre.

**Action.** Click *catalyst* in the *doll* star. Its two-spoke star already exists, so bring that whole layer forward where it was first drawn. The *catalyst* spoke stays with *doll*. The journey now has four visits and the drawing still has three layers.

### Spoke node

![Two fragment spokes light up, one in the faded doll components layer and one in the current doll layer.](assets/Document_Graph_Spoke_Node.svg)

**Appearance.** Try a smaller, open circle at the end of each line. A temporary ring and a title pick out the two occurrences of *fragment*.

**Action.** Hover over either occurrence or focus it with the keyboard. Both light up while their stars retain their different intensities. Move away and the highlight disappears. You have discovered a second connection between the essays without taking another step.

### Position

![Before and after selecting catalyst. The ring stays in the same place as the spoke becomes the origin of the new star.](assets/Document_Graph_Position.svg)

**Geometry.** Try placing a new centre exactly over the spoke you clicked. The earlier spoke remains underneath. The new star has its own radius and orientation. Pan the drawing if it needs more room.

**Action.** Return to the [two highlighted occurrences of *fragment*](#spoke-node). Imagine clicking the left one first. Now imagine clicking the right one first. The same two essays would be spokes of the new star in both drawings. Its position would be quite different.

### Intensity

![The same doll star at three moments, with its centre, lines and spoke nodes fading together from full to half to quarter intensity.](assets/Document_Graph_Intensity.svg)

**Appearance.** Try halving the opacity with each step. Compare this with a gentler fade, a faint minimum intensity or a little blur. The fading records how recently you visited a star. [Link strength](Document_Link_Strength.md) is a separate question.

**Action.** Revisit a centre to return its layer to full intensity. Try switching the fading off briefly to see the whole drawing you have made.

### Selection

![Desktop split view. Doll is selected in the graph beside an open icon. The reader still displays the beginning of doll components.](assets/Document_Graph_Selection.svg)

**Appearance.** Start with equal halves, the graph on the left and the reader on the right. Give the selected node a ring, its title and a small open icon.

**Action.** Click *doll* to explore its connections while keeping your place in *doll components*. Click the icon to read *doll* on the right. A small preview on hover is another possibility. Opening or previewing alone leaves the drawing unchanged.

## Working, graph and drawing

Like Publish between Working and Preview, **Generate Graph** would give the graph a clear boundary. Once across it, the browser could draw and explore stars without knowing how Docs Viewer and Catalogue store their material.

| Element | What it holds |
|---|---|
| Working | Documents, Works, Galleries, authored references and Gallery memberships. |
| [Graph definition](#graph-scope) | The choices that determine which material participates. |
| Graph | The resulting nodes and connections. Each node has an identity, type, title and destination. Each connection records its kind and, where relevant, direction. |
| Drawing | Stars, layers, positions, intensity, the sequence of visits and the current viewpoint. |
| [Saved drawing](#saved-drawings) | A reproducible moment in that exploration, with its own identity and link. |

Python would prepare the graph from the [existing records](Document_Graph.md#sources-and-limits), including identities for isolated documents. The browser would compose the drawing and ask Docs Viewer to open a selected destination in the adjacent panel.

### One node, three occurrences

A **node** has a stable `node_id` derived from its source identity. For a document, use its collection and `doc_id`. A Work and its Catalogue document resolve to the same node, for example `work:00689`. A Gallery has its own identity, for example `gallery:037`. Regenerating the graph from the same identities gives the same IDs.

An **occurrence** is one appearance of a node in a drawing. After the opening journey through *doll components*, *catalyst* and *doll*, click either [*fragment* spoke](#spoke-node). The browser creates a third occurrence of *fragment*. Here the names stand in for IDs.

| Star centre (`star_id`) | Node (`node_id`) | Occurrence |
|---|---|---|
| doll components | fragment | Spoke in the first layer |
| doll | fragment | Spoke in the third layer |
| fragment | fragment | Centre of the new layer |

Within a drawing, the centre's `node_id` identifies its star. The pair `(star_id, node_id)` identifies each occurrence without allocating another ID. When the two IDs match, the occurrence is the centre. Likewise, the single reference from *doll* to *fragment* appears as a line in both stars.

A colour chosen for *fragment* could belong to the graph and apply to all three occurrences. Each occurrence has its own position and takes its intensity from its layer. Any individually chosen graph properties could be kept separately under `node_id` so they survive regeneration.

## Graph scope

**Choosing what participates in the graph is itself a creative decision.** A graph of the 64 Concepts would let you explore their direct relationships. Add the writing and the Works, and a route between two Concepts might pass through a poem and a photograph.

The **graph definition** gives each collection a default. Ordinary Index documents and Galleries each have their own default. An individual document, Work or Gallery can be an exception.

| Setting | Effect |
|---|---|
| Inherit | Use the default for this collection or group. |
| Include | Give this item a node even when its group is excluded. |
| Exclude | Leave this item out even when its group is included. |

Keep these choices together in the graph definition, with exceptions identified by `node_id`. **Generate Graph** includes a connection only when both ends are in scope. Excluding a node removes its lines from the graph. Its neighbours remain, even if isolated. The original links in Working are untouched.

### Would Systems appear in the graph?

Suppose Context, Concepts and Catalogue Works are included, with the proposed Systems collection excluded by default. Moving *catalogue randomness* from Context to Systems would take this route out of the graph.

```text
chance  ←──  catalogue randomness  ──→  qrnt
Concept              Essay              Work 00383
```

Selecting **Include** for the essay restores the route. Leaving it out raises a different question. Does [*qrnt*](/docs/?collection=catalogue&doc=00383) have a direct connection to [*chance*](/docs/?collection=concepts&doc=d-20260727-225608-8d753d) that deserves a link of its own? The graph leaves that choice to the author.

Graph membership, publication and Related Links are independent editorial choices. A draft can participate in the author's graph while a published essay sits outside it. A public graph would also have to respect publication eligibility.

Start with one definition. Later, different selections from the same Working material could produce several graphs. Each could give rise to many drawings.

## Saved drawings

Imagine saving the drawing just as you notice the [two occurrences of *fragment*](#spoke-node). You write an essay about the discovery, link to the drawing and refer to *fragment*. Include the essay when you next generate the graph and you have changed the very thing you set out to describe.

| What the link identifies | What you see six months later |
|---|---|
| A node | The current *fragment* star, including the new essay. |
| A journey | The route through *doll components*, *catalyst* and *doll*. Following it again may produce a different drawing. |
| A saved drawing | The two occurrences of *fragment* in their original positions, with the layers and viewpoint as they were at the moment of discovery. |

**Identity.** Each explicit save gives that moment a persistent `drawing_id` and a stable link. Open the drawing, explore further and save again to give the new composition its own identity. The first link still opens the first drawing.

**Scope at the time of drawing.** Save the graph definition as it stood when the graph was generated, including its defaults and individual exceptions. If you later exclude Systems, an earlier drawing that included *catalogue randomness* must still show the essay and its connections as you saw them.

**Reproduction.** Preserve enough of the graph as it then existed to show the nodes, labels, symbols, connections and visual properties used in the drawing. Record the actual positions of occurrences, the arrangement of each star, layer order and intensity, visits and revisits, selection and highlights, zoom, framing and aspect ratio. The same sequence of clicks can give different results if the layout, source material or an element of chance changes.

**Visual record.** One possibility is to keep the interactive state alongside an SVG of the composition. The SVG could illustrate the essay and open the saved drawing. The storage format, how to preserve the rendering over time and what to capture if the drawing is moving remain open.

**Publication.** A saved drawing can include drafts and deliberately hidden associations. Saving gives it an identity. Making it public is a separate editorial decision. Silently removing nodes would change the drawing itself.

## First experiment

Start with the [drawing and reader together](#selection), even with a single star. The [current proposal](Document_Graph.md#where-to-start) suggests trying *form* after working through the Context drafts. The following comparisons need several layers.

Try the journey above twice, choosing a different *fragment* spoke each time. Can you recognise where the two drawings diverge? Then revisit *catalyst*. Can you pick out its original centre as it comes forward and still find the spoke you clicked?

Save one drawing, add a connection to *fragment* in a copy of the graph and reopen the saved link. The new connection should appear when you explore the current graph. The saved link should still recover the earlier composition.
