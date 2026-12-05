# Create a video contact sheet

Make one still image that shows four moments from a film. Put the video title at the top and a timestamp directly below each frame. Save the finished sheet in the project’s `frames/` folder as `<title> - frames.png`.

## Choose four moments

1. Open the canonical video for the cut you are reviewing. Use the title of that cut on the sheet and in the filename, including any extract or version wording that distinguishes it from another cut.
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
4. Size the canvas around the pictures and text. Four 1920 × 1080 frames occupy **3840 × 2160 pixels** before adding space for the title, timestamps, margins and gutters. Export the whole canvas as a lossless PNG. Open it at fit-to-window size to check the sequence and label legibility, then at actual size to check the frame detail.

## Example layout

For *architecture 3*, the four candidates from the poster selection give this arrangement. The first row pairs a branching edge with a single diagonal. The second moves from a stepped outline to a close view of layered edges.

| | Left frame | Right frame |
| --- | --- | --- |
| Top row | 0:03.50 | 0:14.00 |
| Bottom row | 0:35.00 | 0:45.50 |

The title on the image is `architecture 3`. The project-relative filename is `frames/architecture 3 - frames.png`.

## Use the finished image

- **Catalogue.** The sheet can be the primary image of a video Work whose film is kept offline. Use **Choose image** to select the PNG. If the composition is itself a Work, it can have its own Catalogue record. [Catalogue Work Editor](../reference/Catalogue_Work_Editor.md#persistent-media)
- **Context.** Use **Add image** to insert the sheet into a Context document. If it is already the image of a Catalogue Work, use **Add Catalogue reference** and choose **Image** to reuse it. [Source editing](../reference/Source_Editing.md)
- **Project reference.** The PNG can stay in `frames/` alongside the film’s individual poster, ready to open when comparing cuts or choosing images.
