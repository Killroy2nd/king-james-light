// [PART: PRESS AND HOLD A VERSE TO COPY IT]
// The verse lights up after half a second and is copied when you let go (phones only
// allow copying then). Can be switched on and off in the settings.

let toastTimer = 0;
function toast(words) {
  const box = $("copied");
  box.textContent = words;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.hidden = true, 1800);
}
function copyHeld(verse) {
  const page = verse.closest(".chapter"), b = +page.dataset.b, c = +page.dataset.c, v = +verse.dataset.v;
  const words = plain(TEXT[b][c][v] || "").replace(/\u00b6\s*/g, "").trim();
  if (!words) return;
  const source = sourceName();
  toClipboard(`${words}\n\n${reference(b, c, v)} (${source})`)
    .then(ok => toast(ok ? "Copied " + reference(b, c, v) : "This view will not allow copying"));
}
function wireHold() {
  const stage = $("stage");
  let held = null, swallow = false;
  const drop = () => {
    if (!held) return;
    clearTimeout(held.timer);
    held.verse.classList.remove("held");
    held = null;
  };
  stage.addEventListener("pointerdown", e => {
    swallow = false;
    drop();
    const verse = e.target.closest(".verse");
    if (!settings.holdCopy || !verse || !e.isPrimary || e.button || pen || placing) return;
    held = { verse, x: e.clientX, y: e.clientY, ready: false };
    held.timer = setTimeout(() => { held.ready = true; verse.classList.add("held"); }, 500);
  });
  addEventListener("pointerdown", e => { if (!e.isPrimary) drop(); });
  addEventListener("pointermove", e => { if (held && e.isPrimary && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 10) drop(); });
  addEventListener("pointerup", e => {
    if (!held || !e.isPrimary) return;
    if (held.ready) { swallow = true; copyHeld(held.verse); }
    drop();
  });
  addEventListener("pointercancel", drop);
  addEventListener("scroll", drop, { passive: true, capture: true });
  // letting go after a hold must not also count as a tap
  stage.addEventListener("click", e => { if (swallow) { swallow = false; e.stopPropagation(); } }, true);
  stage.addEventListener("contextmenu", e => { if (settings.holdCopy && e.target.closest(".verse")) e.preventDefault(); });
  $("holdCopy").onchange = e => { settings.holdCopy = e.target.checked; applySettings(); };
}
