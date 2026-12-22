function siteHome(link) {
  const destination = new URL(link.href, link.ownerDocument.baseURI);
  const site = destination.origin === location.origin ||
    destination.origin === "https://ajin.im" || destination.origin === "http://ajin.im";
  const home = destination.pathname === "/" || destination.pathname === "/index.html";
  return site && home;
}

function hideViewerHome(link) {
  const signature = link.closest(".colophon, .hf-mk, .made-by, .foot-made");
  if (signature && signature.querySelectorAll("a").length === 1 &&
      /^[\s·]*(?:made by\s+)?ajin\.im[\s↗]*$/i.test(signature.textContent)) {
    signature.style.display = "none";
    return;
  }
  // Credits and citations share a line with the signature in omen.ops and the sky over Seoul.
  const prefix = link.previousSibling;
  if (prefix?.nodeType === Node.TEXT_NODE) {
    prefix.textContent = prefix.textContent.replace(/\s*·\s*(?:made by\s*)?$/i, "");
  }
  link.style.display = "none";
}

function routeHomeLink(event) {
  const link = event.target.closest("a[href]");
  if (!link || !siteHome(link)) return;
  const destination = new URL(link.href, link.ownerDocument.baseURI);

  // The maker's link leaves the piece and returns to the containing site.
  // Resolve it against this preview's origin even if the original used ajin.im.
  link.href = location.origin + destination.pathname + destination.search + destination.hash;
  link.target = "_top";
}

function bindViewerFrame(frame) {
  const bind = () => {
    const embedded = frame.contentDocument;
    if (!embedded) return;
    if (frame.id === "piece" || frame.closest(".surface")) {
      embedded.documentElement?.setAttribute("data-browse-opening", "");
      for (const link of embedded.querySelectorAll("a[href]")) {
        if (siteHome(link)) hideViewerHome(link);
      }
    }
    embedded.addEventListener("click", routeHomeLink, true);
    embedded.addEventListener("auxclick", routeHomeLink, true);
  };
  frame.addEventListener("load", bind);
  bind();
}

document.querySelectorAll("iframe[data-browse-embed]").forEach(bindViewerFrame);
