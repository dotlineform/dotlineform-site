function defaultDocumentRef() {
  return typeof document !== "undefined" ? document : null;
}

export function readAssetVersion(ownerDocument) {
  var doc = ownerDocument || defaultDocumentRef();
  if (!doc) return "";
  var meta = doc.querySelector('meta[name="dlf-asset-version"]');
  if (!meta) return "";
  return String(meta.getAttribute("content") || "").trim();
}

export function appendAssetVersion(url, assetVersion) {
  var cleanUrl = String(url || "");
  if (!cleanUrl) return "";

  var version = typeof assetVersion === "string" ? assetVersion : readAssetVersion();
  if (!version) return cleanUrl;

  var separator = cleanUrl.indexOf("?") >= 0 ? "&" : "?";
  return cleanUrl + separator + "v=" + encodeURIComponent(version);
}

export function requestUrl(url, options) {
  var settings = options || {};
  var nextUrl = appendAssetVersion(url, settings.assetVersion);
  if (!settings.reloadNonce) {
    return nextUrl;
  }
  var separator = nextUrl.indexOf("?") >= 0 ? "&" : "?";
  return nextUrl + separator + "reload=" + encodeURIComponent(settings.reloadNonce);
}

export function applyDocumentImageTheme(image, theme) {
  // Safari reuses the previous SVG rendering when only the fragment changes.
  image.setAttribute("src", image.dataset.docsThemeSrc + "?theme=" + theme + "#" + theme);
}

function markExternalTextLink(link, href, ownerDocument) {
  if (!/^(?:https?:)?\/\//i.test(href.trim()) || !link.textContent.trim()) return;
  var url = URL.parse(href, ownerDocument.baseURI);
  if (!url || url.hostname === ownerDocument.location.hostname || /(^|\.)dotlineform\.com\.?$/.test(url.hostname)) return;
  var arrow = ownerDocument.createElement("span");
  arrow.className = "docsViewer__externalLinkArrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "\u202f↗\ufe0e";
  var cue = ownerDocument.createElement("span");
  cue.className = "visually-hidden";
  cue.textContent = " (external link)";
  link.append(arrow, cue);
}

export function mountDocsContentHtml(node, htmlText, options) {
  var settings = options || {};
  var mediaRoot = String(settings.mediaRoot || "").replace(/\/+$/, "");
  var viewerBaseUrl = String(settings.viewerBaseUrl || "");
  var template = node.ownerDocument.createElement("template");
  template.innerHTML = String(htmlText || "");
  template.content.querySelectorAll("[src], [href]").forEach(function (element) {
    ["src", "href"].forEach(function (attribute) {
      var value = element.getAttribute(attribute);
      if (!value) return;
      if (value.startsWith("docs-media:")) {
        if (!mediaRoot) throw new Error("Docs media root is not configured.");
        var suffix = value.slice("docs-media:".length);
        var parts = suffix.split("/");
        var mediaType = parts[0] === "workspace" ? parts[1] : parts[0] === "collections" ? parts[2] : "";
        if (!/^(img|svg|files|html|thumbs)$/.test(mediaType)
            || parts.length < (parts[0] === "workspace" ? 3 : 4)
            || parts.some(function (part) { return !part || part === "." || part === ".."; })) {
          throw new Error("Invalid Docs media identity.");
        }
        var url = mediaRoot + "/" + parts.map(encodeURIComponent).join("/");
        if (attribute === "src" && element.tagName === "IMG" && mediaType === "svg" && url.endsWith("-themed.svg")) {
          element.dataset.docsThemeSrc = url;
          applyDocumentImageTheme(element, node.ownerDocument.documentElement.dataset.theme || "light");
        } else {
          element.setAttribute(attribute, url);
        }
      } else if (attribute === "href" && element.tagName === "A" && value.startsWith("?doc=")) {
        if (!viewerBaseUrl) throw new Error("Docs viewer route is not configured.");
        var route = new URL(value, new URL(viewerBaseUrl, node.ownerDocument.baseURI));
        element.setAttribute(attribute, route.href);
      } else if (attribute === "href" && element.tagName === "A") {
        markExternalTextLink(element, value, node.ownerDocument);
      }
    });
  });
  node.replaceChildren(template.content);
}
