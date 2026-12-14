const openingLine = /^:::panel(?: width=(half|third)(?: position=(left|right))?)?(?: title=("(?:[^"\\]|\\.)*"))?$/;

function readOpening(line) {
  const match = openingLine.exec(line);
  if (!match) return null;
  try {
    return { width: match[1] || "full", position: match[2] || "right", title: match[3] ? JSON.parse(match[3]) : "" };
  } catch {
    return null;
  }
}

export function panelOpening({ width, position, title }) {
  const placement = width === "full" ? "" : " width=" + width + " position=" + position;
  const label = title ? " title=" + JSON.stringify(title) : "";
  return ":::panel" + placement + label;
}

export function panelRanges(markers, offset, sourceLength) {
  const panels = [];
  let pending;
  let depth = 0;
  for (const { start: from, end: to, line } of markers) {
    const start = offset + from;
    const end = offset + to;
    if (line !== ":::") {
      if (!depth) {
        pending = { start, openEnd: end, opening: readOpening(line) };
      } else {
        pending.opening = null;
      }
      depth++;
    } else if (depth) {
      depth--;
      if (!depth) panels.push({ ...pending, closeStart: start, end });
    }
  }
  if (depth) panels.push({ start: pending.start, end: sourceLength });
  return panels;
}

/** Resolve panels separately from inline tokens so both remain editable at the same caret. */
export function panelAtSelection(panels, { start, end }) {
  for (const panel of panels) {
    if (start >= panel.start && end <= panel.end) return panel;
    if (start < panel.end && end > panel.start) return { overlap: true };
  }
  return null;
}
