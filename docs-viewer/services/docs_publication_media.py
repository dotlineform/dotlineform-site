"""Selected media identities and configured Catalogue destinations."""

from __future__ import annotations

import html
import json
import re
from pathlib import Path
from urllib.parse import unquote

from docs_artifact_locations import R2_PROVIDER, ArtifactLocation, normalize_artifact_identity
from docs_workspace_config import DocsStageConfig, DocsWorkspaceConfig, DocsPublicMediaConfig, public_media_bindings, safe_relative_path


HTML_START_TAG_PATTERN = re.compile(
    r"<(?P<body>[A-Za-z][A-Za-z0-9:-]*(?:[^>\"']|\"[^\"]*\"|'[^']*')*)>",
    re.DOTALL,
)
MEDIA_URL_ATTRIBUTE_PATTERN = re.compile(
    r"(?<![\w:-])(?:src|href)\s*=\s*"
    r"(?:(?P<quote>[\"'])(?P<quoted_value>.*?)(?P=quote)|(?P<unquoted_value>[^\s\"'=<>`]+))",
    re.IGNORECASE,
)


def _media_identity_from_url(value: str, prefix: str) -> str:
    candidate = html.unescape(str(value or "").strip())
    normalized_prefix = prefix.rstrip("/")
    if not candidate.startswith(f"{normalized_prefix}/"):
        return ""
    identity = candidate.removeprefix(f"{normalized_prefix}/")
    identity = unquote(re.split(r"[?#]", identity, maxsplit=1)[0])
    try:
        return normalize_artifact_identity(identity)
    except ValueError:
        return ""


def catalogue_public_thumbnail_location(workspace: DocsWorkspaceConfig) -> ArtifactLocation:
    destination = workspace.catalogue.public_projection.location
    return ArtifactLocation(destination.provider, destination.path / "works/thumbs")


def catalogue_r2_media_destinations(repo_root: Path) -> dict[str, DocsPublicMediaConfig]:
    """Resolve the remote Work media families without resolving local sources."""
    settings = json.loads((repo_root / "site-tools/config/site-tools.json").read_bytes())["media"]
    destinations = {}
    for family, prefix_key in (("primary", "image_works"), ("files", "files_works"), ("audio", "audio_works"), ("video", "video_works")):
        prefix = safe_relative_path(settings[prefix_key].strip("/"), field=f"media.{prefix_key}")
        if prefix.parts[0] == "archive":
            raise ValueError("Catalogue publication cannot write the archive")
        destinations[family] = DocsPublicMediaConfig(
            f"catalogue/works/{family}", prefix, ArtifactLocation(R2_PROVIDER, prefix),
            settings["base"].rstrip("/") + "/" + prefix.as_posix(),
        )
    return destinations


def publication_media_bindings(
    repo_root: Path, config: DocsStageConfig, *, workspace: DocsWorkspaceConfig,
) -> dict[str, tuple[ArtifactLocation, DocsPublicMediaConfig]]:
    """Pair each shared family with its unchanged configured public destination."""
    bindings = {
        key: (collection.media.types[public.media_type].asset_location, public)
        for key, (collection, public) in public_media_bindings(config).items()
    }
    assets = workspace.assets.for_stage("preview")
    catalogue_sources = {"primary": assets.work_primary, "files": assets.work_files, "video": assets.work_video, "audio": assets.work_audio}
    # Catalogue families must not collide with <collection>/<media_type> bindings.
    for family, public in catalogue_r2_media_destinations(repo_root).items():
        bindings[public.media_type] = (catalogue_sources[family], public)
    destination = catalogue_public_thumbnail_location(workspace)
    bindings["catalogue/works/thumbs"] = (assets.work_thumbnails, DocsPublicMediaConfig(
        "catalogue/works/thumbs", Path("works/thumbs"),
        destination,
        "/" + destination.path.relative_to("site").as_posix(),
    ))
    return bindings



