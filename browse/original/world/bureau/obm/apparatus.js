/* Observatory of Behavioral Mechanics — apparatus engine (kit)
 * Reusable coupled-oscillator apparatus. Post #2 = swap the JSON config.
 *
 * Usage (CSP-safe, no inline executable script):
 *   <figure data-apparatus aria-label="...">
 *     <script type="application/json" class="obm-config">{ ...config... }</script>
 *   </figure>
 *
 * Config shape:
 *   parties:      [{id,label,rgb}, {id,label,rgb}]   (rgb = "r,g,b")
 *   physics:      {th0, wc, wb, wbMin, wbMax}
 *   button:       string   (the one move)
 *   method:       string   (helper text beside the button)
 *   couplingLabel:string
 *   initialTrans: string
 *   translations: {toB, bCarry, toA, aCarry}   (HTML strings)
 *   canvasBg:     "#0A1322"
 *   canvasAria:   string
 *
 * The live transfer is GATED behind the button: on load the apparatus shows only
 * the static initial state (party a held aside) so the press is the one clear move.
 */
(function () {
  'use strict';

  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function mountCoupled(root, cfg) {
    if (!root || root.getAttribute('data-mounted')) return;
    root.setAttribute('data-mounted', '1');
    cfg = cfg || {};
    var parties = cfg.parties || [
      { id: 'a', label: 'party a', rgb: '77,169,255' },
      { id: 'b', label: 'party b', rgb: '242,180,90' }
    ];
    var A = parties[0], B = parties[1];
    var ph = cfg.physics || {};
    var T = cfg.translations || {};

    /* ---- DOM ---- */
    var stage = el('div', 'obm-stage');
    var cv = document.createElement('canvas');
    cv.className = 'obm-canvas';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', cfg.canvasAria || 'Two coupled bodies on a shared beam; energy transfers between them.');
    stage.appendChild(cv);

    var controls = el('div', 'obm-controls');
    var btn = el('button', 'obm-btn', cfg.button || 'displace one party');
    btn.type = 'button';
    controls.appendChild(btn);
    if (cfg.method) controls.appendChild(el('span', 'obm-help', cfg.method));

    var trans = el('div', 'obm-trans', cfg.initialTrans || '');
    trans.setAttribute('aria-live', 'polite');

    var read = el('div', 'obm-read');
    function meter(p) {
      var m = el('div', 'obm-meter');
      var lab = el('div', 'obm-meter-lab');
      var name = el('span', null, p.label);
      name.style.color = 'rgb(' + p.rgb + ')';
      var val = el('span', 'obm-meter-val', '0%');
      lab.appendChild(name); lab.appendChild(val);
      var bar = el('div', 'obm-bar');
      var fill = el('i');
      fill.style.background = 'rgb(' + p.rgb + ')';
      bar.appendChild(fill);
      m.appendChild(lab); m.appendChild(bar);
      return { m: m, val: val, fill: fill };
    }
    var mA = meter(A), mB = meter(B);

    var coup = el('div', 'obm-coup');
    var slider = document.createElement('input');
    slider.type = 'range';
    slider.min = ph.wbMin != null ? ph.wbMin : 0.25;
    slider.max = ph.wbMax != null ? ph.wbMax : 0.75;
    slider.step = 0.01;
    slider.value = ph.wb != null ? ph.wb : 0.5;
    slider.setAttribute('aria-label', cfg.couplingLabel || 'coupling');
    coup.appendChild(el('span', null, cfg.couplingLabel || 'coupling'));
    coup.appendChild(el('span', null, 'weak'));
    coup.appendChild(slider);
    coup.appendChild(el('span', null, 'strong'));
    coup.appendChild(el('span', 'obm-clamp', 'calibrated range'));

    read.appendChild(mA.m); read.appendChild(mB.m); read.appendChild(coup);

    root.appendChild(stage);
    root.appendChild(controls);
    root.appendChild(trans);
    root.appendChild(read);

    /* ---- sim ---- */
    var ctx = cv.getContext('2d');
    var dpr = 1;
    var W = 560, H = 240, pax, pbx, py = 42, L = 140;
    function setup() {
      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1)); // recompute each layout pass (zoom / cross-display)
      W = cv.clientWidth || 560;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pax = W / 2 - 70; pbx = W / 2 + 70;
    }

    var th0 = ph.th0 != null ? ph.th0 : 0.5;
    var wc = ph.wc != null ? ph.wc : 2.4;
    var wb = parseFloat(slider.value);
    var t0 = performance.now() / 1000;
    var state = '', running = false, raf = null;
    var trA = [], trB = [], MAX = 46;

    function stop() { running = false; if (raf) cancelAnimationFrame(raf); }
    function startLoop() { if (!running && !REDUCE) { running = true; raf = requestAnimationFrame(frame); } }

    slider.addEventListener('input', function () { wb = parseFloat(slider.value); });
    btn.addEventListener('click', function () {
      t0 = performance.now() / 1000; trA = []; trB = []; state = '';
      if (REDUCE) {
        render(0, th0, 0, 1, false);              // reduced-motion: show the outcome statically, no animation
        if (T.bCarry) trans.innerHTML = T.bCarry;
        return;
      }
      trans.innerHTML = cfg.initialTrans || trans.innerHTML;
      startLoop();
    });

    function setTrans(s) {
      if (s === state || !T[s]) return;
      state = s;
      trans.style.opacity = 0;
      setTimeout(function () { trans.innerHTML = T[s]; trans.style.opacity = 1; }, 160);
    }

    // Canvas instrument strokes are deliberately LIGHT blue-greys (not the page palette,
    // whose hairlines are dark) so thin lines read on the dark canvas. Tuned, not arbitrary.
    function grid() {
      ctx.strokeStyle = 'rgba(120,145,190,0.09)';
      ctx.lineWidth = 1;
      var x, y;
      for (x = (W / 2) % 28; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (y = 12; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }
    function trail(tr, rgb) {
      ctx.lineCap = 'round';
      for (var i = 1; i < tr.length; i++) {
        var a = (i / tr.length) * 0.5;
        ctx.strokeStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
        ctx.lineWidth = 2.6 * (i / tr.length) + 0.4;
        ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
      }
    }
    function bob(x, y, rgb, e) {
      ctx.save();
      ctx.shadowColor = 'rgba(' + rgb + ',0.9)';
      ctx.shadowBlur = 11 + 24 * e;
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.beginPath(); ctx.arc(x, y, 10.5, 0, 7); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(x - 3.3, y - 3.6, 2.4, 0, 7); ctx.fill();
    }
    function render(th1, th2, EA, EB, push) {
      var ax = pax + L * Math.sin(th1), ay = py + L * Math.cos(th1);
      var bx = pbx + L * Math.sin(th2), by = py + L * Math.cos(th2);
      if (push) { trA.push({ x: ax, y: ay }); trB.push({ x: bx, y: by }); if (trA.length > MAX) { trA.shift(); trB.shift(); } }
      ctx.fillStyle = cfg.canvasBg || '#0A1322';
      ctx.fillRect(0, 0, W, H);
      grid();
      ctx.strokeStyle = 'rgba(150,170,205,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pax - 26, py); ctx.lineTo(pbx + 26, py); ctx.stroke();
      ctx.fillStyle = 'rgba(150,170,205,0.6)';
      ctx.beginPath(); ctx.arc(pax, py, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(pbx, py, 2.5, 0, 7); ctx.fill();
      trail(trA, A.rgb); trail(trB, B.rgb);
      ctx.strokeStyle = 'rgba(200,212,235,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(pax, py); ctx.lineTo(ax, ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pbx, py); ctx.lineTo(bx, by); ctx.stroke();
      bob(ax, ay, A.rgb, EA); bob(bx, by, B.rgb, EB);
      mA.fill.style.width = (EA * 100) + '%'; mB.fill.style.width = (EB * 100) + '%';
      mA.val.textContent = Math.round(EA * 100) + '%'; mB.val.textContent = Math.round(EB * 100) + '%';
    }
    function frame(now) {
      if (!running) return;
      var t = now / 1000 - t0;
      var c = Math.cos(wb * t), s = Math.sin(wb * t);
      var th1 = th0 * c * Math.cos(wc * t), th2 = th0 * s * Math.sin(wc * t);
      var EA = c * c, EB = s * s;
      render(th1, th2, EA, EB, true);
      if (t > 0.4) {
        if (EA > 0.72) setTrans('aCarry');
        else if (EB > 0.72) setTrans('bCarry');
        else setTrans((s * c) > 0 ? 'toB' : 'toA');
      }
      raf = requestAnimationFrame(frame);
    }

    setup();
    // On load show only the static initial state (party a held aside, b at rest);
    // the live transfer is the payoff of pressing the button — the one clear move.
    render(th0, 0, 1, 0, false);

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { setup(); if (!running) render(th0, 0, 1, 0, false); }, 150);
    });

    // Recompute backing-store resolution when devicePixelRatio changes (zoom / cross-display move).
    function watchDPR() {
      if (!window.matchMedia) return;
      var mq = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
      var handler = function () { setup(); if (!running) render(th0, 0, 1, 0, false); watchDPR(); };
      if (mq.addEventListener) mq.addEventListener('change', handler, { once: true });
    }
    watchDPR();

    // Pause the loop when the figure is offscreen; resume (without a time-jump) on return.
    if (window.IntersectionObserver) {
      var wasRunning = false, pauseAt = 0;
      new IntersectionObserver(function (entries) {
        var vis = entries[0] && entries[0].isIntersecting;
        if (!vis && running) { wasRunning = true; pauseAt = performance.now() / 1000; stop(); }
        else if (vis && wasRunning) { wasRunning = false; t0 += performance.now() / 1000 - pauseAt; startLoop(); }
      }, { threshold: 0 }).observe(stage);
    }
  }

  /* ============================================================
   * Apparatus 4795 — hysteresis (loading and return)
   * A member is loaded past its elastic limit; when the load is
   * removed it follows a different path back and comes to rest at
   * a residual deformation. Below the limit the return retraces
   * the departure (no residue). Standard elastic–plastic model.
   * ============================================================ */
  function mountHysteresis(root, cfg) {
    if (!root || root.getAttribute('data-mounted')) return;
    root.setAttribute('data-mounted', '1');
    cfg = cfg || {};
    var M = cfg.member || { label: 'the bond', rgb: '77,169,255' };
    var R = cfg.residual || { label: 'residual set', rgb: '242,180,90' };
    var ph = cfg.physics || {};
    var T = cfg.translations || {};

    var E = ph.E != null ? ph.E : 2.5;              // elastic modulus (slope of the elastic line)
    var YLD = ph.yield != null ? ph.yield : 0.35;   // yield load, as a fraction of max
    var HRD = ph.H != null ? ph.H : 0.85;           // plastic hardening slope (past yield)
    var Ldef = ph.loadDefault != null ? ph.loadDefault : 1.0;
    var Lmin = ph.loadMin != null ? ph.loadMin : 0.1;
    var Lmax = ph.loadMax != null ? ph.loadMax : 1.0;

    var yieldX = YLD / E;
    function deform(L) { return L <= YLD ? L / E : yieldX + (L - YLD) / HRD; }
    var Xmax = deform(Lmax);

    /* ---- DOM (same shell vocabulary as the coupled engine) ---- */
    var stage = el('div', 'obm-stage');
    var cv = document.createElement('canvas');
    cv.className = 'obm-canvas';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', cfg.canvasAria || 'A member under load beside its load-deformation plot. When the load is removed the member follows a different path back and rests at a residual deformation.');
    stage.appendChild(cv);

    var controls = el('div', 'obm-controls');
    var btn = el('button', 'obm-btn', cfg.button || 'remove the load');
    btn.type = 'button';
    controls.appendChild(btn);
    if (cfg.method) controls.appendChild(el('span', 'obm-help', cfg.method));

    var trans = el('div', 'obm-trans', cfg.initialTrans || '');
    trans.setAttribute('aria-live', 'polite');

    var read = el('div', 'obm-read');
    function meter(p) {
      var m = el('div', 'obm-meter');
      var lab = el('div', 'obm-meter-lab');
      var name = el('span', null, p.label);
      name.style.color = 'rgb(' + p.rgb + ')';
      var val = el('span', 'obm-meter-val', '0%');
      lab.appendChild(name); lab.appendChild(val);
      var bar = el('div', 'obm-bar');
      var fill = el('i');
      fill.style.background = 'rgb(' + p.rgb + ')';
      bar.appendChild(fill);
      m.appendChild(lab); m.appendChild(bar);
      return { val: val, fill: fill, m: m };
    }
    var mLoad = meter({ label: cfg.loadLabel || 'applied load', rgb: M.rgb });
    var mRes = meter(R);

    var coup = el('div', 'obm-coup');
    var slider = document.createElement('input');
    slider.type = 'range';
    slider.min = Lmin; slider.max = Lmax; slider.step = 0.01; slider.value = Ldef;
    slider.setAttribute('aria-label', cfg.loadLabel || 'applied load');
    coup.appendChild(el('span', null, cfg.loadLabel || 'applied load'));
    coup.appendChild(el('span', null, 'light'));
    coup.appendChild(slider);
    coup.appendChild(el('span', null, 'heavy'));
    coup.appendChild(el('span', 'obm-clamp', 'calibrated range'));

    read.appendChild(mLoad.m); read.appendChild(mRes.m); read.appendChild(coup);

    root.appendChild(stage);
    root.appendChild(controls);
    root.appendChild(trans);
    root.appendChild(read);

    /* ---- sim ---- */
    var ctx = cv.getContext('2d');
    var dpr = 1, W = 560, Hc = 240;
    function setup() {
      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1)); // recompute each layout pass (zoom / cross-display)
      W = cv.clientWidth || 560;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(Hc * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var Lpeak = parseFloat(slider.value);
    var u = 1;                       // fraction of peak load still applied (1 = loaded, 0 = removed)
    var running = false, raf = null, t0 = 0, state = '';
    var DUR = 1.1;                   // seconds for the unload animation

    function curLoad() { return Lpeak * u; }
    function curX() { return deform(Lpeak) - Lpeak * (1 - u) / E; }   // elastic recovery as load comes off
    function residX() { return Math.max(0, deform(Lpeak) - Lpeak / E); }

    function stop() { running = false; if (raf) cancelAnimationFrame(raf); }

    function geo() {
      var memW = Math.min(230, W * 0.44);
      return { memW: memW, px0: memW + 20, px1: W - 16, py0: Hc - 30, py1: 22 };
    }
    function mapX(X, g) { return g.px0 + (X / (Xmax * 1.06)) * (g.px1 - g.px0); }
    function mapY(L, g) { return g.py0 + (L / 1.06) * (g.py1 - g.py0); }

    function drawMember(g, X, loadFrac) {
      var bx = g.memW * 0.40, baseY = Hc - 26, topY = 30;
      var MAXLEAN = g.memW * 0.42;
      var lean = (X / Xmax) * MAXLEAN;
      var tipX = bx + lean, tipY = topY + lean * 0.10;
      var ctrlX = bx + lean * 0.30, ctrlY = (baseY + topY) / 2;

      // the set: amber wedge between where it began (upright) and where it rests now —
      // fades in as the load comes off, so "what remains" appears exactly as it becomes true
      var setReveal = 1 - loadFrac;
      if (lean > 0.6 && setReveal > 0.02) {
        ctx.beginPath();
        ctx.moveTo(bx, baseY);
        ctx.lineTo(bx, topY);
        ctx.lineTo(tipX, tipY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, baseY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + R.rgb + ',' + (0.22 * setReveal).toFixed(3) + ')';
        ctx.fill();
      }

      // where it began — upright reference
      ctx.strokeStyle = 'rgba(150,170,205,0.32)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(bx, baseY); ctx.lineTo(bx, topY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(150,170,205,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(bx, topY, 3.5, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(150,170,205,0.7)';
      ctx.font = '9px ui-monospace, Menlo, monospace';
      ctx.fillText('began here', bx - 4, topY - 8);

      // anchored base
      ctx.strokeStyle = 'rgba(150,170,205,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx - 17, baseY); ctx.lineTo(bx + 17, baseY); ctx.stroke();
      ctx.strokeStyle = 'rgba(150,170,205,0.28)'; ctx.lineWidth = 1;
      for (var hx = -15; hx <= 15; hx += 6) { ctx.beginPath(); ctx.moveTo(bx + hx, baseY); ctx.lineTo(bx + hx - 5, baseY + 6); ctx.stroke(); }

      // the bond
      ctx.strokeStyle = 'rgba(' + M.rgb + ',0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, baseY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();

      // tip
      ctx.save();
      ctx.shadowColor = 'rgba(' + M.rgb + ',0.9)'; ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgb(' + M.rgb + ')';
      ctx.beginPath(); ctx.arc(tipX, tipY, 5.5, 0, 7); ctx.fill();
      ctx.restore();

      // applied load — a push at the tip, shrinking as the load comes off
      if (loadFrac > 0.02) {
        var ax0 = tipX + 9;
        var alen = Math.min(10 + loadFrac * g.memW * 0.16, (g.memW - 6) - ax0);
        if (alen > 6) {
          var ax1 = ax0 + alen, ay = tipY;
          ctx.strokeStyle = 'rgba(' + M.rgb + ',' + (0.4 + 0.45 * loadFrac).toFixed(2) + ')';
          ctx.lineWidth = 2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(ax0, ay); ctx.lineTo(ax1, ay); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ax1, ay); ctx.lineTo(ax1 - 6, ay - 4); ctx.moveTo(ax1, ay); ctx.lineTo(ax1 - 6, ay + 4); ctx.stroke();
          ctx.fillStyle = 'rgba(' + M.rgb + ',0.75)';
          ctx.fillText('load', ax0, ay - 8);
        }
      }
    }

    function pathLoading(g) {
      ctx.beginPath();
      ctx.moveTo(mapX(0, g), mapY(0, g));
      var Lk = Math.min(Lpeak, YLD);
      ctx.lineTo(mapX(Lk / E, g), mapY(Lk, g));                                   // elastic portion
      if (Lpeak > YLD) ctx.lineTo(mapX(deform(Lpeak), g), mapY(Lpeak, g));        // plastic portion
    }

    function draw() {
      var g = geo();
      ctx.fillStyle = cfg.canvasBg || '#0A1322';
      ctx.fillRect(0, 0, W, Hc);

      // panel divider
      ctx.strokeStyle = 'rgba(120,145,190,0.12)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(g.memW + 4, 14); ctx.lineTo(g.memW + 4, Hc - 14); ctx.stroke();

      drawMember(g, curX(), curLoad());

      // axes
      ctx.strokeStyle = 'rgba(150,170,205,0.4)'; ctx.lineWidth = 1; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(g.px0, g.py1); ctx.lineTo(g.px0, g.py0); ctx.lineTo(g.px1, g.py0); ctx.stroke();
      ctx.fillStyle = 'rgba(138,151,173,0.9)';
      ctx.font = '9px ui-monospace, Menlo, monospace';
      ctx.fillText((cfg.axisX || 'deformation') + ' →', g.px0 + 3, g.py0 + 13);
      ctx.save();
      ctx.translate(g.px0 - 7, g.py1 + 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText('↑ ' + (cfg.axisY || 'load'), 0, 0); ctx.restore();

      // elastic-limit marker
      var yPx = mapX(yieldX, g), yPy = mapY(YLD, g);
      ctx.strokeStyle = 'rgba(138,151,173,0.3)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(yPx, g.py0); ctx.lineTo(yPx, yPy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(138,151,173,0.8)';
      ctx.fillText('elastic limit', yPx + 4, yPy - 5);

      // origin — the rest state on the plot
      ctx.fillStyle = 'rgba(150,170,205,0.7)';
      ctx.beginPath(); ctx.arc(mapX(0, g), mapY(0, g), 2.5, 0, 7); ctx.fill();
      ctx.fillText('rest', mapX(0, g) + 5, mapY(0, g) - 5);

      // loading path (quiet — this plot is the receipt; the member tells the story)
      ctx.strokeStyle = 'rgba(' + M.rgb + ',0.30)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      pathLoading(g); ctx.stroke();

      // unloading path (peak -> current point) in the residual colour
      ctx.strokeStyle = 'rgba(' + R.rgb + ',0.9)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mapX(deform(Lpeak), g), mapY(Lpeak, g));
      ctx.lineTo(mapX(curX(), g), mapY(curLoad(), g));
      ctx.stroke();

      // residual marker on the deformation axis
      var rx = mapX(residX(), g);
      ctx.strokeStyle = 'rgba(' + R.rgb + ',0.55)'; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(rx, g.py0); ctx.lineTo(rx, g.py0 - 7); ctx.stroke();
      ctx.setLineDash([]);

      // moving dot
      var dx = mapX(curX(), g), dy = mapY(curLoad(), g);
      ctx.save();
      ctx.shadowColor = 'rgba(' + M.rgb + ',0.9)'; ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgb(' + M.rgb + ')';
      ctx.beginPath(); ctx.arc(dx, dy, 5.5, 0, 7); ctx.fill();
      ctx.restore();

      // meters — residual is revealed as the load comes off
      mLoad.fill.style.width = (curLoad() * 100) + '%';
      mLoad.val.textContent = Math.round(curLoad() * 100) + '%';
      var resShown = residX() * (1 - u);
      var rpct = Math.round((resShown / Xmax) * 100);
      mRes.fill.style.width = rpct + '%';
      mRes.val.textContent = rpct + '%';
    }

    function applyTrans(html) { trans.innerHTML = html; trans.style.opacity = 1; }
    function transFor(key) { return key === 'initial' ? (cfg.initialTrans || '') : T[key]; }
    function setTransImmediate(key) { var h = transFor(key); if (h == null) return; state = key; applyTrans(h); }
    function setTrans(key) {
      if (key === state) return;
      var h = transFor(key); if (h == null) return;
      state = key;
      trans.style.opacity = 0;
      setTimeout(function () { trans.innerHTML = h; trans.style.opacity = 1; }, 160);
    }

    function heldKey() { return Lpeak > YLD ? 'initial' : 'heldElastic'; }

    function frame(now) {
      if (!running) return;
      var t = now / 1000 - t0;
      u = Math.max(0, 1 - t / DUR);
      draw();
      if (t > 0.05) setTrans('removing');
      if (u <= 0) {
        u = 0; draw();
        running = false;
        setTrans(residX() > 0.01 ? 'residual' : 'recovered');
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    slider.addEventListener('input', function () {
      stop();
      Lpeak = parseFloat(slider.value);
      u = 1; draw();
      setTransImmediate(heldKey());
    });
    btn.addEventListener('click', function () {
      Lpeak = parseFloat(slider.value);
      u = 1; state = '';
      if (REDUCE) {                              // reduced motion: show the settled outcome, no animation
        u = 0; draw();
        setTransImmediate(residX() > 0.01 ? 'residual' : 'recovered');
        return;
      }
      draw();
      t0 = performance.now() / 1000;
      running = true; raf = requestAnimationFrame(frame);
    });

    setup();
    Lpeak = parseFloat(slider.value); u = 1; draw();
    setTransImmediate(heldKey());

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { setup(); draw(); }, 150);
    });
    function watchDPR() {
      if (!window.matchMedia) return;
      var mq = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
      var handler = function () { setup(); draw(); watchDPR(); };
      if (mq.addEventListener) mq.addEventListener('change', handler, { once: true });
    }
    watchDPR();

    if (window.IntersectionObserver) {
      var wasRunning = false, pausedT = 0;
      new IntersectionObserver(function (entries) {
        var vis = entries[0] && entries[0].isIntersecting;
        if (!vis && running) { wasRunning = true; pausedT = performance.now() / 1000 - t0; stop(); }
        else if (vis && wasRunning) { wasRunning = false; t0 = performance.now() / 1000 - pausedT; running = true; raf = requestAnimationFrame(frame); }
      }, { threshold: 0 }).observe(stage);
    }
  }

  /* ============================================================
   * Apparatus 4796 — resonance (driven response)
   * A bob is driven by a small fixed-amplitude force at an adjustable
   * frequency. Steady-state amplitude follows the resonance curve
   * A(w) = F0 / sqrt((wn^2 - w^2)^2 + (2 z wn w)^2). The slider sweeps
   * the DRIVE frequency against a fixed natural frequency (you); the
   * input never changes, only the match does. Runs continuously (the
   * slider is the one move, no button) and pauses offscreen.
   * ============================================================ */
  function mountResonance(root, cfg) {
    if (!root || root.getAttribute('data-mounted')) return;
    root.setAttribute('data-mounted', '1');
    cfg = cfg || {};
    var ph = cfg.physics || {};
    var T = cfg.translations || {};
    var B = cfg.bob || { rgb: '77,169,255' };
    var IN = cfg.inputRgb || '130,150,180';

    var WN = ph.wn != null ? ph.wn : 1.0;             // natural frequency (you), fixed
    var Z = ph.zeta != null ? ph.zeta : 0.06;         // damping (light -> sharp peak)
    var F0 = ph.F0 != null ? ph.F0 : 1.0;             // drive amplitude (the input), fixed
    var WMIN = ph.wMin != null ? ph.wMin : 0.4;
    var WMAX = ph.wMax != null ? ph.wMax : 1.6;
    var WDEF = ph.wDefault != null ? ph.wDefault : 0.55;
    var THMAX = ph.thetaMax != null ? ph.thetaMax : 0.9;   // rad, swing at full resonance
    var SPEED = ph.speed != null ? ph.speed : 2.2;

    function amp(w) { return F0 / Math.sqrt((WN * WN - w * w) * (WN * WN - w * w) + (2 * Z * WN * w) * (2 * Z * WN * w)); }
    var APEAK = amp(WN);
    function ampN(w) { var v = amp(w) / APEAK; return v < 0 ? 0 : (v > 1 ? 1 : v); }

    /* ---- DOM (same shell vocabulary as the other engines) ---- */
    var stage = el('div', 'obm-stage');
    var cv = document.createElement('canvas');
    cv.className = 'obm-canvas';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', cfg.canvasAria || 'A driven bob beside its resonance curve. The same small push drives the bob at every setting; near the matched frequency the swing grows large, away from it the bob barely moves.');
    stage.appendChild(cv);

    var controls = el('div', 'obm-controls');
    if (cfg.method) controls.appendChild(el('span', 'obm-help', cfg.method));   // no button; the slider is the one move

    var trans = el('div', 'obm-trans', cfg.initialTrans || '');
    trans.setAttribute('aria-live', 'polite');

    var read = el('div', 'obm-read');
    function meter(label, rgb) {
      var m = el('div', 'obm-meter');
      var lab = el('div', 'obm-meter-lab');
      var name = el('span', null, label);
      name.style.color = 'rgb(' + rgb + ')';
      var val = el('span', 'obm-meter-val', '0%');
      lab.appendChild(name); lab.appendChild(val);
      var bar = el('div', 'obm-bar');
      var fill = el('i'); fill.style.background = 'rgb(' + rgb + ')';
      bar.appendChild(fill);
      m.appendChild(lab); m.appendChild(bar);
      return { val: val, fill: fill, m: m };
    }
    var mResp = meter(cfg.respLabel || 'how hard it landed', B.rgb);
    var mInput = meter(cfg.inputLabel || 'the input', IN);
    mInput.fill.style.width = '30%';                 // the input is constant: set once, never moved
    mInput.val.textContent = 'unchanged';

    var coup = el('div', 'obm-coup');
    var slider = document.createElement('input');
    slider.type = 'range'; slider.min = WMIN; slider.max = WMAX; slider.step = 0.01; slider.value = WDEF;
    slider.setAttribute('aria-label', cfg.sliderLabel || 'the source');
    coup.appendChild(el('span', null, cfg.sliderLabel || 'the source'));
    coup.appendChild(el('span', null, cfg.leftLabel || 'a stranger'));
    coup.appendChild(slider);
    coup.appendChild(el('span', null, cfg.rightLabel || 'past you'));
    coup.appendChild(el('span', 'obm-clamp', 'calibrated range'));

    read.appendChild(mResp.m); read.appendChild(mInput.m); read.appendChild(coup);

    root.appendChild(stage); root.appendChild(controls); root.appendChild(trans); root.appendChild(read);

    /* ---- sim ---- */
    var ctx = cv.getContext('2d');
    var dpr = 1, W = 560, Hc = 240;
    function setup() {
      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      W = cv.clientWidth || 560;
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var w = parseFloat(slider.value);
    var dispA = ampN(w);
    var phase = 0, last = 0, running = false, raf = null, moved = false, state = '';
    var active = !REDUCE;

    function geo() {
      var splitX = Math.round(W * 0.56);
      var pvx = Math.round(splitX * 0.5);
      var reach = pvx - 16;
      var L = Math.min(Hc - 64, reach / Math.sin(THMAX));   // keep the swing inside the left panel at any width
      return { splitX: splitX, pvx: pvx, pvy: 30, L: L, px0: splitX + 24, px1: W - 14, py0: Hc - 28, py1: 22 };
    }

    function drawScene(theta) {
      var g = geo();
      ctx.fillStyle = cfg.canvasBg || '#0A1322';
      ctx.fillRect(0, 0, W, Hc);
      ctx.strokeStyle = 'rgba(120,145,190,0.07)'; ctx.lineWidth = 1;
      for (var gx = 28; gx < g.splitX - 6; gx += 28) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, Hc); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(120,145,190,0.12)';
      ctx.beginPath(); ctx.moveTo(g.splitX + 2, 14); ctx.lineTo(g.splitX + 2, Hc - 14); ctx.stroke();

      // left: the driven bob
      var maxTh = THMAX * dispA;
      ctx.strokeStyle = 'rgba(150,170,205,0.16)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
      var thA = maxTh, thB = -maxTh, i2;
      for (i2 = 0; i2 < 2; i2++) {
        var th = i2 === 0 ? thA : thB;
        ctx.beginPath(); ctx.moveTo(g.pvx, g.pvy); ctx.lineTo(g.pvx + g.L * Math.sin(th), g.pvy + g.L * Math.cos(th)); ctx.stroke();
      }
      ctx.setLineDash([]);
      // constant drive indicator (fixed length, never changes)
      var dlen = 13;
      ctx.font = '9px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(' + IN + ',0.7)'; ctx.fillText('the same push', g.pvx - 32, g.pvy - 17);
      ctx.strokeStyle = 'rgba(' + IN + ',0.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(g.pvx - dlen, g.pvy - 11); ctx.lineTo(g.pvx + dlen, g.pvy - 11); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g.pvx - dlen, g.pvy - 11); ctx.lineTo(g.pvx - dlen + 4, g.pvy - 14); ctx.moveTo(g.pvx - dlen, g.pvy - 11); ctx.lineTo(g.pvx - dlen + 4, g.pvy - 8);
      ctx.moveTo(g.pvx + dlen, g.pvy - 11); ctx.lineTo(g.pvx + dlen - 4, g.pvy - 14); ctx.moveTo(g.pvx + dlen, g.pvy - 11); ctx.lineTo(g.pvx + dlen - 4, g.pvy - 8);
      ctx.stroke();
      // pivot
      ctx.fillStyle = 'rgba(150,170,205,0.6)';
      ctx.beginPath(); ctx.arc(g.pvx, g.pvy, 2.5, 0, 7); ctx.fill();
      // rod + bob
      var bx = g.pvx + g.L * Math.sin(theta), by = g.pvy + g.L * Math.cos(theta);
      ctx.strokeStyle = 'rgba(200,212,235,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(g.pvx, g.pvy); ctx.lineTo(bx, by); ctx.stroke();
      ctx.save();
      ctx.shadowColor = 'rgba(' + B.rgb + ',0.9)'; ctx.shadowBlur = 11 + 26 * dispA;
      ctx.fillStyle = 'rgb(' + B.rgb + ')';
      ctx.beginPath(); ctx.arc(bx, by, 10.5, 0, 7); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(bx - 3.3, by - 3.6, 2.4, 0, 7); ctx.fill();

      // right: resonance curve (the receipt; the bob is the star)
      function mx(ww) { return g.px0 + (ww - WMIN) / (WMAX - WMIN) * (g.px1 - g.px0); }
      function my(a) { return g.py0 - a * (g.py0 - g.py1); }
      ctx.strokeStyle = 'rgba(150,170,205,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(g.px0, g.py1); ctx.lineTo(g.px0, g.py0); ctx.lineTo(g.px1, g.py0); ctx.stroke();
      ctx.fillStyle = 'rgba(138,151,173,0.9)';
      ctx.fillText((cfg.axisX || 'the source') + ' →', g.px0 + 2, g.py0 + 12);
      ctx.save(); ctx.translate(g.px0 - 7, g.py1 + 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText('↑ ' + (cfg.axisY || 'how hard'), 0, 0); ctx.restore();
      var wnx = mx(WN);
      ctx.strokeStyle = 'rgba(138,151,173,0.3)'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(wnx, g.py0); ctx.lineTo(wnx, g.py1); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(138,151,173,0.85)'; ctx.fillText('you', wnx - 7, g.py1 + 1);
      ctx.strokeStyle = 'rgba(' + B.rgb + ',0.45)'; ctx.lineWidth = 1.6; ctx.beginPath();
      for (var k = 0; k <= 64; k++) { var ww = WMIN + (WMAX - WMIN) * k / 64; var xx = mx(ww), yy = my(ampN(ww)); if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
      ctx.stroke();
      var dx = mx(w), dy = my(ampN(w));
      ctx.save(); ctx.shadowColor = 'rgba(' + B.rgb + ',0.9)'; ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgb(' + B.rgb + ')'; ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, 7); ctx.fill(); ctx.restore();

      mResp.fill.style.width = Math.round(dispA * 100) + '%';
      mResp.val.textContent = Math.round(dispA * 100) + '%';
    }

    function transFor(key) { return key === 'initial' ? (cfg.initialTrans || '') : T[key]; }
    function setTrans(key) {
      if (key === state) return; var h = transFor(key); if (h == null) return; state = key;
      trans.style.opacity = 0;
      setTimeout(function () { trans.innerHTML = h; trans.style.opacity = 1; }, 160);
    }
    function setTransNow(key) { var h = transFor(key); if (h == null) return; state = key; trans.innerHTML = h; trans.style.opacity = 1; }
    function band() {
      if (!moved) return 'initial';
      var d = w - WN;
      if (Math.abs(d) <= 0.07) return 'resonance';
      if (d < 0) return (w <= 0.72 ? 'off' : 'approaching');
      return 'past';
    }

    function stop() { running = false; if (raf) cancelAnimationFrame(raf); }
    function startLoop() { if (active && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(now) {
      if (!running) return;
      var dt = (now - last) / 1000; last = now; if (dt > 0.05) dt = 0.05;
      phase += w * SPEED * dt; if (phase > 1e6) phase -= 1e6;
      dispA += (ampN(w) - dispA) * (1 - Math.exp(-dt * 5));
      drawScene(THMAX * dispA * Math.sin(phase));
      setTrans(band());
      raf = requestAnimationFrame(frame);
    }

    slider.addEventListener('input', function () {
      w = parseFloat(slider.value); moved = true;
      if (REDUCE) { dispA = ampN(w); drawScene(THMAX * dispA); setTransNow(band()); }   // reduced motion: static settled extreme
    });

    setup();
    dispA = ampN(w);
    drawScene(REDUCE ? THMAX * dispA : 0);
    setTransNow('initial');

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { setup(); if (!running) drawScene(REDUCE ? THMAX * dispA : THMAX * dispA * Math.sin(phase)); }, 150);
    });
    function watchDPR() {
      if (!window.matchMedia) return;
      var mq = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
      var handler = function () { setup(); if (!running) drawScene(THMAX * dispA * Math.sin(phase)); watchDPR(); };
      if (mq.addEventListener) mq.addEventListener('change', handler, { once: true });
    }
    watchDPR();

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        var vis = entries[0] && entries[0].isIntersecting;
        if (vis) startLoop(); else stop();
      }, { threshold: 0 }).observe(stage);
    } else { startLoop(); }
  }

  function mountApparatus(root, cfg) {
    cfg = cfg || {};
    if (cfg.type === 'hysteresis') return mountHysteresis(root, cfg);
    if (cfg.type === 'resonance') return mountResonance(root, cfg);
    return mountCoupled(root, cfg);
  }

  function autoInit() {
    var nodes = document.querySelectorAll('[data-apparatus]');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var cfgEl = node.querySelector('script.obm-config');
      var cfg = {};
      if (cfgEl) { try { cfg = JSON.parse(cfgEl.textContent); } catch (e) { cfg = {}; } cfgEl.parentNode.removeChild(cfgEl); }
      mountApparatus(node, cfg);
    }
  }

  window.OBM = window.OBM || {};
  window.OBM.mountApparatus = mountApparatus;     // dispatches on cfg.type
  window.OBM.mountCoupled = mountCoupled;
  window.OBM.mountHysteresis = mountHysteresis;
  window.OBM.mountResonance = mountResonance;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})();
