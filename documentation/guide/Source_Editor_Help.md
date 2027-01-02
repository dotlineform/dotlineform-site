# Source editor help

[Inline formatting](#inline-formatting) · [Links and Concepts](#links-and-concepts) · [Columns](#columns) · [Panels](#panels) · [Lines and spaces](#lines-and-spaces) · [Horizontal rules](#horizontal-rules) · [Body text](#body-text) · [Margin notes](#margin-notes) · [Tables](#tables) · [Maths](#maths)

## Inline formatting

These work in the document body and in **Summary** for both Doc images and Work images. Image titles and captions use plain text.

| Effect | What to type | Result |
| --- | --- | --- |
| Superscript | `3<sup>rd</sup>` | 3<sup>rd</sup> |
| Subscript | `H<sub>2</sub>O` | H<sub>2</sub>O |
| Small text | `<small>detail from forest</small>` | <small>detail from forest</small> |
| Strikethrough | `<del>first draft</del>` | <del>first draft</del> |
| Italic | `*forest*` | *forest* |
| Bold | `**forest**` | **forest** |
| Bold italic | `***forest***` | ***forest*** |
| Inline code | `` `image_size` `` | `image_size` |
| Inline maths | `$x^2$` | *x*<sup>2</sup> |

Use backticks to show markup literally. For a single punctuation mark, put a backslash before it. For example, `\*forest\*` gives \*forest\*.

## Links and Concepts

Choose **Insert link** (the chain button), then **Choose Document…**. Search by title or ID, select the result, press **Choose** and then **Insert**. Select words in Source first to use them as the link text and initial search. If you haven’t selected any text, the link uses the document title. To change it, put the cursor inside the token and choose **Edit link**.

Use **Insert link → Related Links only** to list a document, Work or Gallery without adding a link in the prose. Put `[[links|]]` on its own line where you want those choices and incoming links to appear. Give the list a heading with `[[links|Further reading]]` if you want one. An empty list disappears.

In **Insert Concept link**, choose a tile or text link and set **Association**. **Automatic** connects that occurrence to all visible Works and Galleries in its passage, or to the document if there are none. An H1, H2, horizontal rule or image Title starts a passage. A caption or H3 keeps the passage together.

Choose **Document** for an idea about the whole document. Choose **None** when readers should be able to follow the link without making an association. To keep a passage assignment and list the Concept on the document, add it again as **Related Links only**. [Concept links](../reference/Source_Editing.md#concept-links)

## Columns

### Two passages in a Concept

Copy the whole block. Replace the two sentences and keep a blank line either side of each marker.

```text
[[concepts_titles]]

Write the opening passage here.

[[hexagram_reading]]

Write the hexagram reading here.

[[/concepts_titles]]
```

The Concept title and hexagram heading come from the document. Continue the essay after `[[/concepts_titles]]` for full-width body text.

### Centre an image

Choose **Insert image**, then **Centre** under **Layout**. Pick **50%**, **33%** or **Thumbnail**. Text starts below the picture and its caption. To centre an existing image, put the caret inside its token and choose **Edit image**.

### Text beside an image

Choose **Insert image** (the picture button), then **Left** or **Right** and **In a column**. Put the image token on its own line, leave a blank line and write your paragraphs. No column markers are needed.

- **Keep the text beside the picture** by using ordinary paragraphs. A Markdown heading ends the column. Use the image’s **Title** field for a heading that stays beside the picture.
- **Return to full width** with `[[clear]]` on its own line between blank lines. A new image, heading, table or list also ends the column. Use a [horizontal rule](#horizontal-rules) for a visible break.
- **Let text flow under the picture** by choosing **Wrap around image** instead.

## Panels

Select one or more paragraphs and choose **Insert panel** beside **Table options**. With no selection, the editor leaves the caret inside an empty panel. Write the contents in Source as usual. You can include a list, a link or a thumbnail with text wrapped around it.

For a definition beside the opening paragraph, choose **33%** and **Right**.

```text
:::panel width=third position=right title="自然 (ziran)"

“Of-itself-so” or “self-so-ness”. The way a thing unfolds when it is not being forced toward an external goal.

:::
```

Use `:::panel` alone for full width without a title. The optional title sits inside the border and stays out of the document outline. A heading in the body below a side panel returns to full width.

To make a row, put two or three panels together with only blank lines between them. Each gets an equal share of the space. A fourth starts another row. The panels stack in reading order when space is tight.

```text
:::panel title="Word"

Poetry

:::

:::panel title="Mark"

Drawing and painting

:::

:::panel title="Light"

Photography

:::
```

Place the caret anywhere inside a panel and choose **Edit panel** to change its settings. **Remove panel** keeps its contents and removes the title and border. Keep panels separate from one another. A panel cannot contain another panel.

## Lines and spaces

| To do this | What to type |
| --- | --- |
| Start a new paragraph | Leave a blank line. |
| Resume full-width text below a wrapped image or table | Put `[[clear]]` on its own line with a blank line above and below. |
| Start a new line in body text | End the line with a backslash `\` and press Return. |
| Start a new line in an image summary | Press Return. |
| Keep two words together in body text | Use a non-breaking space, as in `3&nbsp;symbols`. On a Mac, you can also press Option + Space. |
| Break a line inside a table cell | Use `<br>`, as in `birth<br>growth`. |

## Horizontal rules

Place the cursor between passages, for example just after `[[/concepts_titles]]`. Choose **Insert horizontal rule** (the three lines beside **Table options**), click a sample and press **Insert**. The five choices are **Plain**, **Short rule**, **Faded ends**, **Open circle** and **Circle and fade**.

To change a rule, put the cursor on its line, including an existing `---`, and choose **Edit horizontal rule**. Pick a style and press **Apply**, then **Save**. All five start a new passage for Concept associations.

A rule after a wrapped picture sits below it. To keep a picture beside the opening lines of the next passage, put the rule before the picture.

## Body text

Leave a blank line before and after a heading, list or quotation.

| Effect | What to type |
| --- | --- |
| Section heading | `## 3 symbols` |
| Subheading | `### symbols and states` |
| Centred paragraph | `[[centre]] find a timeless present, some peace and quiet.` |
| Shaded paragraph | `[[shade]] *boundary → dot → origin*` |
| Open circle bullets | `- first item` |
| Filled circle bullets | `* first item` |
| Numbered list | `1. first item` |
| Quotation | `> A line of quoted text.` |
| Website link | `[link text](https://example.org/)` |

Use the same bullet marker for each item in a list. Switching from `-` to `*` starts a new list. A nested list can use either style.

To centre a paragraph, put the cursor anywhere in it and choose **Centre paragraph** beside **Bold**. Choose it again to remove the centring. You can also type `[[centre]]` and a space at the start of the paragraph. Italics, bold and links work as usual.

To shade a paragraph, type `[[shade]]` and a space at the start of its first line. The shading follows the text as it wraps and ends with the paragraph. Leave a blank line and repeat the prefix to shade the next paragraph. Use `[[centre]] [[shade]]` for both effects.

Use **Insert link** for links to other documents. Put links in the body, including a paragraph beside an image. Image summaries display link syntax literally.

## Margin notes

Select one or more complete paragraphs just before the paragraph they accompany. Choose **Margin** beside **Centre paragraph**. Choose it again with the words still selected, or with the cursor anywhere inside the note, to return the text to the body.

```text
[[margin]]
memories reveal our purpose in this world
[[/margin]]

but this is not a negative thing when we realise that our present moments become these memories and that we create our present.
```

Use `*italics*` or `**bold**` within a note. You can add emphasis before or after choosing **Margin**. Keep images, links, other formatting and document tokens in the body.

Move the whole block to change its attachment. If a picture comes before the paragraph, put the note between the picture and the paragraph. Use one note per paragraph, outside panels and paired Concept readings.

The first note reserves a right margin throughout the document. Narrow reading panes omit the notes completely, so the essay should still make sense without them. Notes stay in the saved and published document. Ordinary Search omits them at the next refresh.

## Tables

Copy this starter table into the body. Keep the separator row, even if the first row contains data.

```text
| R             | G      | B        |
| ---           | ---    | ---      |
| reincarnation | grieve | bridge   |
| rwanda        | give   | blessing |
```

Place the caret in the table and open **Table options**. For three equal columns in half the reading width, set **Table width (%)** to `50` and enter `1 1 1` in **Relative widths**. For a narrow first column and two equal wider ones, use `1 2 2`. To make the first row ordinary data, untick **First row is a header**.

Under **Placement**, choose **Left**, **Centre** or **Right**. To run text alongside the table, place it immediately before the paragraph, choose **Left** or **Right** and tick **Wrap text**. On narrow screens the table takes the full width and the text follows below.

Enter an optional **Caption** to keep a line of text beneath the table, including when it wraps. The caption also appears in Table Detail.

To show a vertical bar inside a cell, type `\|`. In a maths expression inside a cell, use `\lvert` or `\rvert`.

## Maths

For inline maths, use single dollar signs with no space inside them, as in `$x^2 + y^2$`. Type `\$` for a literal dollar sign.

For an equation on its own in the body, put double dollar signs on separate lines.

```text
$$
x^2 + y^2 = r^2
$$
```

[Back to top](#source-editor-help)
