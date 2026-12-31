// [PART: THE BARS STEP ASIDE]
// While you read down, the top and bottom bar slide away; scrolling up, a tap on the page or the end of the
// chapter brings them back. Can be switched off in the settings (Reading, More).

let barsAway = false, scrollMark = 0, scrollWas = 0;      // where the direction last changed, and the last place
let movedAt = -9999;                                      // when a finger, the wheel or a key last moved the page

/* The place in the top bar */
function showWhere(b, c) { $("where").replaceChildren(el("span", "", `${BOOKS[b]} ${c + 1}`), icon("down")); }

function setBars(away) {
  if (away === barsAway) return;
  barsAway = away;
  document.body.classList.toggle("barsaway", away);
  headsSoon();
}

function followBars() {
  const y = scrollY, was = scrollWas;
  scrollWas = y;
  if (!settings.hideBars || view !== "read" || isSpread() || pen || placing || draft || selected !== null || !$("cover").hidden) return setBars(false);
  // a page that only got longer or shorter is not a person scrolling; the voice may scroll
  if (performance.now() - movedAt > 2000 && !isReading()) { scrollMark = y; return; }
  if ((y > was) !== (was > scrollMark)) scrollMark = was;                      // turned round
  const atEnd = y + innerHeight > document.documentElement.scrollHeight - 80;
  if (y < 40 || atEnd || scrollMark - y > 16) setBars(false);
  else if (y - scrollMark > 40) setBars(true);
}

/* The colors of the phone's own bars: like ours, or like the closed Bible */
function colorBars() {
  device?.barColor?.($("cover").hidden ? getComputedStyle(document.querySelector("header")).backgroundColor : "rgb(18, 13, 9)");
}

function wireBars() {
  const moved = e => { if (!e.target.closest?.("dialog,.float")) movedAt = performance.now(); };
  for (const kind of ["touchmove", "wheel", "keydown"]) addEventListener(kind, moved, { passive: true });
  addEventListener("pointerdown", e => { if (e.target === document.documentElement) movedAt = Infinity; });      // the scroll bar is held
  addEventListener("pointerup", () => { if (movedAt === Infinity) movedAt = performance.now(); });
  addEventListener("scroll", followBars, { passive: true });
  $("stage").addEventListener("click", () => { movedAt = -9999; scrollMark = scrollY; setBars(false); });
  document.querySelector("header").addEventListener("focusin", () => setBars(false));
  document.querySelector("nav").addEventListener("focusin", () => setBars(false));
  $("hideBars").onchange = e => { settings.hideBars = e.target.checked; applySettings(); followBars(); };
}
