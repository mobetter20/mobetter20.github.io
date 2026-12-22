/*
 * Shared site script for ajin.im.
 *   1. Opens every link in a new tab (skips in-page #anchors). Always runs.
 *   2. Loads GA4 analytics (reuses the existing property; respects ?notrack).
 */

/* 1. New-tab links — independent of analytics, so it runs even under ?notrack. */
(function () {
  function retarget() {
    var links = document.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#' || a.target) continue; // skip in-page anchors + explicit targets
      a.target = '_blank';
      if (!a.rel) a.rel = 'noopener noreferrer';
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', retarget);
  } else {
    retarget();
  }
}());

/* 2. GA4 analytics loader. Production only, excluding known test contexts. */
(function () {
  // Origin and automation gates are not preferences. ?track never overrides them.
  var origin = window.location.origin;
  if ((origin !== 'https://ajin.im' && origin !== 'http://ajin.im') || navigator.webdriver) return;

  // Self-exclusion: ?notrack wins if both flags are present. Storage failures are
  // private-by-default: most importantly, a failed opt-out must not leak this visit.
  var params = new URLSearchParams(window.location.search);
  try {
    if (params.has('notrack')) {
      localStorage.setItem('_notrack', '1');
      return;
    }
    if (params.has('track')) localStorage.removeItem('_notrack');
    if (localStorage.getItem('_notrack')) return;
  } catch (_) {
    return;
  }

  // The top-level viewer owns the piece view and embedded actions.
  if (window.frameElement && window.frameElement.hasAttribute('data-browse-embed')) return;

  var measurementId = 'G-60PV5XGMSX';

  if (!measurementId) {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  var tag = document.createElement('script');
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  tag.async = true;
  document.head.appendChild(tag);

  // Keep the normal page_view stream unchanged. The separate piece view
  // gives actions an apples-to-apples denominator without double page views.
  if (window.self === window.top) {
    var allowed = new Set(['piece_view',
      'piece_share_request', 'piece_copy_link', 'piece_previous', 'piece_random',
      'piece_next', 'piece_swipe_next', 'piece_swipe_previous', 'piece_continue_reading',
      'piece_swipe_up_no_scroll', 'piece_swipe_down_no_scroll']);
    window.ajinPieceEvent = function (name, expectedId) {
      if (!allowed.has(name)) return;
      try { if (localStorage.getItem('_notrack')) return; } catch (_) { return; }
      var piece = document.querySelector('[data-piece-id]');
      if (!piece) return;
      var p = piece.dataset;
      if (expectedId && expectedId !== p.pieceId) return;
      if (![p.pieceId, p.pieceFormat, p.pieceSurface]
          .every(function (value) { return /^[a-z0-9][a-z0-9-]{0,99}$/.test(value || ''); })) return;
      window.gtag('event', name, {
        piece_id: p.pieceId, piece_format: p.pieceFormat, piece_surface: p.pieceSurface,
        transport_type: 'beacon'
      });
    };
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
}());
