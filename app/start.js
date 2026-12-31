// [PART: START THE APP]
// Unpacks the text, reads your settings and draws the first page.

async function start(kept) {
  Object.entries(EDITIONS).forEach(([key, e]) => $("edition").add(new Option(e.name, key)));  //@ editions

  if (device?.isDark?.()) settings.theme = "night";      // the first time only: your own choice comes next
  Object.assign(settings, recall("settings", {}));
  settings.cover = { material: "leather", color: "#4a1f17", letters: "#e3bd62", name: "", ...settings.cover };
  if (!EDITIONS[settings.edition]) settings.edition = "cambridge"; //@ editions
  settings.edition = "cambridge"; //@ !editions
  if (![...$("theme").options].some(o => o.value === settings.theme)) settings.theme = "paper";
  settings.related ??= !LITE;
  settings.holdCopy ??= !LITE;
  pos = kept.pos || recall("pos", pos);
  await loadText(pos?.b >= 0 && pos.b < 66 ? pos.b : 0);
  useEdition();
  if (!TEXT[pos.b]?.[pos.c]) pos = { b: 0, c: 0 };
  draft = kept.draft || null;          // a half-typed note survives an app update

  wireUp();
  applySettings();
  render();
  showView(kept.view || "read");
  wireCover();
  if (scrolling()) scrollToChapter();
  if (settings.showCover && !kept.view) showCover(); else maybeTour();
  connectCloud();  //@ cloud
  afterText();
}

//@begin cloud
addEventListener("DOMContentLoaded", () => {
  window.claude?.hot?.snapshot(() => ({ pos, draft, view }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
});
//@end
addEventListener("DOMContentLoaded", () => start({})); //@ !cloud
