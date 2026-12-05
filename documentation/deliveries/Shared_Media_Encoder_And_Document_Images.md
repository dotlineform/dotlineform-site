---
draft: false
doc_id: d-20261205-163952-33f4dc
title: Shared Media Encoder and Document Images
added_date: "2026-12-05 16:39:52"
last_updated: "2026-12-05"
summary: Shared Studio and Docs WebP preparation, migration of 43 document images, and reader acceptance for responsive images and thumbnails.
ui_status: done
parent_id: d-20260514-184303-7914e2
---
# Shared Media Encoder and Document Images

**Accepted and closed on 5 December 2026.** The author confirmed Publish and Deploy Public. In the private *architecture* Project Note, re-adding the three original frame sheets confirmed the intended reader behaviour. The browser loaded the 800px rendition in the document and the 1600px rendition when Image detail opened. [Document media](../reference/Media_And_Asset_Handling.md#add-a-new-image-or-download) · [Image detail](../reference/Document_Image_Detail.md)

## Delivery Steps

1. **Readiness.** The Working inventory identified 43 raster images in 20 documents, with 38 WebP and five PNG sources. All 179 proposed destination filenames were distinct and available. The two JPEGs linked directly in *Brain Diagrams* kept their original paths.
2. **Shared encoder.** Catalogue Save, the standalone Studio derivative utility and Docs intake use the same WebP encoder and configured settings. Studio retains its staging and version comparison. [Shared encoder](../../studio/shared/python/webp_renditions.py) · [Studio media policy](../reference/Catalogue_Media_Pipeline_Config.md)
3. **Save and Import.** The author keeps one logical filename. Intake prepares the 96 × 96 centre crop and the 800, 1200 and 1600 primary targets, encoding each distinct size once. **Preserve original resolution** adds a full-size detail file for sources wider than 1600px. Markdown package Import also keeps the directly linked file when the same image appears both inline and as a standalone token. [Import media preparation](../reference/Docs_Import.md#import-media-preparation)
4. **Reader.** Each generated figure carries portable URLs and actual candidate widths. The browser measures the displayed width and opens the selected detail file on demand. A 522px-wide source has a single inline candidate at 522w, under the 800-target filename.
5. **Ownership and publication.** Working stores oriented dimensions and the full-resolution choice in `image-records/<doc_id>.json`. Adoption and Copy to Book carry the image facts and prepared files. Last-reference removal and replacement select the exact files to retire. Publish consumes the resulting selection. [Media ownership](../reference/Media_And_Asset_Handling.md#saved-ownership-and-exact-removals)
6. **Other views.** **Thumb → From this document** uses the 800-target whole composition for list artwork. Browseable HTML Export packages inline candidates and linked detail. The portable page retains text placeholders and Review uses its package inventory. [Export](../reference/Export.md#artifact-contract)
7. **Migration.** Four targeted collection builds regenerated the 20 documents with zero warnings. The migration produced 129 primary files, 43 square thumbnails and seven full-resolution files. All advertised widths matched the files. For 106 renditions the saved WebP bytes already satisfied the target and matched their pre-migration Git version. The 19 eligible documents selected 167 public image writes and 40 old-name removals. The remaining 12 files belonged to the private Project Note.
8. **Public runtime and Reference.** The shared reader code and thumbnail layout were projected into `site/`. Focused Python and JavaScript lint, projection checks and site validation passed. The tracked public snapshot for *certainty* references the 96px thumbnail. *Niche Construction — Organisms Shape Selection* references the 800-target inline image and 1600-target detail file.
9. **Verification.** Source Save, native Import, mixed-package Import, Copy to Book and a browseable Library export were exercised through their owners in an isolated Working copy. Replacing the architecture image with its 4104 × 2680 original produced three display widths and a full detail target. A subsequent same-name replacement retired the full file. Removing one of two occurrences kept the image set, and the final removal selected all four files.
10. **Code review.** The two Studio preparation paths produced byte-identical renditions. Review found an EXIF rotation difference between JPEG, PNG and WebP inputs. Applying orientation once before encoding produced the same verified portrait dimensions for all three. Upload bounds, static-image inspection, confined paths and selected transfer verification remain with the operations that need them. Generation reuses the document’s image facts, so rebuild and Publish require no encoding. [Development Checklist](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review)

## Reader Evidence

- **Architecture.** The 4104 × 2680 frame sheet was a 2.55 MB PNG. Its earlier 800 × 522 WebP supplied both the figure and detail. Migration preserved those available pixels. Re-adding the originals gave each saved figure 800w, 1200w and 1600w candidates and a 1600px detail target. The author observed the inline and expanded requests in Working.
- **Certainty.** The author saved a 640 × 360 iPhone JPEG containing an auxiliary HDR gain map. Add image used the primary photograph and produced a single 640w candidate and a 96px crop. In the local reader, five lines wrapped beside that crop at passage widths of 294, 387 and 522 CSS pixels. At 244 and 284px the prose began below it. [Wrapping rules](../reference/Document_And_Catalogue_References.md#wrap-body-text)
- **Acceptance scope.** Publish and Deploy Public were confirmed by the author. Separate manual checks of scroll and focus on return from Image detail, the independent list-thumbnail picker, and the deployed reader’s image requests were not recorded.
