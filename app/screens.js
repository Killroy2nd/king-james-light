// [PART: SCREENS, AND CHOOSING A BOOK AND CHAPTER]
// Switches between the screens at the bottom.

const SCREENS = ["read", "search", "study", "print"];
SCREENS.push("compare"); //@ compare
SCREENS.push("words"); //@ words
SCREENS.push("maps"); //@ maps
//@begin !aloud
const isReading = () => false, stopReading = () => {};     // this app has no voice
//@end
const closeAudio = () => {}; //@ !audiofile

function showView(name) {
  const changed = view !== name;
  view = name;
  document.body.dataset.view = name;
  setBars(false);
  if (name !== "read") letGo();  //@ aloud
  SCREENS.forEach(n => { if ($(n + "View")) $(n + "View").hidden = n !== name; });
  document.querySelectorAll("[data-view]").forEach(btn => {
    if (btn.dataset.view === name) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
  });
  if (name !== "read") { $("actions").hidden = true; selected = null; closeAudio(); }
  if (name === "search") showSearchHome();
  if (name === "study") showStudy();
  if (name === "compare") showCompare();  //@ compare
  if (name === "print") showSend();
  if (name === "words") showWords();  //@ words
  if (name === "maps") showMaps();  //@ maps
  if (changed) { layout(); window.scrollTo(0, 0); if (name === "read" && scrolling() && TEXT.length) scrollToChapter(); }
  toolsFor(name);
}

function openSettings() {
  loadVoices();  //@ aloud
  showGroup("");
  $("display").showModal();
}

/* First pick a book, then pick a chapter */
function pickBook() {
  $("pickerTitle").textContent = "Choose a book";
  $("pickerParts").hidden = false;
  $("pickerBack").hidden = true;
  const body = $("pickerBody");
  body.textContent = "";
  [["Old Testament", 0, 39], ["New Testament", 39, 66]].forEach(([title, from, to]) => {
    const grid = el("div", "grid");
    grid.setAttribute("aria-label", title);
    for (let b = from; b < to; b++) {
      const button = el("button", b === pos.b ? "on" : "", BOOKS[b]);
      button.onclick = () => TEXT[b].length === 1 ? choose(b, 0) : pickChapter(b);
      grid.append(button);
    }
    body.append(grid);
  });
  showTestament(pos.b < 39 ? 0 : 1);
}

/* One of the two lists of books */
function showTestament(which) {
  [...$("pickerBody").children].forEach((grid, i) => grid.hidden = i !== which);
  document.querySelectorAll("[data-part]").forEach(btn => { const on = +btn.dataset.part === which; btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); });
  $("picker").scrollTop = 0;
}

function pickChapter(b) {
  $("pickerParts").hidden = true;
  $("pickerTitle").textContent = BOOKS[b];
  $("pickerBack").hidden = false;
  const grid = el("div", "grid numbers");
  TEXT[b].forEach((_, c) => {
    const button = el("button", b === pos.b && c === pos.c ? "on" : "", c + 1);
    button.onclick = () => choose(b, c);
    grid.append(button);
  });
  $("pickerBody").textContent = "";
  $("pickerBody").append(el("p", "hint", "Choose a chapter"), grid);
  $("picker").scrollTop = 0;
}

function choose(b, c) { $("picker").close(); goTo(b, c); }
