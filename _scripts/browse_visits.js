// Compiled with the editorial list into /browse/rotation.js and the static Home page.
(function (plan) {
  "use strict";
  const {first, openers, releases, mix, intro, pair, titles} = plan;
  const eligible = new Set(first);
  const deep = new Set(plan.deep);
  const route = id => id === "about" ? "/about/" : "/browse/" + encodeURIComponent(id) + ".html";
  const title = id => titles[first.indexOf(id)];
  const historyKey = "ajin-reading-v1";
  const visitKey = "ajin-route-v1";
  const idle = 30 * 60 * 1000;

  function keepTogether(order) {
    // Preserve both editorial constraints even when only part of a group has been seen.
    const [leader, follower] = pair;
    const hasIntro = intro.every(id => order.includes(id));
    const hasPair = pair.every(id => order.includes(id));
    const list = order.filter(id => !(hasIntro && intro.includes(id)) && !(hasPair && id === follower));
    if (hasPair) {
      let i = list.indexOf(leader);
      if (i + 4 > list.length) {
        list.splice(i, 1);
        i = Math.max(0, list.length - 3);
        list.splice(i, 0, leader);
      }
      list.splice(i + 4, 0, follower);
    }
    if (hasIntro) {
      let pos = Math.max(1, order.indexOf(intro[0]));
      const start = list.indexOf(leader);
      if (hasPair && pos > start && pos <= start + 4) pos = start + 5;
      list.splice(pos, 0, ...intro);
    }
    return list;
  }

  function returning(history) {
    const seen = new Set(history.seen);
    const known = new Set(history.initial);
    const fresh = releases.filter(id => !known.has(id) && !seen.has(id));
    const easy = fresh.filter(id => !deep.has(id));
    const involved = fresh.filter(id => deep.has(id));
    const older = [...new Set([...mix, ...first])].filter(id =>
      !seen.has(id) && !fresh.includes(id) && !intro.includes(id) && !pair.includes(id));
    const lead = easy.find(id => openers.includes(id)) ||
      openers.find(id => !seen.has(id)) || easy[0] || older.find(id => !deep.has(id));
    const result = lead ? [lead] : [];
    for (const pool of [older, easy]) {
      if (pool.includes(lead)) pool.splice(pool.indexOf(lead), 1);
    }
    // Odd slots give new work space. Prefer a lighter old piece before the seventh stop.
    while (older.length && (result.length < 10 || easy.length || involved.length)) {
      const at = result.length + 1;
      if (involved.length && at >= 7 && (at - 7) % 8 === 0) result.push(involved.shift());
      else if (easy.length && at % 2 === 1) result.push(easy.shift());
      else {
        const i = at < 7 ? older.findIndex(id => !deep.has(id)) : 0;
        result.push(older.splice(Math.max(i, 0), 1)[0]);
      }
    }
    const ordered = new Set([...result, ...easy, ...involved]);
    for (const id of first) if (!seen.has(id)) ordered.add(id);
    // Keep visits useful even when the whole catalogue has been opened.
    if (!lead && ![...ordered].some(id => id !== "about")) {
      const oldest = history.seen.find(id => openers.includes(id));
      if (oldest) ordered.add(oldest);
    }
    for (const id of history.seen) ordered.add(id);
    return keepTogether([...ordered]);
  }

  function read(storage, key) {
    try { return JSON.parse(storage.getItem(key)); } catch (_) { return null; }
  }
  function ids(value) {
    return Array.isArray(value) ? [...new Set(value.filter(id => eligible.has(id)))] : [];
  }
  function apply(order, id) {
    const index = order.indexOf(id);
    const prev = document.querySelector('.paging a[rel="prev"]');
    const next = document.querySelector('.paging a[rel="next"]');
    const random = document.querySelector(".paging a[data-random]");
    if (!prev || !next || !random) return;
    // A stale document keeps its self-consistent static links until the next page.
    const pool = random.dataset.random.split(",");
    if (pool.length !== order.length - Number(index !== -1) ||
        pool.some(s => !eligible.has(s))) return;
    const before = order[index < 0 ? order.length-1 : (index+order.length-1) % order.length];
    const after = order[(index+1) % order.length];
    prev.href = route(before);
    next.href = route(after);
    prev.setAttribute("aria-label", "Previous, " + title(before));
    next.setAttribute("aria-label", "Next, " + title(after));
    random.href = route(order[(index+2) % order.length]);
    // Random retains its own equal-probability, session-only no-repeat policy.
    window.ajinVisitOrder = order.slice();
  }

  if (window.self !== window.top) return;
  const home = document.currentScript?.hasAttribute("data-home-visit");
  function display() {
    if (document.visibilityState !== "visible") return;
    // Only the initial Home load may choose a different landing page.
    // After an in-place turn the same document represents a permalink.
    const landing = home && !window.ajinTurn;
    const id = landing ? first[0] : document.body?.dataset.pieceId;
    if (!id) return;
    try {
      const now = Date.now();
      const prior = read(localStorage, historyKey);
      const session = read(sessionStorage, visitKey);
      const history = {initial: ids(prior?.initial), seen: ids(prior?.seen)};
      const active = session && Number.isFinite(session.time) && now >= session.time &&
        now - session.time < idle && history.initial.length;
      let order = active ? ids(session.order) : [];
      if (order.length) {
        // A deployment during a visit may remove works. Keep the surviving order.
        if (order.length < first.length) order = keepTogether([...new Set([...order, ...first])]);
      } else {
        order = history.seen.length && history.initial.length ? returning(history) : first;
      }
      if (!history.initial.length) history.initial = first;
      if (new Set(order).size !== first.length || !order.every(s => eligible.has(s))) return;
      const redirect = landing && order[0] !== id;
      if (!redirect && eligible.has(id)) history.seen = [...history.seen.filter(s => s !== id), id];
      localStorage.setItem(historyKey, JSON.stringify(history));
      sessionStorage.setItem(visitKey, JSON.stringify({time:now, order}));
      if (redirect) {
        // Never redirect a shared viewer, a full reader or an archive URL.
        location.replace(route(order[0]) + location.search + location.hash);
        return;
      }
      apply(order, id);
    } catch (_) {
      // Blocked or full storage leaves every static link intact.
    }
  }
  display();
  if (home) document.addEventListener("DOMContentLoaded", display, {once:true});
  window.addEventListener("pageshow", event => { if (event.persisted) display(); });
  document.addEventListener("visibilitychange", display);
  document.addEventListener("ajin:display", display);
})(/* PLAN */);
