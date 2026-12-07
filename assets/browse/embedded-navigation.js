function routeHomeLink(event) {
  const link = event.target.closest("a[href]");
  if (!link) return;

  const destination = new URL(link.href, link.ownerDocument.baseURI);
  const site = destination.origin === location.origin ||
    destination.origin === "https://ajin.im" || destination.origin === "http://ajin.im";
  const home = destination.pathname === "/" || destination.pathname === "/index.html";
  if (!site || !home) return;

  // The maker's link leaves the piece and returns to the containing site.
  // Resolve it against this preview's origin even if the original used ajin.im.
  link.href = location.origin + destination.pathname + destination.search + destination.hash;
  link.target = "_top";
}

for (const frame of document.querySelectorAll("iframe[data-browse-embed]")) {
  const bind = () => {
    const embedded = frame.contentDocument;
    if (!embedded) return;
    embedded.addEventListener("click", routeHomeLink, true);
    embedded.addEventListener("auxclick", routeHomeLink, true);
  };
  frame.addEventListener("load", bind);
  bind();
}
