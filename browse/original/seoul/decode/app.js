/* DECODE pillar renderer — vanilla, no-build (matches the house idiom).
 * Reads window.DECODE_DATA, renders symptom-first decode-cards, wires
 * lens (by stack layer) filtering + click-to-expand. No search at v0 —
 * with a handful of cards the lens chips + the card titles are the index;
 * a symptom / Korean-term search returns once the card count grows. */
(function () {
  "use strict";

  var DATA = (window.DECODE_DATA && window.DECODE_DATA.items) || [];
  var grid = document.getElementById("grid");
  var lensWrap = document.getElementById("lenses");
  var emptyMsg = document.getElementById("empty");

  var state = { lens: "all" };

  // accent -> WCAG-AA text shade: bright --ac for fills/borders, dark --ac-ink for small text
  var AC_INK = {
    "#ca27b2": "#9c1b84", "#c83737": "#a82a2a", "#2da854": "#1c7a3a",
    "#5b8def": "#2c5cb0", "#f29028": "#8a5200", "#7c4dd6": "#6636bf"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function buildLenses() {
    var layers = [];
    DATA.forEach(function (it) {
      if (layers.indexOf(it.layer) === -1) layers.push(it.layer);
    });
    var chips = [{ key: "all", label: "All" }].concat(
      layers.map(function (l) { return { key: l, label: l }; })
    );
    lensWrap.innerHTML = chips.map(function (c) {
      return '<button class="lens' + (c.key === state.lens ? " on" : "") +
        '" aria-pressed="' + (c.key === state.lens) + '" data-lens="' + esc(c.key) + '">' + esc(c.label) + "</button>";
    }).join("");
    Array.prototype.forEach.call(lensWrap.querySelectorAll(".lens"), function (btn) {
      btn.addEventListener("click", function () {
        state.lens = btn.getAttribute("data-lens");
        buildLenses();
        render();
      });
    });
  }

  function matches(it) {
    return state.lens === "all" || it.layer === state.lens;
  }

  function chainHTML(chain) {
    if (!chain || !chain.length) return "";
    var parts = [];
    chain.forEach(function (n, i) {
      var pay = i === chain.length - 1 ? " pay" : "";
      parts.push('<div class="node' + pay + '"><span class="k">' + esc(n.k) +
        '</span><span class="g">' + esc(n.g) + "</span></div>");
      if (i < chain.length - 1) parts.push('<span class="arr">→</span>');
    });
    return '<div class="reg"><span class="reg-label">The chain it hangs off</span>' +
      '<div class="chain">' + parts.join("") + "</div></div>";
  }

  function stepsHTML(steps) {
    var items = (steps || []).map(function (s) {
      if (s.if) {
        return '<li class="step step--branch"><span class="s-if">if ' + esc(s.if) +
          '</span><span class="s-then">' + esc(s.then) + "</span></li>";
      }
      return '<li class="step"><span class="s-do">' + esc(s.do) + "</span></li>";
    }).join("");
    return '<ol class="steps">' + items + "</ol>";
  }

  function sourcesHTML(sources) {
    if (!sources || !sources.length) return "";
    var links = sources.map(function (s) {
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + " ↗</a>";
    }).join(" · ");
    return '<p class="sources">Verify at source: ' + links + "</p>";
  }

  function cardHTML(it) {
    var related = (it.related || []).length
      ? '<span class="related">Related: ' + esc(it.related.join(" · ")) + "</span>"
      : "";
    var confClass = it.confidence === "explicit" ? "conf-explicit" : "conf-inferred";
    return '' +
      '<article class="card" data-layer="' + esc(it.layer) + '" style="--ac:' + esc(it.ac) + ';--ac-ink:' + esc(AC_INK[it.ac] || it.ac) + '">' +
        '<button class="card-head" aria-expanded="false">' +
          '<div class="top">' +
            '<span class="glyph" aria-hidden="true">' + esc(it.glyph) + "</span>" +
            '<span class="term">' + esc(it.korean) + "</span>" +
          "</div>" +
          "<h3>" + esc(it.title) + "</h3>" +
          '<p class="teaser">' + esc(it.teaser) + "</p>" +
          '<div class="foot"><span class="layer">' + esc(it.layer) +
            '</span><span class="cue">decode</span></div>' +
        "</button>" +
        '<div class="card-body">' +
          '<div class="reg"><span class="reg-label">Why it happens</span><p>' + esc(it.mechanism) + "</p></div>" +
          chainHTML(it.chain) +
          '<div class="reg"><span class="reg-label">The rule to remember</span><p>' + esc(it.heuristic) + "</p></div>" +
          '<div class="reg reg--do"><span class="reg-label">Your move</span>' + stepsHTML(it.steps) +
            '<p class="contacts">📞 ' + esc(it.contacts) + "</p>" + sourcesHTML(it.sources) + "</div>" +
          '<p class="card-proximity">Guidance is for navigation — confirm with the official source or a specialist before acting.</p>' +
          '<div class="card-meta"><span class="' + confClass + '">last verified ' +
            esc(it.lastVerified) + " · " + esc(it.confidence) + "</span>" + related + "</div>" +
        "</div>" +
      "</article>";
  }

  function render() {
    var shown = DATA.filter(matches);
    grid.innerHTML = shown.map(cardHTML).join("");
    emptyMsg.hidden = shown.length !== 0;

    Array.prototype.forEach.call(grid.querySelectorAll(".card-head"), function (head) {
      head.addEventListener("click", function () {
        var card = head.closest(".card");
        var isOpen = card.classList.contains("open");
        Array.prototype.forEach.call(grid.querySelectorAll(".card.open"), function (c) {
          c.classList.remove("open");
          c.querySelector(".card-head").setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          card.classList.add("open");
          head.setAttribute("aria-expanded", "true");
        }
      });
    });
  }

  buildLenses();
  render();
})();
