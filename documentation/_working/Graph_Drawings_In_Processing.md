---
draft: false
doc_id: d-20261215-002404-b41ae9
title: Graph Drawings in Processing
added_date: "2026-12-15 00:24:04"
last_updated: "2026-12-15"
summary: A drawing made while exploring the site could become the source of a print, a film or a piece of music. What would a Processing sketch need to know about the journey?
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Graph Drawings in Processing

How much ink should a line receive if you spent ten minutes reading at one end of it?

Imagine starting at *doll components*, following *catalyst* to *doll* and pausing when you recognise *fragment* for the second time. Save the drawing at that moment. In the [Document Graph Model](Document_Graph_Model.md#saved-drawings), a link takes you back to the composition you saw. What else could you make with the same drawing?

![The two occurrences of fragment lit up in the stars of doll components and doll, with catalyst between them.](assets/Document_Graph_Spoke_Node.svg)

*Three stars in the order they were drawn. Only five spokes of doll components are shown.*

The browser has to respond as you move. You need to be able to pick out a word, follow a line and find your way back. A Processing sketch could spend an hour depositing particles along a single line. By the time it finishes there might be very little left of the word.

**The site could be a drawing instrument.** The proposal is to let another application read the saved drawing as a self-contained JSON file and make its own interpretation. The original drawing remains available at its own address.

## Three ways to read a drawing

| Material | What the file can tell us | What a sketch might do with it |
|---|---|---|
| Relationships | Which documents, Works and Galleries are connected, how and in which direction? | Let connected nodes attract one another and allow a new arrangement to emerge. |
| Geometry | Where did each occurrence fall? Which lines crossed? | Keep every coordinate and change the nature of the marks. |
| Journey | Which occurrence did you follow, when did you return and how long did you stay? | Let a line accumulate, a movement repeat or a sound decay. |

The two highlighted points above represent the same Concept. Clicking either would take you to *fragment*. The choice of which one to click determines where the new star begins. A sequence of document titles alone would lose that choice.

## Ink

The existing Processing sketch *InkEngine* explores several ways of drawing an ink-like curve, including displacement by a vector field, particle tracing, diffusion and textured particles. Imagine applying those experiments to the spokes of a star.

Give each node a reservoir of ink. Draw a stroke from the centre towards each of its neighbours. Try giving every stroke the same quantity of ink. A short stroke might still be wet at the end while a long one breaks up before it reaches its destination. Where two strokes cross, let the ink collect.

Give the most recent star the greatest concentration of ink and let the earlier layers fade as they do in the browser. Then try drawing over the existing marks each time you return. On paper, a star repeatedly left and returned to might become the darkest part of the drawing. Which of the two tells you more about the journey?

Try another print in which the available ink depends on the time spent at the centre. Keep the geometry and paper size identical. A pause to read a single paragraph could change the balance of the whole print.

## A third dimension

Separate the three layers of the first drawing in depth, keeping the position of every point within its plane. Now draw a line between the two occurrences of *fragment*.

![Three stars on separate planes. An orange line joins fragment in the first and third layers and passes through the plane of catalyst.](assets/Processing_Graph_Layers.svg)

There are now two kinds of line.

- **Association.** A line within a plane joins two different nodes. The essay *doll* refers to *fragment*.
- **Recurrence.** A line between planes joins two occurrences of the same node. Here *fragment* appears in two different essays.

The orange line passes through the plane of *catalyst*. There is no occurrence of *fragment* there. A section through the middle plane would reveal a point that belonged to neither spoke of that star. What would a section through a much longer journey look like?

Try joining successive occurrences of every repeated node. Rotate the structure, move through it or draw a surface between two paths. Space the planes equally, then separate them according to the time between the creation of one star and the next. A long pause could open up a considerable volume of empty space.

## Time

Two people could visit the same documents in the same order, click the same spokes and arrive at the same composition. One reads *doll components* for ten minutes. The other passes through it in a second.

To recover that difference, record **elapsed time as well as order**. A return to an existing star is a new event even though it adds no layer. The interval between the last action and saving the drawing matters too. It could contain the longest pause of the entire exploration.

Play a ten-minute journey back in ten minutes, compress it into ten seconds or extend it over a two-hour installation. During a pause the frame might remain still. Alternatively, the particles might go on moving for as long as the reader was there.

## Sound

Each of the 64 Concepts has an assigned hexagram. Its six lines offer a possible rhythmic pattern. Give each line one beat. Try sounding a whole line as one sustained note and a broken line as two equal shorter notes.

*Fragment* drew hexagram 21, *Biting Through* ䷔. Reading the figure from the bottom upwards gives a rhythm you can tap out.

```text
Beat      1       2       3       4       5       6
Line      ━━━━━   ━━ ━━   ━━ ━━   ━━━━━   ━━ ━━   ━━━━━
Sound     taa     ta ta   ta ta   taa     ta ta   taa
```

Let a node initiate a sound, a connection determine an interval and a star produce a chord. Each layer could enter as a separate voice. When *fragment* recurs, its rhythm might be recognisable in another register. The length of the visit could determine how long the voices overlap.

What would happen if a print, a film and a piece of music were all made from the same journey? Could you recognise the moment of return in each?

## What travels with the drawing?

The practical test of the JSON is whether a sketch on another computer can read it with no access to the website, the original graph or a running Docs Viewer service. These are the things worth preserving as we develop the model.

| Information | Why it matters |
|---|---|
| Identity and origin | Keep the `drawing_id`, creation date, any title or description, format version and [graph definition](Document_Graph_Model.md#graph-scope) used at the time. |
| Nodes and connections | Carry the part of the graph used by the drawing, including stable IDs, types, titles, symbols, endpoints, direction, relationship kind and any assigned strength. |
| Properties of the material | A Concept's hexagram number and six lines, or a Work's year and medium, could inform another interpretation even when invisible in the browser. |
| Stars and occurrences | Keep the centre, members, radius, orientation and actual coordinates. The pair `(star_id, node_id)` distinguishes the two places where *fragment* appeared. |
| Layers and appearance | Preserve creation order and current stacking order, intensity, visibility, selection, highlights, colours, sizes and line weights. |
| Journey | Record the action, the occurrence chosen, elapsed time, revisits and the time of capture. Give the times a stated unit. |
| Space and viewpoint | Describe the coordinate origin, axes, units, original frame, aspect ratio, pan and zoom. A print can then be scaled independently of the browser window. |
| Chance | Keep the realised positions and any relevant random choices or seeds. Different drawing programs can produce different sequences from the same seed. |

The sketch can introduce its own chance operations. Keeping its parameters and random choices alongside the render would let us distinguish what came from the journey from what happened in the studio.

## Exporting a graph or a drawing

| Proposed export | Starting point |
|---|---|
| **Drawing JSON** | A particular exploration, ready to be interpreted again. |
| **Drawing SVG** | A visual record of the composition seen on the site, useful as an illustration or for comparison with a new rendering. |
| **Graph JSON** | All the nodes and relationships admitted by a graph definition. The sketch can make its own journey. |

Give a sketch the complete selected graph and let it choose the next spoke using [quantum random numbers](../reference/Catalogue_Shuffle_Randomness.md). Leave it running overnight. It could produce thousands of short drawings, or spend the entire night making one. How often would it return to the same small group of documents? Which connections would carry it out again?

## From the site to the studio and back

The proposed handover is a file. Docs Viewer exports it. A sketch in the separate **dotlineform-processing** project opens the selected file and owns the interpretation, presets and rendering. Large inputs, renders and print masters belong in the configured external Processing project folder. The artist chooses which results to bring into the Catalogue through [Studio](../reference/Catalogue_Media_Pipeline_Config.md#work-media-sources). A file containing private material needs the same editorial consideration as the drawing before it is shared.

Keep the source `drawing_id` with the resulting work. An image made from the relationships between earlier works can acquire a Catalogue identity, appear in a Gallery and prompt another piece of writing. The next time the graph is generated, that image may be one of the things encountered on the way to *fragment*. The original drawing still records a time before the image existed.

**First experiment.** Take the three stars illustrated here. Make one print using only the lines within the planes. Make a second using only the lines between occurrences. Place them side by side without the titles. Can you tell that they come from the same drawing?

A **dot** gives something a place. A **line** can record an association or a return. What **form** does a return take in ink, in space or in sound?
