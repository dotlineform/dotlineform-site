# Document project videos and create contact sheets

Use the project’s document in **Manage → Project Notes** to identify each video file, show what it looks like and explain how it relates to the other cuts. The finished note has an inventory table, contact sheets and numbered notes, in that order.

## Organise the project folder

Open the **Project folder** link in the note. Keep paths in the inventory relative to that folder.

| Folder | What goes there |
| --- | --- |
| `video/` | Finished video files, including full-length exports, short cuts, extracts and playback copies. Keep filenames that distinguish versions. |
| `frames/` | The four-frame contact sheet for each selected video, named `<title> - frames.png`. A single poster frame, when wanted, goes alongside it as `<title> - poster.png`. |
| `source video/` | Original footage, when the project has separate camera or source files. |
| `soundtrack/` | Separate sound recordings and mixes, when present. |

If a file already supplies a Catalogue Work, check its saved source path before moving or renaming it. Update the Work and the Project Note to point to the new location. [Catalogue media sources](../reference/Catalogue_Media_Pipeline_Config.md#work-media-sources)

## Review the videos in Project Notes

Below the project folder link and a short project description, add a **Video inventory**. Give each local video file a numbered row, including alternate exports of the same edit. Enter its exact relative path, such as `video/by the river (cropped).mp4`. Read the duration, dimensions (width × height in pixels) and file size from the local file. Enter size in decimal MB (bytes divided by 1,000,000). Use the project title in the table-detail directive.

```md
## Video inventory

<!-- dotlineform:table shade-first-column small-text -->
<!-- dotlineform:table-detail title="Project title" -->
| ID | Video file | Duration | Dimensions | File size (MB) | Soundtrack file | Work ID | External URLs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | | |

### Notes

1. **Duration and version.** Describe the source, its relationship to other cuts, and any open question.
```

If there are `source videos`, list them in a separate table with their own notes.

Link any **Work ID** to the Catalogue entry for that cut. You can use the same Work ID for two encodes of the same edit. Add a separate **Soundtrack file** only when you can match it to the film. Put known Vimeo or YouTube links in **External URLs** and leave unknown fields blank.

In **Notes**, use the same numbers as the table so each finding stays attached to its file. Record what distinguishes the cut, such as the extract’s start and end in the longer source, a different soundtrack, a crop, or a held title or ending. When matching a published upload, use the title and runtime to find candidates, then compare picture or sound if the identity is uncertain. Say what you could confirm and what remains open. If an upload has no known local copy, keep its link and that question in the note. [Example · by the river](</docs/?collection=project-notes&doc=d-20261204-144454-442505>)

## Choose four moments

1. Make one sheet per video selected for illustration. Open the exact file from its inventory row. Use the cut’s title on the sheet and in its filename. If two cuts share a title, add an extract name, runtime or version label so each PNG is identifiable on its own.
2. Look through the whole video. A small contact sheet of candidates makes it easy to spot changes in composition, colour, light or movement. Choose four moments that work together and show something of how the film unfolds.
3. Record each frame’s elapsed time from the start of this video. For an extract, start its clock at zero. Use the same precision throughout, for example `0:03.50` and `1:08.20`. Include hours for films that need them.

## Assemble the sheet

1. Extract the four chosen frames directly from the video at full resolution. This example runs from the *architecture 3* project folder and saves its 14-second frame in a temporary folder. Reuse that folder for the other three frames.

   ```sh
   frames_tmp=$(mktemp -d)
   ffmpeg -ss 14.00 -i "video/architecture 3.mp4" -map 0:v:0 -frames:v 1 -update 1 "$frames_tmp/architecture 3 - 14s.png"
   ```

2. Place the frames in a **two-by-two grid**, in time order from left to right across each row. Use the film’s approved display orientation and proportions. For a square-pixel master, place each frame at its actual pixel size, including any borders that belong to the picture. If the master uses non-square pixels, render each still at its intended display proportions first.
3. Put the title once above the grid, aligned with the left edge of the first frame. Set each timestamp directly below its own frame, aligned to the same edge. Use a plain, legible typeface on a neutral background, with the same margins and spacing throughout. The title and four timestamps are the only text on the sheet.
4. Size the canvas around the pictures and text. Four 1920 × 1080 frames occupy **3840 × 2160 pixels** before adding space for the title, timestamps, margins and gutters. Export the whole canvas as a lossless PNG to `frames/<title> - frames.png`. Open it at fit-to-window size to check the sequence and label legibility, then at actual size to check the frame detail.

## Example layout

For *architecture 3*, the four candidates from the poster selection give this arrangement. The first row pairs a branching edge with a single diagonal. The second moves from a stepped outline to a close view of layered edges.

| | Left frame | Right frame |
| --- | --- | --- |
| Top row | 0:03.50 | 0:14.00 |
| Bottom row | 0:35.00 | 0:45.50 |

The title on the image is `architecture 3`. The project-relative filename is `frames/architecture 3 - frames.png`.

## Add the sheets to the Project Note

1. In **Source**, put the cursor between the inventory table and `### Notes`. Use **Add image** to select each sheet from `frames/`. Describe the four frames in the alt text. Choose **Add caption** and enter the cut title or version and its runtime. Turn on **Image detail** so the timestamps can be read at a larger size.
2. To compare cuts, insert the short cut followed by its longer source. For the first pair, choose **Left** and turn on **Wrap body text** and **Fill available width** for both images. Use the default half width. Keep each image token on its own line.
3. For the next pair, choose **Right** with **Wrap body text** and **Fill available width** on both. The change of side starts the second row. Within each row, the first image in Source appears on the left. A blank line alone leaves adjacent images in the same group. Narrow panes can wrap the images to fit. [Image row layout](../reference/Document_And_Catalogue_References.md#wrap-body-text)
4. **Save**, then read the rendered note. Check that each caption matches its inventory row and open the sheets to check the frame labels. In *a world of non-linearity*, the 10:15 cut sits beside the 33:20 original, and the 10:19 *nerve* cut sits beside the 1:03:20 source. [Project Note](</docs/?collection=project-notes&doc=d-20261204-144454-ff53fb>)

## Other uses for the finished image

- **Catalogue.** The sheet can be the primary image of a video Work whose film is kept offline. Use **Choose image** to select the PNG. If the composition is itself a Work, it can have its own Catalogue record. [Catalogue Work Editor](../reference/Catalogue_Work_Editor.md#persistent-media)
- **Context.** Use **Add image** to insert the sheet into a Context document. If it is already the image of a Catalogue Work, use **Add Catalogue reference** and choose **Image** to reuse it. [Source editing](../reference/Source_Editing.md)
