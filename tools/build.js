// content/guidelines.md -> guidelines.html (page 2), and runs basics.js for page 1
// Usage: node tools/build.js
// All facts live in content/*.md; these files only do layout.
const { read, inline, frame, write } = require("./lib");
const md = read("content/guidelines.md");

// ---------- read content ----------
function section(name, level = 2) {
  const h = "#".repeat(level) + " " + name + "\n", i = md.indexOf("\n" + h);
  if (i < 0) throw new Error("missing section: " + name);
  const rest = md.slice(i + 1 + h.length);
  const end = rest.search(new RegExp(`^#{1,${level}} `, "m"));
  return (end < 0 ? rest : rest.slice(0, end)).trim();
}
const rows = text => text.split("\n").filter(l => l.startsWith("|"))
  .map(l => l.replace(/^\||\|$/g, "").split("|").map(c => c.trim()))
  .filter(r => !/^-+$/.test(r[0]));
const list = text => text.split("\n").filter(l => /^(-|\d+\.) /.test(l)).map(l => l.replace(/^(-|\d+\.) /, ""));
const prose = text => text.split("\n").filter(l => l && !/^(\||-|\d+\. |#)/.test(l));
const ul = (items, tag = "ul") => `<${tag}>${items.map(x => `<li>${inline(x)}</li>`).join("")}</${tag}>`;
const ps = items => items.map(x => `<p>${inline(x)}</p>`).join("");

// ---------- verdicts ----------
const V = {
  "✅": ["yes", "建議", "✓"], "🟡": ["maybe", "可考慮", "△"], "⚪": ["unsure", "證據不足", "?"],
  "❌": ["no", "不建議", "✕"], "➖": ["none", "未提及", "–"], "❓": ["todo", "待查", "…"],
};
function cell(raw) {
  if (/^➖ 摘要未提 ❓$/.test(raw)) return { k: "todo", d: "", bare: true };
  const m = raw.match(/^(✅|🟡|⚪|❌|➖|❓)\s*(.*)$/u);
  if (!m) return { k: "text", d: raw };
  const k = V[m[1]][0];
  let d = m[2];
  const said = V[m[1]][1];                                                  // drop words the pill already says
  if (d === said || d.startsWith(said + "（")) d = d.slice(said.length).trim();
  d = d.replace(/^（([^（）]+)）$/, "$1");
  if (/^[A-D]$/.test(d)) d = "等級 " + d;
  if (d && /[✅🟡⚪❌➖❓]/u.test(d)) throw new Error("stray mark: " + raw);
  return { k, d, bare: !d };
}
const meta = Object.fromEntries(Object.values(V).map(v => [v[0], v]));
const pill = k => k === "text" ? "" : `<span class="pill ${k}"><i aria-hidden="true">${meta[k][2]}</i>${meta[k][1]}</span>`;
const G = { "European 2023": "歐洲 2023" };
const gname = h => G[h.replace(/（.*）/, "")] || h.replace(/（.*）/, "");

// ---------- table 1: order + non-drug ----------
const T1 = rows(section("表一：非藥物治療與治療順序"));
const t1h = T1[0].slice(1).map(gname);
const isOrder = q => /誰先| vs /.test(q);
function cards(rs) {
  const body = rs.map(r => {
    const cs = r.slice(1).map(cell);
    const names = k => cs.map((c, i) => c.bare && c.k === k ? t1h[i] : "").filter(Boolean);
    const rest = [["none", "未提及"], ["todo", "待查"]].filter(([k]) => names(k).length)
      .map(([k, l]) => `${l}：${names(k).join("、")}`).join("　");
    return `<tr><th scope="row">${inline(r[0])}</th>` + cs.map((c, i) =>
      `<td data-g="${t1h[i]}"${c.bare && (c.k === "none" || c.k === "todo") ? ' class="quiet"' : ""}>${pill(c.k)}${c.d ? `<span class="d">${inline(c.d)}</span>` : ""}</td>`).join("") +
      `<td class="rest" aria-hidden="true">${rest}</td></tr>`;
  }).join("\n");
  return `<div class="wide"><table class="cards"><thead><tr><th scope="col">問題</th>${t1h.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>\n${body}\n</tbody></table></div>`;
}

// ---------- table 2: drugs ----------
const S2 = section("表二：藥物");
const drugPart = S2.split("\n### ")[0];
const T2 = rows(drugPart);
const t2h = T2[0].slice(1).map(gname);
const lic = rows(section("台灣許可證狀況", 3)).slice(1);
const LIC = ["適應症包含失眠", "適應症為短期緩解入睡困擾", "有許可證，但適應症沒有失眠（off-label）"];
if (lic.map(r => r[0]).join() !== LIC.join()) throw new Error("licence groups changed");
const why = rows(section("表三：為什麼看法不同")).slice(1);
const slug = s => s.toLowerCase().replace(/（.*）/, "").trim();
function licence(name) {
  const s = slug(name), hit = lic.filter(r => r[1].toLowerCase().split(/[、；（）\s]/).includes(s));
  if (hit.length !== 1) throw new Error("licence lookup: " + name + " " + hit.length);
  return hit[0][0];
}
const VIEW = { diff: "看法不同", yes: "支持使用", no: "都不建議" };
const drugs = T2.slice(1).map(r => {
  const cs = r.slice(1).map(cell), ks = cs.map(c => c.k).filter(k => k !== "none");
  const pos = ks.some(k => k === "yes" || k === "maybe"), neg = ks.some(k => k === "no" || k === "unsure");
  const view = pos && neg ? "diff" : pos ? "yes" : "no";
  return { name: r[0], id: "d-" + slug(r[0]).replace(/\W+/g, "-"), cs, view, n: ks.length, lic: licence(r[0]), why: why.find(w => slug(w[0]) === slug(r[0])) };
});
const diffs = drugs.filter(d => d.view === "diff");
if (diffs.length !== why.length || diffs.some(d => !d.why)) throw new Error("表三 does not match the disagreements in 表二");
const count = v => drugs.filter(d => d.view === v).length;
const nameHtml = n => { const m = n.match(/^(.+?)（(.+)）$/); return m ? `${m[1]} <small>${m[2]}</small>` : n; };

const matrix = `<table class="matrix" id="matrix"><thead><tr><th scope="col">藥物</th>${t2h.map(h => `<th scope="col">${h.replace(" ", " <span>")}</span></th>`).join("")}</tr></thead>
${drugs.map(d => `<tbody data-view="${d.view}" id="${d.id}">
<tr class="row"><th scope="row"><button type="button" aria-expanded="true" aria-controls="${d.id}-x"><span>${nameHtml(d.name)}</span></button></th>${d.cs.map(c => `<td>${pill(c.k)}${c.d ? `<span class="d">${inline(c.d)}</span>` : ""}</td>`).join("")}</tr>
<tr class="more" id="${d.id}-x"><td colspan="${t2h.length + 1}"><dl>
${d.cs.map((c, i) => `<div class="g"><dt>${t2h[i]}</dt><dd>${meta[c.k][1]}${c.d ? "。" + inline(c.d) : ""}</dd></div>`).join("")}
${d.why ? `<div><dt>為什麼不同</dt><dd>${inline(d.why[2])}</dd></div>` : ""}${d.n === 1 ? `<div><dt>注意</dt><dd>這三份指引中，只有一份對它有正式建議。</dd></div>` : ""}
<div><dt>台灣許可證</dt><dd>${inline(d.lic)}</dd></div>
</dl></td></tr></tbody>`).join("\n")}
</table>`;

// ---------- page ----------
const S0 = section("先看結論");
const part = (name) => { const i = S0.indexOf(`**${name}**`); const r = S0.slice(i + name.length + 4); const e = r.indexOf("\n**"); return list(e < 0 ? r : r.slice(0, e)); };
const S1 = section("表一：非藥物治療與治療順序");
const Sread = section("怎麼讀");
const guides = rows(section("收錄的指引")).slice(1);
const refs = list(section("出處"));
const asOf = md.match(/整理日期：(\d{4}-\d{2}-\d{2})/)[1];
const tbl = rs => `<div class="wide"><table class="plain"><thead><tr>${rs[0].map(c => `<th scope="col">${inline(c)}</th>`).join("")}</tr></thead><tbody>${rs.slice(1).map(r => `<tr>${r.map((c, i) => i ? `<td>${inline(c)}</td>` : `<th scope="row">${inline(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const fold = (id, title, html) => `<details class="fold" id="${id}"><summary><h2>${title}</h2></summary><div class="fold-body">${html}</div></details>`;
const sub = (name) => { const s = section(name, 3); return `<h3>${name}</h3>${tbl(rows(s))}${list(s).length ? ul(list(s)) : ""}`; };
const main = `<section id="summary">
<h2>先看結論</h2>
<div class="two">
<div><h3>方向一致</h3>${ul(part("方向一致"))}</div>
<div><h3>看法不同</h3><p>這 ${diffs.length} 類藥物，指引的建議不一致。點藥名看原因。</p>
<ul class="diffs">${diffs.map(d => `<li><a href="#${d.id}"><b>${nameHtml(d.name)}</b><span>${inline(d.why[1])}</span></a></li>`).join("")}</ul></div>
</div>
</section>

<details class="fold key" id="key"><summary><h2>標示與等級怎麼讀</h2></summary><div class="fold-body">
<dl class="legend">${rows(Sread).slice(1).map(r => { const m = r[0].match(/^(\S+)/u)[1]; return `<div><dt>${pill(V[m][0])}</dt><dd>${inline(r[1])}</dd></div>`; }).join("")}</dl>
${ps(prose(Sread))}
</div></details>

<section id="order">
<h2>CBT-I 與藥物的先後順序</h2>
${cards(T1.slice(1).filter(r => isOrder(r[0])))}
${ps(prose(S1))}
</section>

<section id="nondrug">
<h2>非藥物治療</h2>
${cards(T1.slice(1).filter(r => !isOrder(r[0])))}
</section>

<section id="drugs">
<h2>藥物</h2>
<p>只列台灣有許可證、臨床上會用來助眠的 ${drugs.length} 類藥物。<span class="js-only">點藥名看各指引的條件、不同的原因和台灣許可證狀況。</span></p>
<div class="filters js-only" role="group" aria-label="篩選藥物">
<button type="button" data-f="all" aria-pressed="true">全部 ${drugs.length}</button>${Object.entries(VIEW).map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="false">${l} ${count(k)}</button>`).join("")}
</div>
<p class="sr" id="filter-status" role="status"></p>
${matrix}
${ul(list(drugPart))}
<p class="note">${inline(prose(drugPart)[0])}</p>
</section>

${fold("taiwan", "台灣許可證與沒有列入的藥", ps(prose(drugPart).slice(1)) + sub("台灣許可證狀況") + sub("沒有列入的項目"))}
${fold("guides", "收錄的指引", tbl(rows(section("收錄的指引"))))}
${fold("limits", "限制", ul(list(section("限制")), "ol"))}

<section id="sources">
<h2>出處</h2>
${ul(refs, "ol")}
</section>`;

write("guidelines.html", frame({
  file: "guidelines.html", title: "各國指引怎麼說｜認識慢性失眠",
  desc: `ACP、AASM、歐洲與 VA/DoD 共 ${guides.length} 份慢性失眠治療指引的逐項比較：CBT-I 與藥物的先後順序，以及台灣用得到的 ${drugs.length} 類藥物。`,
  h1: "各國指引怎麼說", lead: `${guides.length} 份慢性失眠治療指引逐項對照：哪裡一致，哪裡不同，為什麼不同。`,
  by: `林俊言醫師整理・${asOf}・對象是成人<strong>慢性失眠</strong>，不是值班當晚的急性處置`,
  nav: [["summary", "結論"], ["order", "治療順序"], ["nondrug", "非藥物"], ["drugs", "藥物"], ["sources", "出處"]], main,
}));
console.log("drugs", drugs.map(d => d.name + ":" + d.view).join(", "));
require("./basics");
