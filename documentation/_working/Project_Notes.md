---
draft: true
doc_id: d-20261204-144322-b35a93
title: Project Notes
added_date: "2026-12-04 14:43:22"
last_updated: "2026-12-04"
---
# Project Notes

Manage owns future edits to the imported project notes. Each note links to its project folder. The browser owns collection browsing, Catalogue link authoring and querying a private index. Working owns the sources, generated documents and full-text Search including drafts.

- [x] Registered the private collection and included its Search in explicit discovery refresh. The 193 drafts have rendered pages, editable Markdown, Finder targets and full-text postings.
- [x] Imported 191 project-root notes and both nested *nerve* notes. Retained the `_context` material at its source. Replaced the three relative folder destinations in *particle signals* with portable Finder links.
- [x] Moved the 193 originals to `projects/_old notes/` under their existing project-relative paths after checking the import. Verified every archived file against its original SHA-256 digest.
- [x] Checked the Manage service on a separate port. The collection, note, Source and Catalogue-picker reads succeeded. The reader’s search matcher found three notes for “soundtrack”, including *balance machine*. Project Notes was absent from public configuration, public discovery and publication selections. The normal Search rebuild also updated the shared Context index.
- [x] Completed Code review and the [Redundancy and Defensive Behavior Review](../development/Development_Checklist.md#redundancy-and-defensive-behavior-review). Full Working Build passes its loaded manifests and sources into Search. Private Save retains local media cleanup while skipping public document preparation and shareable backlink rendering. Publish matches its configured Preview owners by collection ID. Focused source lint, projection and site validation passed.
- [ ] After restarting `bin/local-all`, review browsing, editing and Finder activation in Manage. [Authoring and Search](../reference/Collections_And_Books.md#project-notes)
