function chooseRandom(event) {
  const link = event.target.closest("a[data-random]");
  if (!link || event.defaultPrevented || event.button || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;
  const choices = link.dataset.random.split(",").filter(Boolean);
  if (!choices.length) return;
  event.preventDefault();
  const slug = choices[Math.floor(Math.random() * choices.length)];
  location.assign("/browse/" + encodeURIComponent(slug) + ".html");
}

document.addEventListener("click", chooseRandom);

// The viewer loads this script alongside the native paging links.
(function () {
  const page = document.querySelector("main.surface.paper");
  const next = document.querySelector('.paging a[rel="next"]');
  const previous = document.querySelector('.paging a[rel="prev"]');
  if (!page || !next || !previous || !navigator.maxTouchPoints) return;

  // Only animate a page reached by a swipe. Normal links and history stay native.
  const key = "ajin-swipe-arrival";
  try {
    const arrival = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (arrival && arrival.url === location.href && Date.now() - arrival.time < 5000 &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      page.animate([
        { transform: "translateX(" + (arrival.next ? 32 : -32) + "px)", opacity: 0.65 },
        { transform: "none", opacity: 1 }
      ], { duration: 155, easing: "ease-out" });
    }
  } catch (_) { /* Storage and animation are optional. */ }

  page.style.touchAction = "pan-y pinch-zoom";
  let start = null;
  const reading = () => window.visualViewport?.scale > 1 || !getSelection().isCollapsed;
  page.addEventListener("touchstart", event => {
    start = null;
    if (event.touches.length !== 1 || reading() ||
        event.target.closest("button,input,select,textarea,a:not(.enlarge),[contenteditable]")) return;
    const { clientX: x, clientY: y } = event.touches[0];
    if (x > 22 && x < innerWidth - 22) start = { x, y, time: event.timeStamp };
  }, { passive: true });
  page.addEventListener("touchmove", event => {
    if (!start) return;
    const touch = event.touches[0];
    const x = Math.abs(touch.clientX - start.x);
    const y = Math.abs(touch.clientY - start.y);
    if (event.touches.length !== 1 || (y > 9 && y > x * 0.8)) start = null;
  }, { passive: true });
  page.addEventListener("touchcancel", () => { start = null; });
  page.addEventListener("touchend", event => {
    const from = start;
    start = null;
    if (!from || event.touches.length || reading() || event.defaultPrevented) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - from.x;
    const dy = touch.clientY - from.y;
    const elapsed = event.timeStamp - from.time;
    if (elapsed > 720 || Math.abs(dx) < (elapsed < 270 ? 34 : 54) ||
        Math.abs(dx) < 1.8 * Math.abs(dy)) return;
    if (event.cancelable) event.preventDefault();
    const url = (dx < 0 ? next : previous).href;
    try {
      sessionStorage.setItem(key, JSON.stringify({ url, next: dx < 0, time: Date.now() }));
    } catch (_) {}
    window.ajinPieceEvent?.(dx < 0 ? "piece_swipe_next" : "piece_swipe_previous");
    location.assign(url);
  }, { passive: false });

  // Read just the adjacent markup in inert templates. Never execute or load
  // the embedded pieces. Let the browser choose one matching image per cartoon.
  async function warm(link) {
    if (link.origin !== location.origin || !/^\/browse\/[a-z0-9-]+\.html$/.test(link.pathname)) return;
    try {
      const response = await fetch(link.href, { priority: "low" });
      if (!response.ok) return;
      const template = document.createElement("template");
      template.innerHTML = await response.text();
      const art = template.content.querySelector("main.paper .drawing img.whole");
      if (!art) return;
      const image = new Image();
      image.fetchPriority = "low";
      image.sizes = art.sizes;
      image.srcset = art.srcset;
      image.src = art.getAttribute("src");
    } catch (_) { /* Navigation still works without a warm cache. */ }
  }
  window.addEventListener("load", () => {
    if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType) ||
        document.visibilityState !== "visible") return;
    warm(next);
    warm(previous);
  }, { once: true });
}());
