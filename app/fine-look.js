// [PART: THE FINE BIBLE LOOK]
// Drop capitals and running heads (and book title pages, a silk ribbon and gilt edges).
// Each is switched on and off by a class on the body, so nothing needs redrawing.

const english = () => !EDITIONS[shownEdition].lang; //@ editions
const english = () => true; //@ !editions

/* Called once a chapter has been built */
function finish(page, b, c) {
  headsSoon();
  page.prepend(el("div", "runhead", `${BOOKS[b]} \u00b7 ${c + 1}`));
//@begin fine
  const marked = Object.values(marks).filter(m => m.type === "mark" && m.b === b && m.c === c).sort((x, y) => x.v - y.v)[0];
  if (marked) {
    const ribbon = el("button", "ribbon");
    ribbon.setAttribute("aria-label", "Go to the bookmark at " + reference(b, c, marked.v));
    ribbon.onclick = () => { const v = page.querySelector(`.verse[data-v="${marked.v}"]`); if (v) reveal(v); };
    page.append(ribbon);
  }
//@end
  if (!english()) return;

//@begin fine
  const h1 = page.querySelector("h1");
  if (c === 0 && h1) {
    const [over, name, under] = BOOK_TITLES[b], title = el("div", "booktitle");
    if (over) title.append(el("span", "", over));
    title.append(el("strong", "", name));
    if (under) title.append(el("span", "", under));
    title.append(el("i", "", "\u2767"));
    h1.after(title);
    page.classList.add("hasTitle");
  }
//@end

  // wrap the first letter of verse 1 so it can be drawn large
  const words = page.querySelector('.verse[data-v="0"] .words');
  if (!words) return;
  const walker = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode, at = node.data.search(/[A-Za-z]/);
    if (at < 0) continue;
    const letter = node.splitText(at);
    letter.splitText(1);
    const cap = el("span", "dropcap");
    letter.replaceWith(cap);
    cap.append(letter);
    words.closest(".verse").parentElement.classList.add("opening");
    return;
  }
}

/* The running head is there only while the top bar is not, and once the chapter heading has gone by */
function showHeads() {
  for (const head of document.querySelectorAll(".runhead")) {
    const h2 = head.parentElement.querySelector("h2");
    if (!h2) continue;
    const a = h2.getBoundingClientRect(), z = head.getBoundingClientRect();
    head.classList.toggle("on", (barsAway || fullPage) && (a.bottom < z.bottom || a.right <= z.left));
  }
}
let headsDue = false;
function headsSoon() {
  if (headsDue) return;
  headsDue = true;
  requestAnimationFrame(() => { headsDue = false; showHeads(); });
}

const LOOKS = { dropCap: "fx-cap", runHead: "fx-head" };
Object.assign(LOOKS, { bookTitles: "fx-title", gilt: "fx-gilt", grain: "fx-grain" }); //@ fine
function applyLooks() {
  for (const [key, name] of Object.entries(LOOKS)) {
    document.body.classList.toggle(name, !!settings[key]);
    $(key).checked = settings[key];
  }
  headsSoon();
}
function wireLooks() {
  addEventListener("scroll", headsSoon, { passive: true, capture: true });
  addEventListener("resize", headsSoon, { passive: true });
  Object.keys(LOOKS).forEach(key => $(key).onchange = e => { settings[key] = e.target.checked; applySettings(); });
}
