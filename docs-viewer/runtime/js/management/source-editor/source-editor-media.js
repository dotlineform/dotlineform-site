import {
  escapeHtml,
  openDocsViewerManagementModal
} from "../docs-viewer-management-modal-shell.js";
import { parseSourceTokens, sourceTokenAtSelection } from "./source-token-parser.js";
import { sourceBodyStart } from "./source-buffer.js";

function chooseSourceFile(root, mediaOptions, token) {
  let file;
  return openDocsViewerManagementModal({
    root, title: token ? "Edit file" : "Add file", size: "compact",
    focusSelector: token ? '[data-role="media-label"]' : '[data-role="choose-media-file"]',
    bodyHtml: `
      <div class="docsViewer__field">
        <label class="docsViewer__fieldLabel" for="docsViewerMediaFilename">File name</label>
        <div class="docsViewerSourceEditorMedia__file">
          <input class="docsViewer__fieldInput" id="docsViewerMediaFilename" data-role="media-filename" type="text" readonly>
          <button class="docsViewer__toolbarIconButton" data-role="choose-media-file" type="button" aria-label="Choose file" title="Choose file">
            <span class="docsViewer__toolbarIcon docsViewer__icon--folder-open" aria-hidden="true"></span>
          </button>
        </div>
        <input data-role="media-file" type="file" accept="${escapeHtml(mediaOptions.accept)}" hidden>
      </div>
      <label class="docsViewer__field">
        <span class="docsViewer__fieldLabel">Link label</span>
        <input class="docsViewer__fieldInput" data-role="media-label" type="text" required>
      </label>`,
    actions: [{ role: "modal-primary", label: token ? "Apply" : "Add file" }, { role: "modal-cancel", label: "Cancel" }],
    onOpen(api) {
      const input = api.host.querySelector('[data-role="media-file"]');
      const filename = api.host.querySelector('[data-role="media-filename"]');
      const label = api.host.querySelector('[data-role="media-label"]');
      let labelEdited = Boolean(token);
      filename.value = token ? token.mediaPath.split("/").pop() : "";
      label.value = token?.label || "";
      label.addEventListener("input", () => { labelEdited = true; });
      api.host.querySelector('[data-role="choose-media-file"]').addEventListener("click", () => {
        input.value = "";
        input.click();
      });
      input.addEventListener("change", () => {
        const chosen = input.files[0];
        if (!chosen) return;
        if (!mediaOptions.accept.split(",").includes("." + chosen.name.split(".").pop().toLowerCase())) {
          api.setStatus("Select a supported file.");
          return;
        }
        if (!chosen.size || chosen.size > mediaOptions.max_file_bytes) {
          api.setStatus(chosen.size ? "Selected media exceeds the 64 MiB file limit." : "Selected media file is empty.");
          return;
        }
        file = chosen;
        filename.value = file.name;
        if (!labelEdited) label.value = file.name.replace(/\.[^.]+$/, "").trim().split(/[_\-\s]+/).map(part =>
          part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join(" ");
        api.setStatus("");
      });
    },
    onSubmit(api) {
      const label = api.host.querySelector('[data-role="media-label"]').value.trim();
      if ((!token && !file) || !label) {
        api.setStatus("Choose a file and enter a link label.");
        return false;
      }
      return { confirmed: true, file, label };
    }
  });
}

function sourceFileTokens(body) {
  var links = new Map();
  var pattern = /\[((?:\\.|[^\]\\])*)\]\(\[\[media:[^\]\r\n]+\]\]\)/g;
  for (var link of body.matchAll(pattern)) {
    links.set(link.index + link[0].indexOf("[[media:"), link);
  }
  return parseSourceTokens(body, function (raw, location) {
    var match = /^\[\[media:(docs\/(?:collections\/[a-z0-9-]+\/)?files\/[^\]\s]+)\]\]$/.exec(raw);
    if (!match) return null;
    var token = { raw: raw, mediaPath: match[1], label: "", start: location.start, end: location.start + raw.length,
      tokenStart: location.start, tokenEnd: location.start + raw.length };
    var link = links.get(location.start);
    if (link) {
      token.raw = link[0];
      token.start = link.index;
      token.end = link.index + link[0].length;
      token.label = link[1].replace(/\\(.)/g, "$1");
    }
    return token;
  });
}

function captureSourceFileEdit(source, selection) {
  var bodyStart = sourceBodyStart(source);
  var occurrences = sourceFileTokens(source.slice(bodyStart));
  var start = selection.start - bodyStart;
  var end = selection.end - bodyStart;
  var token = sourceTokenAtSelection(occurrences, { start: start, end: end }) || occurrences.find(function (occurrence) {
    return occurrence.tokenStart === start && occurrence.tokenEnd === end;
  });
  return token && {
    token: token,
    capture: {
      start: token.start + bodyStart,
      end: token.end + bodyStart,
      text: token.raw,
      revision: selection.revision
    }
  };
}

/** Downloads alone carry pending bytes to Source Save. */
export async function prepareAndInsertSourceFile(options) {
  const { provider, adapter, mediaOptions, root } = options;
  if (!mediaOptions) throw new Error("File intake is unavailable on this route.");
  const { capture, token } = captureSourceFileEdit(options.source, options.capture) || options;
  const choice = await chooseSourceFile(root, mediaOptions, token);
  if (!choice.confirmed) return null;
  let mediaPath = token?.mediaPath;
  let pending;
  if (choice.file) {
    const prepared = await provider.prepareSourceMedia({ ...options.target, media_kind: "file", filename: choice.file.name });
    mediaPath = prepared.media_identity;
    pending = {
      file: choice.file, mediaPath, replace: Boolean(token), editedPath: token?.mediaPath
    };
  }
  const payload = {
    markdown: fileLink(choice.label, mediaPath),
    summary_text: pending ? "Media reference inserted. Save to store the selected file." : "Media reference updated."
  };
  if (!adapter.insertSourceMedia(capture, payload, pending)) throw new Error("The Source occurrence changed.");
  return payload;
}

function fileLink(label, mediaPath) {
  return "[" + label.replace(/\\/g, "\\\\").replace(/\[/g, "\\[").replace(/\]/g, "\\]")
    + "]([[media:" + mediaPath + "]])";
}
