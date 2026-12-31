// [PART: CONNECTING THE READER'S TOOLS]
// Buttons and finger movements of the pens, and the settings for reading.

function wireReader() {
  const pick = (id, job) => $(id).onclick = () => { $("toolMenu").hidden = true; job(); };
  pick("penMark", startPlacing);
  pick("penHl", () => setPen("hl"));
  pick("penUl", () => setPen("ul"));
  $("placeCancel").onclick = stopPlacing;
  $("penDone").onclick = () => setPen(pen);
  $("penErase").onclick = () => { erasing = !erasing; $("penErase").classList.toggle("on", erasing); };
  COLORS.forEach(color => {
    const swatch = el("button", "swatch hl-" + color + (settings.pen === color ? " chosen" : ""));
    swatch.setAttribute("aria-label", color);
    swatch.onclick = () => {
      settings.pen = color; erasing = false; $("penErase").classList.remove("on");
      $("penColors").querySelectorAll(".swatch").forEach(s => s.classList.toggle("chosen", s === swatch));
      remember("settings", settings);
    };
    $("penColors").append(swatch);
  });
  $("spanSave").onclick = saveSpanNote;
  $("spanDelete").onclick = deleteSpanNote;
  $("spanNote").addEventListener("close", () => { if (view === "read") render(); });

  const stage = $("stage");
  stage.addEventListener("click", e => { const block = e.target.closest(".chapter"); if (block && scrolling()) activate(block); }, true);
  stage.addEventListener("pointerdown", e => {
    if (!pen) return;
    if (!e.isPrimary) return endStroke(false);       // a second finger: that is a pinch
    const from = letterAt(e.clientX, e.clientY);
    if (!from) return;
    e.preventDefault();
    const block = from.words.closest(".chapter");
    stroke = { block, from, to: { ...from }, x: e.clientX, y: e.clientY, timer: setInterval(nearEdge, 30) };
  });
  addEventListener("pointermove", e => {
    if (!stroke || !e.isPrimary) return;
    stroke.x = e.clientX; stroke.y = e.clientY;
    extend(e.clientX, e.clientY);
  });
  addEventListener("pointerup", e => { if (e.isPrimary) endStroke(true); });
  addEventListener("pointercancel", () => endStroke(false));
  addEventListener("scroll", followScroll, { passive: true });

  $("turning").onchange = e => { settings.turning = e.target.value; range = null; applySettings(); render(); if (scrolling()) scrollToChapter(); };
  $("titles").onchange = e => { settings.titles = e.target.checked; applySettings(); render(); };
  $("pinch").onchange = e => { settings.pinch = e.target.checked; applySettings(); };
  $("sizeSlide").oninput = e => { noteAnchor(); const at = anchor; settings.size = Number(e.target.value); applySettings(); if (view === "read") { anchor = at; relayout(); } };
  $("coverMarks").onclick = () => { $("skipCover").click(); showView("study"); };
}
