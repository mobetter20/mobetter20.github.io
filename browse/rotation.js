// Compiled with the editorial list into /browse/rotation.js and the static Home page.
(function (plan) {
  "use strict";
  const {first, openers, releases, mix, intro, pair, titles} = plan;
  const eligible = new Set(first);
  const deep = new Set(plan.deep);
  const route = id => id === "about" ? "/about/" : "/browse/" + encodeURIComponent(id) + ".html";
  const title = id => titles[first.indexOf(id)];
  const historyKey = "ajin-reading-v1";
  const visitKey = "ajin-route-v1";
  const idle = 30 * 60 * 1000;

  function keepTogether(order) {
    // Preserve both editorial constraints even when only part of a group has been seen.
    const [leader, follower] = pair;
    const hasIntro = intro.every(id => order.includes(id));
    const hasPair = pair.every(id => order.includes(id));
    const list = order.filter(id => !(hasIntro && intro.includes(id)) && !(hasPair && id === follower));
    if (hasPair) {
      let i = list.indexOf(leader);
      if (i + 4 > list.length) {
        list.splice(i, 1);
        i = Math.max(0, list.length - 3);
        list.splice(i, 0, leader);
      }
      list.splice(i + 4, 0, follower);
    }
    if (hasIntro) {
      let pos = Math.max(1, order.indexOf(intro[0]));
      const start = list.indexOf(leader);
      if (hasPair && pos > start && pos <= start + 4) pos = start + 5;
      list.splice(pos, 0, ...intro);
    }
    return list;
  }

  function returning(history) {
    const seen = new Set(history.seen);
    const known = new Set(history.initial);
    const fresh = releases.filter(id => !known.has(id) && !seen.has(id));
    const easy = fresh.filter(id => !deep.has(id));
    const involved = fresh.filter(id => deep.has(id));
    const older = [...new Set([...mix, ...first])].filter(id =>
      !seen.has(id) && !fresh.includes(id) && !intro.includes(id) && !pair.includes(id));
    const lead = easy.find(id => openers.includes(id)) ||
      openers.find(id => !seen.has(id)) || easy[0] || older.find(id => !deep.has(id));
    const result = lead ? [lead] : [];
    for (const pool of [older, easy]) {
      if (pool.includes(lead)) pool.splice(pool.indexOf(lead), 1);
    }
    // Odd slots give new work space. Prefer a lighter old piece before the seventh stop.
    while (older.length && (result.length < 10 || easy.length || involved.length)) {
      const at = result.length + 1;
      if (involved.length && at >= 7 && (at - 7) % 8 === 0) result.push(involved.shift());
      else if (easy.length && at % 2 === 1) result.push(easy.shift());
      else {
        const i = at < 7 ? older.findIndex(id => !deep.has(id)) : 0;
        result.push(older.splice(Math.max(i, 0), 1)[0]);
      }
    }
    const ordered = new Set([...result, ...easy, ...involved]);
    for (const id of first) if (!seen.has(id)) ordered.add(id);
    // Keep visits useful even when the whole catalogue has been opened.
    if (!lead && ![...ordered].some(id => id !== "about")) {
      const oldest = history.seen.find(id => openers.includes(id));
      if (oldest) ordered.add(oldest);
    }
    for (const id of history.seen) ordered.add(id);
    return keepTogether([...ordered]);
  }

  function read(storage, key) {
    try { return JSON.parse(storage.getItem(key)); } catch (_) { return null; }
  }
  function ids(value) {
    return Array.isArray(value) ? [...new Set(value.filter(id => eligible.has(id)))] : [];
  }
  function apply(order, id) {
    const index = order.indexOf(id);
    const prev = document.querySelector('.paging a[rel="prev"]');
    const next = document.querySelector('.paging a[rel="next"]');
    const random = document.querySelector(".paging a[data-random]");
    if (!prev || !next || !random) return;
    // A stale document keeps its self-consistent static links until the next page.
    const pool = random.dataset.random.split(",");
    if (pool.length !== order.length - Number(index !== -1) ||
        pool.some(s => !eligible.has(s))) return;
    const before = order[index < 0 ? order.length-1 : (index+order.length-1) % order.length];
    const after = order[(index+1) % order.length];
    prev.href = route(before);
    next.href = route(after);
    prev.setAttribute("aria-label", "Previous, " + title(before));
    next.setAttribute("aria-label", "Next, " + title(after));
    random.href = route(order[(index+2) % order.length]);
    // Random retains its own equal-probability, session-only no-repeat policy.
    window.ajinVisitOrder = order.slice();
  }

  if (window.self !== window.top) return;
  const home = document.currentScript?.hasAttribute("data-home-visit");
  function display() {
    if (document.visibilityState !== "visible") return;
    // Only the initial Home load may choose a different landing page.
    // After an in-place turn the same document represents a permalink.
    const landing = home && !window.ajinTurn;
    const id = landing ? first[0] : document.body?.dataset.pieceId;
    if (!id) return;
    try {
      const now = Date.now();
      const prior = read(localStorage, historyKey);
      const session = read(sessionStorage, visitKey);
      const history = {initial: ids(prior?.initial), seen: ids(prior?.seen)};
      const active = session && Number.isFinite(session.time) && now >= session.time &&
        now - session.time < idle && history.initial.length;
      let order = active ? ids(session.order) : [];
      if (order.length) {
        // A deployment during a visit may remove works. Keep the surviving order.
        if (order.length < first.length) order = keepTogether([...new Set([...order, ...first])]);
      } else {
        order = history.seen.length && history.initial.length ? returning(history) : first;
      }
      if (!history.initial.length) history.initial = first;
      if (new Set(order).size !== first.length || !order.every(s => eligible.has(s))) return;
      const redirect = landing && order[0] !== id;
      if (!redirect && eligible.has(id)) history.seen = [...history.seen.filter(s => s !== id), id];
      localStorage.setItem(historyKey, JSON.stringify(history));
      sessionStorage.setItem(visitKey, JSON.stringify({time:now, order}));
      if (redirect) {
        // Never redirect a shared viewer, a full reader or an archive URL.
        location.replace(route(order[0]) + location.search + location.hash);
        return;
      }
      apply(order, id);
    } catch (_) {
      // Blocked or full storage leaves every static link intact.
    }
  }
  display();
  if (home) document.addEventListener("DOMContentLoaded", display, {once:true});
  window.addEventListener("pageshow", event => { if (event.persisted) display(); });
  document.addEventListener("visibilitychange", display);
  document.addEventListener("ajin:display", display);
})({"first":["winter-flowers","maternal-override","unobstructed-views","unsupervised","floaters","wireless-charging","i-cant-watch-tv-without-doing-math","a-life-in-seasons","compound-regret","intellectual-constipation","breakfast-reading","personal-boundaries","sillok","of-my-own-making","a-long-way-back","i-know-mum","skip-silence","about","secondnest-pelican-55","the-british-food-pyramid","comfort-engineering","little-moon","competitive-frugality","take-out-earbud","nonbinding-input","an-accidental-education","what-do-you-want-questions-from-my-fridge","to-be-continued","the-shape-of-us","the-leg","bird-to-bird","against-my-better-judgment","manage-grudges","active-listening","shelf-life","without-my-better-judgment","the-lid","take-a-breath","thin-walls","an-open-letter-to-jensen-huang-from-his-leather-jacket","portrait-by-ear","living-in-the-future-tense","the-occlusion-effect","instrument-label","secondnest-dove-52","home-improvement","seoul-bakeries","english-fluency","obm-apparatus-4795","decision-storage-system","mug-shot-of-my-desk","dark-roast","unevenly-shaped-apple","idle-mode","shadow-chasing","complaint-box","outlook-on-life","dear-seoul","livin-la-vida-local","running-to-the-moon","frequent-flyer","suspicious-cake-erosion-reported","everything-you-ve-ever-spilled","kenbaiki","a-brief-employment-history","seoul-feed","secondnest","domestic-archeology","farewell-to-the-pen-that-just-fell-behind-the-desk","how-i-feel-about-the-future","felt-time","management-material","birds-just-going-to-bathroom","the-other-bird","negative-id","metro-match-daily","wife-evolves-into-a-scarier-pokemon","seoul-every-few-years","an-attentive-landlord","secondnest-woodpecker-39","say-my-name","naturally-careful","a-buying-opportunity","water-cooler-topics-for-wfh-spouses","obm-apparatus-4792","i-feel-neglected-the-solitary-life-of-a-once-worn-lingerie","intelligence-had-a-good-run","omen-ops","i-hurt-new-york","bean-bag-spineless-chair-for-spineless-people","the-perfect-amount-of-tea","instrument-questions","seoul-crushing","other","the-dislike-button-and-the-rise-of-bad-engagement","november-in-my-soul","perch-chat","we-cant-both-do-tuesday","six-things-to-do-when-your-wife-s-not-talking-to-you","do-you-cycle","passport-stamp-archive","on-privilege","i-would-hurt-a-fly","when-you-grow-up-poor","secondnest-egret-49","sky-over-seoul","a-gifted-child","seoul-decode","childrens-museum","just-checking-the-weather","step-on-me-please","obm-apparatus-4796","going-to-the-market","i-m-a-cat-and-you-should-just-stop","cest-la-vie","instrument-deadend","thought-time-insight","8-things-my-husband-doesn-t-know-about-me","austen-at-work","instrument-debug-u"],"releases":["sillok","floaters"],"openers":["active-listening","thin-walls","a-brief-employment-history","the-other-bird","the-perfect-amount-of-tea","of-my-own-making","unsupervised","winter-flowers","maternal-override","unobstructed-views","wireless-charging","manage-grudges"],"deep":["sillok","an-open-letter-to-jensen-huang-from-his-leather-jacket","instrument-label","seoul-bakeries","dear-seoul","running-to-the-moon","kenbaiki","seoul-feed","secondnest","metro-match-daily","wife-evolves-into-a-scarier-pokemon","seoul-every-few-years","a-buying-opportunity","obm-apparatus-4792","i-feel-neglected-the-solitary-life-of-a-once-worn-lingerie","omen-ops","seoul-crushing","the-dislike-button-and-the-rise-of-bad-engagement","perch-chat","passport-stamp-archive","sky-over-seoul","seoul-decode","cest-la-vie","instrument-deadend","8-things-my-husband-doesn-t-know-about-me","austen-at-work","instrument-debug-u"],"mix":["felt-time","active-listening","the-lid","thin-walls","take-out-earbud","a-brief-employment-history","on-privilege","little-moon","the-other-bird","decision-storage-system","management-material","outlook-on-life","nonbinding-input","the-perfect-amount-of-tea","an-accidental-education","the-occlusion-effect","the-leg","mug-shot-of-my-desk","the-british-food-pyramid","competitive-frugality","how-i-feel-about-the-future","portrait-by-ear","seoul-bakeries","negative-id","complaint-box","bird-to-bird","to-be-continued","dear-seoul","comfort-engineering","frequent-flyer","take-a-breath","idle-mode","obm-apparatus-4795","what-do-you-want-questions-from-my-fridge","living-in-the-future-tense","the-shape-of-us","livin-la-vida-local","suspicious-cake-erosion-reported","domestic-archeology","wife-evolves-into-a-scarier-pokemon","naturally-careful","a-gifted-child","just-checking-the-weather","english-fluency","home-improvement","everything-you-ve-ever-spilled"],"intro":["skip-silence","about","secondnest-pelican-55"],"pair":["against-my-better-judgment","without-my-better-judgment"],"titles":["Winter Flowers","Maternal Override","Unobstructed Views","Unsupervised","Floaters","Wireless Charging","I Can't Watch TV Without Doing Math","A Life in Seasons","Compound Regret","Intellectual Constipation","Breakfast Reading","Personal Boundaries","Sillok","Of My Own Making","A Long Way Back","I Know, Mum","Skip Silence","About","Pelican, 55","The British Food Pyramid","The Pursuit of Comfort","Little Moon","Competitive Frugality","Take Out Earbud","Nonbinding Input","An Accidental Education","What Do You Want? — Questions From My Fridge","To Be Continued","The Shape of Us","The Leg","Bird to Bird","Against My Better Judgment","Manage Grudges","Active Listening","Shelf Life","Without My Better Judgment","The Lid","Take a Breath","Thin Walls","An Open Letter to Jensen Huang From His Leather Jacket","Portrait by Ear","Living in the Future Tense","The Occlusion Effect","label","Dove, 52","Home Improvement","Paris Baguettes in Seoul","English Fluency","Why doesn't an apology undo it?","Decision Storage System","Mug Shot of My Desk","Dark Roast","Unevenly Shaped Apple","Idle Mode","Shadow Chasing","Complaint Box","Outlook on Life","Dear Seoul,","Livin’ la Vida Local","Running to the Moon","Frequent Flyer","Suspicious Cake Erosion Reported","Everything You’ve Ever Spilled","Kenbaiki","A Brief Employment History","The indicator feed","SecondNest","Domestic Archeology","Farewell to the Pen That Just Fell Behind The Desk","How I Feel About the Future","Felt Time","Evil but Effective","Birds Just Going to Bathroom","The Other Bird","Negative ID","Metro Match Daily","Wife Evolves Into a Scarier Pokemon","Every Few Years, the Country Goes Off","An Attentive Landlord","Woodpecker, 39","Say My Name","Naturally Careful","A Buying Opportunity","Water Cooler Topics for WFH Spouses","How different are a romantic and a cynic?","I Feel Neglected : The Solitary Life of a Once-Worn Lingerie","Intelligence Had a Good Run","omen.ops","I Hurt New York","Bean Bag — Spineless Chair for Spineless People","The perfect amount of tea","who's asking","Seoul Crushing","Other?","A good time to be Randall Flagg.","November in my soul","The Perch","We can’t both do Tuesday","Six Things to Do When Your Wife’s Not Talking To You","Do you cycle?","Passport Stamp Archive","On privilege","I Would Hurt a Fly","When you grow up poor","Egret, 49","the sky over Seoul","A gifted child","Decode the Korean web","Children’s Museum","Just Checking the Weather","Step on Me Please","Why do the same words carry different weight?","Going to the Market","I’m a Cat, and You Should Just Stop","C’est la vie","deadend","Thought + Time ≠ Insight","8 Things My Husband Doesn’t Know About Me","It is a truth universally acknowledged…","debug::u"]});
