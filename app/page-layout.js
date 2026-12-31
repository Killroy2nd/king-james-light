// [PART: ONE PAGE OR TWO]
// Upright: the chapter is one long page. Sideways: two pages side by side (a "spread").

let spread = 0;            // which pair of pages is showing
let anchor = 0;            // first verse on screen, kept when you rotate
const wide = matchMedia("(orientation: landscape) and (min-width: 560px)");
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSpread = () => document.body.classList.contains("spread");

/* One flip moves the words over by this much */
function spreadWidth() { const f = $("page").firstElementChild; return f.clientWidth + parseFloat(getComputedStyle(f).columnGap); }
function lastSpread() {
  const f = $("page").firstElementChild, gap = parseFloat(getComputedStyle(f).columnGap);
  return Math.max(0, Math.ceil((f.scrollWidth + gap) / spreadWidth() - .05) - 1);
}
function spreadOf(node) {
  const f = $("page").firstElementChild, first = node.getClientRects()[0];
  if (!first) return 0;
  return Math.max(0, Math.floor((first.left - f.getBoundingClientRect().left + 2) / spreadWidth()));
}

function showSpread(n) {
  const f = $("page").firstElementChild;
  spread = Math.max(0, Math.min(n, lastSpread()));
  f.style.transform = `translateX(${-spread * spreadWidth()}px)`;
}

/* Choose one page or two. Called after drawing and when the screen turns. */
function layout() {
  const two = settings.twoPages && !scrolling() && wide.matches && view === "read" && !draft;
  document.body.classList.toggle("spread", two);
  const f = $("page").firstElementChild;
  if (!f) return;
  f.style.transform = "";
  if (two) { window.scrollTo(0, 0); showSpread(spread); }
}

/* Bring a verse (or the note box) into sight */
function reveal(node) {
  if (isSpread()) showSpread(spreadOf(node));
  else node.scrollIntoView({ block: "center" });
}

function noteAnchor() {
  if (view !== "read" || !$("page").firstElementChild) return;
  const verses = [...$("page").querySelectorAll(".verse[id]")];
  const found = isSpread() ? verses.findIndex(v => spreadOf(v) >= spread)
                           : verses.findIndex(v => v.getBoundingClientRect().bottom > 80);
  if (found >= 0) anchor = found;
}

function relayout() {
  const keep = anchor, was = isSpread();
  layout();
  const verse = $("v" + keep);
  if (verse && (isSpread() || was)) {
    if (keep === 0) { if (isSpread()) showSpread(0); else window.scrollTo(0, 0); }
    else reveal(verse);
  }
}
