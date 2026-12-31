// [PART: FULL SCREEN]
// Just the page, the side tabs and a way out.

let fullPage = false;
function setFull(on) {
  if (on === fullPage) return;
  if (view === "read") noteAnchor();
  const at = anchor;
  fullPage = on;
  document.body.classList.toggle("full", on);
  $("leaveFull").hidden = !on;
  // also hide the browser's own bars where the phone or computer allows it
  try {
    if (device?.fullScreen) device.fullScreen(on);
    else if (on) document.documentElement.requestFullscreen?.()?.catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (e) {}
  if (view === "read" && TEXT.length) { anchor = at; relayout(); }
  drawTabs();
}
function wireFull() {
  $("goFull").onclick = () => { showView("read"); setFull(true); };
  $("leaveFull").onclick = () => setFull(false);
  $("fullCorner").onchange = e => { settings.fullCorner = e.target.value; applySettings(); };
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) setFull(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && fullPage) setFull(false); });
}
