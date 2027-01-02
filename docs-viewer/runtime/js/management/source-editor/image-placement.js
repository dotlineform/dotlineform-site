export const IMAGE_PLACEMENTS = new Set(["full", "left", "centre", "right", "wrap-left", "wrap-right", "column-left", "column-right"]);

export function supportsBodyLayout(side) {
  return side === "left" || side === "right";
}

export function validImageSize(imageSize, placement, fillWidth) {
  return imageSize === "" || (placement !== "full"
    && (imageSize === "third" || (imageSize === "thumbnail" && !fillWidth)));
}
