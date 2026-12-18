"""One document's unique directed relationships and endpoint summaries."""

from dataclasses import dataclass, field


@dataclass(frozen=True, order=True)
class DocumentTarget:
    collection: str
    doc_id: str


@dataclass(frozen=True)
class DocumentSummary:
    target: DocumentTarget
    title: str
    concept_symbol: str | None = field(default=None, kw_only=True)


@dataclass(frozen=True, order=True)
class Assignment:
    """One source passage contributes one Concept to one exact Catalogue target."""

    passage: int
    concept_id: str
    collection: str
    doc_id: str
    label: str

    def endpoints(self) -> tuple[DocumentTarget, DocumentTarget]:
        return DocumentTarget("concepts", self.concept_id), DocumentTarget(self.collection, self.doc_id)


@dataclass
class Contributions:
    shared: bool
    peers: dict[DocumentTarget, DocumentSummary] = field(default_factory=dict)


@dataclass
class DocumentLinks:
    document: DocumentSummary
    outgoing: dict[DocumentTarget, DocumentSummary] = field(default_factory=dict)
    incoming: dict[DocumentTarget, DocumentSummary] = field(default_factory=dict)
    galleries: set[str] = field(default_factory=set)
    displays: dict[DocumentTarget, DocumentSummary] = field(default_factory=dict)
    readers: set[DocumentTarget] = field(default_factory=set)
    assignments: set[Assignment] = field(default_factory=set)
    contributions: dict[DocumentTarget, Contributions] = field(default_factory=dict)

    def passage_peers(self, *, shared: bool) -> dict[DocumentTarget, DocumentSummary]:
        peers = {}
        for origin in sorted(self.contributions):
            group = self.contributions[origin]
            if not shared or group.shared:
                for key, peer in group.peers.items():
                    peers.setdefault(key, peer)
        return peers

    def catalogue_targets(self, *, shared: bool) -> tuple[set[str], set[str]]:
        targets = self.outgoing.keys() | self.passage_peers(shared=shared).keys()
        return ({key.doc_id for key in targets if key.collection == "catalogue"},
                self.galleries | {key.doc_id for key in targets if key.collection == "gallery"})

    def render_inputs(self) -> tuple:
        """Inverse display readers and passage positions alone never change a page."""
        return (self.incoming.copy(), self.outgoing.copy(), self.displays.copy(),
                self.passage_peers(shared=True), self.catalogue_targets(shared=False))
