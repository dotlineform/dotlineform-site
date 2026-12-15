---
draft: false
doc_id: d-20261215-204000-8cbaa1
title: Manage-only Reports
added_date: "2026-12-15 20:40:00"
last_updated: "2026-12-15"
summary: The ordinary Reports branch stays in Manage by placement. This retires the editable publication exclusion list and its report.
ui_status: done
parent_id: d-20260513-105343-6de36b
---
# Manage-only Reports

**Implemented and checked locally on 15 December 2026.** All twelve saved exclusions belonged to the Reports branch. The author wanted to keep reports in Manage without marking them Draft. The [workspace configuration](../../docs-viewer/config/workspace/docs-workspace.json) now names the ordinary Reports parent once. The [public 404 notice](Unpublished_Backlinks.md) remains an independent reader change.

## Ownership and review

The browser uses the configured ID to expand Reports and the loaded Index parent links to identify local reports. It protects the home page, Reports parent and report hosts from structural actions, and hides Star throughout the branch because Selected is public. There is no second list of report IDs. Moving an ordinary page back out restores the rules of its new branch. [Document actions](../reference/Docs_Viewer_Runtime.md) · [Reports](../reference/Reports.md#manage-only-reports)

The [workspace loader](../../docs-viewer/services/docs_workspace_config.py) checks the configured ID syntax and derives the Manage-only roots from Reports and the existing private collection hosts. [Generation](../../docs-viewer/services/docs_publication_metadata.py) and [discovery](../../docs-viewer/services/docs_discovery_selection.py) prune these branches in their existing tree walks. The configured ID appears only in the local browser settings. Project Notes retains its collection rules. Publish still consumes completed selections.

The review removed the policy read and the redundant exclusion arguments from full generation, standalone Recent and discovery refresh. No per-page privacy field, ancestry read, new preflight, compatibility endpoint or automatic repair was added. The [former list](Publication_Ignore_List.md), Unpublishable report source and Index row, loader, registry entry, read endpoint and VS Code action have been retired. Recent exclusions stay independent.

## Evidence

The targeted removal updated the Working Index and removed one generated document, with zero source scans, other body writes or warnings. The saved Docs Media inventory still named the retired document, so its own refresh regenerated that snapshot. The public Index and Docs publication queue remained byte-for-byte identical. The eight ordinary documents and 570 eligible named collection documents matched the previous discovery selection. Saved and in-memory discovery agreed. Nested placement, moving a ready page out and keeping a moved draft private passed in memory.

A fresh local service showed all fifteen report hosts without Draft indicators. Selected Documents opened, both retired endpoints returned 404, and action checks covered the branch, moving a report out, the home page, about, Themes and Project Notes. Focused Python and JavaScript lint, projection comparison and site validation passed. Restart the local service for the workspace schema change. No Search rebuild, Publish or deployment was performed.
