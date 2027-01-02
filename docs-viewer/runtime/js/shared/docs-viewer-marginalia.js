/** A long note may displace another note, but never the prose beside it. */
function alignNotes(body, notes) {
  if (!notes[0].note.getClientRects().length) return;
  const top = body.getBoundingClientRect().top;
  let bottom = 0;
  for (const entry of notes) {
    const height = entry.note.getBoundingClientRect().height;
    entry.space = Math.max(0, entry.paragraph.getBoundingClientRect().top - top - bottom);
    bottom += entry.space + height;
  }
  for (const { note, space } of notes) note.style.marginBlockStart = space + "px";
}

/** Split before image grouping so a note never interrupts a run of image-led paragraphs. */
export function mountMarginalia(root) {
  if (!root.querySelector("aside.docsViewer__marginNote")) return;
  const document = root.ownerDocument;
  const observers = [];
  const pages = root.querySelectorAll(":scope > .docsViewer__readingPage");
  for (const page of pages.length ? pages : [root]) {
    let body;
    for (const node of [...page.childNodes]) {
      if (node.nodeType === Node.ELEMENT_NODE && node.hasAttribute("data-docs-related-links")) {
        body = null;
        continue;
      }
      if (!body) {
        if (node.nodeType === Node.TEXT_NODE && !node.data.trim()) continue;
        const layout = document.createElement("div");
        layout.className = "docsViewer__marginLayout";
        body = document.createElement("div");
        body.className = "docsViewer__marginBody";
        const margin = document.createElement("div");
        margin.className = "docsViewer__marginNotes";
        node.before(layout);
        layout.append(body, margin);
      }
      body.append(node);
    }
  }
  for (const body of root.querySelectorAll(".docsViewer__marginBody")) {
    const margin = body.nextElementSibling;
    const notes = [];
    for (const note of body.querySelectorAll(":scope > aside.docsViewer__marginNote")) {
      if (note.nextElementSibling?.tagName !== "P") continue;
      notes.push({ note, paragraph: note.nextElementSibling });
      margin.append(note);
    }
    if (!notes.length) continue;
    const observer = new ResizeObserver(() => alignNotes(body, notes));
    observer.observe(body);
    for (const { note, paragraph } of notes) {
      observer.observe(note);
      observer.observe(paragraph);
    }
    observers.push(observer);
  }
  return () => observers.forEach(observer => observer.disconnect());
}
