"""Source format and reader metadata for authored Concept symbols."""

from collections.abc import Mapping
import json
from pathlib import Path
from typing import Any


CONCEPT_SYMBOL_FIELDS = ("concept_symbol", "hexagram_number")


def read_hexagrams(repo_root: Path) -> dict[str, dict[str, str]]:
    return json.loads((repo_root / "docs-viewer/config/hexagrams.json").read_text(encoding="utf-8"))


def validate_concept_symbols(front_matter: Mapping[str, Any], collection: str, source_name: str) -> None:
    if collection != "concepts":
        return
    if "concept_symbol" in front_matter and not isinstance(front_matter["concept_symbol"], str):
        raise ValueError(f"concept_symbol must be a string in {source_name}")
    if "hexagram_number" in front_matter:
        number = front_matter["hexagram_number"]
        if type(number) is not int or not 1 <= number <= 64:
            raise ValueError(f"hexagram_number must be an integer from 1 to 64 in {source_name}")


def concept_symbol_fields(front_matter: Mapping[str, Any], collection: str) -> dict[str, str | int]:
    """Carry the optional authored symbols into the grid row."""
    if collection != "concepts":
        return {}
    return {key: front_matter[key] for key in CONCEPT_SYMBOL_FIELDS if key in front_matter}
