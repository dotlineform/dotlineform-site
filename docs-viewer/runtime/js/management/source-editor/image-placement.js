export const IMAGE_PLACEMENTS = new Set(["full", "left", "right", "wrap-left", "wrap-right", "column-left", "column-right"]);

export function validImageLeftSize(leftSize, placement, fillWidth) {
  return leftSize === "" || (["left", "wrap-left", "column-left"].includes(placement)
    && (leftSize === "third" || (leftSize === "thumbnail" && !fillWidth)));
}
