// [PART: TAPPING A VERSE]
// The box with colors and buttons, and pinching to change the text size.

let lastTap = { v: -1, t: 0 };
function tapVerse(v) {
  const now = Date.now(), second = lastTap.v === v && now - lastTap.t < 450;
  lastTap = { v, t: second ? 0 : now };
  if (settings.tapOpen === "single" || (settings.tapOpen === "double" && second)) select(v);
}

/* Pinching with two fingers (or Ctrl and the mouse wheel) changes the text size */
function wirePinch() {
  let from = null;
  const apart = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const show = size => document.documentElement.style.setProperty("--size", size + "px");
  const clamp = size => Math.round(Math.max(14, Math.min(40, size)));
  const keep = size => {
    if (size === settings.size) return show(size);
    const at = anchor;
    settings.size = size;
    removeLeaves();
    applySettings();
    if (view === "read") { anchor = at; relayout(); }
  };
  const boxes = [$("readView")];
  boxes.push($("compareView")); //@ compare
  for (const box of boxes) {
    box.addEventListener("touchstart", e => {
      if (e.touches.length === 2 && settings.pinch) { noteAnchor(); from = { apart: apart(e.touches), size: settings.size, now: settings.size }; }
    }, { passive: true });
    box.addEventListener("touchmove", e => {
      if (!from || e.touches.length !== 2) return;
      e.preventDefault();
      show(from.now = clamp(from.size * apart(e.touches) / from.apart));
    }, { passive: false });
    const done = e => { if (from && e.touches.length < 2) { const size = from.now; from = null; keep(size); } };
    box.addEventListener("touchend", done);
    box.addEventListener("touchcancel", done);
    box.addEventListener("gesturestart", e => e.preventDefault());      // iPhone page zoom
    box.addEventListener("wheel", e => {
      if (!e.ctrlKey || !settings.pinch) return;
      e.preventDefault();
      noteAnchor();
      keep(clamp(settings.size - Math.sign(e.deltaY) * 2));
    }, { passive: false });
  }
}

function select(v) {
  closeAudio();
  selected = v;
  document.querySelectorAll(".verse").forEach(e => e.classList.toggle("sel", e.id === "v" + v));
  $("actionRef").textContent = reference(pos.b, pos.c, v);
  $("audioFile").hidden = !canMakeAudio() || !!EDITIONS[settings.edition].pack;      // that voice only knows English  //@ audiofile
  $("favorite").classList.toggle("on", !!marks[`fav-${pos.b}-${pos.c}-${v}`]);  //@ favorites
  $("bookmark").classList.toggle("on", !!marks[`mark-${pos.b}-${pos.c}-${v}`]);
  $("actions").hidden = false;
  $("player").hidden = true;  //@ aloud
}

function deselect() {
  selected = null;
  $("actions").hidden = true;
  document.querySelectorAll(".verse.sel").forEach(e => e.classList.remove("sel"));
  $("player").hidden = !reading;  //@ aloud
}

/* Turn a bookmark (or favorite) on or off for the tapped verse */
function toggle(type) {
  const { b, c } = pos, v = selected, id = `${type}-${b}-${c}-${v}`;
  setMark(id, marks[id] ? null : { type, b, c, v, color: "", text: "", t: Date.now() });
  deselect();
  render();
  if (type === "mark") offerQuick(id);
}

function highlight(color) {
  const { b, c } = pos, v = selected;
  setMark(hlId(b, c, v), color ? { type: "hl", b, c, v, color, text: "", t: Date.now() } : null);
  deselect();
  render();
}
