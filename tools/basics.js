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
    if (b.startsWith("### ")) return `<h3>${inline(b.slice(4))}</h3>`;
    if (b === "[圖：調整前後]") return windowFigure();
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
  // [stage, outcome, bad?, [體質, 誘發, 持續] heights, [誘發 label, 持續 label], case lines]
  const stages = [
    ["發病前", "睡得著", 0, [40, 0, 0], [], []],
    ["急性期", "失眠", 1, [40, 80, 0], ["誘發"], ["工作變動"]],
    ["慢性期", "還是失眠", 1, [40, 22, 70], ["誘發變小", "持續"], ["工作穩定了", "但提早上床", "擔心睡不著"]],
    ["CBT-I 後", "睡眠改善", 0, [40, 22, 22], ["誘發", "持續變小"], ["縮短躺床", "修正擔心"]],
  ];
  const base = 222, line = base - 98, top = 30, w = 78, col = 90;
  const cols = stages.map(([name, out, bad, hs, lab, kase], i) => {
    const cx = col * i + col / 2;
    let y = base;
    const segs = hs.map((h, k) => {
      if (!h) return "";
      y -= h;
      const s = `<g class="p${k + 1}"><rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="3"/><text x="${cx}" y="${y + h / 2}" dominant-baseline="central">${k ? lab[k - 1] : "體質"}</text></g>`;
      y -= 2;
      return s;
    }).join("");
    if ((base - y - 2 > 98) !== !!bad) throw new Error("3P: " + name + " on the wrong side of the threshold");
    return `<text class="out${bad ? " bad" : ""}" x="${cx}" y="18">${out}</text>${segs}<text class="out" x="${cx}" y="${base + 20}">${name}</text>${kase.map((l, n) => `<text class="case" x="${cx}" y="${base + 39 + n * 17}">${l}</text>`).join("")}`;
  }).join("\n");
  return `<figure class="p3fig"><svg viewBox="0 0 360 300" role="img" aria-labelledby="p3t p3d"><title id="p3t">3P model 示意圖</title><desc id="p3d">發病前只有體質，低於失眠閾值，睡得著。急性期加上誘發因素（工作變動），超過閾值，開始失眠。慢性期工作穩定了，誘發因素變小，但提早上床和擔心睡不著這些持續因素變大，所以還是失眠。CBT-I 後持續因素變小，回到閾值以下，睡眠改善。</desc>
<rect class="zone" x="0" y="${top}" width="360" height="${line - top}"/><text class="lab" x="6" y="${top + 16}">失眠區</text>
<line class="thr" x1="0" x2="360" y1="${line}" y2="${line}"/><text class="lab" x="6" y="${line + 16}">閾值</text>
<line class="axis" x1="0" x2="360" y1="${base}" y2="${base}"/>
${cols}</svg>
<figcaption>示意圖，高度不是實際數值；CBT-I 的效果因人而異。</figcaption></figure>`;
}

// ---------- sleep window, before and after (the case: 22:00-06:30 in bed, 5.5 h asleep) ----------
function windowFigure() {
  const W = 352, x = h => 4 + h / 8.5 * W;
  const night = [["醒", 1.25], ["睡", 2.25], ["醒", 1], ["睡", 2.25], ["醒", .75], ["睡", 1]];
  const sum = k => night.filter(n => n[0] === k).reduce((s, n) => s + n[1], 0);
  if (sum("睡") !== 5.5 || sum("醒") !== 3) throw new Error("sleep window figure does not match the case");
  let h = 0;
  const box = (c, from, to, y, label) => `<g class="${c}"><rect x="${(x(from) + .75).toFixed(1)}" y="${y}" width="${(x(to) - x(from) - 1.5).toFixed(1)}" height="36" rx="3"/><text x="${((x(from) + x(to)) / 2).toFixed(1)}" y="${y + 18}" dominant-baseline="central">${label}</text></g>`;
  const bars = night.map(([k, len]) => box(k === "醒" ? "awk" : "slp", h, h += len, 26, k)).join("");
  return `<figure class="p3fig"><svg viewBox="0 0 360 194" role="img" aria-labelledby="swt swd"><title id="swt">案例調整前後的躺床時間</title><desc id="swd">現在：22:00 到 06:30 躺床 8.5 小時，睡 5.5 小時，分散在一整晚的清醒時間共 3 小時。調整後：01:00 才上床，06:30 起床，只躺 5.5 小時。</desc>
<text class="l out" x="4" y="16">現在：躺 8.5 小時，只睡 5.5 小時</text>${bars}
<text class="l case" x="4" y="78">22:00 上床</text><text class="r case" x="356" y="78">06:30 起床</text>
<text class="l out" x="4" y="118">調整後：只躺 5.5 小時</text>${box("off", 0, 3, 128, "還不上床")}${box("slp", 3, 8.5, 128, "sleep window")}
<text class="l case" x="${x(3).toFixed(1)}" y="180">01:00 上床</text><text class="r case" x="356" y="180">06:30 不變</text></svg>
<figcaption>示意圖。清醒的時段依案例描述畫出，實際分布看睡眠日記。</figcaption></figure>`;
}

// ---------- calculator (works on calc.js) ----------
const calc = `<details class="qa calcbox js-only"><summary id="calc-t">換個數字算算看</summary><div><form class="calc" id="calc" aria-labelledby="calc-t">
<fieldset class="seg"><legend class="sr">用途</legend>
<label><input type="radio" name="mode" value="first" checked><span>第一次設定</span></label><label><input type="radio" name="mode" value="weekly"><span>每週調整</span></label></fieldset>
<div class="fields">
<label>上床時間<input type="time" name="bed" value="22:00" required></label>
<label>起床時間<input type="time" name="rise" value="06:30" required></label>
<label>平均實際睡眠（小時）<input type="number" name="tst" value="5.5" min="1" max="14" step="0.25" inputmode="decimal" required></label>
</div>
<output id="calc-out" aria-live="polite"></output>
<p class="note">預設數字是案例。時間用 1–2 週睡眠日記的平均值。教學練習用，實際執行前先看上方的安全提醒。</p>
</form></div></details>`;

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
const [cbti, how, ...extra] = s4.split(/^### /m);      // the one ### part is folded, with the calculator inside
if (!how || extra.length) throw new Error("section 4 needs exactly one ### part");
const cut = how.search(/$/m);
let h4 = render(cbti) + `<details class="qa howto"><summary>${inline(how.slice(0, cut))}</summary><div>${render(how.slice(cut))}${calc}</div></details>`;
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
S("quiz", "自我測驗", `<details class="qa quizbox"><summary>開始作答（${quizItems.length} 題）</summary><div>${quiz}</div></details>`),
S("sources", "出處", `<ol class="refs">${items(refs.split("\n")).map((i, n) => `<li id="ref-${n + 1}">${inline(i.text)}</li>`).join("")}</ol><p class="note">文中標<span class="own">整理</span>的句子是整理者歸納的，沒有單一原文。</p>`),
].join("\n\n");

write("index.html", frame({
  file: "index.html", title: "認識慢性失眠｜林俊言醫師",
  desc: "給醫學生的慢性失眠基礎課：怎麼診斷、為什麼會持續（3P model）、怎麼評估、CBT-I 怎麼做、藥物放在哪裡。附案例、sleep window 計算器與自我測驗。",
  h1: "認識慢性失眠", lead: "給醫學生的基礎課：怎麼診斷、為什麼會持續、怎麼治療。",
  by: `林俊言醫師整理・2026-12-11<br>一般民眾請看<a href="${FACTORS}">干擾睡眠的八大因素</a>；值班當晚請看<a href="${ONCALL}">值班失眠處置</a>`,
  nav: [["flow", "流程"], ["diagnosis", "診斷"], ["why", "機轉"], ["assess", "評估"], ["cbti", "CBT-I"], ["drugs", "藥物"], ["quiz", "測驗"]], main,
}));
