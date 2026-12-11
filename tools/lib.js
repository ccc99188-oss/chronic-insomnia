// shared by both pages: inline markdown + page frame
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..");
const SITE = "https://chunyenlin.com/chronic-insomnia/";
const FACTORS = "https://chunyenlin.com/sleep-8-factors/", ONCALL = "https://chunyenlin.com/insomnia-oncall/";
const read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = s => esc(s)
  .replace(/\[([^\]]+)\]\(((?:https?:|guidelines\.html|index\.html|#)[^)]*)\)/g, '<a href="$2">$1</a>')
  .replace(/\s*((?:\[\d\])+)(?!\()/g, m => `&#8288;<sup class="cite">${m.match(/\d/g).map(n => `<a href="#ref-${n}" aria-label="出處 ${n}">${n}</a>`).join(",")}</sup>`)
  .replace(/〔(整理[^〕]*)〕/g, '<span class="own">$1</span>')
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
  .replace(/C?BB?T-I|off-label/g, m => `<span class="nw">${m}</span>`);

const ver = crypto.createHash("sha1").update(read("style.css") + read("app.js") + read("calc.js")).digest("hex").slice(0, 8);
function frame({ file, title, desc, h1, lead, by, nav, main }) {
  const tab = (f, t) => `<a href="${f === "index.html" ? "./" : f}"${f === file ? ' aria-current="page"' : ""}>${t}</a>`;
  const url = SITE + (file === "index.html" ? "" : file);
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="林俊言醫師作品集">
<meta property="og:title" content="${title.split("｜")[0]}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#24405e">
<link rel="canonical" href="${url}">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="style.css?v=${ver}">
</head>
<body>
<a class="skip" href="#main">跳到主要內容</a>
<header class="hero"><div class="in">
  <a class="back" href="https://chunyenlin.com/">← 回作品集</a>
  <nav class="pages" aria-label="網站頁面">${tab("index.html", "認識慢性失眠")}${tab("guidelines.html", "各國指引怎麼說")}</nav>
  <h1>${h1}</h1>
  <p class="lead">${lead}</p>
  <p class="by">${by}</p>
</div></header>
<nav class="bar" aria-label="頁內導覽"><div class="in">${nav.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("")}</div></nav>
<main id="main" class="in">
${main}
</main>
<footer class="in">
<p>本頁為醫學教育用途，整理自所列指引與文獻，不能取代個別病人的臨床判斷。</p>
<p>一般民眾請看<a href="${FACTORS}">干擾睡眠的八大因素</a>。值班當晚的處置請看<a href="${ONCALL}">值班失眠處置</a>。<a href="https://chunyenlin.com/">回作品集</a></p>
</footer>
<script src="calc.js?v=${ver}"></script>
<script src="app.js?v=${ver}"></script>
</body>
</html>
`;
}
const write = (file, html) => {
  if (/初稿|待審|同上|請你決定/.test(html)) throw new Error("draft wording left in " + file);
  fs.writeFileSync(path.join(root, file), html);
  console.log(file, html.length);
};
module.exports = { read, esc, inline, frame, write, FACTORS, ONCALL };
