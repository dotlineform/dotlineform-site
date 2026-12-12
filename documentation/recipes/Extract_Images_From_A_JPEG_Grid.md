# Extract images from a JPEG grid

If a single JPG is all that survives of a set of pictures, check the grid before cutting it up in Affinity. When the cuts line up with the JPEG’s internal blocks, you can extract each picture as a JPEG without losing any more detail.

## What to ask Codex

> Follow `documentation/recipes/Extract_Images_From_A_JPEG_Grid.md` for `[path to JPG]`. The grid has [columns] columns and [rows] rows. Extract lossless JPEGs into a new folder beside the original. Keep the colour profile, number the pictures from 01 in reading order and verify each against the original. If the cuts don’t align, explain the options first.

Mention any borders, gaps, captions to exclude or unusual reading order.

## Why the blocks matter

A typical JPEG describes the pattern of brightness or colour in each 8 × 8 block using numbers called coefficients. The encoder rounds these numbers during compression. Saving a crop as a fresh JPEG can lose a little more detail, even at [100% quality](https://github.com/libjpeg-turbo/libjpeg-turbo/blob/main/doc/cjpeg.1#L90-L98).

`jpegtran` copies the coefficients for the selected blocks into a new JPEG. It skips the step of turning them back into pixels and compressing those pixels again.

JPEG often stores colour at a lower resolution than brightness, so one colour block can cover several brightness blocks. The smallest complete group of blocks sets the crop unit, called an **iMCU**.

| JPEG sampling | Crop unit in pixels | Left edge must be a multiple of | Top edge must be a multiple of |
| --- | --- | --- | --- |
| 4:4:4 | 8 × 8 | 8 | 8 |
| 4:2:2 | 16 × 8 | 16 | 8 |
| 4:2:0 | 16 × 16 | 16 | 16 |

**Check the top left corner of every tile.** A crop can end partway through a unit, but in a grid without gaps the next picture starts there. For example, a 1000 px tile width works for 4:4:4. With 4:2:0 the second column starts halfway between the boundaries at 992 and 1008 px.

## Check the source

1. Check the EXIF orientation. If the viewer rotates or reflects the photograph for display, account for that before calculating coordinates or removing metadata.
2. With libjpeg-turbo, `djpeg -verbose "grid.jpg" >/dev/null` prints the stored dimensions and sampling factors. Multiply the largest horizontal and vertical factors by 8. For example, `2hx1v`, `1hx1v`, `1hx1v` gives a 16 × 8 px unit.
3. Divide the width by the column count and the height by the row count. For borders or gaps, measure the actual starting positions from the top left of the composite.

An off-grid start can cause `jpegtran` to move the crop left or up and include part of the neighbouring picture. Check the coordinates explicitly, even when using `-perfect`. [Lossless cropping in jpegtran](https://github.com/libjpeg-turbo/libjpeg-turbo/blob/main/doc/usage.txt#L635-L650)

If exact cuts fall between units, decode the whole composite once, cut at the requested pixel positions and save the tiles as **PNG**. This preserves the decoded pixels without another lossy save and works with [Add image](../reference/Media_And_Asset_Handling.md#add-a-new-image-or-download). A losslessly compressed TIFF can serve the same purpose in a working folder.

## Worked example — doll components

The only source was `projects/doll/doll components.jpg`, Catalogue Work `00876`. It was upright with no gaps between pictures. All three components used `1hx1v` sampling.

- 6000 px ÷ 5 pictures = **1200 px** per side.
- 1200 px ÷ 8 px = **150 complete crop units** per side.

Number the pictures from left to right, then top to bottom. The margins show the starting pixel coordinates, measured from zero.

```text
        x →     0   1200   2400   3600   4800
    y ↓
      0        01     02     03     04     05
   1200        06     07     08     09     10
   2400        11     12     13     14     15
   3600        16     17     18     19     20
   4800        21     22     23     24     25
```

The crop argument is `widthxheight+left+top`. For picture **08**, the third picture in the second row, it was `1200x1200+2400+1200`.

This Bash example reproduces the extraction from the repository root with `DOTLINEFORM_PROJECTS_BASE_DIR` set. It creates a new folder and stops if that folder already exists.

```bash
(
  set -eu
  project="$DOTLINEFORM_PROJECTS_BASE_DIR/projects/doll"
  source_file="$project/doll components.jpg"
  destination="$project/doll components"
  mkdir "$destination"
  number=0
  for y in 0 1200 2400 3600 4800; do
    for x in 0 1200 2400 3600 4800; do
      number=$((number + 1))
      printf -v name 'doll components %02d.jpg' "$number"
      jpegtran -strict -copy icc -perfect -crop "1200x1200+${x}+${y}" \
        -nooverwrite -outfile "$destination/$name" "$source_file"
    done
  done
)
```

[`-copy icc`](https://github.com/libjpeg-turbo/libjpeg-turbo/blob/main/doc/usage.txt#L701-L719) copied the sRGB colour profile to every tile. The copyright information and Photoshop metadata stayed with the composite.

## Verify the result

Check the count, order, dimensions and colour profiles. Decode the complete composite and each saved JPEG with the same settings (`djpeg -strict -rgb -pnm`). Compare each row of RGB pixels with the corresponding row in the original rectangle.

For *doll components*, all 25 JPEGs matched their intended positions. **All 36,000,000 pixels matched exactly.** The files totalled 13.43 MB, and the original’s SHA-256 checksum was unchanged.

With 4:2:2 or 4:2:0, a decoder can use neighbouring samples to reconstruct colour. A separate tile lacks the neighbours beyond its edges, so [edge pixels can differ](https://github.com/libjpeg-turbo/libjpeg-turbo/blob/main/doc/libjpeg.txt#L788-L798) even with intact coefficients. Use the PNG method if you need an exact pixel match in that case.

The 1200 px squares can go straight into Image Catalogue. At this width, [Preserve original resolution](When_To_Preserve_Original_Resolution.md) makes no difference to the sizes available to readers.
