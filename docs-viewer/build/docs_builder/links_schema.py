"""Private Working Links. Only document edges are projected to the Links report."""

from collections.abc import Mapping
from dataclasses import asdict
from typing import Any

from .links_model import Assignment, Contributions, DocumentLinks, DocumentSummary, DocumentTarget


def relationship_payload(record: DocumentLinks) -> dict[str, Any]:
    def summary(document: DocumentSummary) -> dict[str, Any]:
        row = {**asdict(document.target), "title": document.title}
        if document.concept_symbol is not None:
            row["concept_symbol"] = document.concept_symbol
        return row

    def entries(direction: Mapping[DocumentTarget, DocumentSummary]) -> list[dict[str, Any]]:
        return [summary(document) for document in sorted(
            direction.values(), key=lambda item: (item.title.casefold(), item.target),
        )]

    return {
        "schema_version": 6,
        "self": summary(record.document),
        # Dependent renders must retain the Theme author's sequence.
        "outgoing": ([summary(document) for document in record.outgoing.values()]
                     if record.document.target.collection == "themes" else entries(record.outgoing)),
        "incoming": entries(record.incoming),
        "galleries": sorted(record.galleries),
        "displays": entries(record.displays),
        "readers": [asdict(key) for key in sorted(record.readers)],
        "assignments": [asdict(pair) for pair in sorted(record.assignments)],
        "contributions": [
            {"origin": asdict(key), "shared": group.shared, "peers": entries(group.peers)}
            for key, group in sorted(record.contributions.items())
        ],
    }


def read_relationship_payload(payload: Any) -> DocumentLinks:
    def summary(value: Any) -> DocumentSummary:
        key = DocumentTarget(value["collection"], value["doc_id"])
        return DocumentSummary(key, value["title"], concept_symbol=value.get("concept_symbol"))

    def entries(rows: list) -> dict[DocumentTarget, DocumentSummary]:
        return {item.target: item for item in map(summary, rows)}

    return DocumentLinks(
        document=summary(payload["self"]), outgoing=entries(payload["outgoing"]), incoming=entries(payload["incoming"]),
        galleries=set(payload["galleries"]), displays=entries(payload["displays"]),
        readers={DocumentTarget(**key) for key in payload["readers"]},
        assignments={Assignment(**pair) for pair in payload["assignments"]},
        contributions={
            DocumentTarget(**row["origin"]): Contributions(row["shared"], entries(row["peers"]))
            for row in payload["contributions"]
        },
    )
