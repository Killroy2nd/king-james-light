// [PART: THE BIBLE TEXT IN USE]
// It is read after the page has drawn (see start.js).
// BOOKS = list of book names.  TEXT[book][chapter][verse] = the words.
// All three numbers start at 0, so John 3:16 is TEXT[42][2][15].
// Inside a verse, [ ] surrounds words printed in italics (added by the
// translators) and { } surrounds the words of Jesus (red letters).
// HEADS = Psalm headings, SUBS = the endings printed after some letters.
// 
// The main text (BASE) is the Cambridge edition.
// The Scholarly app has three English editions:
// cambridge - the Pure Cambridge Edition (the main text, BASE)
// standard  - the 1769 text; STD holds only the verses that differ
// 1611      - the first printing, in its original spelling (OLD)
// TEXT is whichever edition you are reading at the moment.
// ------------------------------------------------------------------------ */

let BOOKS = [], TEXT = [], HEADS = {}, SUBS = {};
let BASE = [], ALL_HEADS = {}, ALL_SUBS = {};
let STD = {}, OLD = [];  //@ editions

//@begin editions
/* ---------- Loading the other languages ---------- */
const PACKS = {};                 // key -> text[book][chapter][verse], once unpacked
const packed = {}, loading = {};
window.BIBLE_PACK = (key, data) => packed[key] = data;     // the lang files call this

function loadPack(key) {
  if (!EDITIONS[key].pack || PACKS[key]) return Promise.resolve();
  loading[key] ||= new Promise((done, fail) => {
    const inside = document.getElementById("pack-" + key);        // light version
    if (inside) { packed[key] = inside.textContent.trim(); return done(); }
    const script = document.createElement("script");
    script.src = `lang-${key}.js`;
    script.onload = done;
    script.onerror = () => { script.remove(); fail(new Error("missing")); };
    document.head.append(script);
  }).then(async () => {
    PACKS[key] = JSON.parse(await unzip(packed[key]));
    delete packed[key];
  }).catch(e => { delete loading[key]; throw e; });
  return loading[key];
}

const isHebrew = (edition, b) => edition === "orig" && b < 39;
const packError = key => `${EDITIONS[key].name} could not be loaded. Keep the lang-${key}.js file in the same folder as the app.`;
//@end

/* One verse in any edition */
function verseIn(edition, b, c, v) {
//@begin editions
  if (EDITIONS[edition].pack) return PACKS[edition]?.[b][c][v] ?? "";
  if (edition === "original") return OLD[b][c][v];
  if (edition === "standard") return STD[`${b}-${c}-${v}`] || BASE[b][c][v];
//@end
  return BASE[b][c][v];
}

//@begin editions
/* Switch the edition being read */
let shownEdition = "cambridge";     // what TEXT holds right now
function useEdition() {
  let e = settings.edition;
  $("editionHint").textContent = EDITIONS[e].note;
  if (EDITIONS[e].pack ? !PACKS[e] : e !== "cambridge" && !textReady) {      // show Cambridge until it arrives
    $("editionHint").textContent = "Loading " + EDITIONS[e].name + "...";
    const wanted = e;
    if (EDITIONS[e].pack) loadPack(wanted).then(() => { if (settings.edition === wanted) { useEdition(); render(); } })
                    .catch(() => { $("editionHint").textContent = packError(wanted); });
    e = "cambridge";
  }
  shownEdition = e;
  TEXT = EDITIONS[e].pack ? PACKS[e]
       : e === "original" ? OLD
       : e === "standard" ? BASE.map((bk, b) => bk.map((ch, c) => ch.map((_, v) => verseIn(e, b, c, v))))
       : BASE;
  const kjv = e === "cambridge" || e === "standard";
  HEADS = kjv ? ALL_HEADS : {};
  SUBS = kjv ? ALL_SUBS : {};
}
//@end
//@begin !editions
/* There is one text. It is drawn from BASE */
const shownEdition = "cambridge";
const missing = () => "", sourceName = () => "KJV";
function useEdition() { TEXT = BASE; HEADS = ALL_HEADS; SUBS = ALL_SUBS; }
//@end
