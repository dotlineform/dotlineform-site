"""Working-only image facts and deterministic public rendition identities."""

from __future__ import annotations

import json
from pathlib import Path

from docs_document_identity import is_immutable_doc_id
from docs_publication_paths import confined
from pipeline_config import load_pipeline_config
from webp_renditions import primary_candidates, primary_names


PIPELINE = load_pipeline_config(Path(__file__))
PRIMARY = PIPELINE["variants"]["primary"]
THUMB = PIPELINE["variants"]["thumb"]
ENCODING = PIPELINE["encoding"]


def record_path(owner, doc_id: str) -> Path:
    if not is_immutable_doc_id(doc_id):
        raise ValueError("Image records require a document ID")
    return confined(owner.media.asset_location.path, Path("image-records") / (doc_id + ".json"))


def read_records(owner, doc_id: str) -> dict:
    try:
        return json.loads(record_path(owner, doc_id).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}


def write_records(owner, doc_id: str, records: dict) -> None:
    from docs_source_model import write_text_atomic

    path = record_path(owner, doc_id)
    if records:
        path.parent.mkdir(parents=True, exist_ok=True)
        write_text_atomic(path, json.dumps(records, ensure_ascii=False, indent=2) + "\n")
    else:
        path.unlink(missing_ok=True)


def lookup_record(owner, identity: str, cache: dict) -> dict | None:
    doc_id, separator, filename = identity.partition("/")
    if not separator or not is_immutable_doc_id(doc_id):
        return None
    if doc_id not in cache:
        cache[doc_id] = read_records(owner, doc_id)
    return cache[doc_id].get(filename)


def rendition_names(identity: str, facts: dict) -> tuple[dict[int, str], str, str]:
    stem = str(Path(identity).with_suffix(""))
    extension = ENCODING["format"]
    primaries = primary_names(stem, PRIMARY, extension)
    thumb = f"{stem}-{THUMB['suffix']}-{THUMB['sizes'][0]}.{extension}"
    detail = f"{stem}-full.{extension}" if facts["full"] else primaries[max(primaries)]
    return primaries, thumb, detail


def rendition_files(identity: str, facts: dict) -> list[str]:
    primaries, thumb, detail = rendition_names(identity, facts)
    return list(dict.fromkeys([*primaries.values(), thumb, detail]))


def image_presentation(media_path: str, facts: dict) -> tuple[dict[int, str], str, str]:
    names, thumb, detail = rendition_names(media_path, facts)
    return primary_candidates(names, facts["width"]), thumb, detail
