"""Read the workspace's exact Working ordinary-document exclusion list."""

from pathlib import Path
import json

from docs_document_identity import is_immutable_doc_id
from docs_workspace_config import DocsStageConfig, is_manage_only, load_docs_stage, source_control_path


def publication_ignore_path(repo_root: Path, *, config: DocsStageConfig | None = None) -> Path:
    """Resolve the exact Working policy file without creating or substituting it."""
    config = load_docs_stage(repo_root, "working") if config is None else config
    if config.stage != "working":
        raise ValueError("Publication ignore policy requires Working")
    return source_control_path(config, "unpublishable.json")


def read_publication_ignore_ids(repo_root: Path, *, config: DocsStageConfig | None = None) -> frozenset[str]:
    """Read fresh exact IDs; missing, unreadable and invalid files fail visibly."""
    path = publication_ignore_path(repo_root, config=config)
    try:
        values = json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, UnicodeError) as error:
        raise ValueError("unpublishable.json must contain a JSON array of document IDs") from error
    if not isinstance(values, list) or any(
        not isinstance(value, str) or value != value.strip() or not is_immutable_doc_id(value) for value in values
    ):
        raise ValueError("unpublishable.json must contain only immutable document ID strings")
    return frozenset(values)


def working_ignored_doc_ids(repo_root: Path, config: DocsStageConfig) -> frozenset[str]:
    """Combine saved exclusions and private collection hosts for Working eligibility."""
    if config.stage != "working":
        return frozenset()
    saved = read_publication_ignore_ids(repo_root, config=config)
    return saved.union(owner.report_host_doc_id for owner in config.collections if is_manage_only(owner))
