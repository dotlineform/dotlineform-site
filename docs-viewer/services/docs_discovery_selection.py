"""Shared metadata selection for Working Search and Recent.

Ordinary trees inherit exclusions; collection manifests are flat. Selection
never discovers sources or reads document content, and registration alone does
not include a collection. Callers supply current ordinary metadata in memory.
"""

from collections.abc import Collection
from dataclasses import dataclass
from pathlib import Path
from typing import Any
import json

from docs_book_toc import edition_rows
from docs_catalogue_media import read_catalogue_gallery_report_search
from docs_publication_paths import confined
from docs_search_scopes import SEARCH_DOCUMENT_COLLECTIONS
from docs_workspace_config import DocsCollectionConfig, DocsStageConfig, DocsWorkspaceConfig, generated_documents_path, is_curated_book, resolve_workspace_path


@dataclass(frozen=True)
class DiscoverySelection:
    """One eligible candidate set shared by Working Search and Recent."""

    ordinary: dict[str, dict[str, Any]]
    collections: list[tuple[DocsCollectionConfig, dict[str, dict[str, Any]]]]


def read_discovery_catalogue(
    repo_root: Path, workspace: DocsWorkspaceConfig, config: DocsStageConfig, ordinary: dict[str, dict[str, Any]],
) -> list[dict[str, str]]:
    """Select Galleries and Works without direct membership once for Search and Recent."""
    owner = next((item for item in config.collections if item.collection == "catalogue"), None)
    if owner is None or owner.report_host_doc_id not in ordinary:
        return []

    report = read_catalogue_gallery_report_search(repo_root, workspace=workspace.catalogue.working)
    dates = report.get("added_dates_by_gallery", {})
    rows = [
        {"kind": "catalogue-gallery", "id": gallery_id, "title": title, "added_date": dates.get(gallery_id, "")}
        for gallery_id, title in report["galleries"].items()
    ]
    # Catalogue Regenerate owns the adopted Work list, even during a full Docs build.
    works = read_discovery_metadata(confined(generated_documents_path(owner), "manifest.json"))["docs"]
    memberships = report["gallery_ids_by_work"]
    rows.extend({
        "kind": "catalogue-work", "id": work["doc_id"], "title": work["title"], "added_date": work["added_date"],
    } for work in works if not memberships.get(work["doc_id"]))
    return rows


def read_discovery_metadata(path: Path) -> dict[str, Any]:
    """Require saved Working metadata without a source-scan fallback."""
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise ValueError(f"Discovery requires readable Working metadata: {path}") from exc
    return payload


def select_ordinary_documents(
    rows: list[dict[str, Any]], manage_only_root_ids: frozenset[str],
) -> dict[str, dict[str, Any]]:
    """Prune ordinary draft and Manage-only branches in one traversal."""
    selected: dict[str, dict[str, Any]] = {}

    def visit(nodes: list[dict[str, Any]], parent_id: str) -> None:
        for row in nodes:
            doc_id = row["doc_id"]
            if row["draft"] or doc_id in manage_only_root_ids:
                continue
            selected[doc_id] = {**row, "parent_id": parent_id}
            visit(row.get("children", []), doc_id)

    visit(rows, "")
    return selected


def _select_collection_rows(
    manifest: dict[str, Any], collection: DocsCollectionConfig,
) -> dict[str, dict[str, Any]]:
    if is_curated_book(collection):
        return edition_rows(manifest, "web")
    return {
        row["doc_id"]: row for row in manifest["docs"] if not row["draft"]
    }


def select_built_discovery_documents(
    config: DocsStageConfig, tree: list[dict[str, Any]],
    manifests: dict[str, dict[str, Any]],
) -> DiscoverySelection:
    """Select completed in-memory builder metadata without saved-file audits.

    Source loading owns identity/readiness validation. Discovery preserves its
    configured coverage, inherited exclusions and eligible collection hosts.
    """
    ordinary = select_ordinary_documents(tree, config.manage_only_root_ids)
    collections = [
        (collection, _select_collection_rows(manifests[collection.collection], collection))
        for collection in config.collections
        if collection.collection in SEARCH_DOCUMENT_COLLECTIONS and collection.report_host_doc_id in ordinary
    ]
    return DiscoverySelection(ordinary, collections)


def select_collection_documents(
    repo_root: Path, config: DocsStageConfig, ordinary: dict[str, dict[str, Any]], collection_ids: Collection[str],
) -> list[tuple[DocsCollectionConfig, dict[str, dict[str, Any]]]]:
    """Read saved rows only for the supplied collection scopes with eligible hosts."""
    selections = []
    for collection in config.collections:
        if collection.collection not in collection_ids or collection.report_host_doc_id not in ordinary:
            continue
        path = resolve_workspace_path(repo_root, generated_documents_path(collection)) / "manage-manifest.json"
        manifest = read_discovery_metadata(path)
        selected = _select_collection_rows(manifest, collection)
        selections.append((collection, selected))
    return selections


def read_discovery_selection(repo_root: Path, config: DocsStageConfig) -> DiscoverySelection:
    """Read completed metadata once for an explicit discovery refresh."""
    tree = read_discovery_metadata(resolve_workspace_path(repo_root, generated_documents_path(config)) / "index-tree.json")
    ordinary = select_ordinary_documents(tree["docs"], config.manage_only_root_ids)
    return DiscoverySelection(ordinary, select_collection_documents(repo_root, config, ordinary, SEARCH_DOCUMENT_COLLECTIONS))
