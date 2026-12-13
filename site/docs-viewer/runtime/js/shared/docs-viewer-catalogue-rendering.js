import { mountCatalogueVideo } from "./docs-viewer-catalogue-video.js";
import { mountDocsViewerResponsiveImage } from "./docs-viewer-responsive-image.js";

/** Render portable Catalogue references from the loaded document. */
function escape(value) {
  return String(value).replace(/[&<>"']/g, function (character) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
  });
}

export function catalogueResourceUrl(value) {
  if (typeof value !== "string" || !value || Array.from(value).some(function (character) {
    var code = character.charCodeAt(0);
    return /\s/.test(character) || character === "\\" || code <= 31 || code === 127;
  })) throw new Error("Catalogue resource URL is unsafe.");
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  var parsed = new URL(value);
  if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) throw new Error("Catalogue resource URL is unsafe.");
  return value;
}

/** Render prepared credit text and website links at the browser markup boundary. */
export function catalogueCreditMarkup(parts) {
  return parts.map(function (part) {
    var label = escape(part.text);
    if (!part.url) return label;
    try {
      return '<a href="' + escape(catalogueResourceUrl(part.url)) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
    } catch {
      return label;
    }
  }).join("");
}

function imageControl(presentation, entry, destinationLabel, documentHref) {
  var image = presentation.image;
  var title = escape(presentation.label);
  var imageMarkup = '<img data-docs-media-image alt="' + title + '" width="' + image.width_px + '" height="' + image.height_px + '" decoding="async">';
  if (documentHref) {
    return '<a class="docsViewer__mediaImageLink docsViewerFigure__imageLink" href="' + escape(documentHref)
      + '" aria-label="Open ' + escape(destinationLabel) + '">' + imageMarkup + '</a>';
  }
  var frame = entry ? " docsViewerCatalogueEntry__frame" : "";
  var ratio = entry ? ' style="aspect-ratio: ' + image.width_px + " / " + image.height_px + ';"' : "";
  return '<button type="button" class="docsViewer__mediaImageLink docsViewerFigure__imageLink' + frame + '"' + ratio
    + ' data-docs-media-open aria-label="Open ' + escape(destinationLabel) + '">'
    + imageMarkup
    + '<span data-docs-media-placeholder hidden>' + title + "</span></button>";
}

/** Mount one native player beneath its cover. Its view owner releases it on navigation. */
export function mountCatalogueAudio(pane, url, label) {
  const audio = pane.ownerDocument.createElement("audio");
  audio.className = "docsViewerCatalogueAudio";
  audio.controls = true;
  audio.preload = "metadata";
  audio.setAttribute("aria-label", label);
  audio.src = url;
  pane.appendChild(audio);
  return () => {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };
}

export function pauseCatalogueEntryPlayback(root) {
  const player = root.querySelector(".docsViewerCatalogueEntry__image :is(audio, video)");
  if (player && !player.paused) player.pause();
}

function videoControl(presentation) {
  var image = presentation.image;
  return '<video class="docsViewerCatalogueEntry__frame" controls playsinline crossorigin="anonymous" preload="metadata"'
    + ' aria-label="' + escape(presentation.label) + '" poster="' + escape(image.src) + '"'
    + ' style="aspect-ratio: ' + image.width_px + ' / ' + image.height_px + ';"'
    + ' width="' + image.width_px + '" height="' + image.height_px + '"></video>'
    + '<p role="status" data-catalogue-video-status hidden></p>';
}

function iconMarkup(name) {
  var url = new URL("../../../static/icons/" + encodeURIComponent(name) + ".svg", import.meta.url).href;
  return '<span class="docsViewer__inlineIcon" data-docs-icon="' + escape(name) + '" aria-hidden="true" style="display:inline-block;width:1em;height:1em;vertical-align:-0.125em;background-color:currentColor;mask-position:center;mask-size:contain;mask-repeat:no-repeat;mask-image:url(' + escape(url) + ');"></span>';
}

function mediaTargetAttributes(target) {
  return 'data-docs-content-detail="media" data-docs-media-kind="' + escape(target.kind)
    + '" data-docs-media-id="' + escape(target.id) + '"';
}

function mediaTextLink(target, label, icon) {
  return '<span ' + mediaTargetAttributes(target) + '><button type="button" class="docsViewer__mediaTextLink" data-docs-media-open>'
    + (icon ? iconMarkup(icon) + "&nbsp;" : "") + escape(label) + "</button></span>";
}

function galleryLinksMarkup(galleries) {
  if (!galleries.length) return "";
  var rows = galleries.map(function (gallery) {
    var target = { kind: "catalogue-gallery", id: gallery.id };
    return "<li>" + iconMarkup("images") + " " + mediaTextLink(target, gallery.label) + "</li>";
  }).join("");
  return '<ul class="docsViewerCatalogueEntry__galleries" aria-label="Galleries">' + rows + "</ul>";
}

function catalogueReferenceMarkup(reference, presentation, downloadUrl, documentHref) {
  var options = reference.options;
  if (reference.presentation === "media") return mediaTextLink(reference.target, options.label, options.icon);
  var attrs = documentHref ? "" : " " + mediaTargetAttributes(reference.target);
  var image = presentation.videoUrl
    ? videoControl(presentation)
    : imageControl(presentation, reference.presentation === "entry", options.destination_label || presentation.label, documentHref);
  if (reference.presentation === "image") {
    var placement = {
      full: "docsViewerFigure--full-column",
      left: "docsViewerFigure--image-left",
      right: "docsViewerFigure--image-right",
      "wrap-left": "docsViewerFigure--wrap-left",
      "wrap-right": "docsViewerFigure--wrap-right",
      "column-left": "docsViewerFigure--column-left",
      "column-right": "docsViewerFigure--column-right"
    }[options.placement];
    var classes = placement + (options.fill_width ? "" : " docsViewerFigure--natural-width");
    if (options.image_size) classes += " docsViewerFigure--" + escape(options.image_size);
    var caption = options.use_work_title_caption ? presentation.label : options.caption;
    var credit = caption ? '<figcaption class="docsViewerFigure__caption">' + escape(caption) + "</figcaption>" : "";
    var copy = options.title ? '<span class="docsViewerFigure__title">' + escape(options.title) + "</span>" : "";
    if (options.summary_html) copy += '<span class="docsViewerFigure__summary">' + options.summary_html + "</span>";
    return '<div class="docsViewerFigure ' + classes + '"' + attrs + '><figure class="docsViewerFigure__picture">'
      + image + credit + "</figure>" + (copy ? '<div class="docsViewerFigure__copy">' + copy + "</div>" : "") + "</div>";
  }
  var entry = presentation.entry;
  // The saved entry ends its metadata lines with a blank separator and the catalogue number.
  var details = entry.metadata_lines.slice(0, -2).map(escape).join("<br>");
  var catalogueNumber = escape(entry.metadata_lines.at(-1));
  var rows = entry.resources.map(function (resource) {
    var url = resource.kind === "download" ? downloadUrl(resource.identity) : catalogueResourceUrl(resource.url);
    var icon = resource.kind === "download" ? "file" : "link";
    return "<li>" + iconMarkup(icon) + ' <a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(resource.label) + "</a></li>";
  }).join("");
  return '<article class="docsViewerCatalogueEntry"><div class="docsViewerCatalogueEntry__record"><h1>' + escape(presentation.label)
    + '</h1><figure class="docsViewerCatalogueEntry__image"' + attrs + ">" + image + '</figure><div class="docsViewerCatalogueEntry__metadata"><p>'
    + details + "</p>"
    + galleryLinksMarkup(presentation.galleries) + '</div></div><footer class="docsViewerCatalogueEntry__resources">'
    + (rows ? '<ul data-catalogue-resource="links">' + rows + "</ul>" : "")
    + (entry.credit?.length ? "<p>" + catalogueCreditMarkup(entry.credit) + "</p>" : "")
    + "<p>" + catalogueNumber + "</p></footer></article>";
}

/** Mount prepared images and bind Media View openers or link to a document. */
export function mountCatalogueDocument(context) {
  var catalogue = context.payload.catalogue;
  var cleanups = [];
  catalogue.references.forEach(function (reference) {
    if (reference.presentation === "destination") return;
    var slot = context.content.querySelector('[data-docs-catalogue-ref="' + reference.reference_id + '"]');
    if (!slot) return;
    try {
      var presentation = null;
      if (reference.presentation !== "media") {
        var work = reference.presentation === "entry" ? catalogue.work : null;
        var image = context.image(work ? work.image : reference.render);
        presentation = { label: image.alt, image: image, entry: work && work.entry, galleries: work && work.galleries };
        if (work?.audio) presentation.audioUrl = context.audioUrl(work.audio);
        if (work?.video) presentation.videoUrl = context.videoUrl(work.video);
        if (reference.options.image_size === "thumbnail") {
          slot.style.setProperty("--docs-viewer-thumbnail-width", image.width_px + "px");
        }
      }
      var documentHref = reference.target.kind === "document" ? context.documentHref(reference.target) : "";
      slot.innerHTML = catalogueReferenceMarkup(reference, presentation, context.downloadUrl, documentHref);
      if (presentation?.audioUrl) {
        cleanups.push(mountCatalogueAudio(slot.querySelector(".docsViewerCatalogueEntry__image"), presentation.audioUrl, presentation.label));
      }
      if (presentation?.videoUrl) {
        cleanups.push(mountCatalogueVideo(slot.querySelector("video"), slot.querySelector("[data-catalogue-video-status]"), presentation.videoUrl));
      }
      var imageData = presentation && !presentation.videoUrl && {
        src: image.src, srcset: image.srcset, alt: image.alt,
        widthPx: image.width_px, heightPx: image.height_px
      };
      if (documentHref) {
        cleanups.push(mountDocsViewerResponsiveImage(slot.querySelector("[data-docs-media-image]"), imageData));
      } else {
        context.bind(slot, imageData);
      }
    } catch (error) {
      slot.setAttribute("role", "status");
      slot.textContent = error.message;
    }
  });
  return cleanups;
}
