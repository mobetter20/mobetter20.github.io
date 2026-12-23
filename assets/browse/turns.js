// The server-rendered opening and ordinary rail links work without this enhancement.
(async function () {
  const body = document.body;
  const rail = body.querySelector('.reader-rail');
  if (!rail || !window.Element.prototype.animate || !('inert' in HTMLElement.prototype)) return;
  const prev = rail.querySelector('[rel=prev]');
  const next = rail.querySelector('[rel=next]');
  const random = rail.querySelector('[data-random]');
  const initial = body.dataset.slug;
  const pageWidth = () => document.documentElement.clientWidth;
  const homeTitle = document.title;
  const bound = new WeakSet();
  let current = initial, drag = null, vertical = null, cleanup, serial = 0, ready = false;
  // The initial page is usable while catalogue data is in flight. If that
  // request fails, even touch turns can use the ordinary document links.
  bindDrag(document);
  const firstFrame = body.querySelector('iframe[data-browse-embed]');
  if (firstFrame) {
    const early = () => {
      const doc = firstFrame.contentDocument;
      if (!firstFrame.isConnected || ready) return;
      if (doc?.body && doc.URL !== 'about:blank') bindDrag(doc);
      else setTimeout(early,48);
    };
    early();
  }
  let data;
  try {
    const response = await fetch('/browse/turns.json', {cache:'no-cache', priority:'low'});
    if (!response.ok) return;
    data = await response.json();
  } catch { return; }
  const {sequence: first, pieces} = data;
  const count = first.length;
  // The visit planner owns the order. Read it again after each display,
  // visibility change or history restore. Storage can be disabled.
  const offset = (id, side) => {
    const order = window.ajinVisitOrder || first;
    const i = order.indexOf(id);
    return order[((i < 0 && side < 0 ? 0 : i) + side + count) % count];
  };
  // A rolling deploy can briefly serve a new catalogue with old wrappers.
  if (!pieces[initial] || pieces[offset(initial,1)]?.url !== next.pathname ||
      pieces[offset(initial,-1)]?.url !== prev.pathname ||
      random.dataset.random !== first.filter(id => id !== initial).join(',')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const conserve = () => navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType);
  const slots = new Map();
  const status = document.createElement('span');
  status.className = 'sr';
  status.setAttribute('role', 'status');
  rail.append(status);

  const position = x => 'translate3d(' + x + 'px,0,0)';

  function focusSlot(slot, active) {
    const {node, frame, id} = slot;
    if (!active) stopDots(slot);
    node.inert = !active;
    const target = frame || node;
    if (active) target.id = frame ? 'piece' : 'main';
    else target.removeAttribute('id');
    if (frame) {
      frame.name = active ? 'original' : '';
      const doc = frame.contentDocument;
      if (doc?.body && doc.URL !== 'about:blank') {
        doc.documentElement.toggleAttribute('data-viewer-paused', !active);
        if (id === 'a-long-way-back') frame.contentWindow.postMessage(active ? 'go' : 'stop', location.origin);
        doc.dispatchEvent(new CustomEvent('ajin:active', {detail:active}));
      }
    }
  }

  function stopDots(slot) {
    clearTimeout(slot.indicator);
    slot.dots?.remove();
    slot.dots = null;
  }

  const failureText = 'This piece couldn’t load.';
  const failureStatus = failureText + ' Try again.';

  // Start the clock on arrival, never while preloading a neighbour.
  function announceOpening(slot) {
    const {id, cover} = slot;
    status.textContent = slot.failed ? failureStatus : pieces[id].title;
    if (cover.hidden || slot.failed) return;
    slot.indicator = setTimeout(() => {
      if (current !== id || !cover.isConnected || cover.hidden || slot.failed) return;
      const dots = document.createElement('div');
      dots.className = 'load-dots';
      dots.setAttribute('aria-hidden','true');
      for (let i = 0; i < 3; i++) dots.append(document.createElement('i'));
      slot.dots = dots;
      cover.append(dots);
      status.textContent = 'Loading';
    },600);
  }

  function reveal(slot) {
    if (slot.cover.hidden || slot.failed) return;
    if (slot.dots && slot.id === current) status.textContent = pieces[slot.id].title + ' loaded.';
    stopDots(slot);
    slot.cover.hidden = true;
  }

  // Retry just this opening. The visitor already turned to it, so keep
  // both neighbours, the history entry and the recorded view intact.
  function offerRetry(slot) {
    const {id, cover} = slot;
    if (cover.hidden || !cover.isConnected || slot.failed) return;
    stopDots(slot);
    slot.failed = true;
    const group = document.createElement('div');
    group.className = 'load-error';
    const reason = document.createElement('p');
    reason.id = 'turn-error-' + id;
    reason.textContent = failureText;
    const retry = document.createElement('button');
    retry.setAttribute('aria-describedby',reason.id);
    retry.type = 'button';
    retry.textContent = 'Try again';
    retry.addEventListener('click', () => {
      if (current !== id) return;
      discard(slots.get(id));
      const fresh = mount(id,0);
      focusSlot(fresh,true);
      attach(fresh);
      announceOpening(fresh);
      fresh.node.focus({preventScroll:true});
    });
    cover.removeAttribute('aria-hidden');
    group.append(reason,retry);
    cover.append(group);
    if (current === id) status.textContent = failureStatus;
  }

  function attach(slot) {
    const {frame, node, cover} = slot;
    if (!frame || frame.isConnected) return;
    node.prepend(frame);
    bindViewerFrame(frame);
    bindPieceShare(node);
    const connect = () => {
      const doc = frame.contentDocument;
      if (!doc?.head || !doc.body || doc.URL === 'about:blank') return false;
      if (!bound.has(doc)) {
        if (doc.defaultView.performance.getEntriesByType('navigation')[0]?.responseStatus >= 400) {
          offerRetry(slot);
          return true;
        }
        const style = doc.createElement('style');
        style.textContent = 'html[data-viewer-paused] * {animation-play-state:paused!important}';
        doc.head.append(style);
        bindDrag(doc);
        focusSlot(slot, !node.inert);
      }
      // Do not wait for slow images below the fold to enable gestures or reveal text.
      const pendingImage = slot.id === 'wireless-charging' && !doc.querySelector('button img')?.complete;
      const pendingDrawing = slot.id === 'a-long-way-back' && !doc.querySelector('canvas[style*="visible"]');
      if (doc.readyState !== 'loading' && !pendingImage && !pendingDrawing &&
          !doc.querySelector('#ajin-e12-view[aria-busy]')) reveal(slot);
      return doc.readyState === 'complete' && cover.hidden;
    };
    frame.addEventListener('load', () => {
      if (!frame.contentDocument) offerRetry(slot);
      else connect();
    });
    const started = performance.now();
    const watch = () => {
      if (!node.isConnected || slot.failed || connect()) return;
      // A slow connection alone isn't an error. Keep waiting for the
      // load event, but let an existing document show if its own signal stalls.
      if (performance.now() - started > 10000 && frame.contentDocument?.body &&
          frame.contentDocument.URL !== 'about:blank') { reveal(slot); return; }
      slot.timer = setTimeout(watch,48);
    };
    watch();
  }

  function mount(id, side, original) {
    if (slots.has(id)) return slots.get(id);
    const piece = pieces[id];
    let node = original;
    if (!node) {
      const template = document.createElement('template');
      template.innerHTML = piece.html;
      node = template.content.firstElementChild;
    }
    const frame = node.querySelector('iframe[data-browse-embed]');
    const image = node.querySelector('.drawing img.whole');
    const cover = document.createElement('div');
    cover.className = 'turn-cover';
    // A title on the paper looks like the piece itself. Keep it in
    // the accessible labels and the status announcement only.
    cover.setAttribute('aria-hidden','true');
    cover.hidden = true;
    const slot = {id,node,frame,cover,side};
    slots.set(id, slot);
    node.dataset.turn = id;
    if (!original) {
      frame?.remove();
      focusSlot(slot, false);
      node.style.transform = position(side * pageWidth());
      if (frame || image) {
        cover.hidden = false;
        node.append(cover);
      }
      if (image) {
        image.fetchPriority = side ? 'low' : 'high';
        image.addEventListener('load',() => reveal(slot),{once:true});
        image.addEventListener('error',() => offerRetry(slot),{once:true});
      }
      rail.before(node);
      node.dispatchEvent(new Event('ajin:mount', {bubbles:true}));
      if (image?.complete && image.naturalWidth) reveal(slot);
      if (frame && piece.warm && !conserve() && !document.hidden) attach(slot);
    } else if (frame) {
      // Never detach the live initial frame. Reparenting restarts games.
      const connect = () => {
        const doc = frame.contentDocument;
        if (!doc?.body || doc.URL === 'about:blank') return false;
        bindDrag(doc);
        return true;
      };
      frame.addEventListener('load', connect);
      const watch = () => {
        if (node.isConnected && !connect()) slot.timer = setTimeout(watch, 48);
      };
      watch();
    }
    return slot;
  }

  function discard(slot) {
    stopDots(slot);
    clearTimeout(slot.timer);
    slot.node.remove();
    slots.delete(slot.id);
  }

  function prepare() {
    clearTimeout(cleanup);
    const left = offset(current,-1), right = offset(current,1);
    for (const slot of slots.values()) {
      if (slot.id !== current && slot.id !== left && slot.id !== right) discard(slot);
    }
    if (!conserve() && !document.hidden) {
      mount(left,-1);
      mount(right,1);
    }
    for (const slot of slots.values()) {
      slot.side = slot.id === current ? 0 : slot.id === left ? -1 : 1;
      slot.node.style.transform = position(slot.side * pageWidth());
    }
  }

  function move(dx) {
    for (const {node,side} of slots.values()) node.style.transform = position(side * pageWidth() + dx);
  }

  function settle(direction, dx) {
    const ms = reduced.matches ? 0 : Math.round(155 + 80 * Math.abs(direction + dx/pageWidth()));
    for (const slot of slots.values()) {
      const from = slot.side * pageWidth() + dx;
      slot.side -= direction;
      const to = slot.side * pageWidth();
      slot.node.style.transform = position(to);
      if (ms && from !== to && Math.min(Math.abs(from),Math.abs(to)) <= pageWidth()) {
        slot.animation = slot.node.animate([{transform:position(from)}, {transform:position(to)}],
          {duration:ms, easing:'cubic-bezier(.19,.72,.22,1)'});
      }
    }
    cleanup = setTimeout(prepare,ms);
  }

  function finish() {
    for (const slot of slots.values()) slot.animation?.cancel();
    prepare();
  }

  function display(id, home) {
    const piece = pieces[id];
    Object.assign(body.dataset, {slug:id,pieceId:id,pieceFormat:piece.format,pieceSurface:home?'home':piece.surface});
    document.title = home ? homeTitle : piece.title + ' · ajin.im';
    document.querySelector('link[rel=canonical]')?.remove();
    if (home || id === 'about') {
      const canonical = document.createElement('link');
      canonical.rel = 'canonical';
      canonical.href = 'https://ajin.im' + (home ? '/' : piece.url);
      document.head.append(canonical);
    }
    body.querySelector('.skip').href = slots.get(id).frame ? '#piece' : '#main';
    for (const [link,side,label] of [[prev,-1,'Previous'],[next,1,'Next']]) {
      const item = pieces[offset(id,side)];
      link.href = item.url;
      link.setAttribute('aria-label',label + ', ' + item.title);
    }
    random.href = pieces[offset(id,2)].url;
    random.dataset.random = first.filter(slug => slug !== id).join(',');
    announceOpening(slots.get(id));
    document.dispatchEvent(new CustomEvent('ajin:display',{detail:id}));
  }

  function turn(id, dx=0, restore=null) {
    if (!Object.hasOwn(pieces,id) || id === current) return false;
    if (!dx) {
      clearTimeout(cleanup);
      for (const slot of slots.values()) slot.animation?.cancel();
      for (const slot of slots.values()) {
        if (slot.id !== current && slot.id !== id && Math.abs(slot.side) > 1) discard(slot);
      }
    }
    drag = vertical = null;
    const side = id === offset(current,-1) ? -1 : 1;
    for (const slot of slots.values()) {
      if (slot.id !== current && slot.id !== id && slot.side === side) discard(slot);
    }
    const old = slots.get(current), target = mount(id,side);
    target.side = side;
    focusSlot(old,false);
    current = id;
    focusSlot(target,true);
    attach(target);
    if (!restore) history.pushState({turn:id, serial:++serial},'',pieces[id].url);
    else serial = restore.serial;
    display(id,restore?.home);
    settle(side,dx);
    return true;
  }

  function reserved(target) {
    if (target.closest('input,textarea,select,[contenteditable],video,audio,dialog,[role=slider],' +
        '[draggable=true],[data-frame],.leaflet-container,#worldMap,[data-no-viewer-swipe]')) return true;
    for (let el = target; el; el = el.parentElement) {
      const style = el.ownerDocument.defaultView.getComputedStyle(el);
      if (style.touchAction === 'none' || (style.overflowX.match(/auto|scroll/) &&
          el.scrollWidth > el.clientWidth + 1)) return true;
    }
    return false;
  }

  function cancel() {
    if (ready && drag?.moving) settle(0,drag.dx);
    drag = null;
  }

  // Observe only. A finger moving up needs room BELOW the reading position.
  // Check every scroller, including the outer sheet around a same-origin frame.
  function edges(target) {
    let top = true, bottom = true;
    for (let el = target; el; el = el.parentElement || el.ownerDocument.defaultView.frameElement) {
      const room = el.scrollHeight - el.clientHeight;
      if (room <= 1) continue;
      const doc = el.ownerDocument;
      if (el !== doc.scrollingElement && !/auto|scroll/.test(doc.defaultView.getComputedStyle(el).overflowY)) continue;
      if (el.scrollTop > 1) top = false;
      if (el.scrollTop < room - 1) bottom = false;
    }
    return {top, bottom};
  }

  function observeStart(target, start) {
    if (!window.ajinPieceEvent || document.hidden ||
        target.closest('button,[role=button],a:not(.enlarge),canvas,summary,.turn-cover,[inert]')) return null;
    const host = target.ownerDocument.defaultView.frameElement || target;
    if (!host.closest('main.surface:not([inert])')) return null;
    return {...start, target, id:current, ...edges(target)};
  }

  function observeEnd(e, start) {
    if (e.defaultPrevented || e.touches.length || e.changedTouches.length !== 1 ||
        e.target !== start.target || !e.target.isConnected || current !== start.id ||
        document.hidden || e.timeStamp - start.time > 700) return;
    const t = e.changedTouches[0];
    const dy = t.screenY - start.y;
    if (Math.abs(dy) < 60 || Math.abs(dy) < 2 * Math.abs(t.screenX - start.x)) return;
    const edge = dy < 0 ? 'bottom' : 'top';
    if (!start[edge] || !edges(e.target)[edge]) return;
    window.ajinPieceEvent?.(dy < 0 ? 'piece_swipe_up_no_scroll' : 'piece_swipe_down_no_scroll', start.id);
  }

  function bindDrag(doc) {
    if (bound.has(doc)) return;
    bound.add(doc);
    let blocked = 0;
    const reading = () => window.visualViewport?.scale > 1 || !doc.getSelection()?.isCollapsed;
    // Native scrolling can continue after the horizontal recognizer lets go.
    doc.addEventListener('scroll', () => { vertical = null; }, {capture:true, passive:true});
    doc.addEventListener('touchstart', e => {
      cancel();
      vertical = null;
      blocked = 0;
      if (e.touches.length !== 1 || reading() || e.defaultPrevented || reserved(e.target)) return;
      const t = e.touches[0];
      const x = t.clientX + (doc.defaultView.frameElement?.getBoundingClientRect().left || 0);
      if (x <= 21 || x >= pageWidth()-21) return;
      drag = {x:t.screenX,y:t.screenY,time:e.timeStamp,dx:0};
      vertical = observeStart(e.target, drag);
    }, {passive:true});
    doc.addEventListener('touchmove', e => {
      if (!drag && !vertical) return;
      if (e.touches.length !== 1 || e.defaultPrevented || reading()) {
        vertical = null;
        return cancel();
      }
      if (!drag) return;
      const t = e.touches[0];
      const dx = t.screenX - drag.x, dy = t.screenY - drag.y;
      if (!drag.moving) {
        if (Math.abs(dy) > 8 && Math.abs(dy)*1.35 > Math.abs(dx)) return cancel();
        if (Math.abs(dx) < 8 || Math.abs(dx) < 1.45*Math.abs(dy)) return;
        vertical = null;
        if (ready) finish();
        drag.moving = true;
      }
      if (e.cancelable) e.preventDefault();
      drag.dx = Math.max(-pageWidth(), Math.min(pageWidth(),dx));
      if (!ready) return;
      const side = dx < 0 ? 1 : -1;
      mount(offset(current,side),side);
      if (!reduced.matches) move(drag.dx);
    }, {passive:false});
    doc.addEventListener('touchcancel', () => { vertical = null; cancel(); });
    doc.addEventListener('touchend', e => {
      if (vertical && !reading()) observeEnd(e, vertical);
      vertical = null;
      const start = drag;
      drag = null;
      if (!start?.moving) return;
      if (e.cancelable) e.preventDefault();
      blocked = performance.now()+280;
      const dx = start.dx;
      if (e.touches.length || reading() || Math.abs(dx) < (e.timeStamp-start.time < 260 ? 34 : pageWidth()*.23)) {
        if (ready) settle(0,dx);
        return;
      }
      window.ajinPieceEvent?.(dx < 0 ? 'piece_swipe_next' : 'piece_swipe_previous');
      if (ready) turn(offset(current, dx < 0 ? 1 : -1),dx);
      else location.assign((dx < 0 ? next : prev).href);
    }, {passive:false});
    doc.addEventListener('click', e => {
      if (e.detail && performance.now() < blocked && e.sourceCapabilities?.firesTouchEvents) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },true);
  }

  history.replaceState({...history.state,turn:initial,serial,home:body.dataset.pieceSurface==='home'},'');
  window.addEventListener('popstate',e => {
    if (pieces[e.state?.turn]) turn(e.state.turn,0,e.state);
  });
  body.classList.add('turning');
  mount(current,0,body.querySelector('main.surface'));
  ready = true;
  rail.addEventListener('click',e => {
    const link = e.target.closest('[rel=prev],[rel=next]');
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (turn(offset(current,link === prev ? -1 : 1))) e.preventDefault();
  });
  let width = pageWidth();
  window.addEventListener('resize',() => {
    if (width !== pageWidth()) { width=pageWidth(); drag=vertical=null; finish(); }
  });
  document.addEventListener('visibilitychange',() => {
    vertical = null;
    if (!document.hidden && !drag) finish();
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey ||
        !['ArrowLeft','ArrowRight'].includes(e.key) || reserved(e.target)) return;
    e.preventDefault();
    (e.key === 'ArrowRight' ? next : prev).click();
  });
  window.ajinTurn = turn;
  window.addEventListener('pageshow',e => { if (e.persisted && !drag) finish(); });
  if (document.readyState === 'complete') prepare();
  else window.addEventListener('load',() => { if (!drag && !cleanup) prepare(); },{once:true});
})();
