// [TOOL: A GUIDE FOR THE PHONE]  Turns a guide such as docs/GOOGLE-PLAY.md into a clean page with boxes to tick, and a PDF.
// Use: node tools/guide_page.js docs/GOOGLE-PLAY.md      (makes built/guide/GOOGLE-PLAY.html and .pdf)
// The page remembers the ticks on the phone. It knows only what our guides use: headings, paragraphs, lists, boxes, tables, quotes, links.
"use strict";
const fs = require("fs"), path = require("path"), { browser, sleep, ROOT } = require("../tests/browser.js");
const source = path.resolve(ROOT, process.argv[2] || "docs/GOOGLE-PLAY.md"), out = path.join(ROOT, "built/guide"), name = path.basename(source, ".md");
const line = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '<a href="$2">$1</a>');
let box = 0;
function block(part) {
  const rows = part.split("\n");
  if (/^#+ /.test(part)) { const n = part.match(/^#+/)[0].length; return `<h${n}>${line(part.slice(n + 1))}</h${n}>`; }
  if (part.startsWith("|")) { const cells = r => r.replace(/^\| | \|$/g, "").split(" | "); return `<div class="wide"><table><tr>${cells(rows[0].replace(/^\|\s+\|/, "| &nbsp; |")).map(c => `<th>${line(c).replace("&amp;nbsp;", "")}</th>`).join("")}</tr>${rows.slice(2).map(r => "<tr>" + cells(r).map(c => `<td>${line(c)}</td>`).join("") + "</tr>").join("")}</table></div>`; }
  if (part.startsWith(">")) return `<blockquote>${part.replace(/^> ?/gm, "").split(/\n\s*\n/).map(block).join("")}</blockquote>`;
  if (part.startsWith("- [ ] ")) return rows.map(r => `<label><input type="checkbox" id="b${++box}"><span>${line(r.slice(6))}</span></label>`).join("");
  if (part.startsWith("- ")) return `<ul>${rows.map(r => `<li>${line(r.slice(2))}</li>`).join("")}</ul>`;
  if (rows.every(r => /^(\d+\. )/.test(r))) return `<ol>${rows.map(r => `<li>${line(r.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`;
  if (/^\d+\. /.test(rows[1] || "")) return block(rows[0]) + block(rows.slice(1).join("\n"));
  return `<p>${line(rows.join(" "))}</p>`;
}
const words = fs.readFileSync(source, "utf8").trim(), title = words.match(/^# (.*)/)[1];
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
body{margin:0;background:#f6f2e8;color:#2c2118;font:17px/1.5 system-ui,sans-serif}main{max-width:720px;margin:auto;padding:24px 18px 60px}h1,h2,h3{font-family:Georgia,serif;line-height:1.2;color:#7c2d1e}h1{font-size:30px}h2{font-size:23px;margin:36px 0 10px;border-top:1px solid #dccdaa;padding-top:20px}h3{font-size:19px}
a{color:#7c2d1e}code{background:#ece4d0;border-radius:4px;padding:1px 4px;font-size:.88em;overflow-wrap:anywhere}label{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #e7dfca;break-inside:avoid}input{flex:none;width:22px;height:22px;margin:2px 0;accent-color:#7c2d1e}label:has(:checked) span{opacity:.55}
.wide{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px}td,th{border:1px solid #dccdaa;padding:7px 9px;text-align:left;vertical-align:top}blockquote{margin:12px 0;padding:6px 18px;background:#fffdf6;border-left:4px solid #c9a24b;border-radius:6px}li{margin:6px 0}
@media print{body{background:none;font-size:11pt}main{padding:0;max-width:none}h2{break-after:avoid}blockquote,tr{break-inside:avoid}}</style></head><body><main>
${words.split(/\n(?:\s*\n)+/).map(block).join("\n")}
</main><script>for(const b of document.querySelectorAll("input")){try{b.checked=localStorage.getItem("${name}-"+b.id)==="1"}catch{}b.onchange=()=>{try{localStorage.setItem("${name}-"+b.id,b.checked?"1":"0")}catch{}}}</script></body></html>`;

(async () => {
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name + ".html"), html);
  const B = await browser();
  try {
    await B.size(412, 860); await B.open("file://" + path.join(out, name + ".html"), 800); const wide = await B.js("return document.documentElement.scrollWidth"); if (wide > 412) throw new Error("The page is wider than a phone: " + wide);
    await B.shot(path.join(out, name + ".png"), true); await sleep(100);
    const pdf = await B.cdp("Page.printToPDF", { printBackground: true, paperWidth: 8.5, paperHeight: 11, marginTop: 0.6, marginBottom: 0.6, marginLeft: 0.7, marginRight: 0.7 }); fs.writeFileSync(path.join(out, name + ".pdf"), Buffer.from(pdf.result.data, "base64"));
    console.log("Page and PDF in " + out);
  } finally { await B.close(); }
})().catch(e => { console.error(e); process.exit(1); });
