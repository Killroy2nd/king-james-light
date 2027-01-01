// [TEST: PICTURES FOR THE STORE]  Makes the icon, the wide banner and fresh pictures of the app for its page in Google Play.
// Use: node tests/store_pictures.js        (after tools/build.js; into store/)
// Sizes from Google's help (support.google.com/googleplay/android-developer/answer/9866151): icon 512 x 512, banner 1024 x 500
// without see-through parts, pictures 9:16 or 16:9 with at least 1080 on the short side.
//   [SECTION: BANNER]  [SECTION: PICTURES]
"use strict";
const path = require("path"), fs = require("fs"), { browser, serve, sleep, ROOT } = require("./browser.js");
const edition = JSON.parse(fs.readFileSync(path.join(ROOT, "edition.json"))), has = f => edition.features.includes(f), out = path.join(ROOT, "store");

// [SECTION: BANNER]   leather, gold lines and a page with Psalm 23, all drawn here
function banner() {
  const font = (name, weight, style = "normal") => `@font-face{font-family:G;font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, "data/fonts", name)).toString("base64")})}`;
  const psalm = JSON.parse(fs.readFileSync(path.join(ROOT, "built/app/text/18.json"), "utf8"))[22];                     // the words come from the app's own text, nothing is typed here
  const words = v => psalm[v - 1].replace(/[{}]/g, "").replace(/\[/g, "<i>").replace(/\]/g, "</i>");
  return `<!DOCTYPE html><meta charset="utf-8"><style>${font("eb-garamond-400.woff2", 400)}${font("eb-garamond-700.woff2", 700)}${font("eb-garamond-400i.woff2", 400, "italic")}
*{box-sizing:border-box;margin:0}body{width:1024px;height:500px;overflow:hidden;font-family:G;background:#4a1f17;position:relative}
.skin{position:absolute;inset:0}.shade{position:absolute;inset:0;background:radial-gradient(circle at 36% 42%,#ffd9a026,#0000 55%),linear-gradient(90deg,#0004,#0000 12%,#0000 88%,#0005)}
.line{position:absolute;inset:20px;border:3px solid #d9b25a;border-radius:10px;box-shadow:0 1px 0 #2009,inset 0 1px 0 #2009}.line.in{inset:31px;border-width:1px;border-radius:6px}
.name{position:absolute;left:70px;top:118px;width:480px;text-align:center;color:#ecc96e;text-shadow:0 2px 1px #200a,0 -1px 0 #fff3}
h1{font-weight:700;font-size:72px;line-height:1.02;letter-spacing:.5px}.sub{font-size:31px;letter-spacing:5px;margin-top:10px;text-indent:5px}.rule{width:220px;height:2px;background:linear-gradient(90deg,#0000,#d9b25a,#0000);margin:18px auto 0}
.page{position:absolute;left:606px;top:62px;width:322px;height:500px;padding:30px 30px;background:linear-gradient(90deg,#dccdaa,#f8f1df 9%,#faf5e8 70%,#efe5cc);color:#2c2118;transform:rotate(3.5deg);border-radius:3px;box-shadow:0 22px 40px #000a,7px 6px 0 -1px #e6d9b8,8px 7px 0 #b79f6c}
h2{font-weight:700;font-size:28px;text-align:center;color:#7c2d1e;margin-bottom:10px}p{font-size:21px;line-height:1.36}sup{font-size:12px;color:#7c2d1e;margin-right:4px}mark{background:#ffe08a;color:inherit;box-shadow:0 0 0 3px #ffe08a;border-radius:2px}</style>
<svg class="skin" width="1024" height="500"><filter id="l" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".11 .13" numOctaves="4" seed="7" result="n"/><feDiffuseLighting in="n" surfaceScale="1.5" lighting-color="#7d3a2a" diffuseConstant="1.05"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting></filter><rect width="1024" height="500" filter="url(#l)"/></svg>
<div class="shade"></div><div class="line"></div><div class="line in"></div>
<div class="name"><svg width="52" height="74" viewBox="0 0 52 74" style="filter:drop-shadow(0 2px 1px #200a)"><path d="M21 0h10v20h21v10H31v44H21V30H0V20h21z" fill="#ecc96e"/></svg><h1>King James</h1><div class="sub">LIGHT EDITION</div><div class="rule"></div></div>
<div class="page"><h2>Psalm 23</h2><p><sup>1</sup><mark>${words(1)}</mark> <sup>2</sup>${words(2)} <sup>3</sup>${words(3)} <sup>4</sup>${words(4)}</p></div>`;
}

// [SECTION: PICTURES]
const MARKS = "setMark('hl-42-2-15',{type:'hl',b:42,c:2,v:15,color:'yellow',text:'',t:1}); setMark('note-42-2-15',{type:'note',b:42,c:2,v:15,color:'',text:'The gospel in one verse.',t:1}); setMark('hl-18-22-0',{type:'hl',b:18,c:22,v:0,color:'green',text:'',t:2}); setMark('hl-44-7-27',{type:'hl',b:44,c:7,v:27,color:'blue',text:'',t:3}); setMark('mark-18-118-104',{type:'mark',b:18,c:118,v:104,color:'',text:'',t:4,quick:true});";
const CLOSE = "document.querySelectorAll('dialog[open]').forEach(d=>d.close()); hideCover(); deselect(); showView('read');";
const SCENES = {
  reading: [CLOSE + "goTo(18,22)", 1500], chapter: [CLOSE + "goTo(42,0)", 1500], cover: [CLOSE + "showCover()", 1100], verse: [CLOSE + "goTo(42,2); setTimeout(()=>select(15),800)", 2100],
  aloud: [CLOSE + "goTo(42,2); document.fonts.ready.then(()=>{ startReading(15); playerMessage(''); reading&&showWord(42,2,15,[6,9]); setTimeout(()=>{playerMessage(''); $('playerVoice').textContent='';},700); })", 1700],
  search: ["stopReading?.();" + CLOSE + "showView('search'); $('search').value='love one another'; runSearch()", 900], study: ["stopReading?.();" + CLOSE + "tab=''; showView('study')", 900],
  night: ["stopReading?.();" + CLOSE + "settings.theme='night'; applySettings(); goTo(22,52)", 1500], settings: ["settings.theme='paper'; applySettings();" + CLOSE + "openSettings()", 900]
};
const SETS = [   // folder, width and height of the page, points per dot, which scenes
  ["phone", 432, 768, 3, "reading verse aloud search study night cover settings"], ["tablet-7", 603, 1072, 2, "chapter verse search study"], ["tablet-10", 1280, 720, 2, "chapter verse search study"]
];
const size = f => { const d = fs.readFileSync(f); return [d.readUInt32BE(16), d.readUInt32BE(20), d[25]]; };                       // width, height, kind of color

(async () => {
  const site = await serve(path.join(ROOT, "built/app")), B = await browser(), screen = (width, height, deviceScaleFactor, mobile) => B.cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile });
  try {
    fs.mkdirSync(out, { recursive: true });
    for (const [file, w, h, html] of [["icon-512.png", 512, 512, `<body style="margin:0">${fs.readFileSync(path.join(ROOT, "icon.svg"), "utf8").replace("<svg", '<svg width="512" height="512" style="display:block"')}`], ["feature-1024x500.png", 1024, 500, banner()]]) {
      await screen(w, h, 1, false); const id = (await B.cdp("Page.getFrameTree")).result.frameTree.frame.id; await B.cdp("Page.setDocumentContent", { frameId: id, html }); await B.js("await document.fonts.ready"); await sleep(500); await B.shot(path.join(out, file));
    }
    if (size(path.join(out, "feature-1024x500.png"))[2] !== 2) throw new Error("The banner has see-through parts, Google does not take that");
    for (const [folder, w, h, dots, names] of SETS) {
      fs.rmSync(path.join(out, folder), { recursive: true, force: true }); fs.mkdirSync(path.join(out, folder));
      await screen(w, h, dots, true); await B.cdp("Emulation.setTouchEmulationEnabled", { enabled: true }); await B.open(site.url, 1200); await B.until("TEXT.length");
      await B.js("window.__noTour=true; settings.sounds=false; settings.holiday='off'; settings.toured=true; settings.font='garamond'; applySettings(); if($('tour').open)$('tour').close();" + MARKS);
      let n = 0;
      for (const name of names.split(" ").filter(x => x !== "aloud" || has("aloud"))) { const [code, wait] = SCENES[name]; await B.js(code); await sleep(wait); const file = path.join(out, folder, ++n + "-" + name + ".png"); await B.shot(file); const [x, y, kind] = size(file); if (kind !== 2 || Math.min(x, y) < 1080 || Math.abs(Math.max(x, y) / Math.min(x, y) - 16 / 9) > 0.005) throw new Error(file + " has the wrong size: " + x + " x " + y); }
    }
    console.log(B.errors.length ? B.errors : "No messages from the browser.", "Pictures in " + out);
  } finally { await B.close(); site.close(); }
})().catch(e => { console.error(e); process.exit(1); });
