(() => {
  const memory = new Map();
  const key = id => 'ajin-like:' + id;
  function liked(id) {
    if (memory.has(id)) return memory.get(id);
    try { return localStorage.getItem(key(id)) === '1'; }
    catch (_) { return false; }
  }
  function paint() {
    for (const button of document.querySelectorAll('button[data-like]')) {
      button.setAttribute('aria-pressed', String(liked(button.dataset.like)));
    }
  }
  function emit(action, id) {
    if (window.ajinPieceEvent) return window.ajinPieceEvent(action, id);
    // Only the registered viewer frame may relay sink-free child actions.
    try {
      if (window.frameElement?.hasAttribute('data-browse-embed')) {
        window.parent.ajinPieceEvent?.(action, id);
      }
    } catch (_) { /* no cross-origin access */ }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented) return;
    const button = event.target.closest?.('button[data-like]');
    if (!button) return;
    const id = button.dataset.like;
    if (!/^[a-z0-9][a-z0-9-]{0,99}$/.test(id)) return;
    const value = !liked(id);
    try {
      if (value) localStorage.setItem(key(id), '1');
      else localStorage.removeItem(key(id));
      memory.delete(id);
    } catch (_) { memory.set(id, value); }
    paint();
    emit(value ? 'piece_like' : 'piece_unlike', id);
  });
  document.addEventListener('ajin:share-action', event => {
    const id = event.target.closest?.('.piece-engagement')?.querySelector('[data-like]')?.dataset.like;
    if (id) emit(event.detail, id);
  });
  function trackNavigation(event) {
    if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
    const control = event.target.closest?.('a[data-piece-action]');
    if (control) window.ajinPieceEvent?.(control.dataset.pieceAction);
  }
  // Capture before Random takes over the native click. Navigation stays native.
  document.addEventListener('click', trackNavigation, true);
  document.addEventListener('auxclick', trackNavigation, true);
  let viewed = null;
  function view() {
    paint();
    const current = document.querySelector('[data-piece-id]');
    const id = current?.dataset.pieceId;
    if (id && id !== viewed && window.ajinPieceEvent) {
      viewed = id;
      window.ajinPieceEvent?.('piece_view', id);
    }
  }
  window.addEventListener('storage', paint);
  window.addEventListener('pageshow', event => { if(event.persisted) { viewed = null; view(); } });
  new MutationObserver(records => {
    if (records.some(r => [...r.addedNodes].some(n => n.nodeType === 1 &&
          (n.matches('[data-piece-id], .piece-engagement') || n.querySelector('[data-piece-id], .piece-engagement'))))) view();
  }).observe(document.body, {childList: true, subtree: true});
  view();
})();
