(() => {
  function emit(action, id) {
    if (window.ajinPieceEvent) return window.ajinPieceEvent(action, id);
    // Only the registered viewer frame may relay sink-free child actions.
    try {
      if (window.frameElement?.hasAttribute('data-browse-embed')) {
        window.parent.ajinPieceEvent?.(action, id);
      }
    } catch (_) { /* no cross-origin access */ }
  }
  function trackShare(event) {
    const id = event.target.closest?.('.piece-engagement')?.dataset.shareId;
    if (id) emit(event.detail, id);
  }
  document.addEventListener('ajin:share-action', trackShare);
  // A control moved to a same-origin interactive footer keeps its original ID.
  function bindFooter(root) {
    const footer = root.querySelector('.interactive-with-footer > .piece-engagement');
    footer?.addEventListener('ajin:share-action', event => {
      if (footer.ownerDocument !== document) trackShare(event);
    });
  }
  bindFooter(document);
  document.addEventListener('ajin:mount', event => bindFooter(event.target));
  document.addEventListener('ajin:display', view);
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
    const current = document.querySelector('[data-piece-id]');
    const id = current?.dataset.pieceId;
    if (id && id !== viewed && window.ajinPieceEvent) {
      viewed = id;
      window.ajinPieceEvent?.('piece_view', id);
    }
  }
  window.addEventListener('pageshow', event => { if(event.persisted) { viewed = null; view(); } });
  new MutationObserver(records => {
    if (records.some(r => [...r.addedNodes].some(n => n.nodeType === 1 &&
          (n.matches('[data-piece-id], .piece-engagement') || n.querySelector('[data-piece-id], .piece-engagement'))))) view();
  }).observe(document.body, {childList: true, subtree: true});
  view();
})();
