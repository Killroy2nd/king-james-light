// [PART: LOADING THE TEXT]
// Two ways, with the same result:
//   one page:    the whole text lies packed inside the page and is opened at once
//   phone/desktop: the text lies in text/ book by book. The book you are in comes
//                first, so the page opens quickly; the others follow right after.

let textReady = false;                       // true when every book is here
let textDone = null;                         // a promise: "tell me when every book is here"

const getJson = async file => {
  const answer = await fetch(file);
  if (!answer.ok) throw new Error(file + " is missing");
  return answer.json();
};

/* One book of the main text */
async function loadBook(b) { BASE[b] = await getJson(`text/${b}.json`); }

async function loadText(book) {
  if ($("bible")) {
    const all = JSON.parse(await unzip($("bible").textContent.trim()));
    ({ books: BOOKS, text: BASE, heads: ALL_HEADS, subs: ALL_SUBS } = all);
    ({ std: STD, old: OLD } = all); //@ editions
    textReady = true;
    return;
  }
  const first = await getJson("text/start.json");
  ({ books: BOOKS, heads: ALL_HEADS, subs: ALL_SUBS } = first);
  STD = first.std; //@ editions
  BASE = first.shape.map(chapters => chapters.map(verses => Array(verses).fill("")));   // empty lines, until each book is here
  const near = settings.turning === "scroll" ? [book - 1, book, book + 1].filter(b => BASE[b]) : [book];
  await Promise.all(near.map(loadBook));
  textDone = Promise.all(BASE.map((_, b) => near.includes(b) ? null : loadBook(b)))
    .then(async () => { if (first.has1611) OLD = await Promise.all(BASE.map((_, b) => getJson(`text/1611-${b}.json`))); }) //@ editions
    .then(() => { textReady = true; });
}

/* Once every book is here, draw the open screen again with all of it */
function afterText() {
  textDone?.then(() => {
    useEdition();
    if (view !== "read") showView(view);
    else if (!draft && !isReading() && (settings.edition !== "cambridge" || TEXT[pos.b][pos.c].some(words => !words))) render();
  }).catch(() => status("A part of the text could not be opened. Close the app and open it again."));
}

/* For screens that need the whole Bible: true = wait, "again" is called later */
function waitForText(again) {
  if (textReady) return false;
  textDone?.then(again);
  return true;
}
