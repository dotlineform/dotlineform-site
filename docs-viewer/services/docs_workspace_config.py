"""One explicitly configured Docs workspace and its lifecycle storage.

Loading is read-only and never creates a root. Source/generated access requires
an explicit Working stage or temporary Preview build; Preview belongs to the workspace.
There is no scope registry, process-global configuration, or alternate root.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from functools import cached_property
import json
import os
from pathlib import Path
import re
from typing import Any, Mapping

from docs_artifact_locations import (
    EXTERNAL_LOCAL_PROVIDER,
    REPOSITORY_PROVIDER,
    R2_PROVIDER,
    ArtifactLocation,
    filesystem_location_root,
)
from docs_document_identity import is_immutable_doc_id
from docs_icon_assets import icon_asset_path


CONFIG_REL_PATH = Path("docs-viewer/config/workspace/docs-workspace.json")
SCHEMA_VERSION = "docs_workspace_v13"
DOTLINEFORM_DOCS_BASE_DIR_ENV = "DOTLINEFORM_DOCS_BASE_DIR"
EXTERNAL_DATA_ROOT_MARKER = f"${DOTLINEFORM_DOCS_BASE_DIR_ENV}"
STAGES = ("working", "preview")
SOURCE_DOCUMENTS_PATH = Path("documents")
SOURCE_COLLECTIONS_PATH = Path("collections")
PUBLIC_DOCS_OUTPUT_ROOT = Path("site/assets/data/docs")
PUBLIC_SEARCH_OUTPUT_ROOT = Path("site/assets/data/search")
MEDIA_REFERENCE_ROOT = Path("docs")
MANAGED_MEDIA_TYPES = frozenset({"files", "html", "img", "svg", "thumbs"})
COLLECTION_ID_PATTERN = re.compile(r"\A[a-z0-9][a-z0-9_-]*\Z")
SEARCH_FIELDS = frozenset({"body", "code", "heading", "identity", "last_updated", "parent_title", "summary", "title"})
DEFAULT_DOCS_SEARCH_FIELDS = ("title", "heading", "summary", "body", "code")
CURATED_BOOK_TYPE = "curated-book"


@dataclass(frozen=True)
class DocsSourceConfig:
    location: ArtifactLocation
    documents_path: Path = SOURCE_DOCUMENTS_PATH
    collections_path: Path = SOURCE_COLLECTIONS_PATH


@dataclass(frozen=True)
class DocsArtifactConfig:
    location: ArtifactLocation


@dataclass(frozen=True)
class DocsGeneratedConfig:
    documents: DocsArtifactConfig
    search: DocsArtifactConfig


@dataclass(frozen=True)
class DocsPreviewConfig:
    documents: DocsArtifactConfig
    search: DocsArtifactConfig


@dataclass(frozen=True)
class DocsManagedMediaConfig:
    media_type: str
    reference_prefix: Path
    asset_location: ArtifactLocation
    served_path_prefix: str


@dataclass(frozen=True)
class DocsMediaConfig:
    asset_location: ArtifactLocation
    asset_root: ArtifactLocation
    types: Mapping[str, DocsManagedMediaConfig]


@dataclass(frozen=True)
class DocsPublicMediaConfig:
    media_type: str
    reference_prefix: Path
    location: ArtifactLocation
    served_path_prefix: str


@dataclass(frozen=True)
class DocsPublicProjectionConfig:
    documents: DocsArtifactConfig
    search: DocsArtifactConfig | None
    media: Mapping[str, DocsPublicMediaConfig]


@dataclass(frozen=True)
class DocsCollectionConfig:
    collection: str
    title: str
    icon: str
    report_host_doc_id: str
    public_title: str
    supports_return_import: bool
    stage: str
    source: DocsSourceConfig
    media: DocsMediaConfig | None
    generated: DocsGeneratedConfig
    preview: DocsPreviewConfig
    public_projection: DocsPublicProjectionConfig | None
    collection_type: str = ""


def is_curated_book(config: DocsStageConfig | DocsCollectionConfig) -> bool:
    return isinstance(config, DocsCollectionConfig) and config.collection_type == CURATED_BOOK_TYPE


def is_manage_only(config: DocsStageConfig | DocsCollectionConfig) -> bool:
    return isinstance(config, DocsCollectionConfig) and config.collection_type == "manage-only"


@dataclass(frozen=True)
class DocsStageConfig:
    workspace_root: ArtifactLocation
    stage: str
    source: DocsSourceConfig
    media: DocsMediaConfig
    generated: DocsGeneratedConfig
    preview: DocsPreviewConfig
    public_projection: DocsPublicProjectionConfig | None
    default_doc_id: str
    reports_doc_id: str
    allow_unresolved_parent_ids: bool
    collections: tuple[DocsCollectionConfig, ...]
    search_fields: tuple[str, ...]

    @cached_property
    def manage_only_root_ids(self) -> frozenset[str]:
        """Prune the Reports branch and the hosts of Manage-only collections."""
        roots = {child.report_host_doc_id for child in self.collections if is_manage_only(child)}
        if self.reports_doc_id:
            roots.add(self.reports_doc_id)
        return frozenset(roots)

    @property
    def media_collections(self) -> tuple[DocsCollectionConfig, ...]:
        """Select configured document-media owners independently of document membership."""
        return tuple(collection for collection in self.collections if collection.media is not None)

    @property
    def stage_root(self) -> ArtifactLocation:
        """Return Working storage or the temporary Preview build owner."""
        return location_child(self.workspace_root, Path(self.stage))


@dataclass(frozen=True)
class DocsAssetsConfig:
    """Stage-owned document and Work media with stable served identities."""

    root: ArtifactLocation
    roots: Mapping[str, ArtifactLocation]
    work_root: ArtifactLocation
    work_roots: Mapping[str, ArtifactLocation]
    document_media: ArtifactLocation
    work_primary: ArtifactLocation
    work_thumbnails: ArtifactLocation
    work_files: ArtifactLocation
    work_audio: ArtifactLocation
    work_video: ArtifactLocation
    served_path_prefix: str
    document_media_collections: tuple[str, ...]
    media_types: tuple[str, ...]

    def url(self, location: ArtifactLocation) -> str:
        """Local routes serve Working media by family identity."""
        relative = self.reference_identity(location.path)
        return self.served_path_prefix.rstrip("/") + "/" + relative.as_posix()

    def for_stage(self, stage: str) -> DocsAssetsConfig:
        """Select explicit document and Work media owners without changing URLs."""
        if stage not in self.roots:
            raise ValueError("Media stage must be working or preview")
        root, work_root = self.roots[stage], self.work_roots[stage]
        return replace(self, root=root, work_root=work_root,
                       document_media=location_child(root, self.document_media.path.relative_to(self.root.path)), **{
            name: location_child(work_root, getattr(self, name).path.relative_to(self.work_root.path))
            for name in ("work_primary", "work_thumbnails", "work_files", "work_audio", "work_video")
        })

    def reference_identity(self, path: Path) -> Path:
        """Keep family identities stable while their physical owner advances."""
        owner = self.work_root if path.is_relative_to(self.work_root.path) else self.root
        return path.relative_to(owner.path)

    def document_media_location(self, *, collection: str | None, media_type: str) -> ArtifactLocation:
        """Select the workspace or an exact registered collection's asset family."""
        if media_type not in self.media_types:
            raise ValueError("asset media_type must be registered in the workspace")
        if collection is None:
            owner = Path("workspace")
        elif collection in self.document_media_collections:
            owner = Path("collections") / collection
        else:
            raise ValueError("asset collection must be an exact configured document-media owner")
        return location_child(self.document_media, owner / media_type)

    def reference_path(self, identity: str) -> Path:
        """Validate a captured identity without observing mutable asset bytes."""
        relative = safe_relative_path(identity, field="asset reference")
        if relative.as_posix() != identity:
            raise ValueError("asset reference must use its exact workspace-relative identity")
        work_families = [self.work_primary.path, self.work_thumbnails.path, self.work_files.path, self.work_audio.path, self.work_video.path]
        is_work = any(relative.is_relative_to(family.relative_to(self.work_root.path)) for family in work_families)
        path = (self.work_root.path if is_work else self.root.path) / relative
        families = work_families.copy()
        families.extend(
            self.document_media.path / owner / media_type
            for owner in (Path("workspace"), *(Path("collections") / child for child in self.document_media_collections))
            for media_type in self.media_types
        )
        if not any(path != family and path.is_relative_to(family) for family in families):
            raise ValueError("asset reference must identify a file in a configured asset family")
        return path

    def resolve_reference(self, identity: str) -> ArtifactLocation:
        """Resolve a confined current file, rejecting filesystem redirects."""
        path = self.reference_path(identity)
        owner = self.work_root if path.is_relative_to(self.work_root.path) else self.root
        return location_child(owner, path.relative_to(owner.path))


@dataclass(frozen=True)
class DocsCatalogueConfig:
    """Catalogue JSON destinations, independent of document eligibility."""

    working: ArtifactLocation
    preview: ArtifactLocation
    public_projection: DocsArtifactConfig

    def stage_location(self, stage: str) -> ArtifactLocation:
        """Require an explicit stage; never read another stage on failure."""
        if stage == "working":
            return self.working
        if stage == "preview":
            return self.preview
        raise ValueError("Catalogue stage must be working or preview")


@dataclass(frozen=True)
class DocsWorkspaceConfig:
    workspace_root: ArtifactLocation
    public_viewer_base_url: str
    public_projection: DocsPublicProjectionConfig
    preview: DocsPreviewConfig
    search_fields: tuple[str, ...]
    recent_limit: int
    stages: tuple[DocsStageConfig, ...]
    assets: DocsAssetsConfig
    image_catalogue_directory: Path
    catalogue: DocsCatalogueConfig
    media_report_metadata: ArtifactLocation
    r2_media_report: ArtifactLocation
    project_notes_metadata: ArtifactLocation
    broken_links_report: ArtifactLocation
    links_report: ArtifactLocation
    uncataloged_files_report: ArtifactLocation

    @property
    def image_catalogue(self) -> ArtifactLocation:
        """Only catalogue operations resolve this private Working folder."""
        return location_child(self.assets.document_media, self.image_catalogue_directory)

    @property
    def r2_storage_report(self) -> ArtifactLocation:
        return location_child(self.workspace_root, Path("working/generated/reports/r2-storage/report.json"))


def default_repo_root() -> Path:
    for candidate in Path(__file__).resolve().parents:
        if (candidate / "site-tools/config/site-tools.json").is_file():
            return candidate
    raise ValueError("could not resolve repository root")


def resolve_external_data_root(docs_base_dir: str | Path | None = None) -> Path:
    """Require the existing explicit Docs root without creating or inferring it."""
    value = str(docs_base_dir if docs_base_dir is not None else os.environ.get(DOTLINEFORM_DOCS_BASE_DIR_ENV) or "").strip()
    if not value:
        raise ValueError(f"{DOTLINEFORM_DOCS_BASE_DIR_ENV} is required")
    path = Path(value).expanduser()
    if not path.is_absolute() or ".." in path.parts:
        raise ValueError(f"{DOTLINEFORM_DOCS_BASE_DIR_ENV} must be an absolute path without parent segments")
    root = path.resolve()
    if not root.is_dir():
        raise ValueError(f"Docs workspace root is unavailable: {EXTERNAL_DATA_ROOT_MARKER}")
    if not os.access(root, os.R_OK | os.W_OK):
        raise ValueError(f"Docs workspace root must be readable and writable: {EXTERNAL_DATA_ROOT_MARKER}")
    return root


def safe_relative_path(value: Any, *, field: str) -> Path:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{field} must be a non-blank relative path")
    text = value.strip()
    path = Path(text)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in text.split("/")) or "\\" in text or "\0" in text:
        raise ValueError(f"{field} must be a safe relative path")
    return path


def project_media_report_path(docs_root: Path, report_id: str) -> Path:
    """Locate the selected private inventory under the resolved Docs workspace root."""
    root = ArtifactLocation(EXTERNAL_LOCAL_PROVIDER, docs_root)
    return location_child(root, Path("working/generated/reports") / report_id / "manifest.json").path


def resolve_external_data_marker_path(value: Any, *, field: str) -> Path:
    """Resolve a marked path only within the configured existing workspace."""
    if value == EXTERNAL_DATA_ROOT_MARKER:
        return resolve_external_data_root()
    prefix = f"{EXTERNAL_DATA_ROOT_MARKER}/"
    if not isinstance(value, str) or not value.startswith(prefix):
        raise ValueError(f"{field} must be under {EXTERNAL_DATA_ROOT_MARKER}")
    relative = safe_relative_path(value[len(prefix):], field=field)
    root = resolve_external_data_root()
    resolved = (root / relative).resolve()
    if not resolved.is_relative_to(root):
        raise ValueError(f"{field} escapes {EXTERNAL_DATA_ROOT_MARKER}")
    return resolved


def resolve_workspace_path(repo_root: Path, path: Path) -> Path:
    return (path if path.is_absolute() else repo_root / path).resolve()


def resolve_location_path(repo_root: Path, location: ArtifactLocation) -> Path:
    return filesystem_location_root(repo_root, location)


def path_label(repo_root: Path, path: Path) -> str:
    resolved = resolve_workspace_path(repo_root, path)
    return resolved.relative_to(repo_root.resolve()).as_posix() if resolved.is_relative_to(repo_root.resolve()) else resolved.as_posix()


def location_child(location: ArtifactLocation, relative: Path) -> ArtifactLocation:
    path = location.path / relative
    if location.provider == EXTERNAL_LOCAL_PROVIDER and path.resolve() != path:
        raise ValueError("Docs workspace artifact paths must not traverse symlinks")
    return ArtifactLocation(provider=location.provider, path=path)


def _object(raw: Any, *, field: str, required: set[str], optional: set[str] | None = None) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise ValueError(f"{field} must be an object")
    missing = required - set(raw)
    unknown = set(raw) - required - (optional or set())
    if missing:
        raise ValueError(f"{field} is missing: {', '.join(sorted(missing))}")
    if unknown:
        raise ValueError(f"{field} contains unsupported fields: {', '.join(sorted(unknown))}")
    return raw


def _strings(raw: Any, *, field: str) -> tuple[str, ...]:
    if not isinstance(raw, list) or any(not isinstance(value, str) or not value.strip() for value in raw):
        raise ValueError(f"{field} must be an array of non-blank strings")
    result = tuple(value.strip() for value in raw)
    if len(set(result)) != len(result):
        raise ValueError(f"{field} contains duplicates")
    return result


def _boolean(raw: Any, *, field: str) -> bool:
    if not isinstance(raw, bool):
        raise ValueError(f"{field} must be true or false")
    return raw


def _doc_id(raw: Any, *, field: str, allow_empty: bool = False) -> str:
    if isinstance(raw, str) and ((allow_empty and raw == "") or is_immutable_doc_id(raw)):
        return raw
    raise ValueError(f"{field} must use immutable document identity")


def normalize_collection_id(raw: Any, *, field: str) -> str:
    if not isinstance(raw, str) or not COLLECTION_ID_PATTERN.fullmatch(raw):
        raise ValueError(f"{field} must identify one collection")
    return raw


def _location(raw: Any, *, field: str, providers: set[str]) -> ArtifactLocation:
    item = _object(raw, field=field, required={"provider", "path"})
    if not isinstance(item["provider"], str) or item["provider"] not in providers:
        raise ValueError(f"{field}.provider must be one of: {', '.join(sorted(providers))}")
    return ArtifactLocation(provider=item["provider"], path=safe_relative_path(item["path"], field=f"{field}.path"))


def _public_artifact(raw: Any, *, field: str, root: Path) -> DocsArtifactConfig:
    item = _object(raw, field=field, required={"location"})
    location = _location(item["location"], field=f"{field}.location", providers={REPOSITORY_PROVIDER})
    if not location.path.is_relative_to(root):
        raise ValueError(f"{field} must remain under {root.as_posix()}")
    return DocsArtifactConfig(location)


def _served_prefix(raw: Any, *, field: str) -> str:
    from urllib.parse import urlsplit

    if not isinstance(raw, str) or not raw or raw.endswith("/") or "\\" in raw:
        raise ValueError(f"{field} must be a URL prefix without a trailing slash")
    parts = urlsplit(raw)
    if parts.query or parts.fragment or parts.username or parts.password:
        raise ValueError(f"{field} must not contain credentials, a query, or a fragment")
    if parts.scheme:
        if parts.scheme not in {"http", "https"} or not parts.netloc:
            raise ValueError(f"{field} must be an HTTP(S) URL or site-relative prefix")
    elif not raw.startswith("/") or raw.startswith("//"):
        raise ValueError(f"{field} must be an HTTP(S) URL or site-relative prefix")
    safe_relative_path(parts.path.lstrip("/"), field=f"{field} path")
    return raw


def _public_projection(raw: Any) -> DocsPublicProjectionConfig:
    item = _object(raw, field="public_projection", required={"documents", "search", "media"})
    documents = _public_artifact(item["documents"], field="public_projection.documents", root=PUBLIC_DOCS_OUTPUT_ROOT)
    search = _public_artifact(item["search"], field="public_projection.search", root=PUBLIC_SEARCH_OUTPUT_ROOT)
    raw_media = item["media"]
    if not isinstance(raw_media, dict) or not raw_media or set(raw_media) - MANAGED_MEDIA_TYPES:
        raise ValueError("public_projection.media must configure supported media types")
    media = {}
    for media_type, raw_record in raw_media.items():
        field = f"public_projection.media.{media_type}"
        record = _object(raw_record, field=field, required={"location", "served_path_prefix"})
        location = _location(record["location"], field=f"{field}.location", providers={REPOSITORY_PROVIDER, R2_PROVIDER})
        if location.provider == REPOSITORY_PROVIDER and location.path != documents.location.path / "media/workspace" / media_type:
            raise ValueError(f"{field}.location must derive from the public documents destination")
        if location.provider == R2_PROVIDER and location.path.parts[-3:] != ("media", "workspace", media_type):
            raise ValueError(f"{field}.location must end with media/workspace/{media_type}")
        prefix = _served_prefix(record["served_path_prefix"], field=f"{field}.served_path_prefix")
        if not prefix.endswith(f"/media/workspace/{media_type}"):
            raise ValueError(f"{field}.served_path_prefix must end with /media/workspace/{media_type}")
        media[media_type] = DocsPublicMediaConfig(media_type, MEDIA_REFERENCE_ROOT / media_type, location, prefix)
    return DocsPublicProjectionConfig(documents, search, media)


def _media(raw: Any, *, assets: DocsAssetsConfig, stage: str, collection: str = "") -> DocsMediaConfig:
    field = f"stages.{stage}.media"
    item = _object(raw, field=field, required={"types"})
    types = _strings(item["types"], field=f"{field}.types")
    if not types or set(types) - MANAGED_MEDIA_TYPES:
        raise ValueError(f"{field}.types must configure supported media types")
    owner = Path("collections") / collection if collection else Path("workspace")
    asset_media = location_child(assets.document_media, owner)
    reference_root = MEDIA_REFERENCE_ROOT / "collections" / collection if collection else MEDIA_REFERENCE_ROOT
    served_root = assets.url(asset_media)
    managed = {
        media_type: DocsManagedMediaConfig(
            media_type, reference_root / media_type,
            assets.document_media_location(collection=collection or None, media_type=media_type),
            f"{served_root}/{media_type}",
        ) for media_type in types
    }
    return DocsMediaConfig(asset_media, assets.root, managed)


def _preview(root: ArtifactLocation) -> DocsPreviewConfig:
    return DocsPreviewConfig(DocsArtifactConfig(location_child(root, Path("documents"))),
                               DocsArtifactConfig(location_child(root, Path("search/index.json"))))


def _generated(root: ArtifactLocation) -> DocsGeneratedConfig:
    return DocsGeneratedConfig(DocsArtifactConfig(location_child(root, Path("documents"))),
                               DocsArtifactConfig(location_child(root, Path("search/index.json"))))


def _collections(raw: Any, *, repo_root: Path, workspace_root: ArtifactLocation, stage: str,
                media_settings: Any, assets: DocsAssetsConfig,
                projection: DocsPublicProjectionConfig | None) -> tuple[DocsCollectionConfig, ...]:
    if not isinstance(raw, list):
        raise ValueError(f"stages.{stage}.collections must be an array")
    result = []
    seen = set()
    for index, raw_item in enumerate(raw):
        field = f"stages.{stage}.collections[{index}]"
        item = _object(raw_item, field=field, required={"collection", "document_media", "title", "icon", "report_host_doc_id"}, optional={
            "public_title", "supports_return_import", "collection_type",
        })
        if stage == "preview":
            item = {**item, "supports_return_import": False}
        child = normalize_collection_id(item["collection"], field=f"{field}.collection")
        collection_type = item.get("collection_type", "")
        if collection_type not in {"", "book-collection", CURATED_BOOK_TYPE, "manage-only"}:
            raise ValueError(f"{field}.collection_type is unsupported: {collection_type!r}")
        if stage == "preview" and collection_type == "manage-only":
            continue
        owns_media = child in assets.document_media_collections
        if child in seen:
            raise ValueError(f"{field}.collection is duplicated: {child}")
        seen.add(child)
        if not isinstance(item["title"], str) or not isinstance(item.get("public_title", ""), str):
            raise ValueError(f"{field} titles must be strings")
        try:
            icon_asset_path(repo_root, item["icon"])
        except ValueError as error:
            raise ValueError(f"{field}.icon: {error}") from error
        source_root = location_child(workspace_root, Path(stage) / "source/collections" / child)
        generated_root = location_child(workspace_root, Path(stage) / "generated/collections" / child)
        preview_root = location_child(workspace_root, Path("preview/collections") / child)
        child_projection = None
        if projection is not None:
            public_media = {}
            for media_type, media in (projection.media.items() if owns_media else ()):
                suffix = Path("collections") / child / media_type
                public_media[media_type] = DocsPublicMediaConfig(
                    media_type, MEDIA_REFERENCE_ROOT / "collections" / child / media_type,
                    ArtifactLocation(media.location.provider, media.location.path.parent.parent / suffix),
                    media.served_path_prefix.removesuffix(f"/workspace/{media_type}") + f"/{suffix.as_posix()}",
                )
            child_projection = DocsPublicProjectionConfig(
                DocsArtifactConfig(location_child(projection.documents.location, Path(child))), None, public_media,
            )
        result.append(DocsCollectionConfig(
            collection=child, title=item["title"], icon=item["icon"], public_title=item.get("public_title", item["title"]),
            report_host_doc_id=_doc_id(item["report_host_doc_id"], field=f"{field}.report_host_doc_id"),
            supports_return_import=_boolean(item.get("supports_return_import", False), field=f"{field}.supports_return_import"),
            stage=stage,
            source=DocsSourceConfig(source_root), generated=_generated(generated_root), preview=_preview(preview_root),
            media=_media(media_settings, assets=assets, stage=stage, collection=child) if owns_media else None,
            public_projection=child_projection,
            collection_type=collection_type,
        ))
    return tuple(result)


def _assets(raw: Any, *, workspace_root: ArtifactLocation,
            document_media_collections: tuple[str, ...], media_types: tuple[str, ...], assets_base_dir: Path | None,
            work_assets_base_dir: Path | None) -> DocsAssetsConfig:
    item = _object(raw, field="assets", required={
        "roots", "document_media", "work_primary", "work_thumbnails", "work_files", "work_audio", "work_video", "served_path_prefix",
    })
    raw_roots = _object(item["roots"], field="assets.roots", required=set(STAGES))
    roots = {}
    for stage in STAGES:
        relative = safe_relative_path(raw_roots[stage], field=f"assets.roots.{stage}")
        if not relative.is_relative_to(Path(stage) / "assets"):
            raise ValueError(f"Media must stay inside {stage}/assets")
        roots[stage] = location_child(workspace_root, relative)
    work_roots = dict(roots)
    if assets_base_dir is not None:
        if not assets_base_dir.is_absolute() or ".." in assets_base_dir.parts or assets_base_dir.is_symlink() or not assets_base_dir.is_dir():
            raise ValueError("Temporary build inputs must name an existing absolute asset directory")
        roots = {stage: ArtifactLocation(EXTERNAL_LOCAL_PROVIDER, assets_base_dir) for stage in STAGES}
    paths = {
        key: safe_relative_path(item[key], field=f"assets.{key}")
        for key in ("document_media", "work_primary", "work_thumbnails", "work_files", "work_audio", "work_video")
    }
    if work_assets_base_dir is not None:
        if (not work_assets_base_dir.is_absolute() or ".." in work_assets_base_dir.parts
                or work_assets_base_dir.is_symlink() or not work_assets_base_dir.is_dir()):
            raise ValueError("Temporary Work media must name an existing absolute asset directory")
        work_roots = {stage: ArtifactLocation(EXTERNAL_LOCAL_PROVIDER, work_assets_base_dir) for stage in STAGES}
    root, work_root = roots["working"], work_roots["working"]
    if any(not path.is_relative_to(Path("works")) for key, path in paths.items() if key != "document_media"):
        raise ValueError("Work media families must stay inside works/")
    for key, path in paths.items():
        if any(path.is_relative_to(other) or other.is_relative_to(path) for other_key, other in paths.items() if key != other_key):
            raise ValueError("asset families must have distinct, non-overlapping destinations")
    prefix = _served_prefix(item["served_path_prefix"], field="assets.served_path_prefix")
    if not prefix.startswith("/"):
        raise ValueError("assets.served_path_prefix must be a local URL prefix")
    return DocsAssetsConfig(
        root=root, roots=roots, work_root=work_root, work_roots=work_roots,
        **{key: location_child(root if key == "document_media" else work_root, path) for key, path in paths.items()},
        served_path_prefix=prefix, document_media_collections=document_media_collections, media_types=media_types,
    )


def _catalogue(raw: Any, *, workspace_root: ArtifactLocation) -> DocsCatalogueConfig:
    item = _object(raw, field="catalogue", required={"working", "preview", "public_projection"})
    locations = {}
    for stage, parent in (("working", Path("working/generated")), ("preview", Path("preview"))):
        relative = safe_relative_path(item[stage], field=f"catalogue.{stage}")
        if not relative.is_relative_to(parent) or relative == parent:
            raise ValueError(f"catalogue.{stage} must be a directory within {parent}")
        if relative.relative_to(parent).parts[0] in {"documents", "collections", "search"}:
            raise ValueError(f"catalogue.{stage} must not overlap document or Search ownership")
        locations[stage] = location_child(workspace_root, relative)
    return DocsCatalogueConfig(
        **locations, public_projection=_public_artifact(
            item["public_projection"], field="catalogue.public_projection", root=Path("site/assets/data/catalogue"),
        ),
    )


def load_docs_workspace_config(repo_root: Path | None = None, *, docs_base_dir: Path | None = None,
                               assets_base_dir: Path | None = None, work_assets_base_dir: Path | None = None) -> DocsWorkspaceConfig:
    """Read checked workspace settings and resolve the existing external root.

    Stage paths are derived without creating them. Callers must check the
    selected Working or Preview artifact before reading or writing it. An explicit
    build root isolates temporary Preview source/generated inputs from live storage.
    """
    root = repo_root or default_repo_root()
    try:
        raw = json.loads((root / CONFIG_REL_PATH).read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"invalid Docs workspace JSON: {exc}") from exc
    payload = _object(raw, field="Docs workspace", required={
        "schema_version", "public_viewer_base_url", "default_doc_id", "public_projection", "search_fields", "recent_limit", "stages",
        "assets", "catalogue", "media_report_metadata", "r2_media_report", "project_notes_metadata", "broken_links_report", "links_report",
        "uncataloged_files_report", "image_catalogue_directory",
    })
    if payload["schema_version"] != SCHEMA_VERSION:
        raise ValueError(f"Docs workspace schema_version must be {SCHEMA_VERSION}")
    public_url = payload["public_viewer_base_url"]
    if not isinstance(public_url, str) or not public_url.startswith("/") or public_url.startswith("//") or not public_url.endswith("/"):
        raise ValueError("public_viewer_base_url must be a site-relative directory URL")
    if public_url != "/":
        safe_relative_path(public_url.strip("/"), field="public_viewer_base_url")
    if "?" in public_url or "#" in public_url or public_url == "/docs/":
        raise ValueError("public_viewer_base_url must name a public route without query or fragment")
    fields = _strings(payload["search_fields"], field="search_fields")
    if not fields or set(fields) - SEARCH_FIELDS:
        raise ValueError("search_fields must select supported fields")
    recent_limit = payload["recent_limit"]
    if type(recent_limit) is not int or recent_limit < 1:
        raise ValueError("recent_limit must be a positive integer")
    settings = _object(payload["stages"], field="stages", required={"working"})
    default_doc_id = _doc_id(payload["default_doc_id"], field="default_doc_id", allow_empty=True)
    workspace_root = ArtifactLocation(EXTERNAL_LOCAL_PROVIDER, resolve_external_data_root(docs_base_dir))
    media_report_path = safe_relative_path(payload["media_report_metadata"], field="media_report_metadata")
    if not media_report_path.is_relative_to(Path("working/generated/reports")) or media_report_path.name != "metadata.json":
        raise ValueError("media_report_metadata must name metadata.json within working/generated/reports")
    media_report_metadata = location_child(workspace_root, media_report_path)
    r2_media_report_path = safe_relative_path(payload["r2_media_report"], field="r2_media_report")
    if not r2_media_report_path.is_relative_to(Path("working/generated/reports")) or r2_media_report_path.name != "report.json":
        raise ValueError("r2_media_report must name report.json within working/generated/reports")
    r2_media_report = location_child(workspace_root, r2_media_report_path)
    project_notes_path = safe_relative_path(payload["project_notes_metadata"], field="project_notes_metadata")
    if not project_notes_path.is_relative_to(Path("working/generated/collections/project-notes")) or project_notes_path.name != "metadata.json":
        raise ValueError("project_notes_metadata must name metadata.json within working/generated/collections/project-notes")
    project_notes_metadata = location_child(workspace_root, project_notes_path)
    broken_links_path = safe_relative_path(payload["broken_links_report"], field="broken_links_report")
    if not broken_links_path.is_relative_to(Path("working/generated/reports")) or broken_links_path.name != "report.json":
        raise ValueError("broken_links_report must name report.json within working/generated/reports")
    broken_links_report = location_child(workspace_root, broken_links_path)
    links_report_path = safe_relative_path(payload["links_report"], field="links_report")
    if not links_report_path.is_relative_to(Path("working/generated/reports")) or links_report_path.name != "report.json":
        raise ValueError("links_report must name report.json within working/generated/reports")
    links_report = location_child(workspace_root, links_report_path)
    uncataloged_files_path = safe_relative_path(payload["uncataloged_files_report"], field="uncataloged_files_report")
    if not uncataloged_files_path.is_relative_to(Path("working/generated/reports")) or uncataloged_files_path.name != "report.json":
        raise ValueError("uncataloged_files_report must name report.json within working/generated/reports")
    uncataloged_files_report = location_child(workspace_root, uncataloged_files_path)
    preview = _preview(location_child(workspace_root, Path("preview")))
    projection = _public_projection(payload["public_projection"])
    working = _object(settings["working"], field="stages.working", required={
        "media", "collections", "allow_unresolved_parent_ids", "reports_doc_id",
    })
    if not isinstance(working["collections"], list):
        raise ValueError("stages.working.collections must be an array")
    document_media_collections = []
    for index, child in enumerate(working["collections"]):
        if not isinstance(child, dict):
            raise ValueError("stages.working.collections entries must be objects")
        collection = normalize_collection_id(child.get("collection"), field="collection")
        if _boolean(child.get("document_media"), field=f"stages.working.collections[{index}].document_media"):
            document_media_collections.append(collection)
    # CLI transport for explicitly isolated Preview builds; ordinary storage still
    # derives from the workspace. Inputs stay separate from temporary outputs.
    if assets_base_dir is None and os.environ.get("DOTLINEFORM_DOCS_BUILD_ASSETS_DIR"):
        assets_base_dir = Path(os.environ["DOTLINEFORM_DOCS_BUILD_ASSETS_DIR"])
    if work_assets_base_dir is None and os.environ.get("DOTLINEFORM_DOCS_BUILD_WORK_ASSETS_DIR"):
        work_assets_base_dir = Path(os.environ["DOTLINEFORM_DOCS_BUILD_WORK_ASSETS_DIR"])
    assets = _assets(payload["assets"], workspace_root=workspace_root,
                     document_media_collections=tuple(document_media_collections), media_types=tuple(projection.media),
                     assets_base_dir=assets_base_dir, work_assets_base_dir=work_assets_base_dir)
    catalogue_dir = safe_relative_path(payload["image_catalogue_directory"], field="image_catalogue_directory")
    if len(catalogue_dir.parts) != 1 or catalogue_dir.name.casefold() in {"workspace", "collections"}:
        raise ValueError("image_catalogue_directory must name a separate folder under Working document media")
    stages = []
    for stage in STAGES:
        field = f"stages.{stage}"
        item = working
        if stage == "preview":
            item = {**item, "allow_unresolved_parent_ids": False}
        source_root = location_child(workspace_root, Path(stage) / "source")
        generated_root = location_child(workspace_root, Path(stage) / "generated")
        stage_assets = assets.for_stage(stage)
        media = _media(item["media"], assets=stage_assets, stage=stage)
        if set(media.types) != set(projection.media):
            raise ValueError(f"{field}.media types must match the public projection")
        stage_projection = projection if stage == "preview" else None
        stages.append(DocsStageConfig(
            workspace_root=workspace_root, stage=stage, source=DocsSourceConfig(source_root),
            generated=_generated(generated_root), media=media, preview=preview, public_projection=stage_projection,
            default_doc_id=default_doc_id,
            reports_doc_id=_doc_id(working["reports_doc_id"], field="stages.working.reports_doc_id") if stage == "working" else "",
            allow_unresolved_parent_ids=_boolean(item["allow_unresolved_parent_ids"], field=f"{field}.allow_unresolved_parent_ids"),
            collections=_collections(item["collections"], repo_root=root, workspace_root=workspace_root, stage=stage,
                                   media_settings=item["media"], assets=stage_assets, projection=stage_projection), search_fields=fields,
        ))
    return DocsWorkspaceConfig(
        workspace_root, public_url, projection, preview, fields, recent_limit, tuple(stages),
        assets,
        catalogue_dir,
        _catalogue(payload["catalogue"], workspace_root=workspace_root),
        media_report_metadata,
        r2_media_report,
        project_notes_metadata,
        broken_links_report,
        links_report,
        uncataloged_files_report,
    )


def select_workspace_stage(config: DocsWorkspaceConfig, stage: str | None) -> DocsStageConfig:
    """Select Working or Preview explicitly; never default to another owner."""
    for candidate in config.stages:
        if candidate.stage == stage:
            return candidate
    raise ValueError("stage must be working or preview")


def load_docs_stage(repo_root: Path, stage: str | None) -> DocsStageConfig:
    return select_workspace_stage(load_docs_workspace_config(repo_root), stage)


def load_docs_working_config(repo_root: Path) -> DocsStageConfig:
    """Resolve the single local reader/authoring workspace at its storage owner."""
    return select_workspace_stage(load_docs_workspace_config(repo_root), "working")


def require_selected_stage(config: DocsStageConfig | DocsCollectionConfig) -> None:
    if not isinstance(config, (DocsStageConfig, DocsCollectionConfig)) or config.stage not in STAGES:
        raise ValueError("an explicit Working or Preview stage is required")


def require_document_authoring(config: DocsStageConfig | DocsCollectionConfig) -> None:
    require_selected_stage(config)
    if config.stage != "working":
        raise ValueError("document authoring is only available in Working")


def source_container_path(config: DocsStageConfig | DocsCollectionConfig) -> Path:
    require_selected_stage(config)
    return config.source.location.path


def document_source_path(config: DocsStageConfig | DocsCollectionConfig) -> Path:
    return source_container_path(config) / config.source.documents_path


def source_control_path(config: DocsStageConfig | DocsCollectionConfig, filename: str) -> Path:
    """Resolve an owned control filename at the source root without symlink traversal.

    Callers supply their fixed filename; document bodies remain in documents/.
    Temporary Preview builders use the same layout in their isolated source root.
    """
    require_selected_stage(config)
    return location_child(config.source.location, Path(filename)).path


def generated_documents_path(config: DocsStageConfig | DocsCollectionConfig) -> Path:
    require_selected_stage(config)
    return config.generated.documents.location.path


def generated_search_path(config: DocsStageConfig | DocsCollectionConfig) -> Path:
    require_selected_stage(config)
    return config.generated.search.location.path


def preview_documents_path(config: DocsWorkspaceConfig | DocsStageConfig | DocsCollectionConfig) -> Path:
    return config.preview.documents.location.path


def preview_search_path(config: DocsWorkspaceConfig | DocsStageConfig | DocsCollectionConfig) -> Path:
    return config.preview.search.location.path


def public_documents_path(config: DocsWorkspaceConfig | DocsStageConfig | DocsCollectionConfig) -> Path | None:
    return config.public_projection.documents.location.path if config.public_projection else None


def public_document_reader_paths(config: DocsWorkspaceConfig) -> dict[str, Path]:
    """Resolve public document locations at the storage owner, keyed by exact collection."""
    prepared = select_workspace_stage(config, "preview")
    owners = {"": prepared, **{child.collection: child for child in prepared.collections}}
    paths = {}
    for collection, owner in owners.items():
        path = public_documents_path(owner)
        if path is None:
            raise ValueError(f"Public document location is unavailable: {collection or 'documents'}")
        paths[collection] = path
    return paths


def public_search_path(config: DocsWorkspaceConfig | DocsStageConfig | DocsCollectionConfig) -> Path | None:
    projection = config.public_projection
    return projection.search.location.path if projection and projection.search else None


def require_document_media(config: DocsStageConfig | DocsCollectionConfig) -> DocsMediaConfig:
    """Require document-media authority at an invoked media operation's boundary."""
    if config.media is None:
        raise ValueError(f"Collection {config.collection!r} does not own document media")
    return config.media


def managed_media_config(config: DocsStageConfig | DocsCollectionConfig, media_type: str) -> DocsManagedMediaConfig:
    require_selected_stage(config)
    media = require_document_media(config)
    if media_type not in media.types:
        raise ValueError(f"unconfigured media type: {media_type}")
    return media.types[media_type]


def load_docs_media_owner(repo_root: Path, collection: str = "") -> DocsStageConfig | DocsCollectionConfig:
    config = load_docs_working_config(repo_root)
    if not collection:
        return config
    for child in config.collections:
        if child.collection == collection:
            require_document_media(child)
            return child
    raise ValueError(f"unconfigured collection: {collection}")


def public_media_bindings(config: DocsStageConfig) -> dict[str, tuple[DocsStageConfig | DocsCollectionConfig, DocsPublicMediaConfig]]:
    """Bind media to its exact ordinary/collection owner for public deployment."""
    bindings = {}
    for collection in (config, *config.media_collections):
        if collection.public_projection is not None:
            child = getattr(collection, "collection", "")
            for media_type, media in collection.public_projection.media.items():
                bindings[f"{child}/{media_type}" if child else media_type] = (collection, media)
    return bindings
