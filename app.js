(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const bodies = [...document.querySelectorAll("#matrix tbody")];
  const set = (tb, open) => {
    tb.classList.toggle("open", open);
    tb.querySelector("button").setAttribute("aria-expanded", open);
  };
  bodies.forEach(tb => {
    set(tb, false);
    tb.querySelector(".row").addEventListener("click", () => {
      if (String(getSelection())) return;            // let people select text
      set(tb, !tb.classList.contains("open"));
    });
  });

  const buttons = [...document.querySelectorAll(".filters button")];
  const status = document.getElementById("filter-status");
  const filter = f => {
    buttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.f === f));
    let n = 0;
    bodies.forEach(tb => { tb.hidden = f !== "all" && tb.dataset.view !== f; if (!tb.hidden) n++; });
    if (status) status.textContent = `顯示 ${n} 類藥物`;
  };
  buttons.forEach(b => b.addEventListener("click", () => filter(b.dataset.f)));

  // links to a drug or a folded section open it first
  const go = () => {
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!el) return;
    if (el.matches("tbody")) { filter("all"); set(el, true); }
    else if (el.matches("details")) el.open = true;
    else if (el.id === "quiz") el.querySelector("details").open = true;
    else return;
    el.scrollIntoView({ block: "start" });
  };
  addEventListener("hashchange", go);
  document.addEventListener("click", e => {          // same hash twice fires no hashchange
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute("href") === location.hash) setTimeout(go);
  });
  // quiz (page 1)
  const quiz = [...document.querySelectorAll("#quiz-list > li")], score = document.getElementById("score");
  const tally = () => {
    const done = quiz.filter(li => li.dataset.r), ok = done.filter(li => li.dataset.r === "ok").length;
    score.innerHTML = done.length < quiz.length ? `已作答 ${done.length}／${quiz.length} 題` : `答對 ${ok}／${quiz.length} 題 <button type="button">再做一次</button>`;
  };
  quiz.forEach(li => {
    const bs = [...li.querySelectorAll(".opts button")];
    bs.forEach(b => b.addEventListener("click", () => {
      if (li.dataset.r) return;
      const ok = "ok" in b.dataset;
      li.dataset.r = ok ? "ok" : "no";
      bs.forEach(x => { x.setAttribute("aria-disabled", "true"); if ("ok" in x.dataset) x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      li.querySelector(".ans").dataset.mark = ok ? "答對了。" : "正確答案：";
      tally();
    }));
  });
  if (score) {
    tally();
    score.addEventListener("click", e => {
      if (!e.target.matches("button")) return;
      quiz.forEach(li => { delete li.dataset.r; li.querySelectorAll(".opts button").forEach(b => { b.removeAttribute("aria-disabled"); b.className = ""; }); });
      tally();
      document.getElementById("quiz").scrollIntoView();
      quiz[0].querySelector("button").focus({ preventScroll: true });
    });
  }

  // citation: show the source in place instead of jumping to the end
  let card, from;
  const close = () => { if (card && !card.hidden) { card.hidden = true; if (from) from.focus({ preventScroll: true }); } };
  document.addEventListener("click", e => {
    const a = e.target.closest(".cite a");
    if (!a) { if (card && !e.target.closest(".refcard")) card.hidden = true; return; }
    const ref = document.querySelector(a.getAttribute("href"));
    if (!ref) return;
    e.preventDefault();
    if (!card) {
      card = document.createElement("div");
      card.className = "refcard"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "出處"); card.tabIndex = -1;
      card.addEventListener("click", ev => { if (ev.target.closest("button")) close(); });
      document.body.append(card);
    }
    from = a;
    card.innerHTML = `<p><b>${a.textContent}.</b> ${ref.innerHTML}</p><button type="button" aria-label="關閉">✕</button>`;
    card.hidden = false;
    card.focus({ preventScroll: true });
  });
  addEventListener("keydown", e => { if (e.key === "Escape") close(); });

  // highlight the section being read
  const links = [...document.querySelectorAll(".bar a")], bar = document.querySelector(".bar .in");
  const targets = links.map(a => document.getElementById(a.hash.slice(1)));
  let at = -1, queued = false;
  const spy = () => {
    queued = false;
    let n = -1;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * .35) n = i; });
    if (n === at) return;
    at = n;
    links.forEach((a, i) => i === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    if (n >= 0) bar.scrollTo({ left: links[n].offsetLeft - bar.clientWidth / 2 + links[n].offsetWidth / 2 });
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; setTimeout(spy, 60); } }, { passive: true });
  spy();

  // sleep window calculator (page 1)
  const form = document.getElementById("calc");
  if (form) {
    const out = document.getElementById("calc-out");
    const hm = m => { m = Math.round(m); return `${Math.floor(m / 60)} 小時${m % 60 ? ` ${m % 60} 分` : ""}`; };
    const calc = () => {
      const f = new FormData(form), r = form.checkValidity() ? SleepCalc.run(Object.fromEntries(f)) : { error: "請填完整的時間和睡眠時數。" };
      out.innerHTML = r.error ? `<p>${r.error}</p>` :
        `<dl><div><dt>睡眠效率</dt><dd>${+r.se.toFixed(1)}%</dd></div><div><dt>躺床時間</dt><dd>${hm(r.tib)} → ${hm(r.win)}</dd></div><div class="big"><dt>新的上床時間</dt><dd>${r.bedtime}</dd></div></dl>` +
        `<p>${r.rule}，起床時間固定 ${r.rise}。</p>`;
    };
    form.addEventListener("input", calc);
    form.addEventListener("submit", e => e.preventDefault());
    calc();
  }

  go();
  addEventListener("load", () => {
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const nav = performance.getEntriesByType("navigation")[0];
    if (el && (!nav || nav.type === "navigate")) el.scrollIntoView();   // layout may have moved since the first jump
    go();
    requestAnimationFrame(() => root.classList.add("ready"));
  });

  let was = [];
  addEventListener("beforeprint", () => { was = [...document.querySelectorAll("details:not([open])")]; was.forEach(d => (d.open = true)); });
  addEventListener("afterprint", () => was.forEach(d => (d.open = false)));
})();
