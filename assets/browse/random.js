(function () {
  const key = "ajin-random-visit-v1";
  const idleLimit = 30 * 60 * 1000;
  let current = document.body.dataset.pieceId;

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
    document.addEventListener("ajin:display", () => {
      current = document.body.dataset.pieceId;
      visit();
    });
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
    if (!window.ajinTurn?.(slug)) location.assign(url);
  });
}());
