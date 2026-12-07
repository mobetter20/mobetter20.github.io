/* Every Few Years — interactive booms.
 * Externalised from the original inline <script> because seoulcrushing's CSP is
 * script-src 'self' (no 'unsafe-inline'). Colours are read from CSS custom
 * properties (--icon / --icon-past / --card / --rule / --rule-strong) defined in
 * this page's styles.css, so the canvas tracks the seoulcrushing palette.
 */

/* ============================================
 * Data per case
 * ============================================ */
const cases = {
  pcbang: {
    data: [
      {year:1997,count:50},{year:1998,count:100},{year:1999,count:400},
      {year:2000,count:3200},{year:2001,count:23000},{year:2002,count:21500},
      {year:2003,count:20800},{year:2004,count:20500},{year:2005,count:20200},
      {year:2006,count:20400},{year:2007,count:21000},{year:2008,count:21300},
      {year:2009,count:21549},{year:2010,count:19000},{year:2011,count:17500},
      {year:2012,count:15800},{year:2013,count:14200},{year:2014,count:13400},
      {year:2015,count:12800},{year:2016,count:12100},{year:2017,count:11500},
      {year:2018,count:10900},{year:2019,count:10300},{year:2020,count:9700},
      {year:2021,count:9265},{year:2022,count:8900},{year:2023,count:8700},
      {year:2024,count:8500}
    ],
    ratio: 50, icon: 'monitor', countLabel: 'PC bangs, Korea',
    population: {
      1997:46.4,1998:46.7,1999:47.0,2000:47.0,2001:47.4,2002:47.6,
      2003:47.9,2004:48.0,2005:48.1,2006:48.3,2007:48.5,2008:48.9,
      2009:49.2,2010:49.4,2011:49.9,2012:50.0,2013:50.2,2014:50.4,
      2015:50.6,2016:50.8,2017:51.1,2018:51.6,2019:51.7,2020:51.8,
      2021:51.7,2022:51.6,2023:51.5,2024:51.5
    },
    initYear: 2001,
    events: {
      1997: { label: '1997 · Before the curve', text: 'A handful of basements. You’d walk past one on the way home from school.' },
      1999: { label: '1999 · Ignition', text: 'StarCraft had just released. The first televised esports matches were beginning to air. Dedicated gaming channels would follow within a year.' },
      2001: { label: '2001 · 23,000', text: 'Three years on, there were twenty-three thousand. Korea had broadband before most of America did. There was now a PC bang on every corner — it was not a figure of speech.' },
      2002: { label: '2002 · Gwangju', text: 'In October 2002, a 24-year-old in Gwangju played for 86 hours almost without pause and collapsed. Deep-vein thrombosis. It was the first reported death by gaming on record. The same year, the government opened one of the first internet addiction treatment centers in the region.' },
      2009: { label: '2009 · Peak · 21,549', text: 'One PC bang for every 2,400 Koreans. A country the size of Kentucky had opened twenty-five PC bangs a week for eleven years.' },
      2015: { label: '2015 · The decline', text: 'The iPhone arrived in 2009. Mobile games followed. The basements started closing, one by one, with nobody mourning them specifically.' },
      2021: { label: '2021 · 9,265', text: 'Still more than most countries ever had. A craze is a thing that happens to a country, and then the country is a different country.' },
      2024: { label: '2024 · 8,500', text: 'The next craze is already starting somewhere else.' }
    }
  },

  coffee: {
    data: [
      {year:2000,count:1500},{year:2002,count:3000},{year:2004,count:5500},
      {year:2006,count:8500},{year:2008,count:12000},{year:2010,count:18000},
      {year:2012,count:28000},{year:2014,count:40000},{year:2016,count:50000},
      {year:2018,count:64000},{year:2020,count:80000},{year:2022,count:95000},
      {year:2024,count:102000}
    ],
    ratio: 200, icon: 'cup', countLabel: 'Coffee shops, Korea',
    population: {
      2000:47.0,2002:47.6,2004:48.0,2006:48.3,2008:48.9,
      2010:49.4,2012:50.0,2014:50.4,2016:50.8,2018:51.6,
      2020:51.8,2022:51.6,2024:51.5
    },
    initYear: 2016,
    events: {
      2000: { label: '2000 · Novelty', text: 'A handful of chains. Mostly imported. A novelty.' },
      2008: { label: '2008 · 12,000', text: 'By 2008, twelve thousand. The dabang — traditional tea rooms — had mostly closed. Nobody sent them off.' },
      2016: { label: '2016 · 50,000', text: 'Fifty thousand. “Cafe” stopped being a kind of shop and became a kind of room.' },
      2020: { label: '2020 · Doubling', text: 'Between 2018 and 2022, the count doubled. Not grew — doubled. A country that already had more cafes than any reasonable country should have added as many again in four years.' },
      2024: { label: '2024 · 102,000', text: 'One hundred thousand. Seoul alone has more Starbucks than any other city in the world. This one never declined. It just kept going until it was the texture of the city itself.' }
    }
  },

  jjimjilbang: {
    data: [
      {year:1998,count:50},{year:2000,count:200},{year:2002,count:600},
      {year:2004,count:1200},{year:2005,count:1800},{year:2007,count:2000},
      {year:2010,count:1950},{year:2013,count:1750},{year:2016,count:1500},
      {year:2019,count:1200},{year:2021,count:1050},{year:2023,count:950}
    ],
    ratio: 10, icon: 'dome', countLabel: 'Jjimjilbang, Korea',
    population: {
      1998:46.7,2000:47.0,2002:47.6,2004:48.0,2005:48.1,2007:48.5,
      2010:49.4,2013:50.2,2016:50.8,2019:51.7,2021:51.7,2023:51.5
    },
    initYear: 2005,
    events: {
      1998: { label: '1998 · The new thing', text: 'A different kind of bath, introduced as a small upgrade to an old institution.' },
      2002: { label: '2002', text: 'The mogyoktang — the old public bathhouse — had existed in Korea for nearly a thousand years. The jjimjilbang was eating it in a decade.' },
      2005: { label: '2005 · Peak', text: 'By the mid-2000s, a jjimjilbang was where you went on a first date. This was covered in dramas. The dramas made it look normal, which it now was. It was also the only public space in Korea where strangers routinely saw each other’s bodies.' },
      2013: { label: '2013 · Decline begins', text: 'Home bathrooms improved. The dating function migrated to the cafe. The jjimjilbang, having eaten the mogyoktang, was itself being eaten.' },
      2023: { label: '2023 · 950', text: 'Down from the peak by almost half. The floor inside — the mogyoktang — still there, still called by its old name.' }
    }
  },

  running: {
    data: [
      {year:2020,count:19},{year:2021,count:49},{year:2022,count:120},
      {year:2023,count:190},{year:2024,count:254}
    ],
    ratio: 1, icon: 'runner', countLabel: 'Marathons, Korea',
    population: { 2020:51.8,2021:51.7,2022:51.6,2023:51.5,2024:51.5 },
    initYear: 2024,
    events: {
      2020: { label: '2020 · 19', text: 'Nineteen marathons in the country. A normal year. A small community.' },
      2022: { label: '2022 · 120', text: 'A hundred and twenty. Something had happened to the curve.' },
      2023: { label: '2023 · 190', text: 'Running shoes at eight hundred thousand won sold out within hours. Run clubs became known as the new dating apps.' },
      2024: { label: '2024 · 254', text: 'Two hundred and fifty-four marathons. More than a million participants. The thirty-somethings are leading this one. The generation that grew up in the PC bangs, studied in the cafes, dated at the jjimjilbang. They are not watching the boom. They have become the boom.' }
    }
  }
};

/* ============================================
 * Icon drawing
 * ============================================ */
function drawMonitor(ctx, cx, cy, s, color, bgColor) {
  const bodyW = s, bodyH = s * 0.78, footW = s * 0.56, footH = s * 0.16;
  const topY = cy - (bodyH + footH) / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - bodyW/2, topY); ctx.lineTo(cx + bodyW/2, topY);
  ctx.lineTo(cx + bodyW/2, topY + bodyH); ctx.lineTo(cx + footW/2, topY + bodyH);
  ctx.lineTo(cx + footW/2, topY + bodyH + footH); ctx.lineTo(cx - footW/2, topY + bodyH + footH);
  ctx.lineTo(cx - footW/2, topY + bodyH); ctx.lineTo(cx - bodyW/2, topY + bodyH);
  ctx.closePath(); ctx.fill();
  if (s >= 6) {
    const inset = Math.max(1, s * 0.16);
    ctx.fillStyle = bgColor; ctx.globalAlpha = 0.32;
    ctx.fillRect(cx - bodyW/2 + inset, topY + inset, bodyW - inset*2, bodyH - inset*2);
    ctx.globalAlpha = 1.0;
  }
}

function drawCup(ctx, cx, cy, s, color, bgColor) {
  const cupW = s * 0.82, cupH = s * 0.72, rimIndent = s * 0.05;
  const saucerW = s * 1.0, saucerH = s * 0.08, gap = s * 0.03;
  const topY = cy - (cupH + gap + saucerH) / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - cupW/2, topY); ctx.lineTo(cx + cupW/2, topY);
  ctx.lineTo(cx + cupW/2 - rimIndent, topY + cupH); ctx.lineTo(cx - cupW/2 + rimIndent, topY + cupH);
  ctx.closePath(); ctx.fill();
  if (s >= 6) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, s * 0.1);
    ctx.beginPath(); ctx.arc(cx + cupW/2 + s*0.04, topY + cupH*0.45, s*0.18, -Math.PI/2, Math.PI/2); ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(cx, topY + cupH + gap + saucerH/2, saucerW/2, saucerH/2, 0, 0, Math.PI * 2); ctx.fill();
  if (s >= 7) {
    ctx.fillStyle = bgColor; ctx.globalAlpha = 0.28;
    ctx.beginPath(); ctx.ellipse(cx, topY + s*0.04, cupW/2 - s*0.1, s*0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;
  }
}

function drawDome(ctx, cx, cy, s, color, bgColor) {
  const baseW = s * 0.95, baseH = s * 0.32, domeR = s * 0.42;
  const totalH = baseH + domeR, topY = cy - totalH / 2;
  ctx.fillStyle = color;
  ctx.fillRect(cx - baseW/2, topY + domeR, baseW, baseH);
  ctx.beginPath(); ctx.arc(cx, topY + domeR, domeR, Math.PI, 0, false); ctx.closePath(); ctx.fill();
  if (s >= 8) {
    const chW = s * 0.1, chH = s * 0.12;
    ctx.fillRect(cx - chW/2, topY - chH * 0.2, chW, chH);
    ctx.fillStyle = bgColor; ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(cx, topY + domeR * 0.7, domeR * 0.4, Math.PI, 0, false); ctx.fill();
    ctx.globalAlpha = 1.0;
  }
}

function drawRunner(ctx, cx, cy, s, color) {
  const headR = s * 0.12, bodyH = s * 0.4, legH = s * 0.38;
  const totalH = headR * 2 + bodyH + legH, topY = cy - totalH / 2;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, topY + headR, headR, 0, Math.PI * 2); ctx.fill();
  const torsoW = s * 0.22;
  ctx.save(); ctx.translate(cx, topY + headR * 2 + bodyH * 0.3); ctx.rotate(-0.15); ctx.fillRect(-torsoW/2, -bodyH * 0.3, torsoW, bodyH); ctx.restore();
  const legW = s * 0.1, legTopY = topY + headR * 2 + bodyH - s * 0.05;
  ctx.save(); ctx.translate(cx + s * 0.04, legTopY); ctx.rotate(0.3); ctx.fillRect(-legW/2, 0, legW, legH); ctx.restore();
  ctx.save(); ctx.translate(cx - s * 0.06, legTopY); ctx.rotate(-0.3); ctx.fillRect(-legW/2, 0, legW, legH); ctx.restore();
  if (s >= 7) {
    const armW = s * 0.08, armH = s * 0.25;
    ctx.save(); ctx.translate(cx + s * 0.08, topY + headR * 2 + bodyH * 0.2); ctx.rotate(-0.4); ctx.fillRect(-armW/2, 0, armW, armH); ctx.restore();
    ctx.save(); ctx.translate(cx - s * 0.12, topY + headR * 2 + bodyH * 0.2); ctx.rotate(0.4); ctx.fillRect(-armW/2, 0, armW, armH); ctx.restore();
  }
}

const iconDrawers = { monitor: drawMonitor, cup: drawCup, dome: drawDome, runner: drawRunner };

function tok(name, fb) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb; }

/* ============================================
 * Per-viz setup
 * ============================================ */
function setupViz(caseKey, blockEl) {
  const caseData = cases[caseKey];
  const data = caseData.data;
  const yearMin = data[0].year, yearMax = data[data.length - 1].year;
  const peakCount = Math.max(...data.map(d => d.count));
  const drawIcon = iconDrawers[caseData.icon];

  const canvas = blockEl.querySelector('[data-canvas]');
  const ctx = canvas.getContext('2d');
  const frame = blockEl.querySelector('[data-frame]');
  const hint = blockEl.querySelector('[data-hint]');
  const yearDisplay = blockEl.querySelector('[data-year]');
  const countDisplay = blockEl.querySelector('[data-count]');
  const subDisplay = blockEl.querySelector('[data-sub]');
  const eventYearEl = blockEl.querySelector('[data-event-year]');
  const eventTextEl = blockEl.querySelector('[data-event-text]');

  let dpr, canvasW, canvasH;
  let currentYearFloat = caseData.initYear;
  let currentEventKey = null;
  let isDragging = false;
  let hintHidden = false;

  function interp(yearFloat) {
    if (yearFloat <= data[0].year) return data[0].count;
    if (yearFloat >= data[data.length - 1].year) return data[data.length - 1].count;
    for (let i = 0; i < data.length - 1; i++) {
      if (yearFloat >= data[i].year && yearFloat <= data[i+1].year) {
        const span = data[i+1].year - data[i].year;
        const frac = (yearFloat - data[i].year) / span;
        return Math.round(data[i].count + (data[i+1].count - data[i].count) * frac);
      }
    }
    return data[data.length - 1].count;
  }

  function eventForYear(year) {
    const keys = Object.keys(caseData.events).map(Number).sort((a,b) => a - b);
    let active = keys[0];
    for (const k of keys) { if (k <= year) active = k; else break; }
    return caseData.events[active];
  }

  function setupCanvas() {
    dpr = window.devicePixelRatio || 1;
    const cssWidth = frame.clientWidth, cssHeight = 300;
    canvasW = cssWidth; canvasH = cssHeight;
    canvas.width = cssWidth * dpr; canvas.height = cssHeight * dpr;
    canvas.style.width = cssWidth + 'px'; canvas.style.height = cssHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(currentYearFloat);
  }

  function draw(yearFloat) {
    ctx.clearRect(0, 0, canvasW, canvasH);
    const padding = 20, plotX = padding, plotW = canvasW - padding * 2;
    const centerY = canvasH / 2, maxHalfThickness = canvasH / 2 - padding;

    const color = tok('--icon', '#ff52e5');
    const pastColor = tok('--icon-past', '#dbdbdb');
    const bgColor = tok('--card', '#ffffff');
    const ruleColor = tok('--rule', '#e3e3e3');
    const ruleStrong = tok('--rule-strong', '#1a1a1a');

    ctx.strokeStyle = ruleColor; ctx.lineWidth = 0.5; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(plotX, centerY); ctx.lineTo(plotX + plotW, centerY); ctx.stroke();
    ctx.setLineDash([]);

    const totalYears = yearMax - yearMin;
    const columnCount = Math.max(20, totalYears);
    const stepPx = plotW / columnCount;
    const iconSize = 8, iconSpacingY = 10;
    const iconsPerColumn = Math.max(1, Math.floor(stepPx / 9));
    const currentX = plotX + ((yearFloat - yearMin) / totalYears) * plotW;

    for (let i = 0; i < columnCount; i++) {
      const xPct = i / (columnCount - 1);
      const year = yearMin + xPct * totalYears;
      const count = interp(year);
      const halfThickness = (count / peakCount) * maxHalfThickness;
      const colX = plotX + xPct * plotW;
      const thisColor = (colX <= currentX) ? color : pastColor;
      const verticalIcons = Math.max(1, Math.floor((halfThickness * 2) / iconSpacingY));
      for (let hi = 0; hi < iconsPerColumn; hi++) {
        const ix = colX + (hi - (iconsPerColumn - 1) / 2) * 9;
        for (let vi = 0; vi < verticalIcons; vi++) {
          const iy = centerY + (vi - (verticalIcons - 1) / 2) * iconSpacingY;
          drawIcon(ctx, ix, iy, iconSize, thisColor, bgColor);
        }
      }
    }

    ctx.strokeStyle = ruleStrong; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(currentX, padding); ctx.lineTo(currentX, canvasH - padding); ctx.stroke();
    ctx.fillStyle = ruleStrong; ctx.font = '500 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText(Math.round(yearFloat), currentX, padding - 6);
  }

  function updateReadout(yearFloat) {
    const yearInt = Math.round(yearFloat);
    const count = interp(yearFloat);
    yearDisplay.textContent = yearInt;
    countDisplay.textContent = count.toLocaleString();
    const pop = caseData.population[yearInt];
    if (pop && count >= 10) {
      const per = Math.round((pop * 1000000) / count);
      subDisplay.textContent = '≈ 1 per ' + per.toLocaleString() + ' people';
    } else if (!pop) {
      // keep existing
    } else {
      subDisplay.textContent = '—';
    }
    const ev = eventForYear(yearInt);
    if (ev.label !== currentEventKey) {
      eventTextEl.classList.add('fading');
      setTimeout(() => {
        eventYearEl.textContent = ev.label;
        eventTextEl.textContent = ev.text;
        eventTextEl.classList.remove('fading');
      }, 180);
      currentEventKey = ev.label;
    }
  }

  function setYear(yearFloat) {
    currentYearFloat = Math.max(yearMin, Math.min(yearMax, yearFloat));
    draw(currentYearFloat);
    updateReadout(currentYearFloat);
  }

  function xToYear(clientX, rect) {
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return yearMin + pct * (yearMax - yearMin);
  }
  function hideHint() { if (!hintHidden) { hint.classList.add('hidden'); hintHidden = true; } }

  frame.addEventListener('mousedown', (e) => { isDragging = true; hideHint(); setYear(xToYear(e.clientX, frame.getBoundingClientRect())); e.preventDefault(); });
  frame.addEventListener('touchstart', (e) => { isDragging = true; hideHint(); setYear(xToYear(e.touches[0].clientX, frame.getBoundingClientRect())); e.preventDefault(); }, { passive: false });
  frame.addEventListener('mousemove', (e) => { if (!isDragging) return; setYear(xToYear(e.clientX, frame.getBoundingClientRect())); hideHint(); });
  window.addEventListener('mouseup', () => { isDragging = false; });
  window.addEventListener('touchend', () => { isDragging = false; });
  window.addEventListener('touchmove', (e) => { if (!isDragging) return; setYear(xToYear(e.touches[0].clientX, frame.getBoundingClientRect())); e.preventDefault(); }, { passive: false });

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(setupCanvas, 100); });

  setupCanvas();
  setYear(caseData.initYear);
}

document.querySelectorAll('[data-viz]').forEach(block => {
  setupViz(block.getAttribute('data-viz'), block);
});

/* ============================================
 * Comparison chart (Korea staircase vs US flat) — SC-recoloured
 * ============================================ */
(function setupComparison() {
  const canvas = document.getElementById('comparison-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;

  const koreaData = [
    {year:2020,count:19},{year:2021,count:49},{year:2022,count:120},
    {year:2023,count:190},{year:2024,count:254}
  ];
  const koreaPerMil = koreaData.map(d => ({ year: d.year, val: (d.count / 51.5).toFixed(2) }));
  const usPerMil = koreaData.map(d => ({ year: d.year, val: 3.3 }));

  function drawChart() {
    const cssWidth = canvas.parentElement.clientWidth, cssHeight = 280;
    canvas.width = cssWidth * dpr; canvas.height = cssHeight * dpr;
    canvas.style.width = cssWidth + 'px'; canvas.style.height = cssHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const padding = { top: 30, right: 20, bottom: 40, left: 50 };
    const plotW = cssWidth - padding.left - padding.right;
    const plotH = cssHeight - padding.top - padding.bottom;
    const minYear = 2020, maxYear = 2024, maxVal = 5.5;

    const pink = tok('--primary', '#ff52e5');
    const us = tok('--grey-light', '#b5b5b5');
    const lab = tok('--grey', '#7a7a7a');
    const rule = tok('--rule', '#e3e3e3');

    function x(year) { return padding.left + ((year - minYear) / (maxYear - minYear)) * plotW; }
    function y(val) { return padding.top + plotH - (val / maxVal) * plotH; }

    ctx.strokeStyle = rule; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(padding.left, padding.top); ctx.lineTo(padding.left, padding.top + plotH); ctx.stroke();

    ctx.fillStyle = lab; ctx.font = '10px JetBrains Mono, monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [0, 1, 2, 3, 4, 5].forEach(v => {
      const yy = y(v);
      ctx.fillText(v.toFixed(0), padding.left - 6, yy);
      ctx.strokeStyle = rule; ctx.lineWidth = 0.3;
      ctx.beginPath(); ctx.moveTo(padding.left, yy); ctx.lineTo(padding.left + plotW, yy); ctx.stroke();
    });

    ctx.strokeStyle = rule; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(padding.left, padding.top + plotH); ctx.lineTo(padding.left + plotW, padding.top + plotH); ctx.stroke();

    ctx.fillStyle = lab; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    [2020, 2021, 2022, 2023, 2024].forEach(yr => ctx.fillText(yr, x(yr), padding.top + plotH + 8));

    // US flat line
    ctx.strokeStyle = us; ctx.lineWidth = 1.5;
    ctx.beginPath();
    usPerMil.forEach((d, i) => { const xx = x(d.year), yy = y(d.val); i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy); });
    ctx.stroke();
    ctx.fillStyle = us; ctx.font = '500 11px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('United States · 3.3 per million', x(2020) + 4, y(3.3) - 8);

    // Korea staircase (pink)
    ctx.strokeStyle = pink; ctx.lineWidth = 2.4;
    ctx.beginPath();
    koreaPerMil.forEach((d, i) => { const xx = x(d.year), yy = y(parseFloat(d.val)); i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy); });
    ctx.stroke();
    ctx.fillStyle = pink;
    koreaPerMil.forEach(d => { ctx.beginPath(); ctx.arc(x(d.year), y(parseFloat(d.val)), 3.2, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = pink; ctx.font = '500 11px JetBrains Mono, monospace'; ctx.textAlign = 'right';
    ctx.fillText('Korea · 4.9 per million', x(2024) - 6, y(4.9) - 8);

    ctx.save();
    ctx.fillStyle = lab; ctx.font = '10px JetBrains Mono, monospace';
    ctx.translate(15, padding.top + plotH / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center';
    ctx.fillText('MARATHONS PER MILLION PEOPLE', 0, 0);
    ctx.restore();
  }

  drawChart();
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawChart, 100); });
})();
