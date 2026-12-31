// [PART: SEARCH, BEFORE YOU SEARCH]
// What the search screen shows while the box is empty or being filled: places that fit what is typed,
// your last searches, and a few well-known passages. The words come from the Bible text itself.

/* [EDIT HERE: WELL-KNOWN PASSAGES]  book, chapter and verse, all counted from 0 */
const PASSAGES = [[18, 22, 0], [42, 2, 15], [44, 7, 27], [19, 2, 4], [22, 39, 30], [39, 10, 27], [49, 3, 12], [45, 12, 3]];
/* [EDIT HERE: FIRST PLACES]  books that are offered before anything is typed */
const FIRST_BOOKS = [0, 18, 19, 39, 42, 44];
const RECENT = 8;

function keepSearch(query) {
  const list = recall("searches", []).filter(q => typeof q === "string" && q.toLowerCase() !== query.toLowerCase());
  remember("searches", [query, ...list].slice(0, RECENT));
}

/* The search box changed: back to the start of the screen */
function searchTyped() {
  $("resultsTitle").textContent = $("resultsList").textContent = "";
  showSearchHome();
}

/* Books whose name fits what is typed: "jo" finds Joshua, Job, Joel, Jonah, John ... */
function fittingBooks(typed) {
  const wanted = typed.toLowerCase().replace(/\s*[\d:.,-]+$/, "").trim();
  return wanted ? BOOKS.map((name, b) => [name.toLowerCase(), b]).filter(([n]) => n.startsWith(wanted) || n.replace(/^\d /, "").startsWith(wanted)).map(x => x[1]) : [];
}

function chips(names) {
  const box = el("div", "chips");
  for (const [name, job, sign] of names) { const chip = el("button", "chip", name); if (sign) chip.prepend(icon(sign)); chip.onclick = job; box.append(chip); }
  return box;
}

function showSearchHome() {
  const home = $("searchHome"), typed = $("search").value.trim(), part = (title, ...more) => home.append(el("h3", "", title), ...more);
  home.textContent = "";
  home.hidden = !!$("resultsList").firstChild || !!$("resultsTitle").textContent;
  if (home.hidden || !BOOKS.length) return;
  const search = query => { $("search").value = query; runSearch(); };
  const book = b => [BOOKS[b], () => { $("picker").showModal(); if (TEXT[b]?.length > 1) pickChapter(b); else choose(b, 0); }];
  if (typed) {
    const place = parseReference(typed, BOOKS, TEXT), books = fittingBooks(typed).slice(0, 8);
    if (place) part("Go to", chips([[reference(place.b, place.c, place.v), () => goTo(place.b, place.c, place.v), "read"]]));
    else if (books.length) part("Go to", chips(books.map(book)));
    home.append(chips([[`Search for \u201c${typed}\u201d`, () => search(typed), "search"]]));
    return;
  }
  const last = recall("searches", []).filter(q => typeof q === "string");
  if (last.length) {
    const clear = el("button", "quiet", "Clear");
    clear.onclick = () => { remember("searches", []); showSearchHome(); };
    part("Recent searches", chips(last.map(q => [q, () => search(q), "again"])));
    home.querySelector("h3").append(clear);
  }
  part("Go to", chips([...FIRST_BOOKS.map(book), ["All books", () => $("where").click(), "read"]]));
  const rows = el("div", "list");
  for (const [b, c, v] of PASSAGES) {
    const words = TEXT[b]?.[c]?.[v];
    if (words) rows.append(jumpButton(reference(b, c, v), plain(words).replace(/\u00b6\s*/g, ""), () => goTo(b, c, v)));
  }
  if (rows.firstChild) part("Well-known passages", rows);
  waitForText(() => { if (view === "search") showSearchHome(); });
}

function wireSearchHome() { $("search").oninput = searchTyped; }
