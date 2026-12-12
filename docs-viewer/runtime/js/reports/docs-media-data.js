/** Join completed service datasets and prepare browser-owned presentation data. */

function mediaKey(value) {
  return JSON.stringify([value.role, value.media_type, value.identity]);
}

function documentSummary(record, context) {
  const target = record.target;
  return {
    target: { collection: target.collection, docId: target.doc_id },
    title: record.title,
    href: context.viewerUrlForDocument(target.doc_id, { collection: target.collection })
  };
}

function buildOwnerRows(owner, context, collator) {
  const documentsByMedia = new Map();
  const documentsById = new Map();
  owner.documents.forEach((record) => {
    const document = documentSummary(record, context);
    documentsById.set(record.target.doc_id, document);
    const documentKey = JSON.stringify([document.target.collection, document.target.docId]);
    record.references.forEach((reference) => {
      const key = mediaKey(reference);
      if (!documentsByMedia.has(key)) documentsByMedia.set(key, new Map());
      documentsByMedia.get(key).set(documentKey, document);
    });
  });
  const rows = [];
  const counts = { total: 0, orphans: 0 };
  const renditions = new Map();

  function appendRow(file, references, { filename, detailIdentity = file.identity, identities = [file.identity] } = {}) {
    const documents = Array.from(references?.values() || []);
    const parts = file.identity.split("/");
    const ownerDocId = parts.length > 1 && /^d-\d{8}-\d{6}-[0-9a-f]{6}$/.test(parts[0]) ? parts[0] : "";
    const ownerDocument = documentsById.get(ownerDocId) || null;
    documents.sort((left, right) => collator.compare(left.title, right.title)
      || left.title.localeCompare(right.title) || left.href.localeCompare(right.href));
    rows.push({
      collection: file.collection,
      collectionTitle: owner.title,
      mediaType: file.media_type,
      identity: file.identity,
      filename: filename || parts.at(-1),
      detailIdentity,
      identities,
      ownerDocId,
      ownerDocument,
      mediaTarget: file,
      documents,
      searchText: [owner.title, ...identities, ownerDocument?.title || "", ...documents.map((document) => document.title)]
        .map((value) => value.trim()).join(" ").toLocaleLowerCase()
    });
  }

  // Count physical files before grouping. Orphans keep their own exact Finder targets.
  for (const file of owner.files) {
    if ([".DS_Store", ".gitkeep"].includes(file.identity.split("/").at(-1))) continue;
    const references = documentsByMedia.get(mediaKey(file));
    counts.total += 1;
    if (!references) counts.orphans += 1;
    const match = references && file.media_type === "img"
      && file.identity.match(/^(.+\/[^/]+)-(primary-(\d+)|thumb-\d+|full)\.webp$/);
    if (!match) {
      appendRow(file, references);
      continue;
    }
    const [, pathStem, variant, width] = match;
    if (!renditions.has(pathStem)) renditions.set(pathStem, []);
    renditions.get(pathStem).push({ file, references, variant, width: width && Number(width) });
  }

  // Each owner is separate and the stem includes the document folder. Use only listed files.
  for (const [pathStem, files] of renditions) {
    const primaries = files.filter(item => item.width !== undefined).sort((a, b) => a.width - b.width);
    if (files.length === 1 || !primaries.length) {
      for (const item of files) appendRow(item.file, item.references);
      continue;
    }
    const detail = files.find(item => item.variant === "full") || primaries.at(-1);
    const references = new Map(files.flatMap(item => Array.from(item.references)));
    appendRow(primaries[0].file, references, {
      filename: pathStem.split("/").at(-1),
      detailIdentity: detail.file.identity,
      identities: files.map(item => item.file.identity)
    });
  }
  return { rows, counts };
}

/** Consume one completed dataset and join its owners independently.
 * The browser owns file display exclusions, document ordering and viewer links.
 * Missing metadata displays an empty report and never requests a live scan.
 */
export function buildDocsMediaSnapshot(payload, context, collator) {
  if (!payload || payload.ok !== true || !Object.hasOwn(payload, "metadata")) {
    throw new Error("Docs Media metadata response is invalid.");
  }
  const metadata = payload.metadata;
  if (metadata === null) return null;
  const owners = [];
  const rows = [];
  const countsByCollection = new Map([["*", { total: 0, orphans: 0 }]]);
  metadata.owners.forEach((owner) => {
    owners.push({ collection: owner.collection, title: owner.title });
    const { rows: ownerRows, counts } = buildOwnerRows(owner, context, collator);
    rows.push(...ownerRows);
    countsByCollection.set(owner.collection, counts);
    const all = countsByCollection.get("*");
    all.total += counts.total;
    all.orphans += counts.orphans;
  });
  return { rows, owners, refreshedAt: metadata.refreshed_at, countsByCollection };
}
