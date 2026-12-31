// [PART: TURNING THE PAGE]
// Upright a copy of the old page swings over; sideways one leaf flips over the
// middle, like a real book. goTo is the one way to move to another place.

/* A plain copy of the paper as it looks now, used only while animating */
function snapshot() {
  const copy = $("page").cloneNode(true);
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
  copy.inert = true;
  return copy;
}

/* Sideways: flip one leaf over the spine. "old" is the copy from before. */
function flipLeaf(forward, old) {
  const fresh = snapshot();
  const face = (className, sheet) => { const d = el("div", "face " + className); d.append(sheet); return d; };
  const half = (side, sheet) => {                 // a page that lies still
    const d = el("div", "flip");
    d.style[side] = 0;
    d.style.zIndex = 2;
    d.append(face(side === "left" ? "leftHalf" : "rightHalf", sheet));
    return d;
  };
  const still = half(forward ? "left" : "right", old.cloneNode(true));
  const leaf = el("div", "flip");
  leaf.style[forward ? "right" : "left"] = 0;
  leaf.style.transformOrigin = forward ? "left center" : "right center";
  leaf.append(face(forward ? "rightHalf" : "leftHalf", old),
              face((forward ? "leftHalf" : "rightHalf") + " backFace", fresh));
  $("stage").append(still, leaf);
  const done = () => { still.remove(); leaf.remove(); };
  const anim = leaf.animate([{ transform: "rotateY(0deg)" }, { transform: `rotateY(${forward ? -180 : 180}deg)` }],
    { duration: 700, easing: "ease-in-out", fill: "forwards" });
  anim.onfinish = anim.oncancel = done;
  setTimeout(done, 900);
}

/* Upright: the whole sheet swings */
function swingSheet(forward, old) {
  const page = $("page");
  // The moving sheet is the old page going forward, or the new page coming back
  const leaf = forward ? old : snapshot();
  const under = forward ? null : old;
  [leaf, under].forEach(sheet => {
    if (!sheet) return;
    sheet.classList.add("leaf");
    sheet.style.height = Math.max(page.offsetHeight, innerHeight) + "px";
  });
  if (under) { under.style.zIndex = 1; $("stage").append(under); page.style.visibility = "hidden"; }
  $("stage").append(leaf);
  const flat = { transform: "rotateY(0deg)", filter: "brightness(1)" };
  const turned = { transform: "rotateY(-100deg)", filter: "brightness(.75)" };
  const done = () => { leaf.remove(); under?.remove(); page.style.visibility = ""; };
  const anim = leaf.animate(forward ? [flat, turned] : [turned, flat], { duration: 650, easing: "ease-in-out" });
  anim.onfinish = anim.oncancel = done;
  setTimeout(done, 800);                     // safety net
}

const removeLeaves = () => document.querySelectorAll(".leaf,.flip").forEach(e => e.remove());

function goTo(b, c, verse, fromReader, atEnd) {
  if (!fromReader) letGo();             // the voice reads on, the page goes where you want  //@ aloud
  closeAudio();
  const comparing = view === "compare" && verse === undefined; //@ compare
  const comparing = false; //@ !compare
  if (!comparing) showView("read");
  const forward = b > pos.b || (b === pos.b && c > pos.c);
  const changed = b !== pos.b || c !== pos.c;

  removeLeaves();
  const old = snapshot();

  pos = { b, c };
  range = null;
  draft = null;
  deselect();
  remember("pos", pos);
  if (changed) { spread = 0; anchor = 0; }
  render();
  if (changed && atEnd && isSpread()) showSpread(lastSpread());

  if (changed && !comparing && !scrolling()) {
    if (!fromReader) pageSound();
    if (!calm() && settings.animate && old.animate) {
      if (isSpread()) flipLeaf(forward, old);
      else { window.scrollTo(0, 0); swingSheet(forward, old); }
    }
  }

  if (comparing) showCompare();  //@ compare
  if (verse !== undefined) {
    const target = $("v" + verse);
    if (target) { reveal(target); target.classList.add("flash"); anchor = verse; }
  } else if (scrolling()) { if (!comparing) scrollToChapter(); }
  else if (changed) { window.scrollTo(0, 0); noteAnchor(); }
}

/* step is +1 for forward, -1 for back. Sideways it turns one spread at a
   time and moves to the next chapter when this one runs out. */
function turn(step) {
  if (view === "maps") return step > 0 ? closeBook(true) : goTo(65, 21);   // back to Revelation 22  //@ maps
  if (view === "read" && isSpread()) {
    const next = spread + step;
    if (next >= 0 && next <= lastSpread()) {
      letGo();  //@ aloud
      closeAudio(); deselect(); removeLeaves();
      const old = snapshot();
      showSpread(next);
      noteAnchor();
      pageSound();
      if (!calm() && settings.animate && old.animate) flipLeaf(step > 0, old);
      return;
    }
  }
  let { b, c } = pos;
  c += step;
  if (c < 0) { if (b === 0) return closeBook(false); b--; c = TEXT[b].length - 1; }
  else if (c >= TEXT[b].length) { if (b === 65) return lastPage(); b++; c = 0; }
  goTo(b, c, undefined, false, step < 0);
}

/* After the last chapter of Revelation */
function lastPage() {
  if (settings.maps) return showView("maps"); //@ maps
  closeBook(true);
}
