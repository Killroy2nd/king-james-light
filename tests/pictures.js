// [TEST: PICTURES]  Takes pictures of the finished app for the README and to look at.
// Use: node tests/pictures.js [folder]     (without a folder: screenshots/)
"use strict";
const path = require("path"), fs = require("fs"), { browser, serve, ROOT } = require("./browser.js");
const edition = JSON.parse(fs.readFileSync(path.join(ROOT, "edition.json"))), has = f => edition.features.includes(f);
const out = path.resolve(process.argv[2] || path.join(ROOT, "screenshots")); fs.mkdirSync(out, { recursive: true });
(async () => {
  const site = await serve(path.join(ROOT, "built/app")), B = await browser();
  try {
    await B.size(412, 860); await B.open(site.url, 1200); await B.until("TEXT.length");
    await B.js("window.__noTour=true; settings.sounds=false; settings.holiday='off'; settings.toured=true; applySettings(); if($('tour').open)$('tour').close()");
    const shot = (name, code, wait = 400) => B.js(code).then(() => new Promise(r => setTimeout(r, wait))).then(() => B.shot(path.join(out, name + ".png")));
    await shot("1-cover", "showCover()", 900);
    await shot("2-reading", "hideCover(); goTo(18,22)", 1200);
    await shot("3-marks", "goTo(42,2); setMark('hl-42-2-15',{type:'hl',b:42,c:2,v:15,color:'yellow',text:'',t:1}); setMark('note-42-2-15',{type:'note',b:42,c:2,v:15,color:'',text:'The gospel in one verse.',t:1}); setMark('mark-42-2-15',{type:'mark',b:42,c:2,v:15,color:'',text:'',t:1,quick:true}); render(); $('v14').scrollIntoView(); select(16)", 1200);
    await shot("4-search", "deselect(); showView('search'); $('search').value='green pastures'; runSearch()");
    await shot("5-study", "setMark('hl-18-22-0',{type:'hl',b:18,c:22,v:0,color:'green',text:'',t:2}); setMark('hl-44-7-27',{type:'hl',b:44,c:7,v:27,color:'blue',text:'',t:3}); tab=''; showView('study')");
    await shot("6-night", "settings.theme='night'; applySettings(); goTo(22,52)", 1200);
    await shot("7-settings", "settings.theme='paper'; applySettings(); openSettings()");
    await shot("8-send", "$('display').close(); goTo(42,2,15); anchor=15; showView('print'); $('sendBox').scrollIntoView()");
    if ($exists("about")) await shot("9-about", "$('about').showModal()");
    if (has("compare")) { await shot("10-compare", "$('about')?.close(); settings.compare=['cambridge','original','orig','es']; goTo(42,0); showView('compare')", 2500); await shot("11-old-words", "verseWords={b:42,c:2,v:15}; $('wordSearch').value='charity'; showView('words')", 1500); await shot("12-maps", "showView('maps'); mapAt=4; showMaps()"); }
    if (has("holiday")) await shot("13-christmas", "settings.holiday='christmas'; applySettings(); goTo(41,1)", 1200);
    await shot("15-verse", "document.querySelectorAll('dialog[open]').forEach(d=>d.close()); settings.holiday='off'; applySettings(); showView('read'); goTo(42,2); setTimeout(()=>select(15),700)", 1900);
    if (has("aloud")) await shot("14-reading-aloud", "deselect(); document.fonts.ready.then(()=>{ startReading(15); playerMessage(''); reading&&showWord(42,2,15,[6,9]); setTimeout(()=>{playerMessage(''); $('playerVoice').textContent='';},700); })", 1200);
    if (B.errors.length) console.log(B.errors); else console.log("No messages from the browser. Pictures in " + out);
  } finally { await B.close(); site.close(); }
  function $exists(id) { return fs.readFileSync(path.join(ROOT, "built/app/index.html"), "utf8").includes(`id="${id}"`); }
})().catch(e => { console.error(e); process.exit(1); });
