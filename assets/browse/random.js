(function () {
  const key = "ajin-random-visit-v1";
  const idleLimit = 30 * 60 * 1000;
  const current = document.body.dataset.pieceId;

  // Read again on each display and draw. Back/Forward can restore an old document.
  function visit(choices) {
    if (window.top !== window || document.visibilityState !== "visible") return choices;
    try {
      const now = Date.now();
      const raw = sessionStorage.getItem(key);
      let saved;
      try { saved = JSON.parse(raw); } catch (_) { /* Start fresh after invalid JSON. */ }
      const active = Number.isFinite(saved?.time) && saved.time <= now &&
        now - saved.time < idleLimit && Array.isArray(saved.seen) &&
        saved.seen.every(id => typeof id === "string");
      const seen = new Set(active ? saved.seen : []);
      if (current) seen.add(current);

      // Only the current rail decides eligibility. Never mark a destination before it opens.
      let pool = choices?.filter(id => !seen.has(id));
      if (pool && !pool.length) {
        seen.clear();
        if (current) seen.add(current);
        pool = choices;
      }
      sessionStorage.setItem(key, JSON.stringify({ time: now, seen: [...seen] }));
      return pool;
    } catch (_) {
      return choices; // Storage is optional, including on a failed write.
    }
  }

  if (current) {
    visit();
    window.addEventListener("pageshow", event => { if (event.persisted) visit(); });
    document.addEventListener("visibilitychange", () => visit());
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-random]");
    if (!link || event.defaultPrevented || event.button || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const choices = link.dataset.random.split(",").filter(id => id && id !== current);
    if (!choices.length) return;
    const pool = visit(choices);
    const slug = pool[Math.floor(Math.random() * pool.length)];
    const url = slug === "about" ? "/about/" : "/browse/" + encodeURIComponent(slug) + ".html";
    event.preventDefault();
    location.assign(url);
  });
}());

// The viewer loads this script alongside the native paging links.
(function () {
  const page = document.querySelector("main.surface");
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

  // Let the work keep horizontal gestures on its own drag and scroll surfaces.
  // Ordinary links and buttons still accept taps, including the paging rail.
  function ownsGesture(target) {
    if (target.closest('input,textarea,select,[contenteditable],video,audio,canvas,' +
        '[role="slider"],[draggable="true"],[data-frame],.leaflet-container,#worldMap,[data-no-viewer-swipe]')) return true;
    for (let node = target; node; node = node.parentElement) {
      const style = node.ownerDocument.defaultView.getComputedStyle(node);
      if (style.touchAction === "none" ||
          (node.scrollWidth > node.clientWidth + 1 && /auto|scroll/.test(style.overflowX))) return true;
    }
    return false;
  }

  const bound = new WeakSet();
  function bindSwipe(doc) {
    if (!doc || bound.has(doc)) return;
    bound.add(doc);
    let start = null;
    const reading = () => window.visualViewport?.scale > 1 || !doc.getSelection()?.isCollapsed;
    doc.addEventListener("touchstart", event => {
      start = null;
      if (event.touches.length !== 1 || event.defaultPrevented || reading() ||
          ownsGesture(event.target)) return;
      const { clientX: x, clientY: y } = event.touches[0];
      const screenX = x + (doc.defaultView.frameElement?.getBoundingClientRect().left || 0);
      if (screenX > 22 && screenX < innerWidth - 22) start = { x, y, time: event.timeStamp };
    }, { passive: true });
    doc.addEventListener("touchmove", event => {
      if (!start) return;
      const touch = event.touches[0];
      const x = Math.abs(touch.clientX - start.x);
      const y = Math.abs(touch.clientY - start.y);
      if (event.defaultPrevented || event.touches.length !== 1 || (y > 9 && y > x * 0.8)) start = null;
    }, { passive: true });
    doc.addEventListener("touchcancel", () => { start = null; });
    doc.addEventListener("touchend", event => {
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
  }

  // Touch events do not bubble out of a frame. Bind each same-origin document
  // once, including after a reload, without an overlay over the artwork.
  if (page.matches(".paper")) page.style.touchAction = "pan-y pinch-zoom";
  bindSwipe(document);
  for (const frame of page.querySelectorAll("iframe[data-browse-embed]")) {
    const bind = () => bindSwipe(frame.contentDocument);
    frame.addEventListener("load", bind);
    bind();
  }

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
