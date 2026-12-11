"""Prepare native media identities without writes; Source Save owns processing and storage."""

from __future__ import annotations

from dataclasses import dataclass
import mimetypes
from pathlib import Path
import re
from typing import Any

from docs_artifact_locations import ArtifactLocationAdapter, artifact_location_adapter
from docs_import_common import FILE_MEDIA_STAGED_SUFFIXES, slugify
from docs_management_document_target import (
    ManagedDocumentTarget, managed_document_target_request, normalize_managed_document_target,
    resolve_managed_document_collection,
)
from docs_source_media_upload import MAX_MEDIA_BYTES, MAX_METADATA_BYTES, SourceMediaUpload, validate_upload_filename
from docs_workspace_config import DocsStageConfig, DocsCollectionConfig, managed_media_config, require_document_authoring, require_document_media


TOKEN_SAFE_FILENAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")


@dataclass(frozen=True)
class PreparedSourceMediaWrite:
    media_type: str
    identity: str
    data: bytes
    content_type: str
    adapter: ArtifactLocationAdapter
    status: str


def selected_media_write(
    adapter: ArtifactLocationAdapter, media_type: str, identity: str, data: bytes, status: str,
) -> PreparedSourceMediaWrite:
    content_type = mimetypes.guess_type(identity)[0] or "application/octet-stream"
    return PreparedSourceMediaWrite(media_type, identity, data, content_type, adapter, status)


def prepare_source_media_write(
    adapter: ArtifactLocationAdapter, media_type: str, identity: str, data: bytes, *, replace: bool,
) -> PreparedSourceMediaWrite:
    """Compare one selected destination and carry its bytes into persistence."""
    existing = adapter.stat(identity)
    matches = existing is not None and existing.size == len(data) and adapter.read(identity) == data
    status = "new" if existing is None else "unchanged" if matches else "replace"
    if status == "replace" and not replace:
        raise FileExistsError(f"Filename conflict at {media_type}/{identity}; use Edit to replace that file or choose another filename")
    return selected_media_write(adapter, media_type, identity, data, status)


def source_media_options(config: DocsStageConfig | DocsCollectionConfig) -> dict[str, dict[str, Any]]:
    """Source inserts catalogue references locally. Only downloads have pending bytes."""
    return {
        "image": {"prefixes": {
            kind: media.reference_prefix.as_posix()
            for kind, media in config.media.types.items() if kind in {"img", "svg"}
        } if config.media is not None else {}},
        "file": {
            "accept": ",".join(sorted(FILE_MEDIA_STAGED_SUFFIXES)),
            "max_file_bytes": MAX_MEDIA_BYTES,
            "max_total_file_bytes": MAX_MEDIA_BYTES,
            "max_metadata_bytes": MAX_METADATA_BYTES,
        },
    }


def download_identity(doc_id: str, filename: str) -> str:
    source = Path(filename)
    suffix = source.suffix.lower()
    if suffix not in FILE_MEDIA_STAGED_SUFFIXES:
        raise ValueError(f"Unsupported download format: {filename}")
    basename = filename if TOKEN_SAFE_FILENAME.fullmatch(filename) else slugify(source.stem) + suffix
    return f"{doc_id}/{basename}"


def prepare_source_media_identity(repo_root: Path, body: dict[str, Any]) -> dict[str, Any]:
    """Return insertion identity only; no File bytes, document read, processing or writes."""
    required = {"doc_id", "filename", "media_kind"}
    if not required.issubset(body) or set(body) - required - {"collection"}:
        raise ValueError("Media identity requires an exact target, filename and media_kind")
    if not isinstance(body["filename"], str):
        raise ValueError("filename must be a native basename")
    filename = validate_upload_filename(body["filename"])
    target = normalize_managed_document_target(managed_document_target_request(body))
    resolved = resolve_managed_document_collection(repo_root, collection=target.get("collection"))
    config = resolved.document_config
    require_document_authoring(config)
    require_document_media(config)
    if body["media_kind"] != "file":
        raise ValueError("Choose images in Image Catalogue")
    identity = download_identity(target["doc_id"], filename)
    media = managed_media_config(config, "files")
    return {"ok": True, **target, "media_identity": f"{media.reference_prefix.as_posix()}/{identity}"}


def prepare_source_downloads(
    repo_root: Path, resolved: ManagedDocumentTarget, selections: list[dict[str, Any]], uploads: list[SourceMediaUpload],
) -> list[PreparedSourceMediaWrite]:
    """The multipart reader matched uploads to selections. Compare only those download destinations."""
    if not selections:
        return []
    config = resolved.document_config
    require_document_media(config)
    adapter = artifact_location_adapter(repo_root, managed_media_config(config, "files").asset_location)
    writes = []
    targets = set()
    for selection, upload in zip(selections, uploads):
        if (not isinstance(selection, dict) or set(selection) != {"media_kind", "replace"}
                or selection["media_kind"] != "file" or type(selection["replace"]) is not bool):
            raise ValueError("Source Save accepts only selected downloads with explicit replacement intent")
        identity = download_identity(resolved.doc_id, upload.filename)
        if identity in targets:
            raise FileExistsError(f"Competing pending downloads at {identity}")
        targets.add(identity)
        writes.append(prepare_source_media_write(adapter, "files", identity, upload.data, replace=selection["replace"]))
    return writes


def write_prepared_source_media(writes: list[PreparedSourceMediaWrite], effects: list[dict[str, Any]]) -> None:
    """Store and verify prepared bytes, retaining exact effects when a later write fails."""
    for item in writes:
        effect = {"role": "source", "media_type": item.media_type, "identity": item.identity, "status": "attempted"}
        effects.append(effect)
        if item.status == "unchanged":
            effect["status"] = "unchanged"
            continue
        try:
            item.adapter.replace(item.identity, item.data, content_type=item.content_type)
            effect["status"] = "written"
            if item.adapter.read(item.identity) != item.data:
                raise RuntimeError("stored bytes did not verify")
            effect["status"] = "verified"
        except (ValueError, OSError, RuntimeError) as error:
            raise RuntimeError(f"{item.media_type}/{item.identity}: {error}") from error
