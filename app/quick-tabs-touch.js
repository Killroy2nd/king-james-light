// [PART: QUICK TABS: FINGERS AND SETTINGS]
// Tap, hold or slide along the side tabs.

function wireTabs() {
  const strip = $("quickTabs");
  let grab = null, fading = 0;
  const rest = () => { clearTimeout(fading); fading = setTimeout(hideTabName, 5000); };
  strip.onpointerdown = e => {
    if (!e.isPrimary || !tabList.length) return;
    e.preventDefault();
    clearTimeout(fading);
    strip.setPointerCapture(e.pointerId);
    strip.classList.add("touching");
    grab = { y: e.clientY, moved: false, held: false };
    grab.i = fanTabs(e.clientY);
    grab.timer = setTimeout(() => { grab.held = true; showTabName(grab.i); navigator.vibrate?.(15); }, 450);
  };
  strip.onpointermove = e => {
    if (!grab) return;
    if (Math.abs(e.clientY - grab.y) > 8) { grab.moved = true; clearTimeout(grab.timer); }
    if (!grab.moved) return;
    grab.i = fanTabs(e.clientY);
    showTabName(grab.i);
  };
  strip.onpointerup = () => {
    if (!grab) return;
    const { i, moved, held } = grab;
    clearTimeout(grab.timer);
    grab = null;
    if (!moved && !held) return openTab(i);     // a quick tap goes straight there
    rest();                                     // otherwise the name waits for a second tap
  };
  strip.onpointercancel = () => { if (grab) clearTimeout(grab.timer); grab = null; hideTabName(); };
  strip.oncontextmenu = e => e.preventDefault();
  $("tabName").onclick = () => { if (armed !== null) openTab(armed); };
  addEventListener("pointerdown", e => { if (armed !== null && !e.target.closest("#quickTabs,#tabName")) hideTabName(); }, true);
  addEventListener("scroll", () => { if (armed !== null && !grab) hideTabName(); }, { passive: true });

  $("toolTab").onclick = $("toolBtn").onclick = pressTools;
  addEventListener("pointerdown", e => { if (!e.target.closest("#toolMenu,#toolTab,#toolBtn")) $("toolMenu").hidden = true; }, true);
  addEventListener("keydown", e => { if (e.key === "Escape") $("toolMenu").hidden = true; });
  $("toolButton").onchange = e => { stopPlacing(); if (pen) setPen(pen); settings.toolButton = e.target.value; applySettings(); };
  $("tabsOn").onchange = e => { settings.tabs = e.target.checked; applySettings(); };
  $("tabSide").onchange = e => { settings.tabSide = e.target.value; applySettings(); };
  $("tabStrength").oninput = e => { settings.tabStrength = Number(e.target.value); applySettings(); };
  $("tabWidth").oninput = e => { settings.tabWidth = Number(e.target.value); applySettings(); };
  $("allTabs").onchange = e => { settings.allTabs = e.target.checked; applySettings(); };
  $("favTabs").onchange = e => { settings.favTabs = e.target.checked; applySettings(); };  //@ favorites
  $("tabSettingsOpen").onclick = () => { $("display").showModal(); $("tabSettings").scrollIntoView({ block: "start" }); };
  $("offerTab").onclick = () => {
    const id = $("tabOffer").dataset.id;
    $("tabOffer").hidden = true;
    if (marks[id]) setQuick(id, true);
  };
  addEventListener("keydown", e => { if (e.key === "Escape") hideTabName(); });
}
