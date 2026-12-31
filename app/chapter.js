// [PART: DRAWING THE CHAPTER]
// Turns the words into the page you see.

function reference(b, c, v) { return nameOf(BOOKS, b, c, v); }

/* All pins in this chapter at one spot, oldest first */
function pinsAt(b, c, v) {
  return Object.entries(marks)
    .filter(([, m]) => m.type === "pin" && m.b === b && m.c === c && m.v === v)
    .sort((a, z) => a[1].t - z[1].t);
}

//@begin editions
function aiNotice(key, short) {
  if (short) return el("p", "ainote short", "AI draft, not yet checked");
  const box = el("p", "ainote", "Translated by AI. It needs to be checked. ");
  const own = el("span", "", EDITIONS[key].ai);
  own.lang = EDITIONS[key].lang;
  box.append(own);
  return box;
}
//@end

/* The small sign of a bookmark or favorite before a verse */
function signOf(name) { const sign = el("span", "star"); sign.append(icon(name)); return sign; }

function drawChapter(b, c) {
  const page = el("div", "chapter"), current = b === pos.b && c === pos.c;
  page.dataset.b = b;
  page.dataset.c = c;
  if (!scrolling() || c === 0 || (b === pos.b && c === pos.c && range && range.lo === indexOf(b, c))) page.append(el("h1", "", BOOKS[b]));
  page.append(el("h2", "", (b === 18 ? "Psalm " : "Chapter ") + (c + 1)));
  if (EDITIONS[shownEdition].ai) page.append(aiNotice(shownEdition, c > 0)); //@ editions

  TEXT[b][c].forEach((words, v) => {
    addSpot(page, v, b, c);                                    // the space above this verse
    const heading = HEADS[`${b}-${c}-${v}`];
    if (heading && settings.titles) { const h = el("div", "heading"); addWords(h, heading); page.append(h); }

    const line = el("div");
    const verse = el("span", "verse");
    if (current) verse.id = "v" + v;
    verse.dataset.v = v;
    verse.tabIndex = 0;
    verse.append(el("sup", "", v + 1));
    if (marks[`fav-${b}-${c}-${v}`]) verse.append(signOf("favorite"));  //@ favorites
    if (marks[`mark-${b}-${c}-${v}`]) verse.append(signOf("bookmark"));
    if (words) {
      const inner = el("span", "words");
      inner.dataset.v = v;
      addWords(inner, words);
      decorate(inner, spanIndex.get(`${b}-${c}-${v}`) || []);
      verse.append(inner);
    } else verse.append(el("small", "hint", missing(shownEdition)));
    if (EDITIONS[shownEdition].lang) verse.lang = EDITIONS[shownEdition].lang;  //@ editions
    if (isHebrew(shownEdition, b)) { line.dir = "rtl"; verse.lang = "he"; }  //@ editions
    const hl = marks[hlId(b, c, v)];
    if (hl && COLORS.includes(hl.color)) verse.classList.add("hl-" + hl.color);
    if (current && selected === v) verse.classList.add("sel");
    verse.onclick = e => {
      if (pen) return;
      if (placing) return placeMark(b, c, v);
      const line = e.target.closest(".mk.ul");
      if (line) return openNote(line.dataset.g, false);
      tapVerse(v);
    };
    verse.onkeydown = e => { if (e.key === "Enter") select(v); };
    line.append(verse);
    page.append(line);

    // The note attached to this verse (or the box for typing it)
    const id = noteId(b, c, v);
    if (draft && draft.id === id) page.append(editorBox());
    else if (marks[id]) page.append(noteCard(id, marks[id], "Note on verse " + (v + 1)));
    if (settings.titles && SUBS[`${b}-${c}-${v}`]) page.append(el("p", "colophon", SUBS[`${b}-${c}-${v}`]));
  });

  addSpot(page, TEXT[b][c].length, b, c);              // the space after the last verse
  finish(page, b, c);
  return page;
}

function render() {
  const { b, c } = pos, sheet = $("page");
  listChapters();
  indexSpans();
  const flow = el("div", "flow");        // the words flow inside the paper
  if (!scrolling()) {
    range = null;
    sheet.textContent = "";
    sheet.append(flow);
    flow.append(drawChapter(b, c));
  } else {
    // Redraw the same stretch of chapters and stay where you were
    const at = indexOf(b, c), old = currentBlock(), was = old ? old.getBoundingClientRect().top : null;
    if (!range || at < range.lo || at > range.hi) range = { lo: Math.max(0, at - 1), hi: Math.min(CHAPTERS.length - 1, at + 1) };
    for (let i = range.lo; i <= range.hi; i++) flow.append(drawChapter(...CHAPTERS[i]));
    sheet.textContent = "";
    sheet.append(flow);
    if (was !== null) window.scrollBy(0, currentBlock().getBoundingClientRect().top - was);
  }
  showWhere(b, c);
  layout();
  drawTabs();
  lightAgain();  //@ aloud
}
