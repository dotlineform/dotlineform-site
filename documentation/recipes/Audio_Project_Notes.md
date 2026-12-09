# Audio Project Notes

Open the project in **Manage → Project Notes** and follow its **Project folder** link. Start the review by taking an inventory of the audio files already there. The first table in the note is the **Release tracklist**. Fill it in as tracks are selected. Keep the dated **Audio inventory** and its per-file **Notes** below it so the reasons for each selection are easy to find. [Worked example · intuition (2020)](</docs/?collection=project-notes&doc=d-20261204-144454-fdc3f6>)

## Review the recordings

1. Start with the release tracklist or booklet when one exists. Record the release date, listening link and track order. Attribute approximate recording dates to their source. The *intuition* note gives 19 April 2020 as the release date and uses file dates to suggest that the recordings were made between 2001 and 2011.
2. Inspect the local recordings, including alternate mixes, edits and longer versions. On macOS, `afinfo "music/alkine.wav"` gives the encoding, sample rate, channels, bit depth and duration for a PCM file. Use `stat -f '%z' "music/alkine.wav"` for the whole file size in bytes. Divide by 1,000,000 for decimal MB.
3. Match each file to a track by title and runtime. If two mixes are plausible, listen at a point where they differ, such as the entrance of a part or the ending. Record what distinguishes them and leave an uncertain match open.
4. Read the original file’s embedded metadata. For a WAV, check both its RIFF INFO tags and any Adobe XMP history. Look for a creation date, software, named credits, cues, timecode or dated edits. Keep the wording of the source when it matters. A history entry marked `/metadata` is evidence of a metadata save. A filesystem modification date alone cannot date the recording.

## Organise the project folder

| Folder | What goes there |
| --- | --- |
| `music/` | Finished track masters. Place them directly inside this folder so **Reports → Music** can match each file to its Catalogue Work. |
| `source audio/` | Original WAVs or AIFFs chosen for the archive, source recordings, earlier mixes and alternate takes. A long version released as a track belongs with the other finished tracks. |
| `album assets/` | Finished cover, track artwork and booklet, when present. |
| `working/` | Editable artwork, layouts and other working project files. |

## Write the inventory and release tracklist

Start **Audio inventory** with a small format table summarising the local files you reviewed. Count files that share the same file type, encoding, channels, sample rate and bit depth in one row. Add a row for each different combination. In a mixed project, identify the tracks or source files that use each setting in the inventory below.

Date the inventory and give each existing file a file number, exact project-relative path, measured duration and decimal MB size. Include source recordings, alternate mixes and duplicate encodes, even if they never enter the release tracklist. Give the last column the heading **Action needed?**. Use **No** when the file is already as you want it, or **Yes** with a short action such as **review WAV for archive**, **make FLAC** or **identify mix**. Under **Notes**, use the file number and title for each entry. Give the recommendation and the evidence behind it, including relevant embedded history and anything still to be decided.

Place the **Release tracklist** above the inventory, directly after the project introduction. Add one row per selected track in release order. Give it a **Track ID** when its album position is agreed. Enter the selected master’s actual path, listed time if known, measured duration and size. Link the **Catalogue Work ID** as soon as the Work is assigned. Leave undecided fields blank. The inventory file number follows the original file throughout the review, so several candidate files can be considered for the same Track ID.

The *intuition* note lists twelve stereo, 44.1 kHz, 16-bit PCM WAVs. Each local duration agrees with the album listing to within one second. The row below shows the listed and measured times for track 2. The note links the album booklet separately because its PDF download belongs to the original artwork Work. [Artwork and booklet · Work 00457](</docs/?collection=catalogue&doc=00457>)

```md
## Release tracklist

<!-- dotlineform:table shade-first-column small-text -->
<!-- dotlineform:table-detail title="intuition (2020) — release tracklist" -->
| Track ID | Selected master in project | Listed time | File duration | Size (MB) | Catalogue Work ID |
| ---: | --- | ---: | ---: | ---: | --- |
| 2 | `music/alkine.wav` | 03:08 | 3:08.82 | 33.3 | [05316](/docs/?collection=catalogue&doc=05316) |

## Audio inventory

Files present at the review on 9 December 2026.

<!-- dotlineform:table shade-first-column small-text -->
| Local files | Encoding | Channels | Sample rate | Bit depth |
| --- | --- | --- | --- | --- |
| 12 WAVs | PCM | Stereo | 44.1 kHz | 16-bit |

<!-- dotlineform:table shade-first-column small-text -->
<!-- dotlineform:table-detail title="intuition (2020) — audio inventory" -->
| File no. | File at review | Duration | Size (MB) | Action needed? |
| ---: | --- | ---: | ---: | --- |
| 2 | `music/alkine.wav` | 3:08.82 | 33.3 | Yes — review WAV for archive |

### Notes

- **2. alkine** — Consider keeping this WAV in `source audio/` for its production history. It lists 11 March 2002 as its creation date and Sonic Foundry Sound Forge 5.0 as its creation software. Adobe Soundbooth CS5 recorded two metadata saves on 23 June 2011.
```

Include the project title and table name in each table-detail directive so the tracklist and inventory are identifiable when expanded. Save the note before acting on the recommendations.

## Decide which originals to archive

Review the notes before converting. A creation history, a set of cue points, a credit or the original file as an artefact may be worth retaining. Where the note captures everything you want from the original, a verified FLAC can serve as the sole master. Leave an undecided file where it is.

For each original you choose to archive, keep a copy in `source audio/` before making the FLAC. Record its archive path against the original file number in **Notes**. If another project opens the file by its current path, keep that path available. The release tracklist follows the selected master in `music/`.

## Convert and verify the finished master

**Keep each file’s original bit depth and sample rate when converting to FLAC.** A 16-bit, 44.1 kHz WAV becomes a 16-bit, 44.1 kHz FLAC. A 24-bit AIFF stays 24-bit, and a 48 kHz recording stays at 48 kHz. This preserves the original samples even when tracks in the same project have different settings. Increasing either setting adds no recorded detail.

Retain 32-bit floating-point originals. If a release needs an integer file, make a separate release copy. Keep existing FLACs and lossy sources such as AAC or MP3 in their current encoding.

From the project folder, set `original` to the actual WAV or AIFF path and `master` to the finished track in `music/`. The example assumes you have chosen to archive the WAV and copied it to `source audio/`. Run the conversion only when you need to create the FLAC.

```sh
original="source audio/alkine.wav"
master="music/alkine.flac"
ffmpeg -n -i "$original" -map 0:a:0 -c:a flac -compression_level 8 "$master"
```

Check that the FLAC has the same sample rate, channel count and bit depth as the source. Then decode both to the same PCM representation and compare the SHA-256 values. The following comparison preserves all bits of a 16-bit or 24-bit integer source.

```sh
for file in "$original" "$master"; do
  ffmpeg -v error -xerror -i "$file" -map 0:a:0 -c:a pcm_s32le -f hash -hash sha256 -
done
```

Two identical hashes confirm the same audio samples from start to finish. If they differ, keep both files and investigate. When you adopt a verified FLAC, enter its path, duration and size in the release tracklist. Update any Catalogue Work that uses the old path before removing a redundant copy from `music/`. Preserve the original path and measurements in the dated inventory. Record the outcome under the file’s note and set **Action needed?** to **No** when its review actions are complete.

## Connect the tracks to the Catalogue

On an existing track Work, use **Choose audio** to select the retained master and **Save**. After **Refresh Catalogue**, refresh **Reports → Music** to check the saved file-to-Work match. For a Music Gallery, enter the album position as the member’s **Track ID**. Mark a listening link **Hosts file** when you have confirmed which recording was uploaded. Changing the source path keeps any prepared listening copy in place. Use **Prepare audio** when you want to publish a new listening copy. [Work media](../reference/Catalogue_Work_Editor.md#persistent-media) · [Music Gallery track order](../reference/Catalogue_Work_Editor.md#browse-galleries) · [Prepare audio](../reference/Catalogue_Save_And_Refresh.md#prepare-audio)
