// [TEST: THE CORE PARTS]  Every core part is loaded on its own and asked for known answers.
"use strict";
const fs = require("fs"), path = require("path"), { readBible } = require("../tools/read_data.js"), { fingerprint } = require("../tools/text_check.js");
const CORE = path.join(__dirname, "..", "core"), assert = require("assert");
let n = 0; const ok = (name, a, b = true) => { assert.deepStrictEqual(a, b, name); n++; };
(async () => {
  const m = {}; for (const f of fs.readdirSync(CORE).filter(f => f.endsWith(".js"))) m[f.slice(0, -3)] = await import(path.join(CORE, f));
  const { text, books, heads, subs } = readBible();
  ok("31,102 verses", fingerprint(text).verses, 31102);
  const v = text[42][2][15];
  ok("John 3:16", m.markup.plain(v).includes("God so loved the world, that he gave his only begotten Son"));
  // taking the marks out and putting the pieces together again must give the same letters, for every verse
  ok("no letter lost", text.every(b => b.every(c => c.every(w => m.markup.pieces(w).map(p => p.text).join("") === m.markup.plain(w)))));
  ok("red words are known", m.markup.pieces("{a [b]} c").map(p => [p.red, p.italic]), [[true, false], [true, true], [false, false]]);
  ok("name", m.markup.nameOf(books, 42, 2, 15), "John 3:16");
  const at = q => m["find-place"].parseReference(q, books, text);
  ok("place", at("John 3:16"), { b: 42, c: 2, v: 15 }); ok("short", at("gen 1"), { b: 0, c: 0, v: undefined }); ok("mistake", at("Jhon 3:16"), { b: 42, c: 2, v: 15 });
  ok("no such chapter", at("John 99"), null); ok("words are no place", at("faith"), null); ok("Psalm", at("psalm 23:1"), { b: 18, c: 22, v: 0 });
  const find = (q, rel) => m["search-find"].searchText(text, m["search-plan"].searchPlan(q, rel, true, text), false);
  ok("search phrase", find("Jesus wept").exact.map(r => m.markup.nameOf(books, r.b, r.c, r.v)), ["John 11:35"]);
  ok("nothing found", find("telephone wire").exact.length, 0);
  ok("related", find("fear", true).related.length > 0);
  if (m["compare-words"]) ok("differs", m["compare-words"].changedWords("a b c", "a x c").changed, [false, true, false]);
  ok("mark moved", m["letter-marks"].place("In the beginning God", { s: 0, e: 3, q: "God" }), [17, 20]);
  const check = x => m["marks-check"].checkMark(x, text);
  ok("bad mark", check({ type: "hl", b: 99, c: 0, v: 0, color: "green" }), null); ok("bad color", check({ type: "hl", b: 0, c: 0, v: 0, color: "url(x)" }), null);
  ok("note stays", check({ type: "note", b: 0, c: 0, v: 0, text: "A", t: 5 }), { type: "note", b: 0, c: 0, v: 0, color: "", text: "A", t: 5 });
  if (m.holidays) { ok("Easter 2026", m.holidays.easterDay(2026).toDateString(), "Sun Apr 05 2026"); ok("no holiday", m.holidays.holidayOn(new Date(2026, 6, 4)), ""); }
  ok("message", m["share-verse"].verseMessage({ verses: text[42][10], from: 34, to: 34, where: "John 11:35", source: "KJV", own: "" }).body, "Jesus wept.\n\nJohn 11:35 (KJV)");
  const none = () => [], pdf = m["pdf-bible"].buildPdf({ text, books, heads, subs, red: false, pos: { b: 18, c: 22 }, source: "KJV", noteOn: () => "", colorOn: () => "", pinsOn: none }, "chapter", 12, true);
  const words = Buffer.from(await pdf.arrayBuffer()).toString("latin1"); ok("pdf", words.startsWith("%PDF-1.4") && words.endsWith("%%EOF") && words.includes("PSALM 23"));
  if (m.passages) {
    const P = m.passages, show = q => P.parsePassage(q, books, text).map(p => P.namePassage(p, books, text)).join(" | ");
    for (const [q, want] of [["Romans 8:28-39", "Romans 8:28-39"], ["Psalm 23", "Psalm 23"], ["1 John 1:5-2:2", "1 John 1:5-10 | 1 John 2:1-2"], ["Genesis 1-2", "Genesis 1 | Genesis 2"], ["Jude 3", "Jude 1:3"], ["Jude", "Jude 1"],
      ["Romans 8:28; 12:1-2", "Romans 8:28 | Romans 12:1-2"], ["John 3:16, 18", "John 3:16 | John 3:18"], ["Rom 8:1\u20134", "Romans 8:1-4"], ["Song of Solomon 2:4", "Song of Solomon 2:4"], ["Romans 99", ""], ["John 3:16-99", ""], ["John 3:9-2", ""], ["hello", ""], ["", ""]]) ok("passage " + q, show(q), want);
    ok("every verse of the day exists", m["day-verse"].DAY_VERSES.every(q => P.parsePassage(q, books, text).length === 1));
    ok("a new verse every day", m["day-verse"].dayEntry([1, 2, 3], "2026-12-31") !== m["day-verse"].dayEntry([1, 2, 3], "2027-01-01"));
  }
  if (m["spoken-words"]) {
    const S = m["spoken-words"], W = m["word-times"], L = m["voice-list"], all = text.flatMap((b, i) => b.flatMap((c, j) => c.map((w, k) => m.markup.plain(w))));
    const easy = x => x.toLowerCase().replace(/\u2019/g, "'");
    ok("each spoken letter points at the same printed letter, in every verse", all.every(w => { const { say, at } = S.spoken(w); return say.length === at.length && [...say].every((x, i) => /[\u00e6\u00c6]/.test(w[at[i]]) || easy(x) === easy(w[at[i]])); }));
    ok("every printed letter is spoken", all.every(w => { const seen = new Set(S.spoken(w).at); return [...w].every((x, i) => !/[A-Za-z]/.test(x) || seen.has(i)); }));
    ok("no paragraph sign, number or LORD in capitals is said", all.some(w => /\u00b6|[A-Z]{2}|\d/.test(S.spoken(w).say)), false);
    const p = S.spoken("The LORD is my \u00feat", "Psalm 23."); ok("words before the verse are not on the page", [p.say.slice(0, 18), S.onPage(p.at, 0, 5), S.onPage(p.at, 14, 18)], ["Psalm 23. The Lord", null, [4, 8]]);
    const o = S.spoken("in \u00fee beginning"); ok("short signs of 1611", [o.say, S.onPage(o.at, 3, 6)], ["in the beginning", [3, 5]]);
    ok("words cut", S.wordSpots("Jesus wept.").length, 2); ok("Chinese words cut", S.wordSpots("\u8d77\u521d\u795e\u521b\u9020\u5929\u5730").length > 1);
    ok("every word has its time, one after the other", all.every(w => { const q = W.wordPlan(S.spoken(w).say); return q.words.every((x, i) => i === 0 || x.begin > q.words[i - 1].begin) && q.words.every(x => x.begin < q.total); }));
    ok("the word that is due", (q => { const w = W.wordDue(q, q.total); return "Jesus wept.".slice(w.from, w.to); })(W.wordPlan("Jesus wept.")), "wept."); ok("pace is learned, within limits", [W.learnPace(15, 100, 5) > 15, W.learnPace(15, 5, 5), W.learnPace(15, 9000, 1)], [true, 15, 60]);
    const V = [{ name: "en-us-x-aaa-network", lang: "en-US", localService: false, default: true }, { name: "en-gb-x-bbb-local", lang: "en-GB", localService: true }, { name: "en-us-x-ccc-local", lang: "en-US", localService: true }, { name: "es-es-x-ddd-network", lang: "es-ES", localService: false }];
    ok("offline voice first", L.pickVoice(V, "en-US", "").name, "en-us-x-ccc-local"); ok("the chosen voice", L.pickVoice(V, "en-US", "en-us-x-aaa-network").name, "en-us-x-aaa-network"); ok("never an internet voice unasked", L.pickVoice(V, "es-ES", ""), null);
const own = { "en-gb-x-bbb-local": { name: "My reader", sex: "man" } }, G = (name, lang, more) => ({ name, lang, localService: true, ...more }), titles = (list, lang = "en-US", mine) => L.describeVoices(list, lang, mine).map(x => x.title + ": " + L.voiceLine(x).replace(/\u00a0/g, " "));
    ok("unknown voices: accent, but no guess at man or woman", titles(V), ["American voice 2: Works offline", "American voice 1: Needs internet", "British voice: Works offline"]);
    ok("your own name and mark", titles(V, "en-US", own)[2], "My reader: British man \u00b7 works offline");
    ok("known phone voices, same speaker same number", titles([G("en-us-x-tpc-network", "en-US", { localService: false, quality: 400 }), G("en-us-x-tpc-local", "en_US", { quality: 500 }), G("en-us-x-iom-local", "en-US", { quality: 200 }), G("en-us-x-sfg-local", "en-US", { quality: 300 }), G("en-in-x-ene-local", "en-IN")]),
      ["American man: Works offline \u00b7 simple quality", "American woman 1: Works offline", "American woman 2: Works offline \u00b7 best quality", "American woman 2: Needs internet \u00b7 high quality", "Indian man: Works offline"]);
    const F = m["voice-facts"]; ok("voices of computers", [G("Microsoft Zira - English (United States)", "en-US"), G("Microsoft AndrewMultilingual Online (Natural) - English (United States)", "en-US"), G("Google UK English Female", "en-GB"), G("Google UK English Male", "en-GB"), G("Samantha", "en-US"), G("Fred", "en-US"), G("en-US-SMTm00", "en-US"), G("en-US-SMTl03", "en-US")].map(F.sexOf), ["woman", "man", "woman", "man", "woman", "", "man", ""]);
    ok("accents", ["en-AU", "en_GB", "en", "en-ZA", "es-US"].map(F.accentOf), ["Australian", "British", "", "South African", "United States"]);
  }
  if (m["book-titles"]) ok("66 titles", m["book-titles"].BOOK_TITLES.length, 66);
  if (fs.existsSync(path.join(__dirname, "../data/packs/lang-dict.js"))) {
    const packed = fs.readFileSync(path.join(__dirname, "../data/packs/lang-dict.js"), "utf8").match(/"(H4sI[^"]+)"/)[1];
    const list = m["old-words"].readWords(JSON.parse(await m.unpack.unzip(packed)));
    ok("old word", m["old-words"].lookUp(list, "loveth").length > 0); ok("words of a verse", m["old-words"].wordsOfVerse(list, v).length > 2);
  }
  console.log(n + " answers of the core parts are right.");
})().catch(e => { console.error(e.message); process.exit(1); });
