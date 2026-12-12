import { pickCatalogueImages } from "../docs-viewer-image-picker.js";
import {
  escapeHtml,
  openDocsViewerManagementModal
} from "../docs-viewer-management-modal-shell.js";
import {
  imagePresentationHtml,
  mountImagePresentation,
  readImagePresentation
} from "./source-editor-image-presentation.js";
import { serializeImageToken } from "./image-token-parser.js";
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

function occurrenceFields(host) {
  return {
    ...readImagePresentation(host),
    alt: host.querySelector('[data-role="media-label"]')?.value.trim(),
    detail: host.querySelector('[data-role="image-detail"]').checked
  };
}

function imageIdentityHtml(drafts) {
  const draft = drafts[0];
  if (drafts.length > 1) {
    return `<div class="docsViewer__fieldGroup">
        <strong>${escapeHtml(draft.alt)} … ${escapeHtml(drafts.at(-1).alt)}</strong>
        <span>Each image uses its own display name as alt text.</span>
      </div>`;
  }
  return `
      ${draft.warnings?.length ? `<p class="docsViewer__modalNote" data-state="warn">${escapeHtml(draft.warnings.join(" "))}</p>` : ""}
      <div class="docsViewer__field">
        <span class="docsViewer__fieldLabel">Image file name</span>
        <div class="docsViewerSourceEditorMedia__file">
          <input class="docsViewer__fieldInput" aria-label="Image file name" type="text" readonly
            value="${escapeHtml(draft.mediaPath.split("/").pop())}">
          <button class="docsViewer__actionButton docsViewer__actionButton--defaultWidth" type="button" data-role="change-image">Choose image</button>
        </div>
      </div>
      <label class="docsViewer__field">
        <span class="docsViewer__fieldLabel">Alt text</span>
        <input class="docsViewer__fieldInput" data-role="media-label" type="text" required value="${escapeHtml(draft.alt)}">
      </label>`;
}

function editImageOccurrences(root, drafts, editing) {
  const draft = drafts[0];
  const multiple = drafts.length > 1;
  const addLabel = multiple ? `Add ${drafts.length} images` : "Add image";
  return openDocsViewerManagementModal({
    root, title: editing ? "Edit image" : addLabel, size: "standard",
    focusSelector: multiple ? '[data-role="media-caption"]' : '[data-role="media-label"]',
    bodyHtml: `
      ${imageIdentityHtml(drafts)}
      ${imagePresentationHtml({ multiple })}
      <label class="docsViewer__field docsViewer__field--checkbox">
        <input class="docsViewer__checkboxInput" data-role="image-detail" type="checkbox"${draft.detail ? " checked" : ""}>
        <span class="docsViewer__fieldLabel">Image detail</span>
      </label>`,
    actions: [{ role: "modal-primary", label: editing ? "Apply" : addLabel }, { role: "modal-cancel", label: "Cancel" }],
    onOpen(api) {
      mountImagePresentation(api.host, draft);
      if (multiple) return;
      const alt = api.host.querySelector('[data-role="media-label"]');
      const caption = api.host.querySelector('[data-role="media-caption-text"]');
      let linked = !editing && caption.value === alt.value;
      caption.addEventListener("input", () => { linked = false; });
      alt.addEventListener("input", () => { if (linked) caption.value = alt.value; });
      api.host.querySelector('[data-role="media-caption"]').addEventListener("change", () => {
        if (!caption.disabled && !caption.value.trim()) caption.value = alt.value;
      });
      api.host.querySelector('[data-role="change-image"]').addEventListener("click", () => {
        api.close({ change: true, ...occurrenceFields(api.host) });
      });
    },
    onSubmit(api) {
      const fields = occurrenceFields(api.host);
      if (!multiple && (!fields.alt || (fields.addCaption && !fields.caption))) {
        api.setStatus(!fields.alt ? "Enter alt text." : "Enter caption text or turn off Add caption.");
        return false;
      }
      return { confirmed: true, ...fields };
    }
  });
}

async function chooseSourceImages({ root, mediaOptions, docsBasePath, target, action }) {
  let drafts = action.token ? [{ ...action.token, addCaption: Boolean(action.token.caption) }] : [];
  async function choose() {
    const current = drafts[0];
    const images = await pickCatalogueImages({
      root, docsBasePath, client: { baseUrl: mediaOptions.catalogueBaseUrl }, multiple: !current
    });
    if (!images) return;
    drafts = images.map(image => {
      const prefix = mediaOptions.prefixes[image.filename.endsWith(".svg") ? "svg" : "img"];
      if (!prefix) throw new Error("This image format is unavailable for this document.");
      return {
        ...(current ?? { alt: image.display_name, caption: image.display_name }),
        warnings: image.warnings,
        mediaPath: [prefix, target.doc_id, image.filename].join("/")
      };
    });
  }
  if (!drafts.length) await choose();
  if (!drafts.length) return null;
  while (true) {
    const choice = await editImageOccurrences(root, drafts, Boolean(action.token));
    if (choice.change) {
      Object.assign(drafts[0], choice);
      await choose();
      continue;
    }
    if (!choice.confirmed) return null;
    const tokens = drafts.map(draft => {
      const { alt, caption } = drafts.length > 1 ? draft : choice;
      const token = serializeImageToken({ ...choice, mediaPath: draft.mediaPath, alt, caption: choice.addCaption ? caption : "" });
      if (!token) throw new Error("Image fields are invalid.");
      return token;
    });
    const inserted = tokens.length > 1 ? `${tokens.length} images inserted. Save to record their use.` : "Image inserted. Save to record its use.";
    return { markdown: tokens.join("\n\n"), summary_text: action.token ? "Image updated." : inserted };
  }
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

/** Images already exist in Working. Only a download needs pending bytes at Save. */
export async function prepareAndInsertSourceMedia(options) {
  const { provider, adapter, mediaOptions, root } = options;
  if (!mediaOptions || !adapter?.insertSourceMedia || !options.action?.capture) {
    throw new Error("Media intake is unavailable on this route.");
  }
  if (options.mediaKind === "image") {
    const payload = await chooseSourceImages(options);
    if (payload && !adapter.insertSourceMedia(options.action.capture, payload)) throw new Error("The Source occurrence changed.");
    return payload;
  }
  const { capture, token } = captureSourceFileEdit(options.source, options.action.capture) || options.action;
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
