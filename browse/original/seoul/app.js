const state = {
  data: null,
  health: null,
  currentValence: "all",
  currentSource: null,
};

const $ = (id) => document.getElementById(id);

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function fmt(n) {
  const value = Number(n);
  if (!Number.isFinite(value)) return "—";
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (Number.isInteger(value)) return value.toLocaleString("en-US");
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function sourceFor(d) {
  return state.data.sources[d.source] || { name: d.source, full: d.source };
}

function statusFor(d) {
  return d.automation?.status || "seed";
}

function lastUpdatedLabel(status) {
  switch (status) {
    case "manual": return "verified";
    case "stale": return "stale since";
    case "seed": return "seed";
    default: return "updated";
  }
}

function makeSpark(history, valence, w = 320, h = 38) {
  const values = (history || []).map(Number).filter(Number.isFinite);
  if (!values.length) return "";
  const pad = 3;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0;
  const pts = values.map((v, i) => [
    pad + i * step,
    h - pad - ((v - min) / range) * (h - pad * 2),
  ]);
  const line = pts.map((p) => p.join(",")).join(" ");
  const fill = `${pad},${h} ${line} ${w - pad},${h}`;
  const last = pts[pts.length - 1];
  const stroke = valence === "shine" ? "var(--secondary-dark)" : "var(--primary-dark)";
  const fillC = valence === "shine" ? "rgba(238,182,8,0.16)" : "rgba(202,39,178,0.14)";
  return `
    <svg class="ind-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="${fill}" fill="${fillC}"></polygon>
      <polyline points="${line}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"></polyline>
      <circle cx="${last[0]}" cy="${last[1]}" r="2.6" fill="${stroke}" stroke="white" stroke-width="1.2"></circle>
    </svg>`;
}

function indicatorHTML(d) {
  const history = Array.isArray(d.history) ? d.history : [];
  const last = history[history.length - 1];
  const icon = d.valence === "shine" ? "✨" : "💀";
  const src = sourceFor(d);
  const status = statusFor(d);
  return `
    <article class="indicator ${escapeHTML(d.valence)}" id="${escapeHTML(d.id)}" data-id="${escapeHTML(d.id)}">
      <div class="ind-icon">${icon}</div>
      <div class="ind-body">
        <div class="ind-head">
          <span class="ind-label">${escapeHTML(d.label_en)}</span>
          <span class="ind-label-kr">${escapeHTML(d.label_kr)}</span>
        </div>
        <div class="ind-meta">
          <span><span class="pip cad-${escapeHTML(d.cadence)}"></span>${escapeHTML(d.cadence)}</span>
          <span>· ${escapeHTML(d.category)}</span>
          <span>· ${escapeHTML(d.period)}</span>
          <span class="status-${escapeHTML(status)}">· ${escapeHTML(status)}</span>
        </div>
        <div class="ind-row">
          <div class="ind-number">${fmt(last)}</div>
          <div class="ind-unit">${escapeHTML(d.unit)}</div>
          <div class="ind-context">
            <span class="delta ${escapeHTML(d.delta_dir)}">${escapeHTML(d.delta)}</span>
            <span class="vs">${escapeHTML(d.vs)}</span>
          </div>
        </div>
        ${makeSpark(history, d.valence)}
        ${d.note ? `<p class="ind-note">${escapeHTML(d.note)}</p>` : ""}
        <div class="ind-foot">
          <a class="ind-source" href="${escapeHTML(d.source_url)}" target="_blank" rel="noopener noreferrer" title="${escapeHTML(src.full || src.full_name || src.name)}">${escapeHTML(src.name)} ↗</a>
          <span>${lastUpdatedLabel(status)} ${escapeHTML(d.last_updated)}</span>
        </div>
      </div>
    </article>`;
}

function filteredItems() {
  let items = state.data.indicators.slice();
  if (state.currentValence !== "all") items = items.filter((d) => d.valence === state.currentValence);
  if (state.currentSource) items = items.filter((d) => d.source === state.currentSource);

  if (state.currentValence === "all" && !state.currentSource) {
    const doom = items.filter((d) => d.valence === "doom");
    const shine = items.filter((d) => d.valence === "shine");
    const out = [];
    const max = Math.max(doom.length, shine.length);
    for (let i = 0; i < max; i += 1) {
      if (doom[i]) out.push(doom[i]);
      if (shine[i]) out.push(shine[i]);
    }
    return out;
  }
  return items;
}

function renderFeed() {
  const items = filteredItems();
  const main = $("feed-main");
  main.innerHTML = items.length
    ? items.map(indicatorHTML).join("")
    : '<div class="empty-state">No indicators match this filter.</div>';

  const latest = items.map((d) => d.last_updated).sort().reverse()[0] || "—";
  $("last-updated").textContent = latest;
}

function renderCurrentView() {
  renderFeed();
  renderTimeline();
}

function renderFilters() {
  const shineCounts = {};
  const doomCounts = {};
  for (const d of state.data.indicators) {
    if (d.valence === "shine") shineCounts[d.source] = (shineCounts[d.source] || 0) + 1;
    else if (d.valence === "doom") doomCounts[d.source] = (doomCounts[d.source] || 0) + 1;
  }

  const sourceIds = Array.from(new Set([...Object.keys(shineCounts), ...Object.keys(doomCounts)]));
  sourceIds.sort((a, b) => {
    const totalA = (shineCounts[a] || 0) + (doomCounts[a] || 0);
    const totalB = (shineCounts[b] || 0) + (doomCounts[b] || 0);
    if (totalA !== totalB) return totalB - totalA;
    const nameA = (state.data.sources[a]?.name || a);
    const nameB = (state.data.sources[b]?.name || b);
    return nameA.localeCompare(nameB);
  });

  const countCell = (s, d) => {
    const parts = [];
    if (s) parts.push(`<span class="c-shine">✨${s}</span>`);
    if (d) parts.push(`<span class="c-doom">💀${d}</span>`);
    return parts.join("");
  };

  const allShine = state.data.indicators.filter((d) => d.valence === "shine").length;
  const allDoom = state.data.indicators.filter((d) => d.valence === "doom").length;

  const rows = sourceIds.map((sid) => {
    const s = state.data.sources[sid] || { name: sid, full: sid };
    const abbrText = s.name.split(/\s/)[0].slice(0, 4).toUpperCase();
    return `
      <button type="button" class="filter-item" data-source="${escapeHTML(sid)}" title="${escapeHTML(s.full || s.full_name || s.name)}">
        <span class="ico">${escapeHTML(abbrText)}</span>
        <span class="name">${escapeHTML(s.name)}</span>
        <span class="count">${countCell(shineCounts[sid] || 0, doomCounts[sid] || 0)}</span>
      </button>`;
  }).join("");

  $("filters-main").innerHTML = `
    <button type="button" class="filter-item is-active" data-source="">
      <span class="ico ico-all">ALL</span>
      <span class="name">All sources</span>
      <span class="count">${countCell(allShine, allDoom)}</span>
    </button>
    ${rows}`;
}

function renderTimeline() {
  const sorted = filteredItems().sort((a, b) => b.last_updated.localeCompare(a.last_updated));
  let lastMonth = null;
  const rows = [];
  for (const d of sorted) {
    const ym = d.last_updated.slice(0, 7);
    if (ym !== lastMonth) {
      rows.push({ type: "month", ym });
      lastMonth = ym;
    }
    rows.push({ type: "row", d });
  }

  if (!rows.length) {
    $("timeline-main").innerHTML = '<div class="empty-state">No timeline rows match this filter.</div>';
    return;
  }

  $("timeline-main").innerHTML = rows.map((r) => {
    if (r.type === "month") {
      const date = new Date(`${r.ym}-01T00:00:00Z`);
      const label = date.toLocaleDateString("en-US", { year: "numeric", month: "long", timeZone: "UTC" });
      return `<div class="tl-row is-month-marker"><span class="tl-date">${escapeHTML(r.ym)}</span><span class="tl-month-label">${escapeHTML(label)}</span></div>`;
    }
    const d = r.d;
    const dateLabel = d.last_updated.slice(5);
    const mark = d.valence === "shine" ? "✨" : "💀";
    const widths = { daily: 70, monthly: 52, quarterly: 35, annual: 22 };
    return `
      <a class="tl-row" href="#${escapeHTML(d.id)}" data-id="${escapeHTML(d.id)}" title="${escapeHTML(d.label_en)} · ${escapeHTML(d.last_updated)}">
        <span class="tl-date">${escapeHTML(dateLabel)}</span>
        <span class="tl-bars">
          <span class="tl-bar cad-${escapeHTML(d.cadence)}" style="width: ${widths[d.cadence] || 20}%"></span>
          <span>${mark}</span>
        </span>
      </a>`;
  }).join("") + `
    <div class="tl-legend">
      <div class="legend-row"><span class="swatch tl-bar cad-daily"></span> daily</div>
      <div class="legend-row"><span class="swatch tl-bar cad-monthly"></span> monthly</div>
      <div class="legend-row"><span class="swatch tl-bar cad-quarterly"></span> quarterly</div>
      <div class="legend-row"><span class="swatch tl-bar cad-annual"></span> annual</div>
    </div>`;
}

function renderGlobalState() {
  // Rail pulse summarises overall data-ingestion posture, not per-indicator
  // problems. Stale = automated data gone bad → still counts as "auto era".
  // Per-card stale state is already visible via .status-stale + cadence pip,
  // and granular ops health lives in public/data/health.json (rendered into
  // a GitHub Issue by the workflow).
  const statuses = state.data.indicators.map(statusFor);
  const freshness = (statuses.includes("auto") || statuses.includes("stale"))
    ? "auto"
    : statuses.includes("manual")
      ? "manual"
      : "seed";
  $("app").dataset.freshness = freshness;
  $("global-state").textContent = freshness.toUpperCase();
  const pulse = document.querySelector(".data-pulse");
  if (pulse && state.health?.summary) {
    const { auto = 0, total = state.data.indicators.length } = state.health.summary;
    pulse.title = `${auto}/${total} indicators auto-ingested · ${freshness}`;
  }
}

function renderAll() {
  renderGlobalState();
  renderFilters();
  renderFeed();
  renderTimeline();
}

function setMobilePanel(name) {
  $("app").dataset.mobilePanel = name;
}

function setMethodOpen(isOpen, returnFocus = false) {
  const method = $("app-method");
  const trigger = $("app-info");
  if (!method || !trigger) return;
  method.classList.toggle("is-hidden", !isOpen);
  method.toggleAttribute("inert", !isOpen);
  method.setAttribute("aria-hidden", String(!isOpen));
  trigger.classList.toggle("is-active", isOpen);
  trigger.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    method.querySelector(".close")?.focus();
  } else if (returnFocus) {
    trigger.focus();
  }
}

function bindEvents() {
  document.addEventListener("click", (e) => {
    const panel = e.target.closest(".panel-tabs button");
    if (panel) {
      setMobilePanel(panel.dataset.panel);
      return;
    }

    const tab = e.target.closest(".feed-tabs button");
    if (tab) {
      document.querySelectorAll(".feed-tabs button").forEach((b) => b.classList.remove("is-active"));
      tab.classList.add("is-active");
      state.currentValence = tab.dataset.valence;
      renderCurrentView();
      return;
    }

    const filter = e.target.closest(".filter-item");
    if (filter) {
      document.querySelectorAll(".filter-item").forEach((b) => b.classList.remove("is-active"));
      filter.classList.add("is-active");
      state.currentSource = filter.dataset.source || null;
      renderCurrentView();
      setMobilePanel("feed");
      return;
    }

    if (e.target.closest(".tl-row")) {
      // Mobile: feed is hidden when timeline panel is active, so the
      // native href="#id" scroll-to-anchor lands in display:none. Switch
      // to feed first; the anchor fires after this handler returns.
      setMobilePanel("feed");
      return;
    }

    const info = e.target.closest("#app-info");
    if (info) {
      const isOpen = info.getAttribute("aria-expanded") === "true";
      setMethodOpen(!isOpen, isOpen);
      return;
    }

    if (e.target.closest("#app-method .close")) {
      setMethodOpen(false, true);
      return;
    }

    if ($("app-info")?.getAttribute("aria-expanded") === "true" && !e.target.closest("#app-method")) {
      setMethodOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("app-info")?.getAttribute("aria-expanded") === "true") {
      setMethodOpen(false, true);
    }
  });

}

async function loadJSON(path, required = true) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok && !required) return null;
  if (!response.ok) throw new Error(`Could not load indicators.json (${response.status})`);
  return response.json();
}

async function loadData() {
  const [data, health] = await Promise.all([
    loadJSON("/browse/original/seoul/data/indicators.json"),
    loadJSON("/browse/original/seoul/data/health.json", false),
  ]);
  state.data = data;
  state.health = health;
}

document.addEventListener("DOMContentLoaded", async () => {
  bindEvents();
  try {
    await loadData();
    $("app").dataset.state = "ready";
    renderAll();
  } catch (err) {
    $("app").dataset.state = "error";
    $("feed-main").innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`;
  }
});
