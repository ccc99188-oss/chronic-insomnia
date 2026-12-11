// content/basics.md -> index.html (page 1)
const { read, inline, frame, write, FACTORS, ONCALL } = require("./lib");
const md = read("content/basics.md");

// ---------- small markdown renderer ----------
function table(lines) {
  const rs = lines.map(l => l.replace(/^\||\|$/g, "").split("|").map(c => c.trim())).filter(r => !/^-+$/.test(r[r.length - 1]));
  return `<div class="wide"><table class="fit"><thead><tr>${rs[0].map(c => c ? `<th scope="col">${inline(c)}</th>` : "<td></td>").join("")}</tr></thead><tbody>${rs.slice(1).map(r =>
    `<tr>${r.map((c, i) => i ? `<td>${inline(c)}</td>` : `<th scope="row">${inline(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function items(lines) {             // continuation lines (indented) are kept as item.more
  const out = [];
  for (const l of lines) {
    const m = l.match(/^(?:-|\d+\.) (.*)$/);
    if (m) out.push({ text: m[1], more: [] }); else out[out.length - 1].more.push(l.trim());
  }
  return out;
}
function render(text) {
  return text.split(/\n\n+/).map(b => b.trim()).filter(Boolean).map(b => {
    const L = b.split("\n");
    if (b.startsWith("|")) return table(L);
    if (b.startsWith("> ")) return `<blockquote>${inline(L.map(l => l.replace(/^> ?/, "")).join(""))}</blockquote>`;
    if (/^(-|\d+\.) /.test(b)) { const t = b[0] === "-" ? "ul" : "ol"; return `<${t}>${items(L).map(i => `<li>${inline(i.text)}</li>`).join("")}</${t}>`; }
    const solo = b.match(/^\*\*([^*。]{2,18})\*\*(\s*(?:\[\d\])*)$/);       // a short bold line alone is a sub-heading
    if (solo) return `<h3>${inline(solo[1] + solo[2])}</h3>`;
    return `<p>${L.map(inline).join("<br>")}</p>`;
  }).join("\n");
}
const sec = {};
md.split(/^## /m).slice(1).forEach(s => { const i = s.indexOf("\n"); sec[s.slice(0, i).trim()] = s.slice(i + 1).trim(); });
const take = k => { const n = Object.keys(sec).find(x => x.startsWith(k)); if (!n) throw new Error("missing " + k); const v = sec[n]; delete sec[n]; return [n, v]; };

// ---------- 3P figure: schematic, heights are illustrative ----------
function figure() {
  const stages = [["發病前", 34, 0, 0], ["急性期", 34, 62, 0], ["剛變慢性", 34, 34, 30], ["慢性", 34, 12, 62]];
  const base = 208, line = base - 80, w = 46, x0 = 44, step = 78;
  const seg = (x, y, h, c) => h ? `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>` : "";
  const bars = stages.map(([n, a, b, c], i) => {
    const x = x0 + i * step, ya = base - a, yb = ya - b - (b ? 2 : 0), yc = yb - c - (c ? 2 : 0);
    return seg(x, ya, a, "p1") + seg(x, yb, b, "p2") + seg(x, yc, c, "p3") + `<text x="${x + w / 2}" y="${base + 20}" text-anchor="middle">${n}</text>`;
  }).join("");
  return `<figure class="p3fig"><svg viewBox="14 84 336 152" role="img" aria-labelledby="p3t p3d"><title id="p3t">3P model 示意圖</title><desc id="p3d">發病前只有體質，低於失眠閾值。急性期加上誘發因素，超過閾值。變成慢性後，誘發因素變小，持續因素變大，所以仍在閾值之上。</desc>
<line class="axis" x1="26" x2="344" y1="${base}" y2="${base}"/>${bars}
<line class="thr" x1="26" x2="344" y1="${line}" y2="${line}"/><text x="28" y="${line - 7}">失眠閾值</text></svg>
<ul class="key3"><li><i class="p3"></i>Perpetuating 持續因素</li><li><i class="p2"></i>Precipitating 誘發因素</li><li><i class="p1"></i>Predisposing 體質</li></ul>
<figcaption>誘發因素變小後，持續因素接手，失眠仍在閾值之上。示意圖，高度不是實際數值。</figcaption></figure>`;
}

// ---------- calculator (works on calc.js) ----------
const calc = `<form class="calc js-only" id="calc" aria-labelledby="calc-t">
<h3 id="calc-t">睡眠效率與 sleep window 計算器</h3>
<fieldset class="seg"><legend class="sr">用途</legend>
<label><input type="radio" name="mode" value="first" checked><span>第一次設定</span></label><label><input type="radio" name="mode" value="weekly"><span>每週調整</span></label></fieldset>
<div class="fields">
<label>上床時間<input type="time" name="bed" value="22:00" required></label>
<label>起床時間<input type="time" name="rise" value="06:30" required></label>
<label>平均實際睡眠（小時）<input type="number" name="tst" value="5.5" min="1" max="14" step="0.25" inputmode="decimal" required></label>
</div>
<output id="calc-out" aria-live="polite"></output>
<p class="note">預設數字是案例。時間用 1–2 週睡眠日記的平均值。教學練習用，實際執行前先看下方的安全提醒。</p>
</form>`;

// ---------- page ----------
const [, goals] = take("學完要會"), [, kase] = take("先看一個案例");
const [, flowMd] = take("看診流程");
const [flowIntro, flowTable] = flowMd.split("\n\n");
const flow = `${render(flowIntro)}<ol class="flow">${flowTable.split("\n").slice(2).map(l => {
  const [q, when, then, to] = l.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
  return `<li><a class="fq" href="#${to}">${inline(q)}</a><div class="fx"><b>${when}</b><span>${inline(then)}</span></div></li>`;
}).join("")}</ol>`;
const [, s1] = take("1."), [, s2] = take("2."), [, s3] = take("3."), [, s4] = take("4."), [, s5] = take("5."), [, s6] = take("6."), [, s7] = take("7."), [, refs] = take("出處");
if (Object.keys(sec).length) throw new Error("unplaced sections: " + Object.keys(sec));
const after = (html, mark, add) => { if (html.split(mark).length !== 2) throw new Error("marker: " + mark); return html.replace(mark, mark + add); };
const before = (html, mark, add) => { if (html.split(mark).length !== 2) throw new Error("marker: " + mark); return html.replace(mark, add + mark); };
const qa = (q, a) => `<details class="qa"><summary>${q}</summary><div>${a}</div></details>`;
const caseQA = items(s6.split("\n")).map(i => { const m = i.text.match(/^\*\*(.+?)\*\*\s*(.+)$/); return qa(inline(m[1].replace(/：$/, "")), `<p>${inline(m[2])}</p>`); }).join("");
const quizItems = items(s7.split("\n"));
const quiz = `<ol class="quiz" id="quiz-list">${quizItems.map(i => {
  const [opt, ans] = i.more, right = ans.match(/^\*\*(.+?)。\*\*/)[1], opts = opt.replace(/^選項：/, "").split("／");
  if (!opt.startsWith("選項：") || opts.filter(o => o === right).length !== 1) throw new Error("quiz: " + i.text);
  return `<li><p>${inline(i.text)}</p><div class="opts js-only">${opts.map(o => `<button type="button"${o === right ? " data-ok" : ""}>${o}</button>`).join("")}</div><p class="ans" role="status">${inline(ans)}</p></li>`;
}).join("")}</ol><p class="score js-only" id="score" role="status"></p>`;
const S = (id, h, body) => `<section id="${id}">\n<h2>${h}</h2>\n${body}\n</section>`;
const [quote, ...think] = kase.split("\n\n");

const h2 = render(s2).replace("</table></div>", "</table></div>\n" + figure());
let h4 = before(render(s4), "<p>各版本做法略有不同", calc);
h4 = h4.replace(/<p><strong>安全提醒：[\s\S]*?<\/ul>/, m => `<div class="warnline">${m}</div>`);
if (!h4.includes("warnline")) throw new Error("safety box missing");

const main = [
`<section id="start" class="start"><div><h2>學完要會的四件事</h2>${render(goals)}</div>
<div class="case"><h2>案例<small>虛構，貫穿全頁</small></h2>${render(quote)}${think.map(render).join("")}</div></section>`,
S("flow", "看診流程", flow),
S("diagnosis", "怎麼診斷", render(s1)),
S("why", "為什麼會變成慢性：3P model", h2),
S("assess", "怎麼評估", render(s3)),
S("cbti", "首選治療：CBT-I", h4),
S("drugs", "藥物的位置", render(s5)),
S("answer", "回到案例", `<p>先自己回答，再點開對照。</p>${caseQA}`),
S("quiz", "自我測驗", quiz),
S("sources", "出處", `<ol class="refs">${items(refs.split("\n")).map((i, n) => `<li id="ref-${n + 1}">${inline(i.text)}</li>`).join("")}</ol><p class="note">文中標<span class="own">整理</span>的句子是整理者歸納的，沒有單一原文。</p>`),
].join("\n\n");

write("index.html", frame({
  file: "index.html", title: "認識慢性失眠｜林俊言醫師",
  desc: "給醫學生的慢性失眠基礎課：怎麼診斷、為什麼會持續（3P model）、怎麼評估、CBT-I 怎麼做、藥物放在哪裡。附案例、sleep window 計算器與自我測驗。",
  h1: "認識慢性失眠", lead: "給醫學生的基礎課：怎麼診斷、為什麼會持續、怎麼治療。",
  by: `林俊言醫師整理・2026-12-11<br>一般民眾請看<a href="${FACTORS}">干擾睡眠的八大因素</a>；值班當晚請看<a href="${ONCALL}">值班失眠處置</a>`,
  nav: [["flow", "流程"], ["diagnosis", "診斷"], ["why", "機轉"], ["assess", "評估"], ["cbti", "CBT-I"], ["drugs", "藥物"], ["quiz", "測驗"]], main,
}));
