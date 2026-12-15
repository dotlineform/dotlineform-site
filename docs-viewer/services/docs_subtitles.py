"""Authored subtitle fields and the supported collection boundary."""

from collections.abc import Mapping
from typing import Any


TITLE_DIRECTIVE_COLLECTIONS = frozenset({"library", "texts", "context", "themes", "moments", "book"})
SUBTITLE_COLLECTIONS = TITLE_DIRECTIVE_COLLECTIONS | {"concepts"}
SUBTITLE_FIELDS = ("subtitle", "subtitle_list_style")


def validate_subtitle_fields(front_matter: Mapping[str, Any], collection: str, source_name: str) -> None:
    if collection not in SUBTITLE_COLLECTIONS:
        return
    if "subtitle" in front_matter:
        subtitle = front_matter["subtitle"]
        if not isinstance(subtitle, str) or not subtitle.strip() or subtitle.splitlines() != [subtitle]:
            raise ValueError(f"subtitle must be nonblank text on one line in {source_name}")
    if "subtitle_list_style" in front_matter and (
        "subtitle" not in front_matter or front_matter["subtitle_list_style"] not in ("inline-italic", "no-subtitle")
    ):
        raise ValueError(f"subtitle_list_style requires a subtitle and must be inline-italic or no-subtitle in {source_name}")


def subtitle_fields(front_matter: Mapping[str, Any], collection: str) -> dict[str, str]:
    """Project only supplied fields. Book retains wording for search terms."""
    if collection not in SUBTITLE_COLLECTIONS or "subtitle" not in front_matter:
        return {}
    keys = ("subtitle",) if collection == "book" else SUBTITLE_FIELDS
    return {key: front_matter[key] for key in keys if key in front_matter}
