"""Working-owned eligible reader metadata beside complete management metadata."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from docs_book_toc import edition_rows
from docs_concept_symbols import CONCEPT_SYMBOL_FIELDS
from docs_publication_paths import confined, shared_path, working_owner
from docs_subtitles import SUBTITLE_FIELDS
from docs_workspace_config import DocsStageConfig, generated_documents_path, is_curated_book


def public_theme_selection(selection: dict[str, Any], eligible: set[str]) -> dict[str, Any]:
    """Keep edition order and only the Work memberships of reader-visible essays."""
    essays = [
        {"doc_id": essay["doc_id"], "work_ids": essay["work_ids"]}
        for essay in selection["essays"] if essay["doc_id"] in eligible
    ]
    works = []
    for work in selection["works"]:
        themes = [doc_id for doc_id in work["theme_ids"] if doc_id in eligible]
        if themes:
            works.append({
                "work_id": work["work_id"], "series_id": work["series_id"],
                "title": work["title"], "theme_ids": themes,
            })
    return {"essays": essays, "works": works}


def tree_ids(rows: list[dict[str, Any]]) -> set[str]:
    result: set[str] = set()
    for row in rows:
        result.add(row["doc_id"])
        result.update(tree_ids(row.get("children", [])))
    return result


def saved_public_membership(workspace: Any, collection: str) -> tuple[dict[str, Any], set[str]]:
    """Read the existing Working public selection without reprojecting eligibility."""
    path = shared_path(workspace, collection or "workspace", "collection_manifest" if collection else "ordinary_index")
    payload = json.loads(path.read_bytes())
    rows = payload["docs"]
    return payload, {row["doc_id"] for row in rows} if collection else tree_ids(rows)


class PublicMetadata:
    """Reuse loaded metadata and public membership for one generation operation.

    Saved public files provide prior eligibility. Management inputs supply the
    authoritative hierarchy, Draft and reader fields; no document/source reads.
    """

    def __init__(self, workspace: Any, working: DocsStageConfig, *, navigation: dict[str, Any] | None, navigation_text: str | None) -> None:
        self.workspace = workspace
        self.working = working
        self.public: dict[str, dict[str, Any]] = {}
        self.public_members: dict[str, set[str]] = {}
        self.projected: dict[str, dict[str, Any]] = {}
        self.management: dict[str, dict[str, Any]] = {"": navigation} if navigation is not None else {}
        self.navigation_text = navigation_text
        self.eligible: dict[str, set[str]] = {}
        self.restored: dict[str, str] = {}
        self.withdrawn: dict[str, str] = {}
        self.membership_changes: dict[str, str] = {}

    def read_public(self, collection: str) -> dict[str, Any]:
        if collection not in self.public:
            self.public[collection], self.public_members[collection] = saved_public_membership(self.workspace, collection)
        return self.public[collection]

    def read_management(self, collection: str) -> dict[str, Any]:
        if collection not in self.management:
            owner = working_owner(self.workspace, collection)
            filename = "manage-manifest.json" if collection else "index-tree.json"
            self.management[collection] = json.loads(confined(generated_documents_path(owner), filename).read_bytes())
        return self.management[collection]

    def membership(self, collection: str) -> set[str]:
        if collection not in self.eligible:
            self.read_public(collection)
            self.eligible[collection] = self.public_members[collection]
        return self.eligible[collection]

    def _complete(self, collection: str, eligible: set[str]) -> None:
        previous = self.membership(collection)
        self.membership_changes.update(dict.fromkeys(previous ^ eligible, collection))
        for doc_id in previous - eligible:
            self.withdrawn[doc_id] = collection
            self.restored.pop(doc_id, None)
        for doc_id in eligible - previous:
            self.restored[doc_id] = collection
            self.withdrawn.pop(doc_id, None)
        self.eligible[collection] = eligible

    def ordinary(self, navigation: dict[str, Any], *, rebuilding: set[str] | None = None) -> None:
        """Select ordinary membership once and propagate actual host changes."""
        before = self.membership("")
        self.management[""] = navigation

        def project(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
            result = []
            for row in rows:
                if row["draft"] or row["doc_id"] in self.working.manage_only_root_ids:
                    continue
                node = {key: value for key, value in row.items() if key not in {"draft", "children"}}
                children = project(row.get("children", []))
                if children:
                    node["children"] = children
                result.append(node)
            return result

        rows = project(navigation["docs"])
        old = self.read_public("")
        payload = {**navigation, "docs": rows}
        if old["docs"] == rows:
            payload["generated_at"] = old["generated_at"]
        current = tree_ids(rows)
        self._complete("", current)
        self.projected[""] = payload
        changed_hosts = before ^ current
        for owner in self.working.collections:
            if owner.report_host_doc_id in changed_hosts and not (rebuilding and owner.collection in rebuilding):
                self.collection(owner.collection, self.read_management(owner.collection))

    def select_collection(
        self, collection: str, manifest: dict[str, Any], *, book_rows: dict[str, dict[str, Any]] | None = None,
    ) -> None:
        """Resolve membership before the Links pass. Project final reader fields after rendering."""
        owner = working_owner(self.workspace, collection)
        self.management[collection] = manifest
        if owner.report_host_doc_id not in self.membership(""):
            selected = set()
        elif is_curated_book(owner):
            selected = set(edition_rows(manifest, "web") if book_rows is None else book_rows)
        else:
            selected = {row["doc_id"] for row in manifest["docs"] if collection == "catalogue" or not row["draft"]}
        self._complete(collection, selected)

    def project_collection(self, collection: str) -> None:
        manifest = self.management[collection]
        owner = working_owner(self.workspace, collection)
        selected = self.eligible[collection]
        fields = ("doc_id", "title", "added_date", "last_updated", "has_thumbnail")
        if not is_curated_book(owner):
            fields += SUBTITLE_FIELDS
        rows = []
        payload = {"docs": rows}
        if collection == "catalogue":
            fields += ("work_marker",)
        if collection == "concepts" and owner.report_host_doc_id in self.membership(""):
            fields += CONCEPT_SYMBOL_FIELDS
            payload["hexagrams"] = manifest["hexagrams"]
        if collection == "themes" and owner.report_host_doc_id in self.membership(""):
            payload["selection"] = public_theme_selection(manifest["selection"], selected)
        for row in manifest["docs"]:
            if row["doc_id"] not in selected:
                continue
            item = {key: row[key] for key in fields if key in row}
            targets = row.get("public_catalogue_targets", row.get("catalogue_targets"))
            if targets and (targets["work_ids"] or targets["gallery_ids"]):
                item["catalogue_targets"] = targets
            rows.append(item)
        self.projected[collection] = payload

    def collection(
        self, collection: str, manifest: dict[str, Any], *, book_rows: dict[str, dict[str, Any]] | None = None,
    ) -> None:
        self.select_collection(collection, manifest, book_rows=book_rows)
        self.project_collection(collection)

    def changes(self) -> list[tuple[str, Path, dict[str, Any]]]:
        """Return changed completed views; callers own their writes and queueing."""
        result = []
        for collection, payload in self.projected.items():
            if payload != self.read_public(collection):
                path = shared_path(self.workspace, collection or "workspace", "collection_manifest" if collection else "ordinary_index")
                result.append((collection, path, payload))
        return result
