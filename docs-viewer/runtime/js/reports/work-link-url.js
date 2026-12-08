/** Check navigation targets at the point a private report turns a saved Work link into a hyperlink. */
export function workLinkHref(value) {
  if (typeof value !== "string" || !value || value !== value.trim()
    || Array.from(value).some(character => character === "\\"
      || character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) {
    throw new Error("Work link URL is unsafe.");
  }
  try {
    const target = new URL(value, "https://docs.invalid/");
    if (["http:", "https:", "mailto:", "tel:"].includes(target.protocol) && !target.username && !target.password) {
      return value;
    }
  } catch (error) {
    throw new Error("Work link URL is unsafe.", { cause: error });
  }
  throw new Error("Work link URL is unsafe.");
}
