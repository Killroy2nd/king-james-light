// [TEST: BACKUP]  node tests/test_backup.js      (after tools/build.js)
// 1. The list of what is stored is complete: a new stored key or setting that is not in the backup stops this test.
// 2. Out and in again: nothing is lost, adding, replacing, undo, a file of an old version, a file of the other app.
// 3. Broken, foreign, huge and hostile files change nothing and never become part of the page.
// SHOTS=folder node tests/test_backup.js   also takes the two pictures
"use strict";
const fs = require("fs"), path = require("path"), { browser, serve, sleep, ROOT } = require("./browser.js");
const edition = JSON.parse(fs.readFileSync(path.join(ROOT, "edition.json"))), has = f => edition.features.includes(f), LITE = !!edition.lite;
let bad = 0, n = 0;
const ok = (yes, what, more) => { n++; if (!yes) bad++; console.log((yes ? "ok    " : "FAIL  ") + what + (yes || more === undefined ? "" : "  -> " + JSON.stringify(more).slice(0, 900))); };

const PHONE = `if(location.hash==="#phone"){const log=window.phoneLog=[];let parts=[];window.KingJamesDevice={fileStart(name,type){parts=[];log.push(["start",name,type])},fileAdd(b){parts.push(b)},fileSave(n){window.phoneFile=parts;log.push(["save"]);setTimeout(()=>KingJamesAnswer(n,"done",""),10)},fileShare(t){window.phoneFile=parts;log.push(["share",t])},openedFile(){const t=window.name;window.name="";return t}}}`;
const HELP = `window.__noTour=true;window.note=(b,c,v,text,t=1)=>setMark(['note',b,c,v].join('-'),{type:'note',b,c,v,color:'',text,t});window.hl=(b,c,v,color)=>setMark(['hl',b,c,v].join('-'),{type:'hl',b,c,v,color,text:'',t:1});
  window.fileOf=what=>makeBackup(what).words;window.give=async words=>{const i={files:[new File([words],'x.json')],value:'x'};await readBackup(i)};window.state=()=>{const r=k=>recall(k,null),sorted=o=>Object.keys(o).sort().map(k=>[k,o[k]]),s=r('settings');if(LITE)delete s.edition;return JSON.stringify([Object.values(r('marks')||{}).map(m=>JSON.stringify(sorted(m))).sort(),sorted(s),r('pos'),r('searches')||[],r('others')||{marks:[],settings:{},more:{}}])};
  window.controls=()=>JSON.stringify([...document.querySelectorAll('#display input,#display select,#compareChoices input')].filter(e=>e.type!=='file'&&!e.dataset.pick).map(e=>[e.id||e.dataset.show||e.dataset.color||e.dataset.edition,e.type==='checkbox'?e.checked:e.value]));`;

(async () => {
  const site = await serve(path.join(ROOT, "built/app")), B = await browser(), J = B.js;
  const open = async (hash = "") => { await B.open("about:blank", 50); await B.open(site.url + hash, 700); await B.until("textReady"); await J(HELP + "if($('tour').open)$('tour').close();hideCover();settings.sounds=false;settings.toured=true;applySettings()"); };
  const empty = async hash => { await J("localStorage.clear()"); await open(hash); };
  try {
    await B.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PHONE });
    await B.size(412, 860); await B.open(site.url, 700); await empty();

    // 1. complete
    const program = fs.readFileSync(path.join(ROOT, "built/app/app.js"), "utf8");
    const keys = [...new Set([...program.matchAll(/\b(?:remember|recall|storeName)\("(\w+)"/g)].map(m => m[1]))], stored = await J("return STORED"), loose = [...program.matchAll(/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie)\b/g)].length;
    ok(keys.length > 4 && keys.every(k => k in stored), "every stored key stands in the list STORED", keys.filter(k => !(k in stored)));
    ok(loose === 3, "only remember, recall and putState touch the storage of the browser", loose);
    const now = await J("return Object.keys(storedNow())"); ok(Object.keys(stored).filter(k => stored[k]).every(k => now.includes(k)) && now.every(k => stored[k]), "each of them goes into the backup", { stored, now });
    ok(!(await J("return Object.keys(settings).filter(k=>!Object.hasOwn(SETTINGS,k))")).filter(k => !(LITE && k === "edition")).length, "every setting has its line in core/settings-check.js", await J("return Object.keys(settings).filter(k=>!Object.hasOwn(SETTINGS,k))"));
    ok(await J("const a=checkSettings(settings).known;return Object.keys(settings).filter(k=>Object.hasOwn(SETTINGS,k)).every(k=>JSON.stringify(a[k])===JSON.stringify(settings[k]))"), "the settings of a new app all fit");
    const offers = await J(`return [['font','font'],['theme','theme'],['turning','turning'],['tapStyle','tapOpen'],['toolButton','toolButton'],['fullCorner','fullCorner'],['tabSide','tabSide'],['holiday','holiday']].flatMap(([id,key])=>$(id)?[...$(id).options].filter(o=>checkSettings({[key]:o.value}).known[key]!==o.value).map(o=>id+' '+o.value):[]).concat([...$('material').options].filter(o=>!checkSettings({cover:{material:o.value}}).known.cover.material).map(o=>o.value),[...$('letters').options].filter(o=>!checkSettings({cover:{letters:o.value}}).known.cover.letters).map(o=>o.value))`);
    ok(!offers.length, "every choice in the settings is allowed in a backup", offers);

    // 2. out and in again, with everything in use
    await J(`note(42,2,15,'Mine, \\u4e2d and <b>bold</b>');note(0,0,0,'Two');hl(18,22,0,'green');hl(44,7,27,'blue');setMark('mark-18-22-0',{type:'mark',b:18,c:22,v:0,color:'',text:'',t:3,quick:true});setMark('pin-0-0-abc',{type:'pin',b:0,c:0,v:1,color:'',text:'Pinned',t:4});
      const g='g1',q=plain(TEXT[0][0][2]).slice(0,9),sp={type:'span',kind:'ul',b:0,c:0,v:2,s:0,e:9,q,g,color:'',text:'Under',t:5};setMark(spanId(sp),sp);
      Object.assign(settings,{size:27,font:'garamond',theme:'night',hideBars:false,dropCap:false,runHead:false,titles:false,turning:'scroll',tapOpen:'single',tabSide:'left',tabStrength:80,tabWidth:22,allTabs:true,toolButton:'bubble',fullCorner:'bottom left',tourAlways:true,twoPages:false,showCover:false,pinch:false,animate:false,related:false,holdCopy:true,pen:'pink',sendAs:'pdf',tap:{copy:true,mark:false},custom:{bg:'#111111',page:'#222222',ink:'#eeeeee',accent:'#ffcc00'},cover:{material:'wood',color:'#123456',letters:'#15100a',name:'Ruth'}});
      ${has("aloud") ? "Object.assign(settings,{rate:'1.5',pitch:'0.9',readOn:false,voices:{en:'a-voice-of-the-old-phone'},myVoices:{'a-voice-of-the-old-phone':{name:'Grandpa',sex:'man'}}});" : ""}
      ${has("favorites") ? "setMark('fav-42-2-15',{type:'fav',b:42,c:2,v:15,color:'',text:'',t:6});settings.favTabs=true;" : ""}${has("inside") ? "setMark('inside-cover',{type:'inside',owner:'Ruth',contact:'',message:'M',notes:'N',t:7});" : ""}${has("compare") ? "settings.compare=['cambridge','es'];" : ""}${has("red") ? "settings.red=true;" : ""}${has("maps") ? "settings.maps=false;" : ""}${has("holiday") ? "settings.holiday='off';" : ""}
      applySettings();goTo(22,52);keepSearch('still waters');keepSearch('faith')`);
    await sleep(300);
    const changed = await J("return Object.keys(DEFAULTS).filter(k=>JSON.stringify(DEFAULTS[k])===JSON.stringify(settings[k]))"); ok(changed.every(k => /^(aloud|edition|bookTitles|gilt|grain|tabs|maps|holiday|red|favTabs|compare|voices|myVoices|rate|pitch|readOn|fine)$/.test(k)), "(the test really changes the settings)", changed);
    const before = await J("return state()"), file = await J("return fileOf(whatGoesIn())"), data = JSON.parse(file);
    ok(data.name === "King James " + (LITE ? "Light" : "Scholarly") && data.appVersion === edition.version && /2 notes/.test(data.holds) && data.count === data.marks.length && file.includes("\n"), "the file can be read by people: app, version, what it holds", data.holds);
    ok(data.marks.find(m => m.type === "mark").quick === true && data.settings.cover.name === "Ruth" && data.pos.b === 22 && data.searches[0] === "faith", "side tabs, name, place and searches are in it");
    await empty(); await J(`await give(${JSON.stringify(file)})`);
    const shown = await J("return $('restore').open&&$('restoreList').textContent+'|'+$('restoreSettings').checked+'|'+$('restoreFrom').textContent"); ok(/2 notes/.test(shown) && /2 highlights/.test(shown) && /\|true\|/.test(shown) && /Ruth/.test(shown) && /Settings/.test(shown), "first it shows what is in the file", shown);
    ok(await J("return !Object.keys(marks).length&&settings.size===20"), "and nothing has changed yet");
    await sleep(400); if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await B.shot(path.join(process.env.SHOTS, edition.id + "-what-is-in-it.png")); }
    await J("$('restoreAdd').click()"); await sleep(200);
    const after = await J("return state()"); ok(after === before, "on a new phone everything is back, letter for letter", [before, after].map(x => x.slice(0, 300)));
    const live = await J("return controls()"); await open(); const fresh = await J("return controls()"); ok(live === fresh && await J("return settings.size===27&&pos.b===22&&pos.c===52"), "buttons and switches show it at once, the same as after a new start", JSON.parse(live).filter((x, i) => JSON.stringify(x) !== JSON.stringify(JSON.parse(fresh)[i])));
    if (has("aloud")) ok(await J("const v=[{name:'here',lang:'en-US',localService:true}];return pickVoice(v,'en-US',settings.voices.en).name==='here'&&settings.voices.en==='a-voice-of-the-old-phone'"), "a voice that this phone lacks falls back to one that is there, and the choice is kept");

    // adding
    await empty(); await J(`note(42,2,15,'My own');hl(18,22,0,'pink');note(5,5,5,'Only here');settings.size=18;applySettings();await give(${JSON.stringify(file)})`);
    ok(await J("return !$('restoreSettings').checked"), "where there are notes already, the settings stay unless you say so"); await J("$('restoreAdd').click()");
    const sum = await J("return [marks['note-42-2-15'].text,marks['hl-18-22-0'].color,marks['note-5-5-5'].text,settings.size,!!marks['note-0-0-0'],$('restoreMsg').textContent]");
    ok(/^My own\n\n\(Added from Ruth\)\nMine, /.test(sum[0]) && sum[1] === "pink" && sum[2] === "Only here" && sum[3] === 18 && sum[4] && /both notes/.test(sum[5]) && /yours stayed/.test(sum[5]), "adding keeps both notes of a verse, your color and your settings", sum);
    const once = await J("return state()"); await J(`await give(${JSON.stringify(file)});$('restoreAdd').click()`); ok(await J("return state()") === once && /already have every/.test(await J("return $('restoreMsg').textContent")), "adding the same file again changes nothing");
    // replacing and undo
    // The "close" message of a dialog comes a moment late: it must not wipe a file that was opened right after
    ok(await J(`await give(${JSON.stringify(file)});$('restore').close();await openBackupWords(${JSON.stringify(file)});await new Promise(r=>setTimeout(r,150));const kept=!!found;$('restore').close();await new Promise(r=>setTimeout(r,150));return kept&&!found`), "a file opened right after another one stays open; Cancel lets it go");
    const mine = await J("return state()"); await J(`await give(${JSON.stringify(file)});$('restoreAll').click()`); ok(await J("return !$('replaceAsk').hidden&&!!marks['note-5-5-5']&&/4 notes|3 notes/.test($('replaceWarn').textContent)"), "replacing asks first", await J("return $('replaceWarn').textContent"));
    await J("$('replaceYes').click()"); ok(await J("return state()") === before && await J("return !$('undoRow').hidden||settingsGroup()!=='backup'"), "replacing gives exactly what is in the file", await J("return state()"));
    await open(); await J("openGroup('backup')"); ok(await J("return !$('undoRow').hidden&&/note/.test($('undoWhen').textContent)"), "Undo is still there after closing the app"); await J("$('undoRestore').click()"); ok(await J("return state()") === mine, "Undo brings back the old state"); await J("$('undoRestore').click()"); ok(await J("return state()") === before, "and Undo can be undone");
    // full storage
    await J("$('display').close();window.realSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.endsWith('marks')&&!v.includes('Ruth here'))throw new Error('full');realSet.call(this,k,v)}"); const full = await J("return state()"); await J(`await give(${JSON.stringify(JSON.stringify({ app: "kjv-study-bible", version: 1, marks: [{ type: "note", b: 1, c: 1, v: 1, text: "x" }] }))});$('restoreAdd').click()`);
    ok(await J("return state()") === full && /not enough room/.test(await J("return $('restoreProblem').textContent")) && !await J("return !!marks['note-1-1-1']"), "when the storage is full, nothing changes and it says so"); await J("Storage.prototype.setItem=realSet;$('restore').close()");

    // old files, and the other app
    await empty(); await J(`await give(JSON.stringify({app:'kjv-study-bible',version:1,from:'Ann',saved:'2026-01-01T00:00:00.000Z',marks:[{type:'note',b:0,c:0,v:0,text:'Old',t:5},{type:'hl',b:0,c:0,v:1,color:'green',t:5},{type:'hl',b:99,c:0,v:1,color:'green',t:5}]}))`);
    ok(/1 entry cannot be read/.test(await J("return $('restoreList').textContent")) && await J("return $('restoreLooks').hidden"), "a file of an older version opens; what cannot be read is told"); await J("$('restoreAll').click();$('replaceYes').click()"); ok(await J("return marks['note-0-0-0'].text==='Old'&&settings.size===20"), "it has no settings, so yours stay");
    const strange = { app: "kjv-study-bible", version: 2, name: "King James Other", saved: "2026-12-31T00:00:00.000Z", marks: [{ type: "note", b: 0, c: 0, v: 0, text: "A" }, { type: "fav", b: 42, c: 2, v: 15, t: 1 }, { type: "inside", owner: "Ruth", contact: "", message: "", notes: "Keep me" }, { type: "plan", days: [1, 2] }], settings: { size: 22, red: true, favTabs: true, compare: ["cambridge", "es"], edition: "original", newthing: { a: 1 } }, more: { plans: [{ day: 3 }] } };
    await empty(); await J(`await give(${JSON.stringify(JSON.stringify(strange))});$('restoreAdd').click()`); const back = JSON.parse(await J("return fileOf(whatGoesIn())"));
    ok(["fav", "inside", "plan"].every(t => back.marks.some(m => m.type === t)) && back.marks.find(m => m.type === "inside").notes === "Keep me" && back.settings.red === true && back.settings.edition === "original" && back.settings.compare.length === 2 && back.settings.newthing.a === 1 && back.more.plans[0].day === 3, "what only the other app knows is kept and goes into the next backup", back);
    ok(back.settings.size === 22 && await J("return view==='read'&&!!$('page').textContent.trim()"), "and this app goes on as usual");

    // only settings
    await J("settings.cover.name='Ruth';note(3,3,3,'Private words')"); const looks = await J("return fileOf(onlySettings())"); ok(!/Ruth|Private|Keep me|"pos"|searches/.test(looks) && JSON.parse(looks).settings.size === 22 && !JSON.parse(looks).marks.length, "only my settings: no notes, no name, no place", looks);
    await empty(); await J(`note(1,1,1,'Stays');settings.cover.name='Eve';applySettings();await give(${JSON.stringify(looks)})`); ok(await J("return $('restoreAll').hidden&&$('restoreLooks').hidden&&$('restoreAdd').textContent==='Use these settings'"), "a file with settings has one clear button"); await J("$('restoreAdd').click()"); ok(await J("return settings.size===22&&settings.cover.name==='Eve'&&marks['note-1-1-1'].text==='Stays'"), "notes and name stay");
    await J("document.querySelector('[data-pick=notes]').checked=false"); ok(!/Stays/.test(await J("return fileOf(whatGoesIn())")), "what is switched off does not go into the file");

    // 3. files that are wrong
    await empty(); await J("note(0,0,0,'Here')"); const calm = await J("return state()");
    for (const [what, code, say] of [["broken", `'{"app":"kjv-study-bible","marks":[{'`, /damaged/], ["foreign", `'{"hello":[1,2]}'`, /not a backup/], ["empty", "''", /damaged/], ["a picture", "'\\x89PNG\\r\\n'+'x'.repeat(3000)", /damaged/], ["a bare list", "'[1,2,3]'", /not a backup/], ["nothing", "'null'", /not a backup/], ["huge", "' '.repeat(20000001)", /too large/], ["without content", `'{"app":"kjv-study-bible","marks":[]}'`, /empty/], ["nothing readable", `'{"app":"kjv-study-bible","marks":[5,null,{"type":"hl"}]}'`, /Nothing in this file/], ["deep", `'{"app":"kjv-study-bible","marks":'+'['.repeat(200000)`, /damaged|cannot be read/]]) {
      await J(`await give(${code})`); ok(await J("return state()") === calm && say.test(await J("return $('restoreMsg').textContent")) && /Nothing was changed/.test(await J("return $('restoreMsg').textContent")) && !await J("return $('restore').open"), "a wrong file (" + what + ") changes nothing and says so", await J("return $('restoreMsg').textContent"));
    }
    const X = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>', evil = `{"app":"kjv-study-bible","name":${JSON.stringify(X)},"from":${JSON.stringify(X)},"saved":${JSON.stringify(X)},"marks":[{"type":"note","b":0,"c":0,"v":1,"text":${JSON.stringify(X)}},{"type":"pin","b":0,"c":0,"v":1,"text":${JSON.stringify(X)}},{"type":"hl","b":0,"c":0,"v":2,"color":"yellow\\" onclick=x"},{"type":"__proto__","b":0,"c":0,"v":0},{"type":"constructor","b":0,"c":0,"v":0},{"type":"span","kind":"ul","b":0,"c":0,"v":1,"s":0,"e":5,"q":${JSON.stringify(X)},"g":"g1","text":${JSON.stringify(X)}}],
      "settings":{"__proto__":{"polluted":1},"constructor":{"a":1},"size":9999,"theme":${JSON.stringify(X)},"font":"url(x)","pen":${JSON.stringify(X)},"edition":"constructor","compare":["constructor","__proto__",${JSON.stringify("x")}],"custom":{"bg":"url(https://example.org/)","ink":"red;}"},"cover":{"color":"url(x)","letters":${JSON.stringify(X)},"material":"constructor","name":"<b>N</b>"},"tap":{"__proto__":true,"copy":"yes"},"voices":{"en":${JSON.stringify(X)}},"myVoices":{"__proto__":{"name":"x"},"v":{"name":"<i>v</i>","sex":"x"}}},"pos":{"b":"__proto__","c":0},"searches":[${JSON.stringify(X)},5,null],"more":{"__proto__":{"polluted":1},"ok":${JSON.stringify(X)}}}`;
    await J(`window.evil=${JSON.stringify(evil)};const was=document.querySelectorAll('img,script').length;await give(evil);window.evilShown=$('restoreFrom').innerHTML+$('restoreList').innerHTML;$('restoreAll').click();$('replaceYes').click();$('display').close?.();goTo(0,0);render();select(1);deselect();showView('search');showSearchHome();showView('study');openGroup('backup');showCover();hideCover();window.moreThings=document.querySelectorAll('img,script').length-was`); await sleep(400);
    const harm = await J(`return {hacked:window.hacked??null,things:moreThings,polluted:({}).polluted??null,img:/<img|<script/i.test(evilShown),size:settings.size,theme:settings.theme,font:settings.font,custom:settings.custom.bg,color:settings.cover.color,material:settings.cover.material,edition:settings.edition,shown:!!document.querySelector('#page').textContent.includes('onerror')}`);
    ok(harm.hacked === null && harm.things === 0 && harm.polluted === null && !harm.img && harm.size === 20 && harm.theme === "paper" && harm.font === "classic" && harm.custom === "#1f2a36" && harm.color === "#4a1f17" && harm.material === "leather" && harm.edition === "cambridge" && harm.shown, "a hostile file stays plain words: nothing runs, no setting breaks", harm);

    // phone: the file goes out by sharing and comes in by a tap
    await empty("#phone"); await J("note(0,0,0,'Private');openGroup('backup')"); ok(await J("return !$('backupShare').hidden&&/1 note/.test($('backupHas').textContent)"), "on a phone there is Share, and it says what is in the file");
    await J("$('backupShare').click()"); ok(await J("return !$('shareAsk').hidden&&/can read them/.test($('shareWarn').textContent)&&!phoneLog.length"), "before notes are shared it says so, and waits");
    if (process.env.SHOTS) { await J("$('shareAsk').hidden=true;$('settingsPage').scrollTop=0"); await sleep(200); await B.shot(path.join(process.env.SHOTS, edition.id + "-backup.png")); await J("$('shareAsk').hidden=false"); }
    await J("$('shareYes').click()"); await sleep(200); const sent = await J("return [phoneLog,new TextDecoder().decode(Uint8Array.from(phoneFile.map(p=>atob(p)).join(''),c=>c.charCodeAt(0)))]");
    ok(/^King James backup 20\d\d-\d\d-\d\d\.json$/.test(sent[0][0][1]) && sent[0][0][2] === "application/json" && sent[0][1][0] === "share" && JSON.parse(sent[1]).marks[0].text === "Private", "a real file goes out, with the date in its name", sent[0]);
    await J("$('settingsShare').click()"); await sleep(200); ok(/^King James settings /.test(await J("return phoneLog.at(-2)[1]")), "the settings alone go out at once");
    await J("localStorage.clear()"); await B.js(`window.name=${JSON.stringify(sent[1])}`); await B.cdp("Page.reload"); await sleep(900); await B.until("textReady"); await sleep(400); ok(await J("return $('restore').open&&/1 note/.test($('restoreList').textContent)&&!Object.keys(marks).length"), "a tap on the file opens the app and shows what is in it");
    await J("$('restore').close();window.name='?';KingJamesFile()"); await sleep(100); ok(/cannot be read/.test(await J("return $('restoreMsg').textContent")), "a file that cannot be read is told");
    // a plain browser that can share
    await open(); await J("navigator.canShare=()=>true;window.sent=[];navigator.share=async d=>{sent.push([d.files[0].name,d.files[0].type,await d.files[0].text()])};showBackup();note(0,0,0,'B');askShare();$('shareYes').click()"); await sleep(200); ok(await J("return /backup .*\\.txt$/.test(sent[0][0])&&JSON.parse(sent[0][2]).app==='kjv-study-bible'"), "a browser shares it as a text file, which opens again");
    // it fits, at every width and with large letters
    for (const [w, h] of [[360, 760], [412, 860], [1280, 800]]) { await B.size(w, h); await J("document.querySelectorAll('dialog[open]').forEach(d=>d.close());openGroup('backup');$('shareAsk').hidden=false;document.querySelector('[data-group=backup] details').open=true"); await sleep(250); const wide = await J("return [...document.querySelectorAll('#settingsPage [data-group=backup] *')].filter(e=>{const r=e.getBoundingClientRect(),p=$('settingsPage').getBoundingClientRect();return r.width&&e.localName!=='use'&&(r.right>p.right+1||r.left<p.left-1)}).map(e=>e.id||e.localName)"); ok(!wide.length, "nothing sticks out at " + w, wide); }
    const noise = B.errors.filter(e => !/favicon/.test(e)); ok(!noise.length, "no messages from the browser", noise);
  } finally { await B.close(); site.close(); }
  console.log(bad ? `BACKUP: ${bad} of ${n} FAILED` : `BACKUP: ALL ${n} PASSED`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
