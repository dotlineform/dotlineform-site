from __future__ import annotations

from pathlib import Path
from typing import Any

from docs_artifact_locations import (
    artifact_location_adapter,
    normalize_artifact_identity,
)
from docs_document_media_ownership import DocumentMediaChange
from docs_workspace_config import DocsStageConfig, DocsCollectionConfig


def build_collection_media_snapshot(
    repo_root: Path,
    config: DocsStageConfig | DocsCollectionConfig,
    *,
    write: bool,
    documents: dict[str, DocumentMediaChange],
) -> dict[str, Any]:
    """Check referenced ready files during explicit media maintenance."""

    referenced = {kind: set() for kind in config.media.types}
    for document in documents.values():
        for kind, names in document.current.items():
            referenced[kind].update(normalize_artifact_identity(name) for name in names)
    type_results: dict[str, dict[str, object]] = {}
    missing: list[str] = []
    asset_references = set()
    for media_type, media in sorted(config.media.types.items()):
        assets = artifact_location_adapter(repo_root, media.asset_location)
        available = []
        for identity in sorted(referenced[media_type]):
            if assets.stat(identity) is None:
                missing.append(f"{media.reference_prefix.as_posix()}/{identity}")
                continue
            available.append(identity)
            relative = media.asset_location.path.relative_to(config.media.asset_root.path) / identity
            asset_references.add(relative.as_posix())
        type_results[media_type] = {
            "referenced": len(referenced[media_type]), "available": len(available),
            "identities": available,
        }

    if write and missing:
        raise FileNotFoundError("Required shared document media is unavailable: " + ", ".join(sorted(missing)))

    return {
        "stage": config.stage,
        "write": write,
        "source_documents": len(documents),
        "missing_references": sorted(missing),
        "asset_references": sorted(asset_references),
        "types": type_results,
    }
