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
    else return;
    el.scrollIntoView({ block: "start" });
  };
  addEventListener("hashchange", go);
  document.addEventListener("click", e => {          // same hash twice fires no hashchange
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute("href") === location.hash) setTimeout(go);
  });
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
  addEventListener("load", () => { go(); requestAnimationFrame(() => root.classList.add("ready")); });

  let was = [];
  addEventListener("beforeprint", () => { was = [...document.querySelectorAll("details:not([open])")]; was.forEach(d => (d.open = true)); });
  addEventListener("afterprint", () => was.forEach(d => (d.open = false)));
})();
