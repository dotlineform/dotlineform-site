import { documentLinkMarkdown, documentTokenSource } from "./document-link.js";
import { serializeImageToken } from "./image-token-parser.js";
import { serializeCatalogueImageToken, serializeCatalogueMediaToken } from "./source-token-parser.js";

export const references = {
  image: { label: "Image", subjects: ["image", "work"] },
  inline: { label: "Inline link", subjects: ["document", "work", "gallery"] },
  related: { label: "Related Links only", subjects: ["document", "work"] },
  hidden: { label: "Hidden", subjects: ["work", "gallery"] }
};
export const subjects = { image: "Doc image", work: "Work", gallery: "Gallery", document: "Document" };

/** Keep the selected identities and authored fields while trying different answers.
 * Only the active subject and presentation are written to Source. */
export function createReferenceDraft({ token, capture }, catalogueTarget) {
  const prose = token ? "" : capture.text.trim().replace(/\s+/g, " ");
  const draft = {
    kind: prose ? "inline" : "image", subject: prose ? "document" : "image",
    selections: {}, previousDestinations: {}, label: prose || undefined, summary: "", side: "full", body: "", leftSize: "",
    fillWidth: true, useWorkTitleCaption: true, batchCaptions: true, expanded: false
  };
  if (token?.presentation === "image") {
    const [body, side] = token.placement.includes("-") ? token.placement.split("-") : ["", token.placement];
    Object.assign(draft, { body, side, leftSize: token.leftSize, fillWidth: token.fillWidth, summary: token.summary });
  }
  if (token?.family === "image") {
    draft.selections.image = [{ mediaPath: token.mediaPath, alt: token.alt, caption: token.caption }];
    draft.destination = token.detail ? "detail" : "none";
  } else if (token?.family === "doc") {
    draft.kind = "related";
    draft.subject = "document";
    draft.selections.document = { target: token.target, title: token.title };
  } else if (token?.family === "catalogue") {
    draft.subject = token.targetType;
    draft.selections[draft.subject] = catalogueTarget;
    if (token.presentation === "image") draft.useWorkTitleCaption = token.useWorkTitleCaption;
    else {
      draft.kind = token.relatedEntry ? "related" : token.visible ? "inline" : "hidden";
      draft.label = token.title;
    }
    if (token.galleryId) {
      draft.savedPair = { work: token.targetId, id: token.galleryId, label: token.galleryLabel || token.title,
        image: token.presentation === "image" };
      draft.destination = token.galleryId;
    } else if (token.openEntry || token.relatedEntry) draft.destination = "entry";
  }
  if (!draft.destination) draft.destination = destinations(draft)[0]?.[0];
  return draft;
}

/** Work memberships are the only variable destinations in the current grammar.
 * A saved pairing remains editable even if membership has changed. */
export function destinations({ subject, kind, selections, savedPair }) {
  if (subject === "image") return [["detail", "Image detail"], ["none", "No link"]];
  if (subject === "document") return [["document", "Selected document"]];
  if (subject === "gallery") return kind === "hidden" ? [] : [["gallery", "This Gallery in Media View"]];
  if (kind === "related") return [["entry", "This Work’s Catalogue document"]];
  const choices = [["work", kind === "hidden" ? "This Work" : "This Work in Media View"]];
  if (kind !== "hidden") choices.push(["entry", "This Work’s Catalogue document"]);
  const work = selections.work;
  if (!work) return choices;
  if (kind !== "image") {
    for (const gallery of work.galleries) choices.push([gallery.targetId, `Gallery ${gallery.targetId} · ${gallery.title}`]);
  }
  if (savedPair?.work === work.targetId && (kind !== "image" || savedPair.image)
      && !choices.some(([id]) => id === savedPair.id)) {
    choices.push([savedPair.id, `Gallery ${savedPair.id} · ${savedPair.label} (saved destination)`]);
  }
  return choices;
}

export function changeReference(draft, field, value) {
  const previous = draft.subject;
  draft[field] = value;
  const allowed = references[draft.kind].subjects;
  if (!allowed.includes(draft.subject)) draft.subject = allowed[0];
  if (previous !== draft.subject) {
    draft.previousDestinations[previous] = draft.destination;
    draft.destination = draft.previousDestinations[draft.subject];
  }
  const choices = destinations(draft);
  if (!choices.some(([id]) => id === draft.destination)) {
    // Ask before replacing a Gallery that the new Work or presentation cannot use.
    draft.destination = choices.length > 1 && isGalleryId(draft.destination)
      ? undefined : choices[0]?.[0];
  }
}

function isGalleryId(value) {
  return /^\d+$/.test(value);
}

export function referenceLabel(draft) {
  if (draft.label !== undefined && (draft.kind !== "hidden" || draft.label.trim())) return draft.label;
  const selection = draft.selections[draft.subject];
  if (selection && draft.subject === "work" && isGalleryId(draft.destination)) {
    return selection.galleries.find(item => item.targetId === draft.destination)?.title ?? draft.savedPair.label;
  }
  return selection?.title ?? "";
}

export function selectImages(draft, images, prefixes, docId) {
  const previous = draft.selections.image;
  draft.selections.image = images.map(image => {
    const prefix = prefixes[image.filename.endsWith(".svg") ? "svg" : "img"];
    if (!prefix) throw new Error("This image format is unavailable for this document.");
    const keep = images.length === 1 && previous?.length === 1 ? previous[0] : null;
    return {
      mediaPath: [prefix, docId, image.filename].join("/"),
      alt: keep?.alt ?? image.display_name,
      caption: keep?.caption ?? image.display_name
    };
  });
}

function imageLayout(draft) {
  const { side, body, summary } = draft;
  const leftSize = side === "left" ? draft.leftSize : "";
  return {
    summary, placement: side !== "full" && body ? body + "-" + side : side,
    leftSize, fillWidth: leftSize !== "thumbnail" && draft.fillWidth
  };
}

/** Choose the existing writer once. The caller commits the complete result as one range edit. */
export function referenceSource(draft, action, documentHref) {
  const { subject, kind, destination } = draft;
  const selection = draft.selections[subject];
  if (subject === "image") {
    const layout = imageLayout(draft);
    const tokens = selection.map(image => serializeImageToken({
      ...layout, ...image, caption: selection.length === 1 || draft.batchCaptions ? image.caption : "",
      detail: destination === "detail"
    }));
    return tokens.every(Boolean) ? tokens.join("\n\n") : "";
  }
  const title = referenceLabel(draft);
  if (subject === "document") {
    if (kind === "related") return documentTokenSource(selection, "related", action);
    return documentLinkMarkdown({ title, href: selection.href || documentHref(selection.target) });
  }
  const { targetType, targetId } = selection;
  const galleryId = isGalleryId(destination) ? destination : "";
  if (kind === "image") {
    return serializeCatalogueImageToken({
      targetType, targetId, galleryId, galleryLabel: galleryId ? draft.savedPair.label : "",
      openEntry: destination === "entry", useWorkTitleCaption: draft.useWorkTitleCaption, ...imageLayout(draft)
    });
  }
  if (kind === "inline" && destination === "entry") {
    return documentLinkMarkdown({ title, href: documentHref({ collection: "catalogue", doc_id: targetId }) });
  }
  return serializeCatalogueMediaToken({ targetType, targetId, galleryId, title, visible: kind === "inline", relatedEntry: kind === "related" });
}
