// [PART: THE TOUR]
// Points at each thing and says what it does.

const TOOL_TIP = "One button for all three. Bookmark a verse on screen, drag to highlight, or underline and add a note. Tap it again to put the pen away.";
const TOUR = [
  [null, "Welcome", "A quick look at where everything is. You can skip it now and replay it from Settings."],
  ["#where", "Go anywhere", "Tap the book and chapter to pick another."],
  ["#next", "Turn the page", "Use the arrows, or swipe the page. In Settings you can choose scrolling instead."],
  ["#page .verse", "Tap a verse twice", "Two quick taps on a verse let you color it or write a note. Settings can make it one tap, or turn it off."],
  ["#toolTab", "Bookmark, highlight, underline", TOOL_TIP],
  ["#toolBtn", "Bookmark, highlight, underline", TOOL_TIP],
  ["edge", "Side tabs", "Turn a bookmark into a side tab and it waits here. Tap to jump. Hold, or slide your finger along the tabs, to see where each one goes."],
  ["#goFull", "Full screen", "Hide the top and bottom bars for a clean page. The small corner button brings them back."],
  ["#listen", "Listen", "Hear the chapter read aloud."],  //@ aloud
  ["[data-view=search]", "Search", "Find words, phrases, or a place like John 3:16."],
  ["[data-view=compare]", "Compare", "See editions and languages side by side."],  //@ compare
  ["[data-view=study]", "Your study", "All your notes, highlights and bookmarks, in Bible order."],
  ["[data-view=words]", "Old words", "Look up what a word meant."],  //@ words
  ["[data-view=print]", "Print and send", "Make a PDF, or send someone a verse."],
  ["#openDisplay", "Settings", "Text size, fonts, night mode, side tabs, and this tour again."]
];
let tourSteps = [], tourAt = 0;

const onScreen = node => node && node.getClientRects().length > 0;
function tourTarget(where) {
  if (!where) return null;
  if (where === "edge") {
    const left = settings.tabSide === "left", top = topEdge() + 60;
    return { left: left ? 2 : innerWidth - 34, top, width: 32, height: Math.min(260, bottomEdge() - top - 70) };
  }
  if (where === "#page .verse") return versesOnScreen()[0]?.getClientRects()[0];
  return document.querySelector(where).getBoundingClientRect();
}

function startTour() {
  if ($("tour").open) return;
  showView("read");
  window.scrollTo(0, 0);
  if (scrolling()) scrollToChapter();
  tourSteps = TOUR.filter(([where]) => !where || (where === "edge" ? settings.tabs : onScreen(document.querySelector(where))));
  tourAt = 0;
  settings.toured = true;
  remember("settings", settings);
  $("tour").showModal();
  showStep();
}

function showStep() {
  const [where, title, words] = tourSteps[tourAt], spot = $("tourSpot"), card = $("tourCard"), box = tourTarget(where);
  $("tourTitle").textContent = title;
  $("tourText").textContent = words;
  $("tourCount").textContent = `${tourAt + 1} of ${tourSteps.length}`;
  $("tourBack").disabled = !tourAt;
  $("tourNext").textContent = tourAt === tourSteps.length - 1 ? "Done" : "Next";
  spot.classList.toggle("none", !box);
  Object.assign(spot.style, box ? { left: box.left - 4 + "px", top: box.top - 4 + "px", width: box.width + 8 + "px", height: box.height + 8 + "px" }
    : { left: "50%", top: "50%", width: "0px", height: "0px" });
  const h = card.offsetHeight;
  let top = (innerHeight - h) / 2;
  if (box && where !== "edge") top = box.top + box.height / 2 < innerHeight / 2 ? box.top + box.height + 16 : box.top - h - 16;
  card.style.top = Math.max(8, Math.min(innerHeight - h - 8, top)) + "px";
  $("tourNext").focus();
}

function wireTour() {
  $("tourNext").onclick = () => { if (++tourAt >= tourSteps.length) return $("tour").close(); showStep(); };
  $("tourBack").onclick = () => { tourAt = Math.max(0, tourAt - 1); showStep(); };
  $("tourSkip").onclick = () => $("tour").close();
  $("replayTour").onclick = () => { $("display").close(); startTour(); };
  $("tourAlways").onchange = e => { settings.tourAlways = e.target.checked; applySettings(); };
  addEventListener("resize", () => { if ($("tour").open) showStep(); });
}

/* Runs once the book is open: the first time, or every time if you asked */
let tourOffered = false;
function maybeTour() {
  if (tourOffered || window.__noTour || view !== "read" || (settings.toured && !settings.tourAlways)) return;
  tourOffered = true;
  setTimeout(startTour, 250);
}
