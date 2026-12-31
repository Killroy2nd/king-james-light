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
  if (name !== "read") letGo();  //@ aloud
  SCREENS.forEach(n => { if ($(n + "View")) $(n + "View").hidden = n !== name; });
  document.querySelectorAll("[data-view]").forEach(btn => {
    if (btn.dataset.view === name) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
  });
  if (name !== "read") { $("actions").hidden = true; selected = null; closeAudio(); }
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
  $("pickerBack").hidden = true;
  const body = $("pickerBody");
  body.textContent = "";
  [["Old Testament", 0, 39], ["New Testament", 39, 66]].forEach(([title, from, to]) => {
    const grid = el("div", "grid");
    for (let b = from; b < to; b++) {
      const button = el("button", b === pos.b ? "on" : "", BOOKS[b]);
      button.onclick = () => TEXT[b].length === 1 ? choose(b, 0) : pickChapter(b);
      grid.append(button);
    }
    body.append(el("h3", "", title), grid);
  });
}

function pickChapter(b) {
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
