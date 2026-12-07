(function () {
  // Marker color = seoulcrushing's --primary (#FF52E5). Pink = "doom" /
  // chain saturation signal. Stays vivid against any basemap at 0.7 opacity.
  const PB_PINK = "#ff52e5";

  // Choropleth tier colors — yellow gradient matching --secondary (#f6d242).
  // Yellow = "shine" / capital. So: yellow choropleth (land value) under
  // pink dots (chain saturation) = where does the doom land vs the shine.
  const TIER_FILL = {
    1: "#fefcf3",
    2: "#faf3d4",
    3: "#f6e7a3",
    4: "#f0d96a",
    5: "#f6d242",
  };

  // Quintile labels — used for the tier row and choropleth tooltip.
  // 1 = bottom quintile of 자치구 medians; 5 = top quintile.
  const QUINTILE_LABEL = {
    1: "periphery",
    2: "mid-low",
    3: "mid",
    4: "high",
    5: "top",
  };

  // English labels for the 업종 groups surfaced in the profile row.
  // Page posture: English voice with Korean accents — Korean-specific terms
  // stay Korean (자치구, 공시지가, 상권 tags like 상업·관광형), but generic
  // commerce categories translate cleanly. "hagwon" kept as the established
  // English loanword for 학원 (specific to Korean cram-school institution).
  const COMMERCE_LABEL_EN = {
    "음식점": "food",
    "카페": "cafe",
    "소매": "retail",
    "의료": "health",
    "학원": "hagwon",
    "미용": "beauty",
    "디자인": "design",
    "산업": "industry",
    "기타": "other",
  };

  // English glosses for the derived 상권 tag. Tag itself stays Korean
  // (it's the categorical value); gloss in parens lowers interpretation
  // load for English readers without obscuring the Korean.
  const SANGGWON_GLOSS = {
    "상업·식음형": "food + drink",
    "소매·상업형": "retail",
    "교육·학원가": "education / hagwon belt",
    "의료·서비스형": "health + services",
    "산업·디자인형": "industrial + design",
    "혼합형": "mixed-use",
  };

  // Defensive bbox — locator occasionally emits malformed coords.
  const SEOUL_BBOX = { latMin: 37.42, latMax: 37.71, lngMin: 126.76, lngMax: 127.20 };

  const data = window.PB_STORES;
  if (!data) {
    document.getElementById("map").textContent =
      "Failed to load store data (window.PB_STORES is undefined).";
    return;
  }

  const stores = data.stores.filter(
    (s) =>
      s.lat >= SEOUL_BBOX.latMin &&
      s.lat <= SEOUL_BBOX.latMax &&
      s.lng >= SEOUL_BBOX.lngMin &&
      s.lng <= SEOUL_BBOX.lngMax
  );

  // ── Map ───────────────────────────────────────────────────────────────────
  document.getElementById("map").textContent = "";
  const map = L.map("map", {
    minZoom: 10,
    maxZoom: 18,
    zoomControl: true,
    zoomSnap: 0.5,
  }).setView([37.555, 126.995], 11.5);
  window.__map = map;

  // No raster basemap by design — the map renders only self-hosted geometry
  // (자치구 choropleth + PB markers + zone labels), so the page stays fully
  // first-party and the site-wide CSP can stay 'self'-only. Dropping the
  // basemap also lets the land-value choropleth read loud instead of fighting
  // a street layer. Street context is intentionally traded away — this is a
  // saturation read, not a store locator (popups still give each store's address).

  // Helper — resolve a 자치구's tier from JIGA (computed quintile from 2024
  // 개별공시지가 medians) with a defensive fallback to the GeoJSON feature
  // property (the hand-assigned tier that shipped before the JIGA data layer).
  function tierForGu(guName, fallback) {
    if (window.JIGA && window.JIGA.gus[guName]) {
      return window.JIGA.gus[guName].quintile;
    }
    return fallback || 1;
  }

  // Choropleth — added BEFORE markers so dots render on top.
  // Tier comes from JIGA quintile (median 공시지가 per 자치구), not the
  // legacy hand-assigned tier baked into the GeoJSON.
  const guAtlas = window.GU_ATLAS;
  let guLayer = null;
  if (guAtlas) {
    guLayer = L.geoJSON(guAtlas, {
      style: (feature) => {
        const tier = tierForGu(feature.properties.name, feature.properties.tier);
        return {
          fillColor: TIER_FILL[tier] || TIER_FILL[1],
          fillOpacity: 0.55,
          color: "#b8a55a",
          weight: 0.6,
          opacity: 0.5,
        };
      },
      onEachFeature: (feature, layer) => {
        const guName = feature.properties.name;
        const guCount = stores.filter((s) => s.gu === guName).length;
        const jiga = window.JIGA && window.JIGA.gus[guName];
        const tier = jiga ? jiga.quintile : (feature.properties.tier || 1);
        const tierLabel = QUINTILE_LABEL[tier] || "—";
        const jigaPart = jiga
          ? ` · ₩${(jiga.median_per_m2 / 1000000).toFixed(2)}M/m² · YoY ${jiga.yoy_pct >= 0 ? "+" : ""}${jiga.yoy_pct.toFixed(2)}%`
          : "";
        layer.bindTooltip(
          `<div class="tooltip-gu"><strong>${guName}</strong> · ` +
            `tier ${tier}/5 (${tierLabel})${jigaPart} · ${guCount} PB</div>`,
          { sticky: true, direction: "top", offset: [0, -2] }
        );
        layer.on("mouseover", () => {
          layer.setStyle({ weight: 2, opacity: 1, color: "#8a7530" });
        });
        layer.on("mouseout", () => {
          guLayer.resetStyle(layer);
        });
      },
    }).addTo(map);
  }

  // Two layers: pink dots at low zoom (overlapping = saturation gradient),
  // baguette emoji at high zoom (individual stores stand alone, bite returns).
  const EMOJI_ZOOM_THRESHOLD = 14;
  const dotLayer = L.layerGroup();
  const emojiLayer = L.layerGroup();
  const emojiIcon = L.divIcon({
    html: "🥖",
    className: "pb-emoji",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -8],
  });

  stores.forEach((store) => {
    const popupHtml =
      `<div class="name">${escapeHtml(store.name)}</div>` +
      `<div class="gu">${escapeHtml(store.gu)}</div>` +
      `<div class="addr">${escapeHtml(store.addr)}</div>`;
    const popupOpts = { closeButton: false, autoPanPadding: [40, 40] };

    L.circleMarker([store.lat, store.lng], {
      radius: 4,
      fillColor: PB_PINK,
      color: PB_PINK,
      weight: 0,
      fillOpacity: 0.7,
    })
      .bindPopup(popupHtml, popupOpts)
      .addTo(dotLayer);

    L.marker([store.lat, store.lng], { icon: emojiIcon })
      .bindPopup(popupHtml, popupOpts)
      .addTo(emojiLayer);
  });

  function applyZoomLayer() {
    const z = map.getZoom();
    if (z >= EMOJI_ZOOM_THRESHOLD) {
      if (!map.hasLayer(emojiLayer)) emojiLayer.addTo(map);
      if (map.hasLayer(dotLayer)) map.removeLayer(dotLayer);
    } else {
      if (!map.hasLayer(dotLayer)) dotLayer.addTo(map);
      if (map.hasLayer(emojiLayer)) map.removeLayer(emojiLayer);
    }
  }
  applyZoomLayer();
  map.on("zoomend", applyZoomLayer);

  // ── Cultural zone labels ──────────────────────────────────────────────────
  // 14 cultural neighborhoods. Each has dongKeys (법정동 exact-match) and/or
  // addrSubstr (substring match for 가-suffix dongs like 성수동1가).
  // PB counts are computed from store data at runtime.
  // Population: approximate 2024 주민등록인구 (행정동별).
  const CULTURAL_ZONES = [
    {
      name: "성수",
      gu: "성동구", tier: 4, tierLabel: "high",
      lat: 37.5448, lng: 127.0575, zoom: 15,
      addrSubstr: ["성수동"],
      pop: 30000,
      lede: [
        "Seoul’s “Brooklyn” — pop-up galleries, a rebranded cotton mill, artisan coffee.",
        "Design and professional-services firms make up ~31% of the commercial mix. The rebrand from manufacturing is data-visible, not just vibes.",
        "PB count stays low while the premium-cafe phase holds — PB arrives after the rent wins.",
      ],
    },
    {
      name: "연남",
      gu: "마포구", tier: 4, tierLabel: "high",
      lat: 37.5641, lng: 126.9261, zoom: 15.5,
      dongKeys: ["연남동"],
      pop: 20000,
      lede: [
        "경의선 숲길 drew the cafes and the weekend crowds.",
        "PB tracks the foot traffic, not the neighborhood’s mood.",
      ],
    },
    {
      name: "망원",
      gu: "마포구", tier: 4, tierLabel: "high",
      lat: 37.5560, lng: 126.9072, zoom: 15.5,
      dongKeys: ["망원동"],
      pop: 40000,
      lede: [
        "One PB.",
        "A working-class river market and deep local-coffee culture kept the footprint tight.",
        "The chain finds the margins, not the center.",
      ],
    },
    {
      name: "익선",
      gu: "종로구", tier: 5, tierLabel: "top",
      lat: 37.5748, lng: 126.9925, zoom: 16,
      dongKeys: ["익선동"],
      pop: 8000,
      lede: [
        "The hanok alley had two years of being a secret. Now it has tour groups.",
        "The alleys are too narrow for a franchise footprint — PB counts from the perimeter.",
      ],
    },
    {
      name: "한남",
      gu: "용산구", tier: 5, tierLabel: "top",
      lat: 37.5333, lng: 127.0063, zoom: 15.5,
      dongKeys: ["한남동"],
      pop: 26000,
      lede: [
        "Lowest PB per-100K in the top tier — one store is enough to say you’re here.",
        "Independent cafes already occupy the premium bracket PB usually steps into.",
        "SPC plants its premium brand alongside: 파리크라상 한남점 is here too, anchoring the same chain family at a higher price point.",
      ],
    },
    {
      name: "압구정",
      gu: "강남구", tier: 5, tierLabel: "top",
      lat: 37.5270, lng: 127.0274, zoom: 15.5,
      dongKeys: ["압구정동"],
      pop: 28000,
      lede: [
        "The original Gangnam address — Rodeo Drive, department stores, old money.",
        "Retail is 47% of the commercial mix here — the highest share among our zones.",
        "The premium bracket was always occupied; PB is present but not the story.",
      ],
    },
    {
      name: "가로수길",
      gu: "강남구", tier: 5, tierLabel: "top",
      lat: 37.5193, lng: 127.0203, zoom: 15.5,
      dongKeys: ["신사동"],
      pop: 24000,
      lede: [
        "Phase 1: galleries and vintage. Phase 2: flagship brands. Phase 3: PB on every cross-street.",
        "The cycle ran in under a decade.",
      ],
    },
    {
      name: "경리단길",
      gu: "용산구", tier: 5, tierLabel: "top",
      lat: 37.5373, lng: 126.9935, zoom: 15.5,
      dongKeys: ["이태원동"],
      pop: 31000,
      lede: [
        "Foot traffic thinned in recent years. The PBs stayed.",
        "Legacy contracts outlast the volatility.",
      ],
    },
    {
      name: "합정",
      gu: "마포구", tier: 4, tierLabel: "high",
      lat: 37.5492, lng: 126.9145, zoom: 15.5,
      dongKeys: ["합정동"],
      pop: 22000,
      lede: [
        "Between Hongdae and Mangwon, Hapjeong is the hinge.",
        "Commuter flow runs through it, not just past it — PB density is higher here than either neighbor.",
      ],
    },
    {
      name: "문래",
      gu: "영등포구", tier: 4, tierLabel: "high",
      lat: 37.5157, lng: 126.8965, zoom: 15.5,
      addrSubstr: ["문래동"],
      pop: 25000,
      lede: [
        "The welders are still there. The galleries moved in around them.",
        "One PB in the creative village — the industrial-creative mix hasn’t hit the legibility threshold yet.",
      ],
    },
    {
      name: "신림",
      gu: "관악구", tier: 2, tierLabel: "mid-low",
      lat: 37.4786, lng: 126.9247, zoom: 14.5,
      dongKeys: ["신림동"],
      pop: 44000,
      lede: [
        "Seoul’s highest PB per-100K.",
        "신림 is student and 고시촌 density compressed into a commercial strip.",
        "Capital legibility isn’t about wealth — it’s about enough people walking past.",
      ],
    },
    {
      name: "구로",
      gu: "구로구", tier: 2, tierLabel: "mid-low",
      lat: 37.4945, lng: 126.8868, zoom: 14.5,
      dongKeys: ["구로동"],
      pop: 68000,
      lede: [
        "구로 went from factories to IT parks.",
        "Ten PBs at the end of that arc — the bread follows the commute route.",
      ],
    },
    {
      name: "역삼",
      gu: "강남구", tier: 5, tierLabel: "top",
      lat: 37.4978, lng: 127.0393, zoom: 15,
      dongKeys: ["역삼동"],
      pop: 78000,
      lede: [
        "Seven branches in the suit-and-laptop zone.",
        "Design and professional-services firms make up ~31% of 역삼's commercial mix — the salaryman ecosystem includes the agencies that serve it.",
        "Low PB per-100K because residents are outnumbered by commuters who buy breakfast elsewhere.",
      ],
    },
    {
      name: "대치",
      gu: "강남구", tier: 5, tierLabel: "top",
      lat: 37.5012, lng: 127.0598, zoom: 15,
      dongKeys: ["대치동"],
      pop: 61000,
      lede: [
        "Seven branches near the hagwon corridor.",
        "Data confirms the frame: 학원 makes up 23% of 대치's commercial mix — the highest share in Seoul.",
        "The real customers are students between hagwon sessions, not residents.",
      ],
    },
  ];

  // Parse 법정동 from the trailing "(동)" in MOLIT addresses. Only matches
  // clean 동 endings; 가-suffix dongs (e.g. 성수동1가) are handled via
  // addrSubstr instead, so returning null here is expected for those.
  const dongOf = (addr) => {
    const m = String(addr || "").match(/\(([가-힣]+\d*동)\)/);
    return m ? m[1] : null;
  };

  // Count PBs per zone from actual store data.
  // dongKeys: exact 법정동 match. addrSubstr: substring match (for 가-suffix dongs).
  function countZonePB(zone) {
    return stores.filter((s) => {
      if (s.gu !== zone.gu) return false;
      if (zone.dongKeys) {
        const d = dongOf(s.addr);
        if (zone.dongKeys.indexOf(d) !== -1) return true;
      }
      if (zone.addrSubstr) {
        const addr = String(s.addr || "");
        if (zone.addrSubstr.some((sub) => addr.includes(sub))) return true;
      }
      return false;
    }).length;
  }

  // Commerce profile lookup for a zone. Zones may map to multiple 법정동
  // (e.g. 성수동1가/2가, 문래동1가–6가). Aggregate by weighted-average shares
  // across sub-dongs, and take the tag from the largest sub-dong (re-deriving
  // the heuristic in JS would just duplicate the Python builder).
  function getCommerceForZone(zone) {
    if (!window.COMMERCE) return null;
    const dongs = window.COMMERCE.dongs;
    let matched = [];
    if (zone.dongKeys) {
      matched = zone.dongKeys.map((k) => dongs[k]).filter(Boolean);
    } else if (zone.addrSubstr) {
      matched = Object.entries(dongs)
        .filter(([k]) => zone.addrSubstr.some((sub) => k.includes(sub)))
        .map(([, v]) => v);
    }
    if (matched.length === 0) return null;
    if (matched.length === 1) {
      return { total: matched[0].total, shares: matched[0].shares, tag: matched[0].tag, sub_dong_count: 1 };
    }
    const totalSum = matched.reduce((a, m) => a + m.total, 0);
    const aggShares = {};
    Object.keys(matched[0].shares).forEach((g) => {
      aggShares[g] = matched.reduce((a, m) => a + (m.shares[g] || 0) * m.total, 0) / totalSum;
    });
    const largest = matched.slice().sort((a, b) => b.total - a.total)[0];
    return { total: totalSum, shares: aggShares, tag: largest.tag, sub_dong_count: matched.length };
  }

  // Top-N 업종 shares for display: drop the catch-all 기타 bucket so the
  // visible mix reflects nameable activity, sort desc by share.
  function topShares(shares, n) {
    return Object.entries(shares)
      .filter(([k]) => k !== "기타")
      .sort((a, b) => b[1] - a[1])
      .slice(0, n);
  }

  // Paris Croissant count per zone. PC addresses are 도로명 (no 법정동 in
  // them) and PC has only 18 Seoul stores — exact 동 matching would need
  // geocoding. Cheap heuristic: same 자치구 AND zone name appears in the
  // store name (e.g. "파리크라상 한남점" → matches 한남 zone). Misses
  // gu-neighbor cases but doesn't over-claim, which matters more here:
  // PC is rare enough that a false positive distorts the panel.
  function countZonePC(zone) {
    if (!window.PARIS_CROISSANT || !window.PARIS_CROISSANT.stores) return 0;
    return window.PARIS_CROISSANT.stores.filter((s) => {
      if (s.gu !== zone.gu) return false;
      return s.name && s.name.indexOf(zone.name) !== -1;
    }).length;
  }

  CULTURAL_ZONES.forEach((zone) => {
    zone.pb = countZonePB(zone);
    zone.pc = countZonePC(zone);
    zone.per100k = zone.pop > 0
      ? Math.round((zone.pb / zone.pop) * 100000 * 10) / 10
      : 0;

    // Override hand-assigned tier with computed JIGA quintile.
    // Falls back to the zone's hardcoded tier if JIGA missing.
    const jiga = window.JIGA && window.JIGA.gus[zone.gu];
    if (jiga) {
      zone.tier = jiga.quintile;
      zone.tierLabel = QUINTILE_LABEL[jiga.quintile] || zone.tierLabel;
      zone.jiga = jiga;
    }

    zone.commerce = getCommerceForZone(zone);
  });

  // Zone label markers — Bagel Fat One text, centered on zone centroid.
  // Always visible; clicking opens the side panel + flies to zone.
  const zoneLabelLayer = L.layerGroup();
  CULTURAL_ZONES.forEach((zone) => {
    const icon = L.divIcon({
      html: `<div class="zone-lbl-wrap"><span class="zone-lbl">${escapeHtml(zone.name)}</span></div>`,
      className: "zone-lbl-icon",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
    L.marker([zone.lat, zone.lng], { icon: icon, zIndexOffset: 800 })
      .on("click", function (e) {
        L.DomEvent.stopPropagation(e);
        openZonePanel(zone);
      })
      .addTo(zoneLabelLayer);
  });
  zoneLabelLayer.addTo(map);

  // ── Side panel ────────────────────────────────────────────────────────────
  function openZonePanel(zone) {
    const inner = document.getElementById("zone-panel-inner");

    // Tier row — computed JIGA quintile + median 원/m² + YoY + 10-yr multiplier.
    // The 10-yr multiplier is the "rents climbed" anchor the old hand-tag implied.
    // Highlight when ≥2.0× ("doubled in a decade") as a gentrification velocity signal.
    let tierVal = `tier ${zone.tier}/5 (${zone.tierLabel})`;
    if (zone.jiga) {
      const m = (zone.jiga.median_per_m2 / 1000000).toFixed(2);
      const yoy = zone.jiga.yoy_pct;
      const yoyStr = `${yoy >= 0 ? "+" : ""}${yoy.toFixed(2)}%`;
      const x10 = zone.jiga.trajectory_multiplier_10yr;
      const x10Cls = x10 >= 2.0 ? ' class="zp-strong"' : '';
      tierVal =
        `${zone.tier}/5 (${zone.tierLabel}) · ₩${m}M/m² · YoY ${yoyStr} · ` +
        `<span${x10Cls}>10yr ×${x10.toFixed(2)}</span>`;
    }

    // BAKERY SIGNAL row — store counts only, no derived metrics.
    // PC is zone-specific: only appears when zone has a matched store.
    const bakeryParts = [`PB ${zone.pb}`];
    if (zone.pc && zone.pc > 0) bakeryParts.push(`Paris Croissant ${zone.pc}`);
    const bakeryVal = bakeryParts.join(" · ");

    // STREET MIX row — 상권 tag with English gloss in parens, then top 3
    // nameable 업종 shares (translated). Tag stays Korean as the value;
    // gloss reduces the interpretive load.
    let streetRow = "";
    if (zone.commerce) {
      const tag = escapeHtml(zone.commerce.tag);
      const gloss = SANGGWON_GLOSS[zone.commerce.tag];
      const tagHtml = gloss ? `${tag} <span class="zp-subtle">(${gloss})</span>` : tag;
      const top = topShares(zone.commerce.shares, 3)
        .map(([k, v]) => `${COMMERCE_LABEL_EN[k] || k} ${Math.round(v * 100)}%`)
        .join(" · ");
      const subDongNote = zone.commerce.sub_dong_count > 1
        ? ` <span class="zp-subtle">across ${zone.commerce.sub_dong_count} 법정동</span>`
        : "";
      streetRow =
        `<div class="zp-row">` +
          `<span class="zp-key">street mix</span>` +
          `<span class="zp-val">${tagHtml}${subDongNote}<br>` +
          `<span class="zp-sub">${escapeHtml(top)}</span></span>` +
        `</div>`;
    }

    // Lede may be a single string (legacy) or an array of paragraph-sized
    // beats. Array form lets each beat breathe — cultural framing / data
    // observation / bakery conclusion read as separate punches, not one
    // run-on paragraph.
    const ledeBeats = Array.isArray(zone.lede) ? zone.lede : [zone.lede];
    const ledeHtml =
      `<div class="zp-lede-block">` +
        ledeBeats.map((b) => `<p>${escapeHtml(b)}</p>`).join("") +
      `</div>`;

    // Panel order: head → data rows → lede. Stats first, narrative second —
    // the data answers "what is this place" before the lede interprets it.
    // Row order: bakery (the page's subject) → land (the tier context) →
    // street mix (the texture).
    inner.innerHTML =
      `<div class="zp-head">` +
        `<span class="zp-name">${escapeHtml(zone.name)}</span>` +
        `<span class="zp-gu">${escapeHtml(zone.gu)}</span>` +
      `</div>` +
      `<div class="zp-data">` +
        `<div class="zp-row zp-row--accent">` +
          `<span class="zp-key">bakery signal</span>` +
          `<span class="zp-val">${bakeryVal}</span>` +
        `</div>` +
        `<div class="zp-row">` +
          `<span class="zp-key">land signal</span>` +
          `<span class="zp-val">${tierVal}</span>` +
        `</div>` +
        streetRow +
      `</div>` +
      ledeHtml;

    document.getElementById("zone-panel").classList.remove("zone-panel--hidden");

    if (window.__map) {
      window.__map.flyTo([zone.lat, zone.lng], zone.zoom, { duration: 1.2 });
    }
  }

  document.getElementById("zone-panel-close").addEventListener("click", function () {
    document.getElementById("zone-panel").classList.add("zone-panel--hidden");
  });

  // Close panel on map click (not zone marker click — that's stopped above)
  map.on("click", function () {
    document.getElementById("zone-panel").classList.add("zone-panel--hidden");
  });

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
}());

(() => {
  const map = window.__map;
  if (!map) return;
  const panel = document.querySelector("#map");
  const sources = document.querySelector(".meth-list");
  if (sources) {
    sources.id = "map-sources";
    map.attributionControl.addAttribution('<a href="#map-sources">Map sources</a>');
  }
  function fit() {
    const top = panel.getBoundingClientRect().top + window.scrollY + document.body.scrollTop;
    panel.style.setProperty("--map-top", Math.ceil(top) + "px");
    map.invalidateSize({animate: false});
  }
  const observer = new ResizeObserver(fit);
  observer.observe(document.querySelector("#page > header"));
  window.addEventListener("resize", fit);
  fit();
})();
