// [TEST: PHONE APP]  node tests/test_phone.js     (after tools/build.js and tools/android.js)
// 1. Looks into the finished package: text, rights, signature, every phone job has its other half in Java.
// 2. Runs the app at phone size in a hidden browser with a stand-in for the phone (same names as Device.java).
// It does NOT replace a try on a real phone: the Java side itself only runs there.
"use strict";
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), { browser, serve, sleep, ROOT } = require("./browser.js");
const { fingerprint } = require("../tools/text_check.js"), { pick } = require("../tools/features.js");
const edition = JSON.parse(fs.readFileSync(path.join(ROOT, "edition.json"))), has = f => edition.features.includes(f);
let bad = 0;
const ok = (yes, what, more) => { if (!yes) bad++; console.log((yes ? "ok    " : "FAIL  ") + what + (yes || more === undefined ? "" : "  -> " + JSON.stringify(more).slice(0, 400))); };

function lookInside() {
  const apk = path.join(ROOT, "packages", `king-james-${edition.id}-${edition.version}.apk`), out = (...a) => execFileSync("unzip", [...a], { maxBuffer: 1e8 }).toString();
  const names = out("-Z1", apk).trim().split("\n"), app = path.join(ROOT, "built/app"), mine = fs.readdirSync(app, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => "assets/app/" + path.relative(app, path.join(f.parentPath, f.name)));
  ok(mine.every(f => names.includes(f)) && names.filter(f => f.startsWith("assets/")).length === mine.length, "every file of the app is in the package, and no other", names.filter(f => f.startsWith("assets/") && !mine.includes(f)));
  const text = Array.from({ length: 66 }, (_, b) => JSON.parse(out("-p", apk, `assets/app/text/${b}.json`))), known = JSON.parse(fs.readFileSync(path.join(ROOT, "data/checksums.json"))), sum = fingerprint(text);
  ok(sum.verses === 31102 && JSON.stringify(known).includes(sum.sha256), "31,102 verses in the package, every letter unchanged", sum);
  ok(!names.some(f => /lang-ko|voice\.b64/.test(f)) || edition.separateParts.length, "the Korean text and the GPL voice are not in it");
  const java = fs.readdirSync(path.join(ROOT, "android/java")).map(f => pick(fs.readFileSync(path.join(ROOT, "android/java", f), "utf8"), edition.features)).join("\n"), app2 = fs.readFileSync(path.join(app, "app.js"), "utf8");
  const theirs = [...java.matchAll(/@JavascriptInterface public \w+ (\w+)\(/g)].map(m => m[1]), used = [...new Set([...app2.matchAll(/\bdevice(?:\?\.|\.)(\w+)/g)].map(m => m[1]))].filter(n => !["lookForUpdate", "prepare", "voiceStore", "getVoice", "stopVoice", "removeVoice"].includes(n));   // these are only for the computer
  if (has("aloud")) { const lists = execFileSync(path.join(...[sdk(), "build-tools/36.1.0/aapt2"]), ["dump", "xmltree", "--file", "AndroidManifest.xml", apk]).toString(); ok(/TTS_SERVICE/.test(lists) && !/uses-permission/.test(lists), "the app may look for the phone's voices, and still asks for no permission"); }
  ok(used.every(n => theirs.includes(n)) && theirs.every(n => used.includes(n)), "each job the page asks for is there in Java, and none is left over", { theirs, used });
}

const sdk = () => process.env.ANDROID_SDK || JSON.parse(fs.readFileSync(path.join(ROOT, "tools/where.json"))).sdk;

/* The stand-in for Device.java */
const PHONE = (aloud, audio) => `{ const log = window.phoneLog = [], answer = (n, how, words) => setTimeout(() => window.KingJamesAnswer(n, how, words || ""), 20); let parts = []; window.phonePlan = "done";
  window.KingJamesDevice = { fileStart(name, type) { parts = []; log.push(["start", name, type]); }, fileAdd(b) { parts.push(b); }, fileSave(n) { window.phoneFile = parts; log.push(["save", n]); answer(n, window.phonePlan); }, fileShare(t) { window.phoneFile = parts; log.push(["shareFile", t]); },
    shareText(t, x) { log.push(["share", t, x]); }, openedFile() { const t = window.phoneGiven || ""; window.phoneGiven = ""; return t; }, fromPlay() { return !!window.phonePlay; }, openDownloads(n) { log.push(["downloads"]); answer(n, window.phonePlan); }, copyText(x) { log.push(["copy", x]); }, fullScreen(on) { log.push(["full", on]); }, isDark() { return !!window.name; }, barColor(c) { log.push(["bar", c]); }${aloud ? `,
    voices() { return window.testVoices || "[]"; }, speak(n, t, l) { log.push(["speak", t, l]); answer(n, "start"); setTimeout(() => answer(n, "end"), 60); }, stopSpeaking() {}, reading(on) { log.push(["reading", on]); }, voiceSettings() {}${audio ? `, canMakeAudio() { return true; }, makeAudio(n, t) { log.push(["audio", t]); answer(n, "done", btoa("RIFF-a-sound")); }` : ""}` : ""} }; }`;

(async () => {
  lookInside();
  const site = await serve(path.join(ROOT, "built/app")), B = await browser(), J = B.js, log = kind => J(`return phoneLog.filter(x=>x[0]==='${kind}')`);
  try {
    await B.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PHONE(has("aloud"), has("audiofile")) });
    await B.size(412, 860); await B.open(site.url, 1000); await B.until("textReady"); await J("if($('tour').open)$('tour').close();hideCover()"); await sleep(700);
    ok(await J("return settings.theme") === "paper" && /^rgb/.test((await log("bar")).at(-1)?.[1]), "a light phone starts light, the bars get the color of the page", await log("bar"));
    // back button: closes what is open, then lets go
    const back = () => J("return KingJamesBack()"); await J("showView('read')"); while (await back()) await sleep(150);
    ok(!await back(), "with nothing open, back leaves the app"); await J("$('display').showModal()"); ok(await back() && !await J("return $('display').open") && !await back(), "back closes the settings first");
    await J("$('display').showModal();$('about').showModal()"); ok(await back() && await J("return !$('about').open&&$('display').open") && await back(), "two boxes close one after the other");
    await J("showView('search')"); ok(await back() && await J("return view") === "read", "back goes from search to the page"); await J("goTo(42,2,15);selected=15;$('actions').hidden=false"); ok(await back() && await J("return $('actions').hidden"), "back closes the verse box");
    await J("setFull(true)"); ok((await log("full")).at(-1)[1] === true && await back() && (await log("full")).at(-1)[1] === false, "full screen goes on, and back ends it");
    // files
    await J("goTo(42,2);$('pdfScope').value='book';await savePdf()"); const pdf = await J("const b=phoneFile.map(p=>atob(p)).join('');const now=await buildPdf(pdfSource(),'book',Number($('pdfSize').value),$('pdfMarks').checked).arrayBuffer();return [b.slice(0,5),b.length,now.byteLength,b.slice(-6),$('pdfMsg').textContent]");
    ok(pdf[0] === "%PDF-" && pdf[1] === pdf[2] && pdf[3].includes("EOF"), "a PDF goes to the phone complete, in pieces", pdf); await J("phonePlan='stopped';await savePdf()"); ok(/not saved/.test(await J("return $('pdfMsg').textContent")), "when the person says no, the app says that nothing was saved"); await J("phonePlan='done'");
    await J("setMark('note-42-2-15',{type:'note',b:42,c:2,v:15,color:'',text:'Kept \\u4e2d',t:1});await saveBackup(whatGoesIn())"); const file = await J("return new TextDecoder().decode(Uint8Array.from(phoneFile.map(p=>atob(p)).join(''),c=>c.charCodeAt(0)))"); ok(JSON.parse(file).marks[0].text === "Kept \u4e2d" && (await log("start")).at(-1)[2] === "application/json", "the backup is saved, letters intact");
    await J(`for(const k of Object.keys(marks))delete marks[k];remember('marks',marks);const i={files:[new File([${JSON.stringify(file)}],'x.json')],value:''};await readBackup(i);$('restoreAdd').click()`); ok(await J("return marks['note-42-2-15'].text") === "Kept \u4e2d", "and can be opened again");
    // settings: nothing is lost, every group opens, back goes to the list first
    const ids = "smaller bigger font sizeSlide turning titles pinch theme customColors toolButton fullCorner dropCap runHead animate sounds twoPages showCover tapStyle holdCopy tabsOn allTabs tabSide tabStrength tabWidth tourAlways replayTour versionNow newVersion updateSteps closeBible aboutOpen backupSave backupShare settingsSave settingsShare backupPick undoRestore".split(" "), more = { editions: "edition editionHint", red: "redLetters", fine: "bookTitles gilt grain", aloud: "aloud voiceOpen rate pitch readOn tryVoice phoneVoices", audiofile: "audioChoice", favorites: "favTabs", holiday: "holiday", maps: "mapsOn", inside: "insideSettings" };
    for (const f in more) if (has(f)) ids.push(...more[f].split(" ")); const lost = await J(`return ${JSON.stringify(ids)}.filter(i=>!$('display').contains($(i)))`); ok(!lost.length && await J("return document.querySelectorAll('#display [data-show]').length") === 3 + ["favorites", "audiofile", "compare", "words"].filter(has).length - (has("aloud") ? 0 : 1), "every setting is still there", lost);
    await J("openSettings()"); for (const g of await J("return [...document.querySelectorAll('[data-open]')].map(b=>b.dataset.open)")) { await J(`document.querySelector('[data-open=${g}]').click()`); ok(await J(`return [...document.querySelectorAll('[data-group]')].filter(s=>s.getClientRects().length).map(s=>s.dataset.group)+''==='${g}'&&KingJamesBack()&&$('display').open&&settingsGroup()===''`), "group " + g + " opens, back leads to the list"); } ok(await back() && !await J("return $('display').open"), "and back once more closes the settings");
    await J("openGroup('notes','tabSettings');$('display').close();select(3);$('tapSetup').click()"); ok(await J("return settingsGroup()==='reading'&&$('tapSettings').getClientRects().length>0"), "other places lead to the right group"); await J("$('display').close();showView('study');$('studyBackup').click()"); ok(await J("return settingsGroup()==='backup'&&$('backupSave').getClientRects().length>0"), "backup is one tap away from My Study"); await J("$('display').close()"); await J("showView('read')");
    // update
    await J("openGroup('about');$('newVersion').click()"); await sleep(150); const row = await J("return [$('versionNow').textContent,$('updateSteps').children.length,$('updateSteps').textContent,$('versionMsg').textContent]"); ok(row[0].startsWith("Version " + edition.version + ", ") && /\d, 20\d\d$/.test(row[0]) && row[1] === 3 && /\.apk/.test(row[2]) && !row[3] && (await log("downloads")).length === 1, "Settings show version and date, three steps, and the button opens the download page", row);
    if (process.env.SHOTS) { await J("$('updateSettings').scrollIntoView({block:'center'})"); await sleep(300); await B.shot(path.join(process.env.SHOTS, edition.id + "-update.png")); }
    await J("phonePlan='failed';$('newVersion').click()"); await sleep(150); ok(/No browser/.test(await J("return $('versionMsg').textContent")), "without a browser it says so"); await J("phonePlan='done';$('display').close()");
    await J("window.phonePlay=true;$('versionMsg').textContent='';wireVersionRow();openGroup('about')"); const play = await J("return $('updateSettings').textContent"); ok(/Google Play/.test(play) && !/\.apk|browser/.test(play), "an app from Google Play leads to Google Play, and nowhere else", play); await J("window.phonePlay=false;wireVersionRow();$('display').close()");
    if (fs.existsSync(path.join(ROOT, "PRIVACY.md"))) { await J("openGroup('about');$('aboutOpen').click();$('privacy').open=true"); const said = await J("return $('privacy').textContent.replace(/\\s+/g,' ')"), wrote = fs.readFileSync(path.join(ROOT, "PRIVACY.md"), "utf8").replace(/^# .*\n/, "").replace(/^#+ |\*\*/gm, "").replace(/\s+/g, " ").trim(); ok(said.includes(wrote), "the privacy policy stands in the app, word for word"); await J("$('about').close();$('display').close()"); }
    // sharing
    await J("showView('print');settings.sendAs='text';showSend();$('sendBook').value=42;fillSend(2,15);$('sendShare').click()"); ok(/^For God so loved the world/.test((await log("share"))[0]?.[2]), "a verse goes to the share menu of the phone", await log("share")); await J("$('sendCopy').click()"); ok((await log("copy")).length === 1, "copy uses the phone"); await J("settings.sendAs='pdf';showSendAs();$('sendPdfShare').click()"); await B.until("phoneLog.some(x=>x[0]==='shareFile')"); ok(true, "a verse as a PDF goes to the share menu");
    if (has("aloud")) {
      await J("testVoices='[{\"name\":\"en-one\",\"lang\":\"en-US\",\"localService\":true}]';KingJamesVoices()"); ok(await J("return voiceList().some(o=>o.name==='en-one')"), "the phone's voices can be chosen");
      await J("showView('read');goTo(18,116);startReading(0)"); await B.until("phoneLog.filter(x=>x[0]==='speak').length>2"); await back(); ok(!await J("return isReading()"), "the voice reads on from verse to verse, back stops it");
      if (has("audiofile")) { await J("goTo(42,10);selected=34;await makeAudio()"); ok((await log("audio"))[0][1].includes("Jesus wept") && await J("return await audio.data.text()") === "RIFF-a-sound", "the phone's voice makes the sound file"); }
    }
    // turning the phone, closing and opening, dark
    await J("closeAudioIfAny?.()").catch(() => {}); await J("showView('read');goTo(42,2,15)"); await B.size(860, 412); await sleep(500); ok(await J("return document.documentElement.scrollWidth<=innerWidth&&pos.b===42&&pos.c===2"), "turned sideways: same place, nothing too wide"); await B.size(412, 860); await sleep(300);
    await B.open(site.url, 1000); await B.until("textReady"); ok(await J("return marks['note-42-2-15']?.text==='Kept \\u4e2d'&&pos.b===42&&pos.c===2"), "after closing, notes and place are still there"); await J("localStorage.clear();window.name='dark'"); await B.cdp("Page.reload"); await sleep(1000); await B.until("textReady"); ok(await J("return document.documentElement.dataset.theme") === "night", "a dark phone starts dark");
    await J("if($('tour').open)$('tour').close();hideCover();settings.theme='sepia';applySettings()"); await B.cdp("Page.reload"); await sleep(1000); await B.until("textReady"); ok(await J("return settings.theme") === "sepia", "your own choice stays");
    const quick = await J("return Math.round(performance.getEntriesByType('resource').find(r=>r.name.endsWith('text/start.json')).responseEnd)"); console.log(`      (first text after ${quick} ms on this computer)`);
    ok(!site.missing.filter(f => !/favicon/.test(f)).length && !B.errors.length, "no missing file, no message from the browser", [site.missing, B.errors]);
  } finally { await B.close(); site.close(); }
  console.log(bad ? bad + " FAILED" : "PHONE: ALL PASSED"); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error("FAIL  " + e.stack); process.exitCode = 1; });
