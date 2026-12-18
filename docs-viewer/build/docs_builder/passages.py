"""Resolve active occurrences against Markdown boundaries before combining targets."""

from collections import defaultdict
from collections.abc import Callable
from dataclasses import dataclass, field
from uuid import uuid4

from .links_model import Assignment, DocumentTarget
from .related_links_directive import render_for_link_collection
from .source_tokens import SourceTokenOccurrence, replace_source_tokens
from docs_rendered_links import AnchorCollector
from docs_subtitles import TITLE_DIRECTIVE_COLLECTIONS


@dataclass
class References:
    documents: dict[DocumentTarget, str] = field(default_factory=dict)
    displays: set[DocumentTarget] = field(default_factory=set)
    galleries: set[str] = field(default_factory=set)
    assignments: set[Assignment] = field(default_factory=set)


class _Locations(AnchorCollector):
    """Locate token slots and ordinary anchors in the same rendered Markdown pass."""

    def __init__(self, slots: dict[str, SourceTokenOccurrence]):
        super().__init__()
        self.slots = slots
        self.passage = 0
        self.occurrences: list[tuple[int, SourceTokenOccurrence | dict[str, str]]] = []

    def handle_starttag(self, tag, attrs):
        if not self._code_depth:
            if tag in ("h1", "h2", "hr"):
                self.passage += 1
            elif tag == "span" and (token := self.slots.get(dict(attrs).get("data-occurrence"))):
                if token.image and token.image.title:
                    self.passage += 1
                self.occurrences.append((self.passage, token))
        super().handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        before = len(self.anchors)
        super().handle_endtag(tag)
        if len(self.anchors) != before:
            self.occurrences.append((self.passage, self.anchors[-1]))


def references_in(
    source: DocumentTarget, body: str, resolve: Callable[[str], DocumentTarget | None],
) -> References:
    refs = References()
    slots = {}
    targets: dict[int, dict[DocumentTarget, str]] = defaultdict(dict)
    automatic = []

    def slot(token: SourceTokenOccurrence) -> str:
        key = uuid4().hex
        slots[key] = token
        return f'<span data-occurrence="{key}"></span>'

    markdown = replace_source_tokens(body, replacer=slot)
    locations = _Locations(slots)
    locations.feed(render_for_link_collection(markdown, title_heading=source.collection in TITLE_DIRECTIVE_COLLECTIONS))
    locations.close()

    def document(key: DocumentTarget, label: str, passage: int, visible: bool):
        if key.collection == "catalogue":
            if key == source:
                return
            if visible:
                targets[passage].setdefault(key, label)
        refs.documents.setdefault(key, label)

    # Keep ordinary Markdown links interleaved with authored tokens. A pictured
    # Work comes before an independent destination on the same image.
    for passage, token in locations.occurrences:
        if isinstance(token, dict):
            href = token["href"]
            if href and not href.startswith("#") and (key := resolve(href)):
                document(key, token["text"], passage, True)
            continue
        for kind, identity, label in token.catalogue_targets():
            if kind == "work":
                document(DocumentTarget("catalogue", identity), label, passage, token.visible)
            else:
                refs.galleries.add(identity)
                if token.visible:
                    targets[passage].setdefault(DocumentTarget("gallery", identity), label)
        key = token.document_target
        if key and key.collection == "concepts" and token.family == "doc" and token.visible:
            if token.presentation != "inline":
                refs.displays.add(key)
            if token.association == "automatic":
                automatic.append((passage, key, token.title))
            elif token.association == "document":
                document(key, token.title, passage, True)
        elif key:
            document(key, token.title, passage, token.visible)
    for passage, concept, label in automatic:
        if not targets[passage]:
            refs.documents.setdefault(concept, label)
        for peer, title in targets[passage].items():
            refs.assignments.add(Assignment(passage, concept.doc_id, peer.collection, peer.doc_id,
                                            title if peer.collection == "gallery" else ""))
    return refs
