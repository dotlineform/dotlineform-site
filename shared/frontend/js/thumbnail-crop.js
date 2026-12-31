/**
 * @typedef {{x: number, y: number, side: number}} ThumbnailCrop
 * x and y are fractions of the available pan on each axis. The square side
 * is relative to the shorter dimension of the upright image. Null means automatic.
 */

/** Project the crop onto a square image without creating another rendition. */
export function showThumbnailCrop(image, crop) {
  const position = crop ? (100 * crop.x) + "% " + (100 * crop.y) + "%" : "50% 50%";
  image.style.objectPosition = position;
  image.style.transformOrigin = position;
  image.style.transform = crop ? "scale(" + (1 / crop.side) + ")" : "";
}

/**
 * Edit a local draft. The caller owns the image URL and any persistence.
 * @param {{src: string, crop?: ThumbnailCrop|null, circle?: boolean}} options
 * @returns {Promise<{crop: ThumbnailCrop|null}|null>} Null on Cancel or Escape.
 */
export function editThumbnail({ src, crop, circle = false }) {
  const dialog = document.createElement("dialog");
  dialog.className = "thumbnailCrop";
  dialog.setAttribute("aria-label", "Edit thumbnail");
  dialog.innerHTML = `
    <h2>Edit thumbnail</h2>
    <div class="thumbnailCrop__layout">
      <div class="thumbnailCrop__frame" tabindex="0" role="group" aria-label="Pan image with the arrow keys" autofocus>
        <img alt="" draggable="false">
      </div>
      <div class="thumbnailCrop__previews">
        <div class="thumbnailCrop__square"><img alt="Square preview"></div>
        ${circle ? '<div class="thumbnailCrop__circle"><img alt="Circular preview"></div>' : ""}
      </div>
    </div>
    <p role="status">Loading image…</p>
    <label>Zoom <input type="range" min="1" max="8" step="0.01" value="1" disabled><output></output></label>
    <div class="thumbnailCrop__actions">
      <button type="button" data-reset disabled>Reset</button>
      <button type="button" data-cancel>Cancel</button>
      <button type="button" data-apply disabled>Apply</button>
    </div>`;
  const frame = dialog.querySelector(".thumbnailCrop__frame");
  const images = [...dialog.querySelectorAll("img")];
  const source = images[0];
  const reset = dialog.querySelector("[data-reset]");
  const apply = dialog.querySelector("[data-apply]");
  const zoom = dialog.querySelector("input");
  const output = dialog.querySelector("output");
  const status = dialog.querySelector("p");
  let draft = crop ?? null;
  let result = null;
  let drag;

  function render() {
    for (const image of images) showThumbnailCrop(image, draft);
    const scale = 1 / (draft?.side ?? 1);
    zoom.value = String(scale);
    output.value = Math.round(scale * 100) + "%";
    zoom.setAttribute("aria-valuetext", output.value);
    reset.disabled = !draft;
    apply.disabled = JSON.stringify(draft) === JSON.stringify(crop ?? null);
  }

  function move(dx, dy, side) {
    const limit = Math.min(source.naturalWidth, source.naturalHeight);
    const previousSide = draft?.side ?? 1;
    function offset(dimension, previous, delta) {
      const span = dimension / limit;
      if (span === side) return 0.5;
      // Keep the same centre on zoom. Dragging the image moves the crop in reverse.
      const origin = (span - previousSide) * (previous ?? 0.5) + (previousSide - side) / 2;
      return Math.max(0, Math.min(1, (origin - delta * side / frame.clientWidth) / (span - side)));
    }
    const x = offset(source.naturalWidth, draft?.x, dx);
    const y = offset(source.naturalHeight, draft?.y, dy);
    draft = side === 1 && x === 0.5 && y === 0.5 ? null : { x, y, side };
    render();
  }

  frame.addEventListener("pointerdown", event => {
    if (zoom.disabled || event.button !== 0 || !event.isPrimary) return;
    frame.setPointerCapture(event.pointerId);
    drag = event;
  });
  frame.addEventListener("pointermove", event => {
    if (drag?.pointerId !== event.pointerId) return;
    move(event.clientX - drag.clientX, event.clientY - drag.clientY, draft?.side ?? 1);
    drag = event;
  });
  frame.addEventListener("lostpointercapture", () => { drag = null; });
  dialog.addEventListener("keydown", event => {
    event.stopPropagation();
    if (event.target !== frame || zoom.disabled) return;
    const vector = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!vector) return;
    event.preventDefault();
    const distance = event.shiftKey ? 10 : 1;
    move(vector[0] * distance, vector[1] * distance, draft?.side ?? 1);
  });
  zoom.addEventListener("input", () => move(0, 0, 1 / zoom.valueAsNumber));
  reset.addEventListener("click", () => { draft = null; render(); });
  dialog.querySelector("[data-cancel]").addEventListener("click", () => dialog.close());
  apply.addEventListener("click", () => {
    result = { crop: draft };
    dialog.close();
  });
  source.onload = () => {
    zoom.disabled = false;
    status.textContent = "Drag the image or use the arrow keys to position it.";
    render();
  };
  source.onerror = () => { status.textContent = "The image could not be loaded."; };
  for (const image of images) image.src = src;
  document.body.append(dialog);
  dialog.showModal();
  return new Promise(resolve => {
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(result);
    }, { once: true });
  });
}
