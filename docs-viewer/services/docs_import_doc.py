"""Browser-native single-document upload and its ordinary import handoff."""

from pathlib import Path
import tempfile
from typing import Any

from docs_import_common import DOCUMENT_STAGED_SUFFIXES, is_interactive_html_import_asset
from docs_import_review_source_folder import is_review_source_markdown
from docs_import_source_service import import_ordinary_source
from docs_management_import_service import import_source_dependencies, resolve_import_collection
from docs_source_media_upload import SourceMediaUpload, parse_native_file


def parse_import_doc(content_type: str, raw: bytes) -> tuple[dict[str, Any], SourceMediaUpload]:
    body, upload = parse_native_file(content_type, raw, field="document", action="Import doc")
    if set(body) - {"include_prompt_meta"} != {"collection"}:
        raise ValueError("Import doc requires filename and collection, with optional include_prompt_meta")
    if Path(upload.filename).suffix.lower() not in DOCUMENT_STAGED_SUFFIXES:
        raise ValueError("Import doc accepts Word, HTML, Markdown or text files")
    if "include_prompt_meta" in body and type(body["include_prompt_meta"]) is not bool:
        raise ValueError("include_prompt_meta must be a boolean")
    return body, upload


def import_doc(repo_root: Path, body: dict[str, Any], upload: SourceMediaUpload) -> dict[str, Any]:
    """Import one upload through the existing converters, media and write owners.

    The temporary file is request-local converter input and is removed after
    awaited document/media generation. No persistent staging, directory inventory
    or package/companion discovery participates in native document intake.
    """
    destination = resolve_import_collection(repo_root, body)
    if destination.collection == "catalogue":
        raise ValueError("Catalogue documents are owned by Work Regenerate")
    with tempfile.TemporaryDirectory(prefix="docs-import-doc-") as directory:
        root = Path(directory).resolve()
        source_path = root / upload.filename
        source_path.write_bytes(upload.data)
        if is_review_source_markdown(source_path):
            raise ValueError("Use Import with the complete edited Docs Review source folder")
        if is_interactive_html_import_asset(source_path):
            raise ValueError("Use Import for interactive HTML companion assets")
        result = import_ordinary_source(
            repo_root, body, False, import_source_dependencies(), destination=destination,
            staging_root=root, source_root=root, source_path=source_path,
            source_directory="", include_companion_assets=False,
        )
        response = {
            "ok": result["ok"], "target": result["target"], "record": result["record"],
            "warnings": result["import_preview"].get("warnings", []),
            **{key: result[key] for key in ("image_use_changes", "image_additions") if key in result},
        }
        if not response["ok"]:
            response.update(source_saved=result["source_saved"], phase=result["phase"], error=result["error"])
        return response
