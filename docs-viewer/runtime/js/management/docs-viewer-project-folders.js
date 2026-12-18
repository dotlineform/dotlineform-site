function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareDocuments(left, right) {
  return compareText(left.sortTitle, right.sortTitle)
    || compareText(left.title, right.title)
    || compareText(left.docId, right.docId);
}

/** Join the saved Project Notes snapshot once on open or Refresh. Each folder
 * has at most one Series. Folders sharing a Series share its Galleries, Context and Concepts.
 * @param {Object} inputs Top-level folders, Catalogue relationships, Context targets and Concepts.
 * @param {Intl.Collator} collator Project index title order.
 */
export function buildProjectFolders(inputs, collator) {
  const rows = inputs.folders.map(folder => ({
    folder: { label: folder.label, localTarget: folder.local_target },
    documents: [], galleries: [], concepts: []
  }));
  const foldersByName = new Map(rows.map(row => [row.folder.label, row]));
  const seriesById = new Map();
  const seriesByGallery = new Map();
  // Catalogue includes both kinds of missing association explicitly. Work
  // membership in a Gallery never establishes a Series–Gallery relationship.
  for (const { series, gallery } of inputs.series_galleries) {
    if (!series) {
      rows.push({ galleries: [gallery], documents: [], concepts: [] });
      continue;
    }
    const id = series.series_id;
    if (!seriesById.has(id)) {
      seriesById.set(id, { series: { seriesId: id, title: series.title }, galleries: [], documents: [], concepts: [] });
    }
    if (gallery) {
      seriesById.get(id).galleries.push(gallery);
      if (!seriesByGallery.has(gallery.gallery_id)) seriesByGallery.set(gallery.gallery_id, []);
      seriesByGallery.get(gallery.gallery_id).push(id);
    }
  }

  const seriesIdByWork = new Map();
  const matched = new Set();
  for (const work of inputs.works) {
    const group = seriesById.get(work.series_id);
    if (!group) continue;
    seriesIdByWork.set(work.work_id, work.series_id);
    const row = foldersByName.get(work.project_folder);
    if (!row || row.series) continue;
    Object.assign(row, group);
    matched.add(work.series_id);
  }

  function relatedSeries({ work_ids, gallery_ids }) {
    const ids = new Set();
    for (const work of work_ids) {
      const id = seriesIdByWork.get(work);
      if (id) ids.add(id);
    }
    for (const gallery of gallery_ids) {
      for (const id of seriesByGallery.get(gallery) || []) ids.add(id);
    }
    return ids;
  }

  for (const record of inputs.documents) {
    const document = { docId: record.doc_id, title: record.title, sortTitle: record.title.toLowerCase() };
    for (const id of relatedSeries(record.catalogue_targets)) seriesById.get(id).documents.push(document);
  }
  for (const [docId, { title, glyph, catalogue_targets: targets }] of Object.entries(inputs.concepts)) {
    const concept = { docId, title, glyph };
    for (const id of relatedSeries(targets)) seriesById.get(id).concepts.push(concept);
  }
  for (const [id, group] of seriesById) {
    group.documents.sort(compareDocuments);
    group.galleries.sort((a, b) => collator.compare(a.title, b.title));
    group.concepts.sort((a, b) => collator.compare(a.title, b.title));
    if (!matched.has(id)) rows.push(group);
  }
  return { rows, seriesIdByWork };
}
