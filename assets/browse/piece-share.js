// Keep the full iframe size. Move the viewer's existing Share control only
// when the piece provides a safe place. Otherwise leave it after the frame.
function bindPieceShare(root) {
  const frame = root.querySelector('.interactive-with-footer > iframe[data-browse-embed]');
  const group = root.querySelector('.interactive-with-footer > .piece-engagement');
  if (!frame || !group) return;
  const slug = group.dataset.shareId;
  const slots = {
    'instrument-questions': ['.back-link', 'pair'],
    'skip-silence': ['#history #again', 'pair', 'dark'],
    'an-accidental-education': ['#end footer', 'append'],
    'manage-grudges': ['footer', 'append'],
    'instrument-deadend': ['#done #again', 'restart', 'dark'],
    'instrument-debug-u': ['#out .actions', 'append', 'dark'],
    'instrument-label': ['#app', 'below'],
    'unobstructed-views': ['main', 'tail'],
    'a-life-in-seasons': ['main', 'tail'],
    'comfort-engineering': ['main', 'tail', 'dark'],
    'obm-apparatus-4795': ['main', 'tail', 'dark'],
    'obm-apparatus-4796': ['main', 'tail', 'dark'],
    'take-out-earbud': ['main', 'tail'],
    'felt-time': ['main', 'tail'],
    'shelf-life': ['main', 'tail'],
    'little-moon': ['main', 'tail', 'dark'],
    'running-to-the-moon': ['main', 'tail', 'dark'],
    'bird-to-bird': ['main', 'tail'],
    'metro-match-daily': ['footer', 'append', 'dark'],
    'idle-mode': ['.sources', 'aside'],
    'personal-boundaries': ['#message', 'aside'],
    'the-shape-of-us': ['.controls', 'append'],
    'take-a-breath': ['#math-toggle', 'pair', 'dark'],
    'perch-chat': ['footer', 'append', 'dark'],
    'outlook-on-life': ['#action', 'slice', 'dark'],
    'wireless-charging': ['main', 'tail']
  };
  // Future pieces can supply an explicit end slot without a per-slug adapter.
  const [selector, placement, dark] = slots[slug] || ['[data-piece-share-slot]', 'append'];
  function place() {
    const doc = frame.contentDocument;
    if (!doc || doc === group.ownerDocument || doc.URL === 'about:blank' || doc.readyState !== 'complete') return;
    const anchor = doc.querySelector(selector);
    if (!anchor) return;
    const style = doc.createElement('style');
    const onDark = dark || anchor.dataset.pieceShareSlot === 'dark';
    style.textContent = `
      #send-piece { display: flex; align-items: center; flex: 0 0 44px; width: 44px; min-height: 44px; padding: 0; margin: 0; }
      #send-piece[hidden], #send-piece button[hidden] { display: none; }
      #send-piece .share-button {
        box-sizing: border-box; display: inline-grid; place-items: center; min-width: 44px;
        width: 44px; height: 44px; min-height: 44px; flex: none; padding: 0; margin: 0;
        color: ${onDark ? '#fff9ef' : '#292622'}; --share-red: ${onDark ? '#ed907b' : '#8d3e2c'};
        cursor: pointer; background: transparent; border: 0; box-shadow: none; border-radius: 5px;
      }
      #send-piece button:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
      #send-piece svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-linejoin: round; stroke-linecap: round; }
      #send-piece .share-status:not(:empty), #send-piece .share-url {
        position: fixed; z-index: 100; bottom: 52px; right: 10px; margin: 0; padding: 8px;
        background: #fffefa; color: #292622; border: 1px solid #aaa; font: 14px/1.35 system-ui,sans-serif;
      }
      #send-piece .share-status { pointer-events:none; }
      #send-piece .share-url { width: min(260px,90vw); font-size: 16px; }
      #send-piece:has(.share-url) .share-status { bottom: 92px; }
    `;
    const row = doc.createElement('div');
    group.id = 'send-piece';
    if (placement === 'tail') {
      // Normal document flow keeps variable-height art and scrolling games intact.
      style.textContent += '#send-piece { margin-left: auto; }';
      anchor.append(group);
    } else if (placement === 'aside') {
      row.className = 'share-aside';
      style.textContent += '.share-aside{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center}';
      anchor.before(row);
      row.append(anchor, group);
    } else if (placement === 'slice') {
      row.className = 'last-bite';
      style.textContent += `
        .last-bite { display: flex; background: var(--accent); align-items: center; }
        .last-bite #action { flex: 1; }
        .last-bite:not(:has(#cutlery[href="#repeat"])) #send-piece { display: none; }
        .last-bite #send-piece .share-button { --share-red: #fff9ef; }
      `;
      anchor.before(row);
      row.append(anchor, group);
    } else if (placement === 'pair') {
      row.className = 'share-pair';
      style.textContent += `
        .share-pair { width: 100%; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
        .share-pair > :first-child { grid-column: 2; }
        .share-pair > #send-piece { grid-column: 3; justify-self: end; }
      `;
      if (slug === 'instrument-questions') {
        style.textContent += `
          .share-pair { margin-top: 12px; width: calc(100% + 26px); }
          .share-pair a.back-link { margin: 0; }
          @media(max-height:470px) { .share-pair { margin-top: 3px; } body[data-instrument="questions"] { padding-bottom: 0; } }
        `;
      }
      anchor.before(row);
      row.append(anchor, group);
    } else if (placement === 'restart') {
      row.className = 'restart-share';
      style.textContent += `
        #done:not(.lengthy) .restart-share { display: flex; justify-content: space-between; align-items: center; margin-right: -9px; }
        #done.lengthy .restart-share { display: contents; }
        #done.lengthy #send-piece { grid-column: 2; justify-self: end; }
      `;
      anchor.before(row);
      row.append(anchor, group);
    } else if (placement === 'below') {
      style.textContent += `
        body { display: flex; flex-direction: column; padding-bottom: 0; }
        body > main { margin: 0 auto; width: 100%; flex: none; }
        #send-piece { align-self: flex-end; margin: auto -8px 0 0; }
        #app:is(.choose,.reply) ~ #send-piece { display: none; }
      `;
      doc.body.append(group);
    } else {
      if (slug === 'the-shape-of-us') {
        style.textContent += '.controls { gap: clamp(6px,4vw,24px); }';
      } else if (slug === 'metro-match-daily') {
        style.textContent += 'footer { display:flex; align-items:center; gap:8px; } footer>:first-child { flex:1; }';
      } else if (slug === 'an-accidental-education') {
        style.textContent += '#end footer{gap:8px;justify-content:flex-start} #end footer button:nth-child(2){margin-left:auto}';
      } else if (slug === 'manage-grudges') {
        style.textContent += 'footer{gap:7px} footer > span{margin-right:auto} footer > button{min-width:44px}';
      } else if (slug === 'instrument-debug-u') {
        style.textContent += '#out .actions{align-items:center} #out .actions #send-piece{margin-right:-6px}';
      }
      anchor.append(group);
    }
    style.textContent += '#send-piece .share-button::after, #send-piece .share-button::before { content:none; }';
    doc.head.append(style);
    frame.parentElement.removeAttribute('tabindex');
  }
  frame.addEventListener('load', place);
  place();
}
bindPieceShare(document);
