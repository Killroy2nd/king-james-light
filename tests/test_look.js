// [TEST: THE LOOK AND THE CONTROLS]  node tests/test_look.js [folder with the built app]     (after tools/build.js)
// With real taps (as a finger would, at the place on the screen, so something lying on top is noticed): the bars,
// the sheet of a verse, the lists to choose from, search, study, the player. Then contrast in every theme,
// and that nothing sticks out at 360, 412, 800 and 1280 wide or with large letters.
"use strict";
const fs = require("fs"), path = require("path"), { browser, serve, sleep, ROOT } = require("./browser.js");
const edition = JSON.parse(fs.readFileSync(path.join(ROOT, "edition.json"))), has = f => edition.features.includes(f);
let bad = 0, n = 0;
const ok = (yes, what, more) => { n++; if (!yes) bad++; console.log((yes ? "ok    " : "FAIL  ") + what + (yes || more === undefined ? "" : "  -> " + JSON.stringify(more).slice(0, 700))); };

/* Runs in the page: every text that is seen, against what lies behind it */
const CONTRAST = `const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgba=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]};
  const lum=c=>{const[r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b},over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3]));
  const behind=e=>{const list=[];for(let u=e;u;u=u.parentElement){const c=rgba(getComputedStyle(u).backgroundColor);if(c[3]>0)list.push(c);if(c[3]===1)break}let c=[255,255,255];for(const l of list.reverse())c=over(l,c);return c};
  const top=[...document.querySelectorAll('dialog[open]')].at(-1),out=[];
  for(const e of (top||document.body).querySelectorAll('*')){if(e.closest('#cover,svg,script,style,.qtab,#leaveFull,[hidden]')||e.disabled||e.closest(':disabled')||![...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())||!e.checkVisibility({opacityProperty:true}))continue;
    const s=getComputedStyle(e),bg=behind(e),fg=over(rgba(s.color),bg),a=lum(bg),b=lum(fg),q=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(q<4.5)out.push([e.id||e.className||e.localName,e.textContent.slice(0,20),q.toFixed(2)])}return out`;
const OUTSIDE = `return [...document.querySelectorAll('header *,nav *,main *,dialog[open] *,.float *')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&r.height&&s.position!=='absolute'&&!e.closest('.page,#cover,#mapPic,.unseen')&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.id||e.className||e.localName).slice(0,5)`;

(async () => {
  const site = await serve(process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, "built/app")), B = await browser(), J = B.js;
  const touch = (type, x, y) => B.cdp("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const tapAt = async (x, y) => { await touch("touchStart", x, y); await touch("touchEnd"); };
  /* A finger on the middle of something. Says which element really got it */
  const tap = async what => {
    const spot = await J(`const e=${what.startsWith("#") || what.startsWith(".") || what.startsWith("[") ? `document.querySelector(${JSON.stringify(what)})` : what};if(!e)return null;const r=e.getClientRects()[0];if(!r)return null;const x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return{x,y,free:!!hit&&(e===hit||e.contains(hit)||hit.contains(e)),hit:hit&&(hit.id||hit.className||hit.localName)}`);
    if (!spot || !spot.free) { ok(false, "a finger reaches " + what, spot); return; }
    await tapAt(spot.x, spot.y); await sleep(320);
  };
  const drag = async (x, y, dx, dy) => { await touch("touchStart", x, y); for (let i = 1; i <= 8; i++) { await touch("touchMove", x + dx * i / 8, y + dy * i / 8); await sleep(16); } await touch("touchEnd"); await sleep(400); };
  const ready = async (w, h) => { await B.size(w, h); await B.open(site.url, 900); await B.until("textReady"); await J("if($('tour').open)$('tour').close();settings.toured=true;settings.sounds=false;settings.holdCopy=false;applySettings();hideCover()"); await sleep(300); await J("if($('tour').open)$('tour').close();goTo(42,2)"); await sleep(900); };
  try {
    await B.cdp("Page.addScriptToEvaluateOnNewDocument", { source: "window.copies=[];navigator.clipboard&&(navigator.clipboard.writeText=async t=>{copies.push(t)});window.shares=[];navigator.share=async d=>{shares.push(d)};navigator.canShare=()=>true" });
    await ready(360, 760); await B.cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 2 });
    // bars
    await drag(180, 600, 0, -420); ok(await J("return scrollY>150&&barsAway&&document.querySelector('header').getBoundingClientRect().bottom<=1&&document.querySelector('nav').getBoundingClientRect().top>=innerHeight-1"), "reading down: both bars slide away", await J("return [scrollY,barsAway]"));
    ok(await J("return document.querySelector('.runhead').classList.contains('on')"), "then the place stands as a quiet line at the top");
    await drag(180, 300, 0, 120); ok(await J("return !barsAway&&!document.querySelector('.runhead').classList.contains('on')"), "scrolling up brings them back, the line goes");
    await drag(180, 600, 0, -300); await sleep(1200); const wasAway = await J("return barsAway"); await tap("versesOnScreen()[2]"); ok(wasAway && await J("return !barsAway"), "a tap on the page brings them back too", [wasAway, await J("return [barsAway,scrollY,scrollMark,movedAt]")]);
    await J("settings.hideBars=false;applySettings()"); await sleep(500); await drag(180, 600, 0, -300); ok(await J("return !barsAway"), "switched off: they stay"); await J("settings.hideBars=true;applySettings();scrollTo(0,0)"); await sleep(300);
    // the sheet of a verse
    const open = async v => { await J(`deselect();$('v${v}').scrollIntoView({block:'center'})`); await sleep(400); const r = await J(`const r=$('v${v}').getClientRects()[0];return [r.left+40,r.top+r.height/2]`); await tapAt(...r); await sleep(90); await tapAt(...r); await sleep(700); };
    await open(15); ok(await J("return selected===15&&!$('actions').hidden&&$('actionRef').textContent==='John 3:16'&&TEXT[42][2][15].includes('For God')&&$('actionWords').textContent.startsWith('For God so loved')"), "two taps open the sheet, with the place and the first words", await J("return [selected,$('actionWords').textContent]"));
    ok(await J("return $('v15').getBoundingClientRect().bottom<$('actions').getBoundingClientRect().top"), "the verse stays in sight above it");
    ok(await J("return getComputedStyle($('v15')).outlineStyle==='none'"), "a soft color, no dashed frame");
    await tap("#swatches .hl-green"); ok(await J("return marks['hl-42-2-15'].color==='green'"), "a dot colors the verse"); await open(15); ok(await J("return document.querySelectorAll('#swatches .chosen').length===1&&document.querySelector('#swatches .chosen').dataset.colorName==='green'"), "and the chosen dot is marked");
    await tap("#eraseColor"); ok(await J("return !marks['hl-42-2-15']"), "the color can be taken away");
    await open(15); await tap("#underline"); ok(await J("return document.querySelector('#v15 .mk.ul')?.textContent.endsWith('everlasting life.')"), "Underline draws a line under the verse"); await open(15).catch(() => {}); await J("if($('spanNote').open)$('spanNote').close();deselect();select(15)"); await sleep(300); ok(await J("return $('underline').classList.contains('on')"), "and shows it"); await tap("#underline"); ok(await J("return !document.querySelector('#v15 .mk.ul')"), "a second time takes it away");
    await open(15); await tap("#copyHere"); ok(await J("return /^For God so loved[^]*John 3:16/.test(copies.at(-1)||'')"), "Copy takes the words and the place", await J("return copies"));
    await open(15); await tap("#shareHere"); ok(await J("return /^For God so loved/.test(shares.at(-1)?.text||'')"), "Share opens the share menu", await J("return shares"));
    await open(15); await tap("#bookmark"); ok(await J("return !!marks['mark-42-2-15']&&!!document.querySelector('#v15 .star svg')"), "Bookmark sets its small sign"); await J("$('tabOffer').hidden=true");
    await open(4); await tap("#moreActions"); const hidden = await J("return [...document.querySelectorAll('#actionButtons button')].filter(b=>!b.hidden&&!b.getClientRects().length).map(b=>b.id)"); ok(!hidden.length && await J("return $('pinAbove').getClientRects().length>0&&$('tapSetup').getClientRects().length>0"), "More shows everything else", hidden);
    await tap("#pinBelow"); ok(await J("return draft?.type==='pin'&&draft.v===5"), "a pin from there"); await J("draft=null;render()");
    await open(4); const grip = await J("const r=$('actionHandle').getBoundingClientRect();return [r.left+r.width/2,r.top+12]"); await drag(...grip, 0, 160); ok(await J("return $('actions').hidden&&selected===null"), "pulling the handle down closes it"); await open(4); await tap("#closeActions"); ok(await J("return $('actions').hidden"), "so does the cross");
    await open(4); await tap("#addNote"); await J("$('draftText').value='A test';$('draftText').oninput()"); await tap(".editor .primary"); ok(await J("return marks['note-42-2-4'].text==='A test'"), "a note is written and saved");
    // choosing from a list
    await tap("#openDisplay"); await tap("[data-open=look]"); await tap("$('theme').closest('label')"); ok(await J("return $('choice').open&&$('choiceTitle').textContent==='Theme'&&$('choiceList').children.length===$('theme').options.length"), "a list opens as our own sheet");
    await tap("$('choiceList').children[1]"); ok(await J("return !$('choice').open&&settings.theme==='sepia'&&document.documentElement.dataset.theme==='sepia'"), "a choice is taken at once"); await tap("$('theme').closest('label')"); await tapAt(180, 20); await sleep(300); ok(await J("return !$('choice').open&&$('display').open"), "a tap beside it only closes the sheet"); await J("settings.theme='paper';applySettings();showGroup('reading')");
    await tap("#bigger"); ok(await J("return settings.size===22"), "the letters grow"); const s = await J("const r=$('sizeSlide').getBoundingClientRect();return [r.left+r.width*.8,r.top+r.height/2]"); await tapAt(...s); await sleep(300); ok(await J("return settings.size>28&&$('sizeSlide').style.getPropertyValue('--fill')!==''"), "the slider follows the finger", await J("return settings.size")); await J("settings.size=20;applySettings();$('display').close()");
    ok(await J("return [...document.querySelectorAll('select')].every(s=>s.closest('label')&&getComputedStyle(s).appearance==='none')&&[...document.querySelectorAll('input[type=checkbox],input[type=range],input[type=color]')].every(i=>getComputedStyle(i).appearance==='none')"), "no control of the system is left");
    // search
    await tap("[data-view=search]"); ok(await J("return [...document.querySelectorAll('#searchHome .item')].length===8&&[...document.querySelectorAll('#searchHome .item')].every(i=>TEXT.flat(2).some(t=>plain(t).replace(/\\u00b6\\s*/g,'')===i.querySelector('small').textContent))"), "well-known passages, word for word from the text");
    await J("$('search').value='1 cor';$('search').oninput()"); await tap("#searchHome .chip"); ok(await J("return $('picker').open&&$('pickerTitle').textContent==='1 Corinthians'"), "typing a book offers it, its chapters open"); await J("$('picker').close();$('search').value='green pastures';runSearch()"); ok(await J("return $('searchHome').hidden&&$('resultsList').textContent.includes('Psalms 23:2')"), "found verses take its place");
    await J("$('search').value='';$('search').oninput()"); ok(await J("return /Recent searches/.test($('searchHome').textContent)&&/green pastures/.test($('searchHome').textContent)"), "the last search is kept"); await tap("#searchHome h3 .quiet"); ok(await J("return !/green pastures/.test($('searchHome').textContent)"), "and can be cleared");
    // study
    await tap("[data-view=study]"); ok(await J("return document.querySelector('[data-tab=notes] b').textContent==='1'&&document.querySelector('[data-tab=mark] b').textContent==='1'&&/Latest notes/.test($('libraryList').textContent)"), "My Study counts and shows the latest"); await tap("[data-tab=mark]"); await tap(".tabToggle"); ok(await J("return isQuick(marks['mark-42-2-15'])"), "a bookmark becomes a side tab there");
    await J("window.kept={...marks};for(const k in marks)delete marks[k];tab='';showStudy()"); ok(await J("return !!document.querySelector('.nothing svg')&&!!document.querySelector('.nothing button')"), "with nothing in it: a picture and a way to begin"); await J("Object.assign(marks,kept);showView('read')");
    // book and chapter
    await tap("#where"); ok(await J("return $('picker').open&&document.querySelectorAll('#pickerBody button').length===66&&document.querySelectorAll('#pickerBody>:not([hidden]) button').length===27"), "the New Testament is open, because John is"); await tap("[data-part='0']"); await tap("$('pickerBody').querySelectorAll('button')[7]"); await tap("$('pickerBody').querySelectorAll('.numbers button')[1]"); ok(await J("return pos.b===7&&pos.c===1&&/Ruth 2/.test($('where').textContent)"), "Ruth 2 is three taps away", await J("return pos")); await sleep(700);
    if (has("aloud")) {
      await J("goTo(42,2);window.SpeechSynthesisUtterance&&startReading(2)"); await sleep(500); ok(await J("const p=document.querySelector('.playerRow').getBoundingClientRect();return p.height>0&&p.height<70&&p.bottom<=innerHeight"), "the player is one slim row", await J("return $('player').getBoundingClientRect().height")); await tap("#playerSpeed"); ok(await J("return settings.rate==='1.25'"), "its speed changes with a tap"); await tap("#pause"); ok(await J("return $('pauseWord').textContent==='Resume'"), "pause"); await tap("#stop"); ok(await J("return $('player').hidden"), "and stop are free to the finger"); await J("settings.rate='1';applySettings()");
    }
    // cover
    await J("showCover()"); await sleep(600); ok(await J("return document.querySelectorAll('#coverButtons .primary').length===1"), "one clear button on the cover"); await tap("#customize"); await tap("$('material').closest('label')"); ok(await J("return $('choice').open"), "its lists open the same sheet"); await J("$('choice').close();$('doneCustomize').click();hideCover()");
    // contrast, all themes and screens
    const screens = { read: "showView('read')", verse: "showView('read');select(3);openMore(true)", search: "showView('search')", found: "showView('search');$('search').value='love';runSearch()", study: "tab='';showView('study')", print: "showView('print')", settings: "openSettings()", reading: "openGroup('reading')", look: "openGroup('look')", about: "$('about').showModal()", picker: "$('where').click()" };
    for (const theme of (await J("return [...$('theme').options].map(o=>o.value)"))) { const low = []; for (const [name, code] of Object.entries(screens)) { await J(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());deselect();settings.theme='${theme}';applySettings();${code}`); await sleep(260); (await J(CONTRAST)).forEach(x => low.push([name, ...x])); } ok(!low.length, `${theme}: all letters stand out at least 4.5 to 1`, low); }
    await J("document.querySelectorAll('dialog[open]').forEach(d=>d.close());deselect();settings.theme='paper';applySettings()");
    // nothing sticks out
    for (const [w, h] of [[360, 760], [412, 860], [800, 900], [1280, 800]]) for (const zoom of [100, 130]) { await B.size(w, h); await sleep(200); const out = []; for (const [name, code] of Object.entries(screens)) { await J(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());deselect();${code}`); if (zoom > 100) await J(`window.grown=[...document.querySelectorAll('body *')].filter(e=>!e.closest('.page,#cover')).map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);grown.forEach(([e,x])=>e.style.fontSize=x*${zoom / 100}+'px')`); await sleep(120); (await J(OUTSIDE)).forEach(x => out.push([name, x])); if (zoom > 100) await J("grown.forEach(([e])=>e.style.fontSize='')"); } ok(!out.length, `${w} wide, letters ${zoom} %: nothing sticks out`, out); }
    // less motion
    await B.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await J("document.querySelectorAll('dialog[open]').forEach(d=>d.close());showView('read');select(3)"); ok(await J("return parseFloat(getComputedStyle($('actions')).animationDuration)===0||getComputedStyle($('actions')).animationName==='none'"), "no motion when the phone asks for less");
    ok(!B.errors.length, "no message from the browser", B.errors);
  } finally { await B.close(); site.close(); }
  console.log(bad ? `${bad} of ${n} FAILED` : `LOOK: ALL ${n} PASSED`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error("FAIL  " + e.stack); process.exitCode = 1; });
