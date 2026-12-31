// [TEST: OLD PAGE AGAINST NEW]  Does the same things in the old one-file app and in the
// new one built from parts, and compares what stands on the screen after every step.
// Use: node tests/test_old_new.js "old page.html" [folder with the old lang files ...]
"use strict";
const path = require("path"), fs = require("fs"), crypto = require("crypto");
const { browser, serve, ROOT } = require("./browser.js");
const edition = JSON.parse(fs.readFileSync(path.join(ROOT, "edition.json")));

const has = feature => edition.features.includes(feature);
const STEPS = [
  ["first page", `await go(42,2,15)`],
  ["Psalm 23 with heading", `await go(18,22)`],
  ["end of Romans", `await go(44,15)`],
  ["last chapter", `await go(65,21)`],
  ["next and back", `turn(-1); await nap(900); turn(-1); await nap(900); turn(1); await nap(900)`],
  ["search a place", `await find("jhon 3:16")`],
  ["search a word", `await find("charity")`],
  ["search a phrase", `await find("you must be born again")`],
  ["search with a mistake", `await find("rightousness")`],
  ["search words in any order", `await find("shepherd want valley")`],
  ["search related", `$("searchRelated").checked=true; await find("fear")`],
  ["search exact only", `$("searchRelated").checked=false; await find("love")`],
  ["highlight, favorite, bookmark, note", `await go(42,2); select(15); highlight("yellow"); select(15); ${has("favorites") ? `toggle("fav");` : "deselect();"} select(16); toggle("mark"); select(3); startNote(); $("draftText").value="A thought"; $("draftText").oninput(); document.querySelector(".editor .primary").click(); startPin(5); $("draftText").value="Pinned words"; $("draftText").oninput(); document.querySelector(".editor .primary").click()`],
  ["pen marks on letters", `const w=[...document.querySelectorAll(".words")]; setPen("ul"); stroke={block:document.querySelector(".chapter"),from:{words:w[9],offset:4},to:{words:w[11],offset:12}}; endStroke(true); setPen("ul"); await nap(200); $("spanText").value="Under"; saveSpanNote(); await nap(200); setPen("hl"); stroke={block:document.querySelector(".chapter"),from:{words:document.querySelectorAll(".words")[1],offset:3},to:{words:document.querySelectorAll(".words")[1],offset:20}}; endStroke(true); erasing=true; stroke={block:document.querySelector(".chapter"),from:{words:document.querySelectorAll(".words")[1],offset:8},to:{words:document.querySelectorAll(".words")[1],offset:12}}; endStroke(true); setPen("hl")`],
  ["study notes", `tab="notes"; showView("study")`], ["study highlights", `tab="hl"; showView("study")`],
  ["study bookmarks", `tab="mark"; showView("study")`],
  ["backup file", `window.kept=""; const c=URL.createObjectURL; URL.createObjectURL=b=>{b.text().then(t=>{const f=JSON.parse(t); f.saved=0; f.marks.forEach(m=>{delete m.t; delete m.g}); window.kept=JSON.stringify(f)}); return c.call(URL,b)}; await exportMarks(); await nap(200)`, "window.kept"],
  ["open a backup", `const f=new File([JSON.stringify({app:"kjv-study-bible",version:1,from:"Ann",marks:[{type:"note",b:0,c:0,v:0,text:"In the beginning",t:5},{type:"note",b:42,c:2,v:3,text:"More",t:5},{type:"hl",b:0,c:0,v:1,color:"green",t:5},{type:"hl",b:99,c:0,v:1,color:"green",t:5},{type:"evil",b:0,c:0,v:0}]})],"x.json"); await readBackup({files:[f]}); window.info=$("importInfo").textContent; addBackup()`, `window.info+$("backupMsg").textContent`],
  ["PDF of a chapter", `await go(42,2); window.kept=await sum(buildPdf_("chapter",12,true))`, "window.kept"],
  ["PDF of a book", `await go(18,0); window.kept=await sum(buildPdf_("book",10,true))`, "window.kept"],
  ["PDF of the whole Bible", `settings.red=${has("red")}; window.kept=await sum(buildPdf_("bible",10,true)); settings.red=false`, "window.kept"],
  ["PDF of one verse", `await go(42,2,15); window.kept=await sum(buildPdf_("pick",14,false,{b:42,c:2,from:15,to:16,title:"JOHN 3:16-17",source:"John 3:16-17 (KJV)",own:"For you"}))`, "window.kept"],
  ["send a verse", `await go(42,2,15); showView("print"); fillSend(2,15); $("sendTo").value=17; previewSend()`, `$("sendPreview").textContent+$("sendEmail").href+$("sendText").href`],
  ["scrolling", `await go(0,49); settings.turning="scroll"; range=null; applySettings(); render(); scrollToChapter(); await nap(300); settings.turning="swipe"; applySettings(); render()`],
  ["night theme, large text", `settings.theme="night"; settings.size=30; applySettings()`, `document.documentElement.dataset.theme+document.documentElement.style.cssText`]
];
const FULL_STEPS = [
  ["study favorites", `tab="fav"; showView("study"); tab="notes"`],
  ["easter dates", `window.kept=[2024,2025,2026,2027,2038].map(y=>easterDay(y).toDateString()+holidayOn(new Date(y,11,24))).join()`, "window.kept"],
  ["inside cover", `openInside(); $("in-owner").value="Ann"; saveInside(); $("insideCover").close()`, `$("plateName").textContent`],
  ["compare", `await go(8,1); showView("compare"); await nap(200)`], ["next difference", `nextDifference(); await nap(200)`],
  ["compare languages", `settings.compare=["cambridge","original","es","orig","zh"]; $("onlyDiff").checked=false; await go(42,2); showView("compare"); showCompare(); await nap(2500)`],
  ["1611", `settings.edition="original"; useEdition(); await go(0,0)`], ["1769", `settings.edition="standard"; useEdition(); await go(8,1)`],
  ["Hebrew", `settings.edition="orig"; useEdition(); await until_(()=>shownEdition==="orig"); await go(0,0)`],
  ["search in Hebrew", `await find("\\u05d0\\u05dc\\u05d4\\u05d9\\u05dd")`],
  ...["es", "pt", "fr", "de", "nl", "pl", "ru", "zh", "ja"].map(l => [l, `settings.edition="${l}"; useEdition(); await until_(()=>shownEdition==="${l}"); await go(42,2)`]),
  ["Chinese search", `settings.edition="zh"; useEdition(); await until_(()=>shownEdition==="zh"); await find("\\u8036\\u7a23")`],
  ["back to Cambridge", `settings.edition="cambridge"; useEdition(); await go(42,2)`],
  ["old word", `verseWords=null; $("wordSearch").value="charity"; showView("words"); await nap(1500); await showWords()`],
  ["old words of a verse", `$("wordSearch").value=""; verseWords={b:42,c:2,v:15}; showView("words"); await showWords()`],
  ["maps", `showView("maps"); mapAt=4; mapOnly=1; showMaps()`],
  ["Christmas", `settings.holiday="christmas"; applySettings(); showView("read")`, `$("holidayBanner").getAttribute("aria-label")+document.documentElement.style.getPropertyValue("--hd-corner")`]
];
const HELP = `window.nap=ms=>new Promise(r=>setTimeout(r,ms)); window.until_=async f=>{for(let i=0;i<100&&!f();i++)await nap(100); if(!f()) throw new Error('waited in vain: '+f)};
 window.go=async(b,c,v)=>{goTo(b,c,v);await nap(60)}; window.find=async q=>{showView("search");$("search").value=q;runSearch();await nap(60)};
 window.buildPdf_=(...a)=>buildPdf.length>4?buildPdf(pdfSource(),...a):buildPdf(...a);
 window.sum=async b=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,"0")).join("")+" "+b.size;`;
const LOOK = `const v=["read","search","compare","study","words","maps","print"].find(n=>$(n+"View")&&!$(n+"View").hidden), box=$(v+"View").cloneNode(true);
 box.querySelectorAll("#status,.leaf,.flip,#compareChoices,#backup").forEach(e=>e.remove()); ${edition.lite ? `box.querySelectorAll(".booktitle,.ribbon,#tabs,#holidayBanner").forEach(e=>e.remove()); box.querySelectorAll(".hasTitle").forEach(e=>e.classList.remove("hasTitle"));` : ""}
 box.querySelectorAll("[data-g]").forEach(e=>e.removeAttribute("data-g"));
 return v+"|"+$("where").textContent+"|"+box.innerHTML;`;

async function run(B, url) {
  await B.size(820, 1180); await B.open(url, 800);
  await B.until("TEXT.length && $('page').firstElementChild", 20000);
  await B.js("window.__noTour=true; localStorage.clear(); localStorage.setItem('" + (edition.lite ? "kjvl-" : "kjv-") + "settings', JSON.stringify({showCover:false,sounds:false,animate:false,toured:true,holiday:'off'}))");
  await B.open(url, 800); await B.until("TEXT.length && $('page').firstElementChild", 20000);
  await B.js(HELP + "const s=document.createElement('style'); s.textContent='*{animation:none!important;transition:none!important}'; document.head.append(s);");
  await B.js("const t=textDone_=typeof textDone==='undefined'?null:textDone; await t;".replace("textDone_=", ""));
  const out = [];
  for (const [name, code, extra] of [...STEPS, ...(edition.lite ? [] : FULL_STEPS)]) {
    await B.js(code + "; await nap(30)");
    const look = await B.js(LOOK), more = extra ? await B.js("return " + extra) : "";
    // spaces between buttons and the old marker classes are not something a person sees
    const tidy = look.replace(/full-only ?/g, "").replace(/ class=""/g, "").replace(/([>|])\s+</g, "$1<").replace(/ class="([^"]*?) "/g, ' class="$1"').replace(/<button( class="[^"]*")?( data-tab="\w+")( class="[^"]*")?/g, (m, a, t, c) => "<button" + t + (a || c || ""));
    out.push([name, tidy + "\n" + more]);
    if (look.length < 300 && !extra) console.log("very little on the screen: " + name + ": " + look);
  }
  out.push(["marks kept", await B.js("return JSON.stringify(Object.entries(marks).map(([k,m])=>{m={...m};delete m.t;delete m.g;return m}).sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:1))")]);
  return out;
}

(async () => {
  const [oldPage, ...langs] = process.argv.slice(2);
  if (!oldPage || !fs.existsSync(oldPage)) { console.log("No old page given: nothing to compare."); return; }
  const newName = fs.readdirSync(path.join(ROOT, "built/page")).find(f => f.endsWith(".html"));
  const a = await serve(path.dirname(oldPage), ...langs), b = await serve(path.join(ROOT, "built/page")), c = await serve(path.join(ROOT, "built/app"));
  const results = [];
  let bad = 0;
  for (const url of [a.url + encodeURIComponent(path.basename(oldPage)), b.url + encodeURIComponent(newName), c.url]) {
    const B = await browser();
    try { results.push(await run(B, url)); B.errors = B.errors.filter(e => !e.includes('favicon')); if (B.errors.length) { console.log("messages from", url, B.errors.slice(0, 6)); if (results.length > 1) bad++; } } finally { await B.close(); }
  }
  for (const [k, title] of [[1, "one page"], [2, "app folder"]]) results[0].forEach(([name, old], i) => {
    const now = results[k][i][1];
    if (old === now) return console.log("same      " + title + ": " + name);
    bad++; let at = 0; while (old[at] === now[at]) at++;
    console.log(`DIFFERENT ${title}: ${name}\n   old: ${JSON.stringify(old.slice(Math.max(0, at - 60), at + 140))}\n   new: ${JSON.stringify(now.slice(Math.max(0, at - 60), at + 140))}`);
  });
  for (const s of [a, b, c]) s.close();
  console.log(bad ? bad + " differences" : "Old and new are the same in every step.");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
