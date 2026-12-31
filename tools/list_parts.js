// [TOOL: LIST OF ALL PARTS]  Writes docs/PARTS.md: every part, what it is for, what it
// gives to others and which other parts it uses. Run it after adding a part.
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const parts = JSON.parse(fs.readFileSync(path.join(ROOT, "parts.json"), "utf8"));
const all = ["core", "app"].flatMap(d => parts[d].filter(n => fs.existsSync(path.join(ROOT, d, n + ".js"))).map(n => ({ d, n, words: fs.readFileSync(path.join(ROOT, d, n + ".js"), "utf8") })));
for (const p of all) {
  p.title = p.words.match(/\[PART: (.+)\]/)[1];
  p.about = p.words.split("\n").slice(1).filter((l, i, a) => l.startsWith("// ") && a.slice(0, i).every(x => x.startsWith("//"))).map(l => l.slice(3)).join(" ");
  p.gives = [...p.words.matchAll(/^(?:export )?(?:async function|function|const|let) (\w+)/gm)].map(m => m[1]);
  p.bare = p.words.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "").replace(/^import .*$/gm, "");
}
for (const p of all) p.uses = all.filter(o => o !== p && o.gives.some(g => g.length > 2 && new RegExp(`(?<![\\w$.])${g}(?![\\w$:])`).test(p.bare))).map(o => o.n);
const table = d => all.filter(p => p.d === d).map(p => `### ${p.title}\n\`${d}/${p.n}.js\`, ${p.words.split("\n").length - 1} lines\n\n${p.about}\n\n- Gives: ${p.gives.map(g => "`" + g + "`").join(", ") || "-"}\n- Uses: ${p.uses.join(", ") || "nothing else"}\n`).join("\n");
fs.mkdirSync(path.join(ROOT, "docs"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs", "PARTS.md"), `# All parts of the app

Made by \`node tools/list_parts.js\`.

## core: useful on any page

Each file is a JavaScript module on its own. It knows nothing about the screens, takes what it needs as input and gives a result back. PC Church uses these too.

${table("core")}
## app: the screens

These share the app's memory (where you are, your settings, your marks). \`tools/build.js\` joins them in the order of \`parts.json\`.

${table("app")}`);
const long = all.filter(p => p.words.split("\n").length > 200);
if (long.length) { console.log("Longer than 200 lines: " + long.map(p => p.n)); process.exit(1); }
console.log(`${all.length} parts, the longest has ${Math.max(...all.map(p => p.words.split("\n").length - 1))} lines.`);
