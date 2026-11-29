"""Source format and reader metadata for authored Concept symbols."""

import re
from collections.abc import Mapping
from typing import Any


CONCEPT_SYMBOL_FIELD = "concept_symbol"


def validate_concept_symbol(front_matter: Mapping[str, Any], collection: str, source_name: str) -> None:
    if collection != "concepts" or CONCEPT_SYMBOL_FIELD not in front_matter:
        return
    symbol = front_matter[CONCEPT_SYMBOL_FIELD]
    if not isinstance(symbol, str) or re.fullmatch(r"[A-Z][a-z]", symbol) is None:
        raise ValueError(f"{CONCEPT_SYMBOL_FIELD} must be an uppercase letter followed by a lowercase letter in {source_name}")


def concept_symbol_fields(front_matter: Mapping[str, Any], collection: str) -> dict[str, str]:
    """Project the saved optional symbol for the Concepts collection."""
    if collection == "concepts" and CONCEPT_SYMBOL_FIELD in front_matter:
        return {CONCEPT_SYMBOL_FIELD: front_matter[CONCEPT_SYMBOL_FIELD]}
    return {}
