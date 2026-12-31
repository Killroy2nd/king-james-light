// [PART: CONNECTING THE BUTTONS]
// Every button, switch and key of the screens.

function wireUp() {
  $("prev").onclick = () => turn(-1);
  $("next").onclick = () => turn(1);
  $("where").onclick = () => { pickBook(); $("picker").showModal(); };
  $("pickerBack").onclick = pickBook;
  // Shut the Bible from the book list; it opens again at the very beginning
  $("pickerMaps").onclick = () => { $("picker").close(); stopReading(); showView("maps"); };  //@ maps
  $("mapsOn").onchange = e => { settings.maps = e.target.checked; applySettings(); };  //@ maps
  $("mapsClose").onclick = () => { showView("read"); closeBook(true); };  //@ maps
  $("mapPic").onclick = () => { mapBig = !mapBig; $("mapPic").classList.toggle("big", mapBig); };  //@ maps
  $("wordSearch").oninput = () => { verseWords = null; showWords(); };  //@ words
//@begin words
  $("oldWords").onclick = () => {
    verseWords = { b: pos.b, c: pos.c, v: selected };
    $("wordSearch").value = "";
    deselect();
    showView("words");
  };
//@end
  wireInside();  //@ inside
  $("pickerShut").onclick = () => { $("picker").close(); showView("read"); goTo(0, 0); closeBook(false); };
  $("openDisplay").onclick = () => $("display").showModal();
  $("aboutOpen").onclick = () => $("about").showModal();
  wireUpdates();  //@ updates
  document.querySelectorAll("[data-close]").forEach(btn => btn.onclick = () => btn.closest("dialog").close());
  document.querySelectorAll("[data-view]").forEach(btn => btn.onclick = () => showView(btn.dataset.view));
  document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => { tab = btn.dataset.tab; showStudy(); });
  $("studySearch").oninput = showStudy;
  $("exportMarks").onclick = exportMarks;
  $("importPick").onclick = () => $("importFile").click();
  $("importFile").onchange = e => readBackup(e.target);
  $("importYes").onclick = addBackup;
  $("importNo").onclick = () => { incoming = null; $("importAsk").hidden = true; };

  $("smaller").onclick = () => { settings.size = Math.max(14, settings.size - 2); applySettings(); };
  $("bigger").onclick  = () => { settings.size = Math.min(40, settings.size + 2); applySettings(); };
  $("font").onchange  = e => { settings.font = e.target.value; applySettings(); };
  $("theme").onchange = e => { settings.theme = e.target.value; applySettings(); };
  document.querySelectorAll("[data-color]").forEach(box => box.oninput = () => {
    settings.custom = { ...settings.custom, [box.dataset.color]: box.value };
    applySettings();
  });
  $("redLetters").onchange = e => { settings.red = e.target.checked; applySettings(); };  //@ red
  $("animate").onchange = e => { settings.animate = e.target.checked; applySettings(); };

  $("search").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); runSearch(); } };
  $("searchRelated").onchange = e => { settings.related = e.target.checked; remember("settings", settings); runSearch(); };

  COLORS.forEach(color => {
    const swatch = el("button", "swatch hl-" + color);
    swatch.setAttribute("aria-label", "Highlight " + color);
    swatch.onclick = () => highlight(color);
    $("swatches").append(swatch);
  });
  const erase = el("button", "", "Erase");
  erase.onclick = () => highlight(null);
  $("swatches").append(erase);
  $("addNote").onclick = startNote;
  $("pinAbove").onclick = () => startPin(selected);
  $("pinBelow").onclick = () => startPin(selected + 1);
  $("favorite").onclick = () => toggle("fav");  //@ favorites
  $("bookmark").onclick = () => toggle("mark");
  $("closeActions").onclick = deselect;
  $("tapSetup").onclick = () => { deselect(); $("display").showModal(); $("tapSettings").scrollIntoView({ block: "start" }); };
  $("tapStyle").onchange = e => { settings.tapOpen = e.target.value; deselect(); applySettings(); };
  document.querySelectorAll("[data-show]").forEach(box => box.onchange = () => {
    settings.tap = { ...settings.tap, [box.dataset.show]: box.checked };
    applySettings();
  });
  wirePinch();
  wireSend();
  wireReader();
  wireTabs();
  wireFull();
  wireLooks(); wireHold();
  wireTour();
  wireHoliday();  //@ holiday
  $("makePdf").onclick = savePdf;
//@begin editions
  $("edition").onchange = e => { stopReading(); settings.edition = e.target.value; useEdition(); applySettings(); loadVoices(); render(); showView(view); };
//@end
//@begin compare
  Object.entries(EDITIONS).forEach(([key, e]) => {
    const row = el("label", "", e.name), box = el("input");
    box.type = "checkbox";
    box.checked = settings.compare.includes(key);
    box.onchange = () => {
      settings.compare = box.checked ? [...settings.compare, key] : settings.compare.filter(k => k !== key);
      applySettings();
      showCompare();
    };
    row.append(box);
    $("compareChoices").append(row);
  });
//@end
  $("onlyDiff").onchange = showCompare;  //@ compare
  $("nextDiff").onclick = nextDifference;  //@ compare
  $("audioFile").onclick = makeAudio;  //@ aloud
  $("audioSave").onclick = saveAudio;  //@ aloud
  $("audioClose").onclick = closeAudio;  //@ aloud
  $("compareHere").onclick = () => { const v = selected; deselect(); $("onlyDiff").checked = false; showView("compare"); $("c" + v)?.scrollIntoView({ block: "center" }); };  //@ compare

//@begin aloud
  // Read aloud
  $("listen").onclick = () => startReading(selected ?? 0);
  $("listenHere").onclick = () => startReading(selected);
  $("pause").onclick = pauseReading;
  $("stop").onclick = stopReading;
  $("rate").onchange = e => { settings.rate = e.target.value; applySettings(); if (reading && !reading.paused) speakVerse(); };
  $("voice").onchange = e => { settings.voice = e.target.value; applySettings(); if (reading && !reading.paused) speakVerse(); };
  loadVoices();
  speech?.addEventListener?.("voiceschanged", loadVoices);
  addEventListener("pagehide", stopReading);
//@end

  // Keyboard arrows turn pages (but not while typing)
  addEventListener("keydown", e => {
    if (!$("cover").hidden || view !== "read" || e.target.closest("input,textarea,select,dialog")) return;
    if (e.key === "ArrowRight") turn(1);
    if (e.key === "ArrowLeft") turn(-1);
  });

  // Swipe left or right on a phone to turn pages
  let start = null;
  $("stage").addEventListener("touchstart", e => {
    start = e.touches.length === 1 && !e.target.closest("textarea") ? e.touches[0] : null;
  }, { passive: true });
  $("stage").addEventListener("touchend", e => {
    if (!start || draft || pen || scrolling()) return;
    const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
    start = null;
  }, { passive: true });
}
