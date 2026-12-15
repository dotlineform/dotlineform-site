function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareDocuments(left, right) {
  return compareText(left.sortTitle, right.sortTitle)
    || compareText(left.title, right.title)
    || compareText(left.docId, right.docId);
}

/** Join the saved Project Notes snapshot once on open or Refresh. Each folder
 * has at most one Series. Folders sharing a Series share its Galleries and Context.
 * @param {Object} inputs Top-level folders, Catalogue relationships and Context targets.
 * @param {(docId: string) => string} documentHref Context viewer URL owner.
 * @param {Intl.Collator} collator Project index title order.
 */
export function buildProjectFolders(inputs, documentHref, collator) {
  const rows = inputs.folders.map(folder => ({
    folder: { label: folder.label, localTarget: folder.local_target },
    documents: [], galleries: []
  }));
  const foldersByName = new Map(rows.map(row => [row.folder.label, row]));
  const seriesById = new Map();
  const seriesByGallery = new Map();
  // Catalogue includes both kinds of missing association explicitly. Work
  // membership in a Gallery never establishes a Series–Gallery relationship.
  for (const { series, gallery } of inputs.series_galleries) {
    if (!series) {
      rows.push({ galleries: [gallery], documents: [] });
      continue;
    }
    const id = series.series_id;
    if (!seriesById.has(id)) {
      seriesById.set(id, { series: { seriesId: id, title: series.title }, galleries: [], documents: [] });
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

  for (const record of inputs.documents) {
    // Multiple Work and Gallery references can lead to the same Series.
    const relatedSeries = new Set(record.targets.flatMap(target => target.kind === "catalogue-work"
      ? [seriesIdByWork.get(target.id)] : seriesByGallery.get(target.id) || []));
    let document;
    for (const seriesId of relatedSeries) {
      const group = seriesById.get(seriesId);
      if (!group) continue;
      document ??= {
        docId: record.doc_id, title: record.title, sortTitle: record.title.toLowerCase(),
        href: documentHref(record.doc_id)
      };
      group.documents.push(document);
    }
  }
  for (const [id, group] of seriesById) {
    group.documents.sort(compareDocuments);
    group.galleries.sort((a, b) => collator.compare(a.title, b.title));
    if (!matched.has(id)) rows.push(group);
  }
  return { rows, seriesIdByWork };
}
