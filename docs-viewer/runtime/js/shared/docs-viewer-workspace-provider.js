import {
  CATALOGUE_MEDIA_BACKLINK_COLLECTIONS,
  readPublicCatalogueGallery,
  catalogueGalleryMediaPresentation,
  catalogueAssetUrl,
  catalogueDocumentImage,
  catalogueDocumentWorkPresentation
} from "./docs-viewer-catalogue-media.js";
import {
  catalogueThumbnailSettings, readPublicCatalogueMediaConfig, validateCatalogueMediaPolicy
} from "./docs-viewer-catalogue-media-policy.js";
import { fetchDocsCollectionManifest } from "./docs-viewer-data.js";
import { documentTarget } from "./docs-viewer-document-target.js";
import { docsViewerLinksDocumentHref } from "./docs-viewer-links-presentation.js";
import { PORTFOLIO_SEARCH_SCOPE } from "./docs-viewer-search.js";

function cleanString(value) {
  return String(value == null ? "" : value).trim();
}

function currentValue(value) {
  return typeof value === "function" ? value() : value;
}

export function createDocsViewerWorkspaceProvider(options) {
  var settings = options || {};
  var generatedData = settings.generatedData || {};
  var source = settings.source || null;
  function routeContext() {
    var routeSession = settings.routeSession || {};
    return currentValue(settings.routeContext) || routeSession.routeContext || {};
  }

  function collectionConfig() {
    var config = settings.workspaceConfig && settings.workspaceConfig.activeConfig;
    if (!config) throw new Error("Docs workspace is not configured.");
    return config;
  }

  function readIndex(optionsForRead) {
    var config = collectionConfig(optionsForRead);
    return generatedData.readDocsIndexTree({ indexTreeUrl: config.indexTreeUrl });
  }

  function readDocument(doc, optionsForRead) {
    var target = documentTarget({ doc_id: cleanString(optionsForRead && optionsForRead.docId || doc && doc.doc_id), collection: doc && doc.collection || "" });
    var config = collectionConfig();
    var owner = target.collection ? config.collectionsById.get(target.collection) : null;
    if (target.collection && !owner) throw new Error("Unknown document collection: " + target.collection);
    var url = owner ? owner.byIdUrlBase + "/" + encodeURIComponent(target.doc_id) + ".json"
      : config.documentUrlTemplate.replace("{doc_id}", encodeURIComponent(target.doc_id));
    if (!url) throw new Error("Document payload URL is not configured.");
    return generatedData.readDocumentPayload(target, { contentUrl: url, collection: target.collection || "", docId: target.doc_id });
  }

  function readSearch(scope) {
    var config = collectionConfig();
    var searchIndexUrl = config.searchIndexUrl;
    if (scope !== PORTFOLIO_SEARCH_SCOPE && routeContext().routeConfig?.appKind === "public") {
      var url = new URL(searchIndexUrl, settings.window.location.href);
      url.pathname = url.pathname.replace(/[^/]+$/, encodeURIComponent(scope) + ".json");
      searchIndexUrl = url.href;
    }
    return generatedData.readSearchIndex({ searchIndexUrl: searchIndexUrl, searchScope: scope }).then(function (payload) {
      if (!payload || !payload.header || payload.header.schema !== "docs_viewer_search_index_v4") {
        throw new Error("Search data has an unsupported schema.");
      }
      return payload;
    });
  }

  function readRecent(optionsForRead) {
    var config = collectionConfig(optionsForRead);
    return generatedData.readRecent({ recentUrl: config.recentUrl });
  }

  var provider = {
    documentHref: function (target) { return docsViewerLinksDocumentHref(target, collectionConfig()); },
    readDocument: readDocument,
    readIndex: readIndex,
    readRecent: readRecent,
    readSearch: readSearch
  };

  var publicBacklinkManifestReads = new Map();
  /**
   * Read a resolved collection manifest, sharing public backlink inputs across reports and Media View.
   * @param {{collection: string, manifestUrl: string}} collection Configured collection identity and URL.
   */
  provider.readCollectionManifest = async function (collection) {
    var url = collection.manifestUrl;
    var cacheRead = routeContext().routeConfig?.appKind === "public"
      && CATALOGUE_MEDIA_BACKLINK_COLLECTIONS.includes(collection.collection);
    if (cacheRead && publicBacklinkManifestReads.has(url)) return publicBacklinkManifestReads.get(url);
    var manifestRead = fetchDocsCollectionManifest(url, function (target, optionsForFetch) {
      return settings.window.fetch(target, optionsForFetch);
    });
    if (!cacheRead) return manifestRead;
    var cachedRead = manifestRead.catch(function (error) {
      publicBacklinkManifestReads.delete(url);
      throw error;
    });
    publicBacklinkManifestReads.set(url, cachedRead);
    return cachedRead;
  };

  if (source) {
    provider.readConceptLinkTargets = async function () {
      const manifest = await provider.readCollectionManifest(collectionConfig().collectionsById.get("concepts"));
      return manifest.docs;
    };
    provider.readBookManifest = source.readBookManifest;
    provider.commitBookToc = source.commitBookToc;
    provider.subscribeBookToc = source.subscribeBookToc;
    provider.commitDocumentChange = source.commitDocumentChange;
    provider.subscribeDocumentChanges = source.subscribeDocumentChanges;
    provider.commitDocumentStar = source.commitDocumentStar;
    provider.subscribeDocumentStars = source.subscribeDocumentStars;
  }
  if (source && typeof source.readMetadata === "function") provider.readMetadata = source.readMetadata;
  if (source && typeof source.readSource === "function") {
    provider.readSource = function (target, optionsForRead) {
      return source.readSource(target, optionsForRead || {});
    };
  }
  if (source && typeof source.readDocumentLinkTargets === "function") {
    provider.readDocumentLinkTargets = async function () {
      const targets = await source.readDocumentLinkTargets();
      return { ...targets, collectionsById: collectionConfig().collectionsById };
    };
  }
  if (source && typeof source.readCatalogueMediaTargets === "function") {
    provider.readCatalogueMediaTargets = function () {
      return source.readCatalogueMediaTargets();
    };
  }
  var mediaPolicyRead = null;
  if (source && typeof source.readCatalogueMediaConfig === "function"
    || routeContext().routeConfig && routeContext().routeConfig.appKind === "public") {
    provider.readCatalogueMediaConfig = function () {
      // Coalesce concurrent image reads, then revalidate policy on the next activation.
      if (!mediaPolicyRead) {
        mediaPolicyRead = Promise.resolve().then(function () {
          if (source && typeof source.readCatalogueMediaConfig === "function") return source.readCatalogueMediaConfig();
          return readPublicCatalogueMediaConfig(routeContext().routeConfig.catalogueMediaConfigUrl, function (url, optionsForFetch) {
            return settings.window.fetch(url, optionsForFetch);
          });
        }).then(validateCatalogueMediaPolicy).finally(function () { mediaPolicyRead = null; });
      }
      return mediaPolicyRead;
    };
  }
  if (source && provider.readCatalogueMediaConfig) {
    provider.readCatalogueThumbnailSettings = async function () {
      var policy = await provider.readCatalogueMediaConfig();
      return catalogueThumbnailSettings(policy, routeContext().routeConfig.catalogueWorkThumbnailsBaseUrl);
    };
  }
  provider.catalogueImage = function (image) {
    var config = routeContext().routeConfig;
    return catalogueDocumentImage(image, image.media_type === "thumbs"
      ? config.catalogueWorkThumbnailsBaseUrl : config.catalogueWorkPrimaryBaseUrl);
  };
  provider.catalogueDownloadUrl = function (identity) {
    return catalogueAssetUrl(routeContext().routeConfig.catalogueWorkFilesBaseUrl, identity);
  };
  provider.catalogueAudioUrl = function (identity) {
    return catalogueAssetUrl(routeContext().routeConfig.catalogueWorkAudioBaseUrl, identity);
  };
  provider.catalogueVideoUrl = function (identity) {
    var match = /^(\d{5})\/master\.m3u8$/.exec(identity);
    if (!match) throw new Error("Catalogue video target is unavailable or unsafe.");
    return catalogueAssetUrl(routeContext().routeConfig.catalogueWorkVideoBaseUrl, match[1]) + "/master.m3u8";
  };
  provider.readCatalogueWorkPresentation = async function (workId, loadedPayload) {
    var payload = loadedPayload || await readDocument({ collection: "catalogue", doc_id: workId });
    return catalogueDocumentWorkPresentation(payload, workId, routeContext().routeConfig.catalogueWorkPrimaryBaseUrl,
      provider.catalogueVideoUrl, provider.catalogueAudioUrl);
  };
  if (source && typeof source.readCatalogueGallery === "function") {
    provider.readCatalogueGallery = function (galleryId) { return source.readCatalogueGallery(galleryId); };
  } else if (routeContext().routeConfig && routeContext().routeConfig.appKind === "public") {
    provider.readCatalogueGallery = function (galleryId) {
      return readPublicCatalogueGallery(routeContext().routeConfig.catalogueGalleryRecordsBaseUrl, galleryId, function (url, optionsForFetch) {
        return settings.window.fetch(url, optionsForFetch);
      });
    };
  }
  if (provider.readCatalogueGallery) {
    provider.readCatalogueGalleryPresentation = async function (galleryId) {
      var [payload, policy] = await Promise.all([
        provider.readCatalogueGallery(galleryId),
        provider.readCatalogueMediaConfig()
      ]);
      var config = routeContext().routeConfig || {};
      return catalogueGalleryMediaPresentation(payload, galleryId, policy, config.catalogueWorkThumbnailsBaseUrl);
    };
  }
  if (source && typeof source.readCatalogueGalleryReportSearch === "function") {
    provider.readCatalogueGalleryReportSearch = function () { return source.readCatalogueGalleryReportSearch(); };
  } else if (routeContext().routeConfig?.appKind === "public") {
    provider.readCatalogueGalleryReportSearch = async function () {
      var url = routeContext().routeConfig.catalogueGalleryReportSearchUrl;
      if (!url) throw new Error("Catalogue Gallery search is not configured.");
      var response = await settings.window.fetch(url, { cache: "no-cache", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Catalogue Gallery search is unavailable (" + response.status + ").");
      return response.json();
    };
  }
  if (source && typeof source.writeSource === "function") {
    provider.writeSource = function (target, payload, optionsForWrite) {
      return source.writeSource(target, payload, optionsForWrite || {});
    };
  }
  if (source && typeof source.prepareSourceMedia === "function") {
    provider.prepareSourceMedia = function (payload, optionsForPrepare) {
      return source.prepareSourceMedia(payload, optionsForPrepare || {});
    };
  }
  return provider;
}
