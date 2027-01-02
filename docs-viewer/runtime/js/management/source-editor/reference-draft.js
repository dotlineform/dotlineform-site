import { documentTokenSource } from "./document-link.js";
import { supportsBodyLayout } from "./image-placement.js";
import { serializeImageToken } from "./image-token-parser.js";
import { serializeCatalogueMediaToken } from "./source-token-parser.js";

export const references = {
  image: { label: "Image", subjects: ["image", "work"] },
  inline: { label: "Inline link", subjects: ["document", "work", "gallery"] },
  related: { label: "Related Links only", subjects: ["document", "work", "gallery"] }
};
export const subjects = { image: "Doc image", work: "Work", gallery: "Gallery", document: "Document" };

function defaultSubject(kind) {
  return kind === "image" ? "work" : "document";
}

function newDraft(kind, subject) {
  return {
    kind, subject, selections: {}, previousDestinations: {}, summary: "", side: "left", body: "", imageSize: "",
    title: "", targets: {}, url: "", fillWidth: true, useWorkTitleCaption: true, batchCaptions: true, expanded: false
  };
}

/** Keep the selected identities and authored fields while trying different answers.
 * Only the active subject and presentation are written to Source. */
export function createReferenceDraft({ token, kind, selectedText }, catalogueTarget) {
  const draft = newDraft(kind, defaultSubject(kind));
  draft.label = selectedText.replace(/\s+/g, " ") || undefined;
  draft.association = token?.association ?? "automatic";
  draft.smallText = token?.smallText ?? false;
  draft.showIcon = token?.showIcon ?? false;
  if (token?.presentation === "image") {
    const [body, side] = token.placement.includes("-") ? token.placement.split("-") : ["", token.placement];
    Object.assign(draft, { body, side, imageSize: token.imageSize, fillWidth: token.fillWidth, summary: token.summary,
      title: token.title, caption: token.caption });
    if (token.family === "image") {
      draft.subject = "image";
      draft.selections.image = [{ mediaPath: token.mediaPath, alt: token.alt }];
    } else {
      draft.selections.work = catalogueTarget;
      draft.useWorkTitleCaption = token.useWorkTitleCaption;
    }
    if (token.opens.startsWith("url:")) {
      draft.destination = "url";
      draft.url = token.opens.slice(4);
      return draft;
    }
    const parts = token.opens.split(":");
    draft.destination = parts.length === 1 ? parts[0] : { work: "toWork", entry: "toEntry", doc: "toDoc", gallery: "toGallery" }[parts[0]];
    if (parts[0] === "doc") {
      draft.targets.document = { target: { collection: parts.length === 3 ? parts[1] : "", doc_id: parts.at(-1) } };
    } else if (parts[0] === "gallery") {
      draft.targets.gallery = { targetId: parts[1], title: token.galleryLabel };
    }
  } else if (token?.family === "doc") {
    draft.kind = token.presentation;
    if (draft.kind === "inline") draft.label = token.title;
    if (catalogueTarget) {
      draft.subject = "work";
      draft.destination = "entry";
      draft.selections.work = catalogueTarget;
    } else {
      draft.subject = "document";
      draft.selections.document = { target: token.target, title: token.title };
    }
  } else if (token?.family === "catalogue") {
    draft.subject = token.targetType;
    draft.selections[draft.subject] = catalogueTarget;
    draft.kind = token.related ? "related" : "inline";
    draft.label = token.title;
    if (token.galleryId) {
      draft.savedPair = { work: token.targetId, id: token.galleryId, label: token.title };
      draft.destination = token.galleryId;
    }
  }
  if (!draft.destination) draft.destination = destinations(draft)[0]?.[0];
  return draft;
}

export function destinationPicker(draft) {
  return { toWork: "work", toEntry: "work", toDoc: "document", toGallery: "gallery" }[draft.destination];
}

export function destinations({ subject, kind, selections, savedPair }) {
  if (kind === "image") {
    if (subject === "work") return [
      ["work", "This Work in Media View"], ["entry", "This Work’s Catalogue document"],
      ["toWork", "Another Work in Media View"], ["toDoc", "Document"]
    ];
    const choices = [["detail", "Image detail"], ["none", "No link"]];
    if (!(selections.image?.length > 1)) choices.push(
      ["toWork", "Work in Media View"], ["toEntry", "Work’s Catalogue document"],
      ["toGallery", "Gallery in Media View"], ["toDoc", "Document"], ["url", "External URL"]
    );
    return choices;
  }
  if (subject === "document") return [["document", "Selected document"]];
  if (subject === "gallery") return [["gallery", "This Gallery in Media View"]];
  const choices = [["work", "This Work in Media View"]];
  if (kind === "related") return choices;
  choices.push(["entry", "This Work’s Catalogue document"]);
  const work = selections.work;
  if (!work) return choices;
  for (const gallery of work.galleries) choices.push([gallery.targetId, `Gallery ${gallery.targetId} · ${gallery.title}`]);
  if (savedPair?.work === work.targetId
      && !choices.some(([id]) => id === savedPair.id)) {
    choices.push([savedPair.id, `Gallery ${savedPair.id} · ${savedPair.label} (saved destination)`]);
  }
  return choices;
}

export function changeReference(draft, field, value) {
  const previous = draft.subject;
  const previousKind = draft.kind;
  const previousChoice = draft.destination;
  draft[field] = value;
  const allowed = references[draft.kind].subjects;
  const leavingEmptyImage = previousKind === "image" && draft.kind !== "image" && !draft.selections[previous];
  if (leavingEmptyImage || !allowed.includes(draft.subject)) draft.subject = defaultSubject(draft.kind);
  const changed = previous !== draft.subject || previousKind !== draft.kind;
  const switchingPictures = previousKind === "image" && draft.kind === "image" && previous !== draft.subject;
  if (changed) {
    draft.previousDestinations[previousKind + ":" + previous] = previousChoice;
    draft.destination = draft.previousDestinations[draft.kind + ":" + draft.subject];
    if (draft.destination === undefined && previous === draft.subject) draft.destination = previousChoice;
  }
  if (switchingPictures && draft.selections[previous]) {
    if (previous === "image" && draft.caption && !draft.selections.work) draft.useWorkTitleCaption = false;
    if (previous === "work" && ["work", "entry"].includes(previousChoice)) {
      draft.targets.work = draft.selections.work;
      draft.destination = previousChoice === "work" ? "toWork" : "toEntry";
    } else if (previousChoice === "toDoc" || previousChoice === "toWork") {
      draft.destination = previousChoice;
    } else if (previousChoice === "toEntry" && draft.targets.work && draft.targets.work.targetId === draft.selections.work?.targetId) {
      draft.destination = "entry";
    }
  }
  if (draft.subject === "work" && draft.targets.work && draft.targets.work.targetId === draft.selections.work?.targetId) {
    if (draft.destination === "toWork") draft.destination = "work";
    delete draft.targets.work;
  }
  const choices = destinations(draft);
  if (!choices.some(([id]) => id === draft.destination)) {
    const needsChoice = (switchingPictures && draft.selections[previous]) || isGalleryId(previousChoice)
      || destinationPicker(draft) || (!changed && !previousChoice);
    draft.destination = choices.length > 1 && needsChoice ? undefined : choices[0]?.[0];
  }
}

function isGalleryId(value) {
  return /^\d+$/.test(value);
}

export function referenceLabel(draft) {
  if (draft.label !== undefined) return draft.label;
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
      caption: image.display_name
    };
  });
  if (images.length === 1) draft.caption ??= images[0].display_name;
  changeReference(draft, "subject", "image");
}

function imageLayout(draft) {
  const { side, body, summary } = draft;
  const imageSize = side === "full" ? "" : draft.imageSize;
  const { destination, targets } = draft;
  let opens = destination;
  if (destination === "toDoc") {
    const { collection, doc_id } = targets.document.target;
    opens = ["doc", collection, doc_id].filter(Boolean).join(":");
  } else if (destination === "toWork" || destination === "toEntry") {
    opens = (destination === "toWork" ? "work:" : "entry:") + targets.work.targetId;
  } else if (destination === "toGallery") opens = "gallery:" + targets.gallery.targetId;
  else if (destination === "url") opens = "url:" + draft.url.trim();
  return {
    title: draft.title, summary, placement: supportsBodyLayout(side) && body ? body + "-" + side : side,
    imageSize, fillWidth: imageSize !== "thumbnail" && draft.fillWidth,
    opens, galleryLabel: destination === "toGallery" ? targets.gallery.title : ""
  };
}

function workImageFields(draft) {
  return {
    ...imageLayout(draft), useWorkTitleCaption: draft.useWorkTitleCaption,
    caption: draft.useWorkTitleCaption ? "" : draft.caption
  };
}

function imageBatch(tokens) {
  return tokens.every(Boolean) ? tokens.join("\n\n") : "";
}

/** Use the editor's Work image defaults in the supplied order, without loading Work records. */
export function defaultWorkImageSource(workIds) {
  const draft = newDraft("image", "work");
  draft.destination = destinations(draft)[0][0];
  const fields = workImageFields(draft);
  return imageBatch(Array.from(workIds, targetId => serializeImageToken({ ...fields, targetId })));
}

/** Commit only active answers in one range edit. */
export function referenceSource(draft, action) {
  const { subject, kind, destination } = draft;
  const selection = draft.selections[subject];
  if (kind === "image") {
    if (subject === "work") return serializeImageToken({ ...workImageFields(draft), targetId: selection.targetId });
    const layout = imageLayout(draft);
    const tokens = selection.map(image => serializeImageToken({
      ...layout, ...image, title: selection.length === 1 ? draft.title : "",
      caption: selection.length === 1 ? draft.caption : draft.batchCaptions ? image.caption : ""
    }));
    return imageBatch(tokens);
  }
  if (subject === "document" && kind === "related") return documentTokenSource(selection, "related", action);
  const link = { title: referenceLabel(draft), smallText: draft.smallText, showIcon: draft.showIcon };
  if (kind === "inline" && (subject === "document" || destination === "entry")) {
    const target = subject === "document" ? selection.target : { collection: "catalogue", doc_id: selection.targetId };
    return documentTokenSource({ target, ...link, association: draft.association }, "inline", action);
  }
  const { targetType, targetId } = selection;
  const galleryId = isGalleryId(destination) ? destination : "";
  return serializeCatalogueMediaToken({ targetType, targetId, galleryId, ...link, related: kind === "related" });
}
