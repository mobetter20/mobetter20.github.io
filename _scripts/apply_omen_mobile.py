"""Reapply the site’s mobile layout after copying a fresh omen.ops export.

Keep the exported desktop layout, all reign data and the original renderer.
Fail on missing or ambiguous insertion points when the generator changes.
"""
from pathlib import Path

PAGE = Path(__file__).resolve().parents[1] / "is/building/omen.ops/index.html"
LINK = '<link rel="stylesheet" media="(max-width: 600px)" href="mobile.css">'


def mobile_export(html):
    if LINK in html:
        return html

    def patch(needle, replacement):
        nonlocal html
        if html.count(needle) != 1:
            raise ValueError(f"Review changed omen.ops export near {needle!r}")
        html = html.replace(needle, replacement)

    patch("</head>", LINK + "\n</head>")
    patch('<div id="coldopen">', '<div id="coldopen" role="dialog" aria-modal="true" aria-label="System notice">')
    patch('aria-label="replay system notice"', 'aria-label="About this console"')
    patch('<div id="dash"></div>', """<div class="envrow" hidden><span><span class="cn">朝鮮</span> JOSEON COURT</span></div>
  <div id="dash"></div>""")
    patch("var CUR='seonjo';", """var CUR='seonjo';
  var compact=window.matchMedia('(max-width: 600px)');""")
    actions = '<div class="inc-actions"><button class="ghost">ACK</button><button class="ghost">ESCALATE</button></div>'
    patch("+'" + actions + "</div>'", "+(compact.matches?'':'" + actions + "')+'</div>'")
    ret = "    return buildWatch(p)+watchlogPanel(p)+inc+thread+offStrip+statrow"
    patch(ret, """    if(compact.matches){
      if(p.id==='seonjo'){
        inc=`<section class="ticket">
          <div class="eyeline"><span><span class="dot live"></span> ${esc(i.sev)}</span><span class="refno">${esc(i.id)}</span></div>
          <svg class="sighting" viewBox="0 0 98 92" fill="none" aria-hidden="true">
            <defs><radialGradient id="haze"><stop stop-color="#ffbf76" stop-opacity=".47"/><stop offset="1" stop-color="#ff9360" stop-opacity="0"/></radialGradient></defs>
            <g stroke="#995154" stroke-width=".7"><circle cx="54" cy="42" r="35"/><circle cx="54" cy="42" r="23" stroke-dasharray="2 3"/><path d="M10 42h88M54 0v85M23 22l15 12 17-14 27 11 6 15" opacity=".7"/></g>
            <circle cx="54" cy="42" r="25" fill="url(#haze)"/>
            <g fill="#e5ba87"><circle cx="23" cy="22" r="1.5"/><circle cx="38" cy="34" r="1.4"/><circle cx="55" cy="20" r="1.3"/><circle cx="82" cy="31" r="1.4"/><circle cx="88" cy="46" r="1.2"/><circle cx="39" cy="65" r="1.2"/><circle cx="67" cy="71" r="1.2"/><circle cx="76" cy="54" r="1.2"/><circle cx="10" cy="56" r="1.2"/></g>
            <path fill="#ffe7ab" d="M54 25l2.6 14L69 42l-12.4 2.8L54 59l-2.6-14.2L39 42l12.4-3Z"/>
          </svg>
          <h2>Unscheduled<br>celestial object</h2>
          <p>Night 13. Guest star<br>still visible.</p>
          <details><summary>Incident details</summary>${inc}</details>
        </section>`;
        offStrip=`<section class="bypass">
          <div class="eyeline"><span>⊘ UNMONITORED</span><span class="cn">${esc(i.offdash.cn)}</span></div>
          <h2>${esc(i.offdash.en)}</h2>
          <p>Capital fallen. King fled north.<br>War ongoing.</p>
        </section>`;
      }
      return inc+offStrip+thread+buildWatch(p)+watchlogPanel(p)+statrow+mvbd+anomBd+tlbd+'<div class="gridtop">'+pa+pb+'</div>'+pc+kernelOverlay(p);
    }
""" + ret)
    patch("trigLabel.textContent=optLabel(p);",
          "trigLabel.textContent=compact.matches ? p.label.split(' ').pop()+' · '+yearOf(p) : optLabel(p);")
    patch("closeMenu(); trig.focus(); });", "closeMenu(); trig.focus(); if(compact.matches) window.scrollTo(0,0); });")
    patch("  if(co){\n    try{ if(localStorage", """  if(co){
    if(compact.matches) co.classList.add('gone');
    try{ if(localStorage""")
    init = "  // init\n  setPeriod('seonjo');"
    patch(init, """  function layout(){
    var row=document.querySelector('.envrow');
    row.hidden=!compact.matches;
    if(compact.matches) row.appendChild(hPill);
    else document.getElementById('replayBriefing').before(hPill);
    enter.textContent=compact.matches?'Back to console →':'open console →';
  }
  layout();
  compact.addEventListener('change',function(){ layout(); setPeriod(CUR); });
""" + init)
    return html


if __name__ == "__main__":
    source = PAGE.read_text(encoding="utf-8")
    result = mobile_export(source)
    if result != source:
        PAGE.write_text(result, encoding="utf-8")
