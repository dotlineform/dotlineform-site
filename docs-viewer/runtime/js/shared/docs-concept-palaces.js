// Each palace lists its King Wen numbers from left to right with the approved sRGB fills.
const darkInk = "#211d1d";
const lightInk = "#faf7f4";
const palaces = {
  Heaven: { ink: darkInk, tiles: [
    [1, "#fdfaf2"], [44, "#f6f2ea"], [33, "#efebe2"], [12, "#e8e4da"],
    [20, "#e1ddd2"], [23, "#dad5ca"], [35, "#d3cec2"], [14, "#cdc7ba"]
  ] },
  Thunder: { ink: darkInk, tiles: [
    [51, "#a5d9b8"], [16, "#9ad3b0"], [40, "#8fcda7"], [32, "#84c79f"],
    [46, "#79c196"], [48, "#6ebb8e"], [28, "#62b585"], [17, "#56af7d"]
  ] },
  Water: { ink: lightInk, tiles: [
    [29, "#1d2024"], [60, "#22262a"], [3, "#272b30"], [63, "#2c3136"],
    [49, "#31363c"], [55, "#363c42"], [36, "#3c4248"], [7, "#41484f"]
  ] },
  Mountain: { ink: darkInk, tiles: [
    [52, "#e4bc8f"], [22, "#e0b583"], [26, "#dbad77"], [41, "#d7a56a"],
    [38, "#d29d5e"], [10, "#cd9551"], [61, "#c98d42"], [53, "#c48533"]
  ] },
  Earth: { ink: darkInk, tiles: [
    [2, "#fbf0ba"], [24, "#f5e9ae"], [19, "#efe2a2"], [11, "#e8da96"],
    [34, "#e2d389"], [43, "#dccc7d"], [5, "#d6c570"], [8, "#d0be62"]
  ] },
  Wind: { ink: darkInk, tiles: [
    [57, "#b1e3ed"], [9, "#a5dde8"], [37, "#9ad7e2"], [42, "#8fd0dd"],
    [25, "#83cad8"], [21, "#77c4d2"], [27, "#6bbdcd"], [18, "#5eb7c7"]
  ] },
  Fire: { ink: lightInk, tiles: [
    [30, "#482624"], [56, "#502a28"], [50, "#592f2c"], [64, "#613330"],
    [4, "#693735"], [59, "#723c39"], [6, "#7b413e"], [13, "#834542"]
  ] },
  Lake: { ink: darkInk, tiles: [
    [58, "#d9e6f0"], [47, "#d1dfea"], [45, "#c8d8e4"], [31, "#c0d1de"],
    [39, "#b8cad7"], [15, "#b0c3d1"], [62, "#a8bccb"], [54, "#a1b6c5"]
  ] }
};

const byHexagram = new Map();
for (const { ink, tiles } of Object.values(palaces)) {
  for (const [number, fill] of tiles) {
    byHexagram.set(number, { order: byHexagram.size, fill, ink });
  }
}

export function conceptPalaceTile(number) {
  return byHexagram.get(number);
}
