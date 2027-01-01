// [TOOL: BUILD THE APP]
// Joins the parts (core/, app/, page/, data/) into a finished app.
//   node tools/build.js
// makes  built/page/  one page to open in any browser (languages lie beside it)
//        built/app/   the same app as separate files, for the phone and desktop apps
// What goes in is written in edition.json: "features" lists what this app can do (see
// features.js); what is not in the list stays out completely. "separateParts" can name "korean" and
// "voice"; leave the list empty and neither gets into the app.
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const { DATA, readJson, readBible } = require("./read_data.js"), { pick, quoted, shown, brokenPromises } = require("./features.js");
const ROOT = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");
const listIn = folder => fs.existsSync(path.join(ROOT, folder)) ? fs.readdirSync(path.join(ROOT, folder)).sort() : [];

/** What this app is, with the separate parts worked out */
function readEditionFile() {
  const e = JSON.parse(read("edition.json")), extra = e.separateParts || [];
  return { ...e, features: [...e.features, ...extra], voiceFile: extra.includes("voice"), languages: [...e.languages, ...(extra.includes("korean") ? ["ko"] : [])] };
}

/** The whole program as one text. The core parts are real modules; joined, their
    "import" and "export" words are not needed any more. */
function joinProgram(edition) {
  const parts = JSON.parse(read("parts.json")), wanted = n => !parts.onlyWith[n] || edition.features.includes(parts.onlyWith[n]);
  const part = file => pick(read(file), edition.features);
  const core = parts.core.filter(wanted).map(n => part(`core/${n}.js`).replace(/^import .*\n/gm, "").replace(/^export /gm, ""));
  const app = parts.app.filter(wanted).map(n => part(`app/${n}.js`));
  const maps = edition.features.includes("maps");
  const fill = { __LANGUAGES__: edition.languages, __VOICE_FILE__: edition.voiceFile, __VERSION__: edition.version, __DATE__: edition.date,
    __GEO__: maps ? readJson("maps/coastlines.json") : 0, __MAPS__: maps ? readJson("maps/maps.json") : 0 };
  let program = '"use strict";\n\n' + [...core, ...app].join("\n");
  for (const [word, value] of Object.entries(fill)) program = program.replaceAll(word, () => JSON.stringify(value));
  new Function(program);                       // stops here if a part has a typing mistake
  return program;
}

/** The style sheets as one text. address(file) says where a font lies */
function joinStyle(edition, address) {
  const fonts = listIn("data/fonts").filter(f => f.endsWith(".woff2")).map(file => {
    const [, name, weight, slanted] = file.match(/^(.+)-(\d+)(i?)\.woff2$/);
    const family = { "eb-garamond": "EB Garamond", "libre-baskerville": "Libre Baskerville", figtree: "Figtree" }[name];
    return `@font-face{font-family:"${family}";font-weight:${name === "figtree" ? "400 700" : weight};font-style:${slanted ? "italic" : "normal"};font-display:swap;src:url(${address(file)}) format("woff2")}`;
  });
  return [...fonts, ...listIn("page/style").map(f => pick(read("page/style/" + f), edition.features))].join("\n");
}

/* The license of the app stands in LICENSE.md and NOTICE.md. An app without these files says nothing about it */
const LICENSE = ["LICENSE.md", "NOTICE.md"].filter(f => fs.existsSync(path.join(ROOT, f)));

/** The license for the About box: one plain line, the notice, and the full text folded away */
/* A simple text file as parts of a page: # headings, **bold**, paragraphs */
const asPage = file => read(file).trim().split(/\n\s*\n/).map(p => {
  const safe = p.replace(/^#+\s*/, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  return p.startsWith("#") ? `<h4>${safe}</h4>` : `<p>${safe}</p>`;
});
function licenseText() {
  if (LICENSE.length < 2) return "";
  const [notice, ...more] = asPage("NOTICE.md");
  return `<h3>License</h3>\n<p><b>Free to use and share. Not for sale.</b></p>\n${notice}\n<details class="more" id="license"><summary>Read the license</summary>\n${[...more, ...asPage("LICENSE.md")].join("\n")}\n</details>`;
}
/* The privacy policy stands in PRIVACY.md, and word for word in the app. An app without this file says nothing about it */
function privacyText() {
  if (!fs.existsSync(path.join(ROOT, "PRIVACY.md"))) return "";
  return `<h3>Privacy policy</h3>\n<details class="more" id="privacy"><summary>Read the privacy policy</summary>\n${asPage("PRIVACY.md").slice(1).join("\n")}\n</details>`;
}

/** The page itself, with its places filled in */
function fillPage(edition, fill) {
  const all = { __LITE__: edition.lite ? ' class="lite"' : "", __TITLE__: edition.title, __DESCRIPTION__: edition.description,
    __ICON__: "data:image/svg+xml;base64," + Buffer.from(read("icon.svg")).toString("base64"),
    __BODY__: listIn("page/body").map(f => pick(read("page/body/" + f), edition.features)).join("\n"), __PRIVACY__: privacyText(), __LICENSE__: licenseText(), ...fill };
  let page = read("page/page.html");
  for (const [word, value] of Object.entries(all)) page = page.replace(word, () => value);
  return page.replaceAll("__VERSION__", edition.version).replaceAll("__TITLE__", edition.title);
}

/** The files with languages and dictionaries that belong to this app */
function packFiles(edition) {
  const names = [...edition.languages.map(l => `lang-${l}.js`), ...(edition.features.includes("words") ? ["lang-dict.js"] : [])];
  return names.map(n => [n, [`data/packs/${n}`, `separate/korean/${n}`].map(f => path.join(ROOT, f)).find(f => fs.existsSync(f))]).filter(([n, f]) => {
    if (!f) throw new Error(`${n} is missing. Take it out of edition.json, or put the file back.`);
    return true;
  });
}

const write = (file, words) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, words); };
const fresh = folder => { fs.rmSync(folder, { recursive: true, force: true }); fs.mkdirSync(folder, { recursive: true }); return folder; };

/** One page with everything in it */
function buildPage(edition, bible) {
  const out = fresh(path.join(ROOT, "built", "page"));
  const packed = zlib.gzipSync(JSON.stringify(bible), { level: 9 }).toString("base64");
  const font = file => "data:font/woff2;base64," + fs.readFileSync(path.join(DATA, "fonts", file)).toString("base64");
  const voice = edition.voiceFile ? `\n<!-- The voice for audio files: meSpeak with eSpeak, GNU General Public License. See LICENSES.md -->\n<script type="text/plain" id="voiceData">${read("separate/voice/voice.b64").trim()}</script>` : "";
  const name = edition.title.replace(" Bible -", "") + ".html";
  write(path.join(out, name), fillPage(edition, { __STYLE__: `<style>\n${joinStyle(edition, font)}\n</style>`, __PROGRAM__: `<script>\n${joinProgram(edition)}</script>`,
    __DATA__: `<!-- The text of the Bible, packed -->\n<script type="text/plain" id="bible">${packed}</script>${voice}` }));
  for (const [n, file] of packFiles(edition)) fs.copyFileSync(file, path.join(out, n));
  for (const f of LICENSE) fs.copyFileSync(path.join(ROOT, f), path.join(out, f));
  return path.join(out, name);
}

/** The same app as a folder of small files: the text lies book by book */
function buildFolder(edition, bible) {
  const out = fresh(path.join(ROOT, "built", "app")), json = (f, v) => write(path.join(out, f), JSON.stringify(v));
  write(path.join(out, "style.css"), joinStyle(edition, file => "fonts/" + file));
  write(path.join(out, "app.js"), joinProgram(edition));
  write(path.join(out, "index.html"), fillPage(edition, { __STYLE__: '<link rel="stylesheet" href="style.css">', __PROGRAM__: '<script src="app.js"></script>', __DATA__: "" }));
  for (const f of listIn("data/fonts")) { fs.mkdirSync(path.join(out, "fonts"), { recursive: true }); fs.copyFileSync(path.join(DATA, "fonts", f), path.join(out, "fonts", f)); }
  json("text/start.json", { books: bible.books, heads: bible.heads, subs: bible.subs, std: bible.std, has1611: bible.old.length > 0, shape: bible.text.map(book => book.map(ch => ch.length)) });
  bible.text.forEach((book, b) => json(`text/${b}.json`, book));
  bible.old.forEach((book, b) => json(`text/1611-${b}.json`, book));
  for (const [n, file] of packFiles(edition)) fs.copyFileSync(file, path.join(out, n));
  for (const f of LICENSE) fs.copyFileSync(path.join(ROOT, f), path.join(out, f));
  if (edition.voiceFile) fs.copyFileSync(path.join(ROOT, "separate/voice/voice.b64"), path.join(out, "voice.b64"));
  return out;
}

/** Stops the build when the app, its README or its release notes promise something it cannot do */
function checkPromises(edition) {
  const texts = { "the program": quoted(joinProgram(edition).replace(/^const (RELATED|OLD_SAME|AS_PRINTED) = [\s\S]*?\];?\n/gm, "")), "the page": shown(fillPage(edition, { __STYLE__: "", __PROGRAM__: "", __DATA__: "" })) };
  for (const f of ["README.md", "LICENSES.md", "RELEASE_NOTES.md", "PRIVACY.md", "android/description.txt", "store/texts.md"]) if (fs.existsSync(path.join(ROOT, f))) texts[f] = read(f).split("\n");
  const found = brokenPromises(edition.features, texts);
  if (found.length) throw new Error("This app promises things it does not have:\n  " + found.join("\n  "));
}

module.exports = { readEditionFile, joinProgram };

if (require.main === module) {
  const edition = readEditionFile(), bible = readBible();
  checkPromises(edition);
  const page = buildPage(edition, bible), folder = buildFolder(edition, bible);
  console.log(`${edition.title} ${edition.version}\n  ${page}\n  ${folder}\n  languages: ${edition.languages.join(", ") || "English only"}; voice for audio files: ${edition.voiceFile ? "yes" : "no"}`);
}
