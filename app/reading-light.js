// [PART: SHOWING WHAT IS BEING READ]
// The paragraph gets a soft color, the word a clear one, and the page moves along.
// The word is painted by the browser over the page (CSS.highlights). Older phones and the
// Linux window do not paint that: there a see-through box lies over the word. Nothing in
// the text is changed for it, so your own marks and notes stay as they are.

let following = true;                            // false after you scrolled away by hand
let movingUntil = 0;                             // the page is still gliding: do not push again

const PAINTS = !!(window.Highlight && window.CSS?.highlights) && !device?.voiceStore;
let litWord = "";                                // the word that is shown now

const readingBlock = (b, c) => $("page").querySelector(`.chapter[data-b="${b}"][data-c="${c}"]`);

function clearLight() {
  document.querySelectorAll(".verse.speaking").forEach(e => e.classList.remove("speaking"));
  if (PAINTS) CSS.highlights.delete("spoken");
  document.querySelectorAll(".wordBox").forEach(e => e.remove());
  litWord = "";
}

/* The paragraph. Goes to its chapter first, unless you are looking at another place */
function showVerse(b, c, v) {
  drawPlayer();
  if (following && !readingBlock(b, c)) goTo(b, c, undefined, true);
  clearLight();
  const verse = readingBlock(b, c)?.querySelector(`.verse[data-v="${v}"]`);
  verse?.classList.add("speaking");
  if (verse) keepInView(verse);
}

/* The letters from..to of a verse, as a piece of the page */
function pieceOf(words, from, to) {
  const walker = document.createTreeWalker(words, NodeFilter.SHOW_TEXT), piece = document.createRange();
  let start = 0, begun = false;
  while (walker.nextNode()) {
    const node = walker.currentNode, end = start + node.data.length;
    if (!begun && from < end) { piece.setStart(node, from - start); begun = true; }
    if (begun && to <= end) { piece.setEnd(node, to - start); return piece; }
    start = end;
  }
  return null;
}

function showWord(b, c, v, spot) {
  const words = spot && readingBlock(b, c)?.querySelector(`.words[data-v="${v}"]`), piece = words && pieceOf(words, ...spot);
  if (!piece) return;
  litWord = piece.toString();
  if (PAINTS) CSS.highlights.set("spoken", new Highlight(piece)); else boxWord(piece);
  keepInView(piece);
}

/* The box over the word: one for each line it stands on. It moves with the page */
function boxWord(piece) {
  const flow = $("page").firstElementChild, zero = flow.getBoundingClientRect();
  document.querySelectorAll(".wordBox").forEach(e => e.remove());
  for (const r of piece.getClientRects()) {
    const box = el("div", "wordBox");
    Object.assign(box.style, { left: r.left - zero.left - 2 + "px", top: r.top - zero.top + "px", width: r.width + 4 + "px", height: r.height + "px" });
    flow.append(box);
  }
}

/* Moves the page only when the word is about to leave the screen */
function keepInView(what) {
  if (!following || view !== "read" || selected !== null) return;
  if (isSpread()) {
    const next = spreadOf(what);
    if (next === spread) return;
    removeLeaves();
    const old = snapshot();
    showSpread(next);
    if (!calm() && settings.animate && old.animate) flipLeaf(true, old);
    return;
  }
  const box = what.getClientRects()[0], line = settings.size * 1.65;
  if (!box) return;
  const top = topEdge() + line, bottom = $("player").getBoundingClientRect().top - line * 1.5;
  if ((box.top >= top && box.bottom <= bottom) || performance.now() < movingUntil) return;
  movingUntil = performance.now() + (calm() ? 0 : 350);
  window.scrollBy({ top: box.top - top - (bottom - top) * .2, behavior: calm() ? "auto" : "smooth" });
}

/* You moved the page yourself: the voice reads on, the page stays where you want it */
function letGo() {
  if (!reading || !following) return;
  following = false;
  $("backToReading").hidden = false;
}
function followAgain() { following = true; movingUntil = 0; $("backToReading").hidden = true; }
function backToReading() {
  if (!reading) return;
  followAgain();
  const { b, c, v } = reading;
  if (view !== "read") showView("read");
  showVerse(b, c, v);
}

/* After the page was drawn anew */
function lightAgain() {
  if (reading) readingBlock(reading.b, reading.c)?.querySelector(`.verse[data-v="${reading.v}"]`)?.classList.add("speaking");
}

/* Fingers, wheel and keys that move the page. A pinch does not count */
function wireLetGo() {
  let from = null;
  const stage = $("stage"), KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
  stage.addEventListener("touchstart", e => { from = e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
  stage.addEventListener("touchmove", e => { if (from !== null && e.touches.length === 1 && Math.abs(e.touches[0].clientY - from) > 12) letGo(); }, { passive: true });
  addEventListener("wheel", e => { if (!e.ctrlKey && view === "read" && !isSpread()) letGo(); }, { passive: true });
  addEventListener("keydown", e => { if (KEYS.includes(e.key) && !e.target.closest("input,textarea,select,button,dialog")) letGo(); });
  addEventListener("pointerdown", e => { if (e.target === document.documentElement) letGo(); });      // the scroll bar
}

/* Tells show(from, to) which word is due. A voice that names its words is believed;
   for the others the time is worked out, and set right at the start of every verse. */
function wordLight(say, show) {
  const plan = wordPlan(say), speed = Number(settings.rate), letters = pace * speed;
  let timer = 0, began = 0, told = false, last = null;
  const tick = () => {
    const w = wordDue(plan, (performance.now() - began) / 1000 * letters);
    if (w && w !== last) { last = w; show(w.from, w.to); }
  };
  return {
    start() { began = performance.now(); if (!told) { tick(); timer = setInterval(tick, 40); } },
    word(from, to) { told = true; clearInterval(timer); if (to > from) show(from, to); },
    end(stopped) {
      clearInterval(timer);
      if (began && !stopped && !told) pace = learnPace(pace, plan.total, (performance.now() - began) / 1000 * speed);
    }
  };
}
