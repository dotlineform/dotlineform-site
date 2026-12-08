const titleOrder = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** Compare direct members using their positions in the Gallery being browsed. */
export function compareGalleryMembers(left, right, leftTrackId, rightTrackId) {
  if (leftTrackId !== rightTrackId) return (leftTrackId ?? Infinity) - (rightTrackId ?? Infinity);
  return titleOrder.compare(left.title, right.title) || titleOrder.compare(left.work_id, right.work_id);
}
