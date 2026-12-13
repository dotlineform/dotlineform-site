export const IMAGE_PLACEMENTS = new Set(["full", "left", "right", "wrap-left", "wrap-right", "column-left", "column-right"]);

export function validImageSize(imageSize, placement, fillWidth) {
  return imageSize === "" || (placement !== "full"
    && (imageSize === "third" || (imageSize === "thumbnail" && !fillWidth)));
}
