---
draft: false
doc_id: d-20270102-130740-1ea992
title: Graph and Image Analysis
added_date: "2027-01-02 13:07:40"
last_updated: "2027-01-02"
summary: A shelf in memory loss leads to doll, a bird wing and the question of whether the missing photographs ever existed. A proposal for making the pictures searchable.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# Graph and Image Analysis

*A companion to [Document Graph](Document_Graph.md#concept-discovery) and [Graph Observations and Search](Graph_Observations_And_Search.md#atomic-operations-in-a-compound-search), 2 January 2027.*

Open [*memory loss*, Work 01446](/docs/?collection=catalogue&doc=01446). How many photographs are missing?

There are 64 positions in the grid. We counted 45 pictures and 19 black squares. In our first attempt at describing what we could see, we included the word *omission*.

**How did we establish that there had ever been a photograph in any of those positions?**

The artist confirmed that the black squares express the loss of the images. Whether the images ever existed is precisely what we can no longer know. The grid remembers their positions. The title supplies a past tense.

That one word, *omission*, is a useful test for an AI looking at the portfolio.

## What did the picture add?

We started with the glass vessels in the picture. The Catalogue could already have taken us to the Gallery *memory loss vessels* and the Concepts [*memory*](/docs/?collection=concepts&doc=d-20260727-225608-169780) and [*vessel*](/docs/?collection=concepts&doc=d-20261128-000355-d571fe). The [Project Notes](/docs/?collection=project-notes&doc=d-20261204-144454-831391) give us “digital composites” and 2023.

It was the **shelf** that took us somewhere else.

| Enquiry | What we found on 2 January 2027 |
|---|---|
| Look inside 01446 | Green bottles, clear glassware, objects arranged on shelves and several photographs of three stones balanced one on another. |
| Search the 5,387 Catalogue Work titles for *shelf* or *shelves* | Four results, all in *a doll story*. |
| Look inside [*shelf 1*](/docs/?collection=catalogue&doc=00709) | Two doll heads sit below a shelf of clear glass vessels. |
| Look inside [*shelf 4*](/docs/?collection=catalogue&doc=00712) | Stones above the glassware, the tops of the doll heads just visible below it. |
| Read [*nerve*](/docs/?collection=texts&doc=d-20261127-100053-b77c4f) | “there is a vessel upon the shelf”. The very next line mentions spilt liquid on a stone floor. |
| Read [*the moment collector*](/docs/?collection=moments&doc=d-20260215-000000-f1b2bb) | “i gently put the jar on a shelf / next to all the others”. |

Now go back to [*dream*](/docs/?collection=themes&doc=d-20261215-200610-de1598). Beside 01446, in the margin, we read “time is a room full of vessels gathering dust in a cellar many levels below”.

We followed this route by hand. Could [Massive Search](Graph_Observations_And_Search.md#search-everything-locally) find it starting with the picture alone? Could it find *shelf 4* if we took the four titles away?

Try the reverse journey. Start with `cellar`. Find the passage in *the moment collector*, follow the jar to the shelf and look for pictures of vessels on shelves. Could the search bring back *memory loss* without ever looking for the word *memory*?

## A brief for looking

Give the model the image alone on the first pass. Withhold filenames, titles, dates, Series, Galleries, assigned Concepts, neighbouring pictures and prose. Keep its observations before revealing any of those things. Otherwise we may end up congratulating it on having read the title.

Try short, concrete phrases in a few consistent fields. Allow fields to stay empty. Name small details as well as the principal subject. Describe an abstract image in terms of what the eye can follow. Where identification is uncertain, keep the visible form and mark the possible reading separately.

| Field | Example for 01446 |
|---|---|
| Composition | Square, eight rows of eight cells, regular white divisions, black squares interspersed with pictures. |
| Objects and apparent materials | Dark green bottles, drinking glasses, transparent vessels, shelves, smooth pale stones. |
| Forms and optical qualities | Spheres with long cylindrical necks, cones, circular openings, reflections, transparency, shadows. |
| Colour and variation | Groups of green objects near the top, monochrome groups of clear vessels further down, changes of viewpoint. |
| Relationships and location | Three stones stacked vertically in several cells near the bottom. Objects resting on shelves in the middle rows. |
| Uncertain identification | Some of the round vessels resemble laboratory flasks. |
| Short description | A grid of photographs of grouped objects, interrupted by black squares. Several arrangements recur with small differences. |

Give a relationship enough structure to search in either direction. One possible syntax for a finding in 00712 is `stones | above | clear glass vessels`, with `upper two shelves` as the location. Keep the ordinary words alongside it. A stone **inside** a vessel, a stone **beside** a vessel and a vessel **made of** stone are three different enquiries. In 01446 the stones and the bottles occupy different photographs. A match across the whole Work cannot establish that they shared a shelf.

Use the same care with apparent processes. We can see a line crossing a face. Whether somebody drew it, cut it out of another photograph or produced it by edge detection is a question for the production history.

## Who made the green vessels?

The artist supplied the following [special knowledge](Graph_Observations_And_Search.md#one-observation) after we looked at 01446.

| Part of the picture | What we know |
|---|---|
| Clear glass vessels | They were physical objects. The artist recalls that they were subsequently smashed along with the last doll in *a doll story*. |
| Green vessels | These were versions made with DALL·E 2. How each was made and which source images, if any, were used remain open. |
| Black cells | Their meaning is intentional. Preserve the uncertainty about the former contents as part of the Work. There is no missing research task here. |

An observation can concern **part of a Work**. “The green vessels in 01446” may be quite enough to identify it. A single declaration that the image was AI-generated would lose the history of the clear vessels.

Keep visual resemblance, the same physical object photographed twice, a shared source image, a generated version and an artist's judgement of affinity distinct. The glassware in 00712 looks familiar. Whether those are the very objects in 01446 still needs the artist's judgement. A clear visual match tells us little about [how strongly the two Works feel about one another](Document_Graph.md#how-does-it-feel-in-the-other-direction).

## A first experiment

Try about 50 Works before considering the whole Catalogue. Ask the artist for a few more originals and versions. Keep the pairings out of the first pass. Set aside some unrelated pictures before refining the brief so that the experiment has room to surprise us.

| Pictures to try | Question |
|---|---|
| *Memory loss vessels* and the four doll shelves | Can we recover the route through glass, shelf and stone? Do the close-ups [00710](/docs/?collection=catalogue&doc=00710) and [00711](/docs/?collection=catalogue&doc=00711) acquire glassware merely by association? |
| Original images and the artist's DALL·E versions | What survives the transformation? Does a version resemble a third Work more closely than its source? |
| [The two cats](Graph_Observations_And_Search.md#same-series-same-gallery) | Does the shared composition survive tonal inversion? |
| [*Reduce and return*](Graph_Observations_And_Search.md#two-dots) and [*nerve forms*](/docs/?collection=project-notes&doc=d-20261204-144454-9bab0d) | Can we follow a line as it almost disappears? Can we describe a blurred ground without inventing its subject? |
| [The two *form symbol* photocopies](Kylie_Beauty_And_Noise.md#how-did-she-get-into-code) | Can we find the repeated lines without knowing whose photograph was used? |
| A selection of abstract paintings | Which unexpected neighbours would we want to see side by side? |

Run the same short enquiries with the existing text and links alone, then with the visual observations included. Compare the first ten results. Which useful Works appeared for the first time? Which good results were displaced by generic descriptions? Inspect false matches and missed details against the pictures. Record the time and cost per useful result before deciding whether to continue.

## Where the results would live

Image analysis could supply an additional source to the [local research engine](Graph_Observations_And_Search.md#four-components). Analyse the pictures in advance, in a separate operation the artist starts. A search can then use Python, SQLite FTS5 and the existing relationships without asking a model to look again.

1. **Prepare.** Start with the existing Catalogue renditions. Try 800px first and compare 1200px or 1600px where detail matters. Each picture in the 800px grid occupies only about 90px. Try a second look at selected cells, preserving their position in the whole.
2. **Keep.** Store machine observations privately, apart from the replaceable index. Record Work ID, media version, rendition or region, model, version of the brief and date. Reuse completed results. Select new or replaced images for analysis and revisit particular results when the brief changes. Rebuilding the search index should never trigger another scan of the images.
3. **Search.** Let a visible object or relationship start the next [atomic operation](Graph_Observations_And_Search.md#atomic-operations-in-a-compound-search). Prefer distinctive combinations over ubiquitous words such as *form* and *texture*. Show the matching detail, passage or link at each step. Keep repeated cells from one picture together when counting evidence.
4. **Choose.** In Manage, compare the pictures and keep any correction, recollection or interpretation as a separate observation that survives reanalysis. No compulsory tagging or review of every Work. Only a connection the artist chooses to draw can take this private finding into the [shared Graph](Graph_Observations_And_Search.md#a-private-observation-and-a-public-line). Leave Catalogue records, public captions and ordinary Search alone.

Model choice, cost, local processing and permission to send particular images to an external service remain open. Decide separately how to treat unpublished images, video frames, music artwork and pictures containing substantial text. If a search finds a bird on an album cover, show the cover as the evidence. The recording may contain no birdsong at all.

## What was left on the shelf?

Later that day the artist photographed the shelf again. The glassware had gone. There was a stack of three stones, some crystals and, on the top shelf, what looked like a bird's nest in a transparent box.

Compare [*bird wing*, Work 05200](/docs/?collection=catalogue&doc=05200) with [*doll components*](/docs/?collection=context&doc=d-20261212-182453-acad09). “I still have them after all these years, on a shelf, collecting dust.” The accompanying Concepts are *chance*, *bird* and *absence*. The [Project Notes](/docs/?collection=project-notes&doc=d-20261204-144454-d5851d) already contain the instruction “collect photos here”.

The [Moment *bird wing*](/docs/?collection=moments&doc=d-20261024-074029-d10856) ends with two lines.

> every new memory dissolves<br>
> leaving only a bird wing

The first words of *nerve* are “We can't see through the mist”. Near the end, father gives the children their first stone. The closing lines speak of jewels. Of the 5,387 Work titles we searched, only one contained the word *stone* or *stones*. It was [*a world of non-linearity (nerve) finding stones in mist*](/docs/?collection=catalogue&doc=04975).

It would be easy to take the photograph as evidence of where the objects in the fiction came from. The artist pointed out that the writing predates the objects. In a sense, he had spent years collecting things first mentioned in an earlier work of fiction.

**Which way should we draw that line?**
