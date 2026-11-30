import MarkdownIt from "../vendor/markdown-it/markdown-it.mjs";
import { openDocsViewerManagementModal } from "../docs-viewer-management-modal-shell.js";
import { renderDocumentLabel } from "../../shared/docs-viewer-render.js";
import { sourceFieldText, sourceHeaderPairs } from "./source-buffer.js";

const markdown = new MarkdownIt("commonmark").enable("table");
const titleToken = "docs_title";
const treatments = [
  { value: "em-dash", label: "Em dash" },
  { value: "inline-italic", label: "Inline italic" },
  { value: "no-subtitle", label: "No subtitle" }
];

// Match the builder's top-level block rule, including a title followed directly by prose.
markdown.block.ruler.before("paragraph", titleToken, (state, startLine, _endLine, silent) => {
  if (state.level || state.sCount[startLine] - state.blkIndent >= 4) return false;
  const start = state.bMarks[startLine] + state.tShift[startLine];
  if (state.src.slice(start, state.eMarks[startLine]).trim() !== state.env.titleMarker) return false;
  if (!silent) {
    state.push(titleToken, "", 0);
    state.line = startLine + 1;
  }
  return true;
}, { alt: ["reference", "blockquote", "list"] });

function hasTitleDirective(body, marker) {
  if (!body.includes(marker)) return false;
  const tokens = [];
  markdown.block.parse(body, markdown, { titleMarker: marker }, tokens);
  return tokens.some(token => token.type === titleToken);
}

function updatedHeader(lines, fields, { title, subtitle, style }) {
  const result = lines.slice();
  const titleField = fields.get("title");
  let newSubtitleLine;
  for (const [key, value] of [["title", title], ["subtitle", subtitle]]) {
    const field = fields.get(key);
    if (key === "subtitle" && !value) {
      if (field) result[field.index] = null;
      continue;
    }
    if (field?.text === value) continue;
    const line = `${key}: ${JSON.stringify(value)}`;
    if (field) result[field.index] = line;
    else if (key === "subtitle" && titleField) newSubtitleLine = line;
    else result.push(line);
  }
  const currentStyle = fields.get("subtitle_list_style");
  if (subtitle && style && style !== "em-dash") {
    const line = `subtitle_list_style: ${style}`;
    if (!currentStyle) result.push(line);
    else if (currentStyle.text !== style) result[currentStyle.index] = line;
  } else if (currentStyle) {
    result[currentStyle.index] = null;
  }
  if (newSubtitleLine) result.splice(titleField.index + 1, 0, newSubtitleLine);
  return result.filter(line => line !== null).join("\n");
}

/** Edit header fields and body placement together in the captured Source buffer. */
export function openTitleModal(root, adapter, selection, marker) {
  const snapshot = adapter.getBufferSnapshot();
  if (snapshot.revision !== selection.revision) throw new Error("The Source buffer changed. Choose Title again.");
  const source = snapshot.value;
  const header = /^(---[ \t]*\n)([\s\S]*?)\n(---[ \t]*)(?:\n|$)/.exec(source);
  if (!header) throw new Error("Add complete front matter before choosing Title.");
  const bodyStart = header[0].length;
  const body = source.slice(bodyStart);
  let bodyPrefix = "";
  if (!hasTitleDirective(body, marker)) {
    bodyPrefix = marker + (body.startsWith("\n") ? "\n" : "\n\n");
  }

  const lines = header[2].split("\n");
  const fields = new Map(sourceHeaderPairs(lines)
    .filter(field => ["title", "subtitle", "subtitle_list_style"].includes(field.key))
    .map(field => [field.key, { index: field.index, text: sourceFieldText(field) }]));
  const capture = { start: 0, end: source.length, text: source, revision: snapshot.revision };
  const collection = adapter.getDocumentTarget()?.collection;
  const showListSubtitle = collection !== "book";
  let titleInput, subtitleInput, styleChoice;
  adapter.setStatus("", false);
  return openDocsViewerManagementModal({
    root,
    title: "Title",
    size: "compact",
    restoreFocus: adapter,
    focusSelector: '[name="title"]',
    bodyHtml: `<label class="docsViewer__field docsViewerTitleModal__field">
      <span class="docsViewer__fieldLabel">Title</span>
      <input class="docsViewer__fieldInput" id="docsViewerTitleMain" type="text" name="title" autocomplete="off">
    </label>
    <label class="docsViewer__field docsViewerTitleModal__field">
      <span class="docsViewer__fieldLabel">Subtitle</span>
      <input class="docsViewer__fieldInput" id="docsViewerTitleSubtitle" type="text" name="subtitle" autocomplete="off">
    </label>
    <div class="docsViewer__field docsViewerTitleModal__field docsViewerTitleModal__options">
      <span id="docsViewerTitleStyleLabel" class="docsViewer__fieldLabel">List style</span>
      <fieldset class="docsViewer__fieldGroup" aria-labelledby="docsViewerTitleStyleLabel">
        ${treatments.map(({ value, label }) => `<label class="docsViewer__field docsViewer__field--checkbox">
          <input class="docsViewer__checkboxInput" type="radio" name="subtitleStyle" value="${value}">
          <span class="docsViewer__fieldLabel">${label}</span>
        </label>`).join("")}
      </fieldset>
    </div>
    <div class="docsViewer__field docsViewerTitleModal__field">
      <label class="docsViewer__fieldLabel" for="docsViewerTitleListPreview">List title</label>
      <output id="docsViewerTitleListPreview" for="docsViewerTitleMain docsViewerTitleSubtitle"></output>
    </div>`,
    actions: [{ role: "modal-primary", label: "Apply" }, { role: "modal-cancel", label: "Cancel" }],
    onOpen(api) {
      const form = api.host.querySelector("form");
      titleInput = form.elements.namedItem("title");
      subtitleInput = form.elements.namedItem("subtitle");
      styleChoice = form.elements.namedItem("subtitleStyle");
      titleInput.value = fields.get("title")?.text || "";
      subtitleInput.value = fields.get("subtitle")?.text || "";
      const style = fields.get("subtitle_list_style")?.text;
      styleChoice.value = treatments.some(treatment => treatment.value === style) ? style : "em-dash";
      const styleGroup = form.querySelector("fieldset");
      const preview = form.querySelector("#docsViewerTitleListPreview");
      function updateListTitle() {
        const subtitle = subtitleInput.value.trim();
        styleGroup.disabled = !subtitle;
        preview.innerHTML = renderDocumentLabel(titleInput.value.trim(), showListSubtitle ? subtitle : "", styleChoice.value);
      }
      titleInput.addEventListener("input", updateListTitle);
      subtitleInput.addEventListener("input", updateListTitle);
      styleGroup.addEventListener("change", updateListTitle);
      updateListTitle();
    },
    onSubmit(api) {
      const title = titleInput.value.trim();
      if (!title && collection !== "concepts") {
        api.setStatus("Enter a title.");
        titleInput.focus();
        return false;
      }
      const subtitle = subtitleInput.value.trim();
      const nextHeader = header[1] + updatedHeader(lines, fields, { title, subtitle, style: styleChoice.value }) + "\n" + header[3] + "\n";
      if (!adapter.replaceCapturedRange(capture, nextHeader + bodyPrefix + body, "end")) {
        api.setStatus("The Source buffer changed. Close this dialog and try again.");
        return false;
      }
      const point = nextHeader.length + bodyPrefix.length + Math.max(0, selection.start - bodyStart);
      adapter.selectCapturedRange({ start: point, end: point, text: "", revision: adapter.getBufferSnapshot().revision });
    }
  });
}
