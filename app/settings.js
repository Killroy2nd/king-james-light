// [PART: WHERE YOU ARE, AND YOUR SETTINGS]
// Kept in the browser's own memory on this device.

let pos = { b: 0, c: 0 };        // current book and chapter
let selected = null;             // verse number that is tapped, or null
let draft = null;                // the note you are typing right now, or null
const settings = { size: 20, font: "classic", theme: "paper", animate: true, sounds: true, hideBars: true, twoPages: true, showCover: true, tap: {}, tapOpen: "double", dropCap: true, runHead: true, fullCorner: "top right", turning: "swipe", titles: true, pinch: true, pen: "yellow", sendAs: "text", related: null,
  tabs: true, tabSide: "right", tabStrength: 60, tabWidth: 18, allTabs: false, toured: false, tourAlways: false, toolButton: "tab",
  cover: { material: "leather", color: "#4a1f17", letters: "#e3bd62", name: "" },
  aloud: true, rate: "1", pitch: "1", voices: {}, myVoices: {}, readOn: true, //@ aloud
  compare: ["cambridge", "standard", "original"], //@ compare
  bookTitles: true, gilt: true, grain: true, //@ fine
  favTabs: false, //@ favorites
  holiday: "auto", //@ holiday
  maps: true, //@ maps
  red: false, //@ red
  edition: "cambridge",
  custom: { bg: "#1f2a36", page: "#fdf6e3", ink: "#1f1a14", accent: "#1d5c8a" } };
const DEFAULTS = structuredClone(settings);      // as the app comes
let view = "read";               // read, search, compare, study or print
let tab = "";                    // which list is open on My Study; "" shows the latest of each
const FONTS = {
  classic: '"Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif',
  times:   '"Times New Roman",Times,serif',
  modern:  '"Figtree",system-ui,sans-serif',
  garamond:    '"EB Garamond",Garamond,Georgia,serif',
  baskerville: '"Libre Baskerville",Baskerville,Georgia,serif'
};

/* [EDIT HERE: WHAT THE APP STORES]  Every key, and whether it goes into the backup file. A key that is not in this list stops the tests */
const STORED = { settings: true, marks: true, pos: true, searches: true,
  others: true,                  // from a backup of the other King James app: kept for it, see core/backup-file.js
  pending: false,                // what still waits for the cloud  //@ cloud
  before: false };               // the copy from before a backup was brought back

/* The browser's local memory. It can be blocked or full: then the answer is false */
function remember(key, value) { try { localStorage.setItem(storeName(key), JSON.stringify(value)); return true; } catch (e) { return false; } }
const LITE = document.documentElement.classList.contains("lite");   // the stripped-down build
const storeName = key => (LITE && key === "settings" ? "kjvl-" : "kjv-") + key;
function recall(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(storeName(key))); return v ?? fallback; } catch (e) { return fallback; }
}

/* Which extra buttons stand in front in the sheet of a verse; the others wait behind More */
function tapShows(name) {
  if (name === "listen" && !settings.aloud) return false;  //@ aloud
  return settings.tap[name] ?? (name === "listen" || name === "mark");
}

/* Settings may come from an older version or a backup: fill in what is missing, leave out what this app cannot show */
function tidySettings() {
  settings.cover = { ...DEFAULTS.cover, ...settings.cover };
  if (!Object.hasOwn(EDITIONS, settings.edition)) settings.edition = "cambridge"; //@ editions
  settings.compare = settings.compare.filter(key => Object.hasOwn(EDITIONS, key)); //@ compare
  settings.edition = "cambridge"; //@ !editions
  if (![...$("theme").options].some(o => o.value === settings.theme)) settings.theme = "paper";
  settings.related ??= !LITE;
  settings.holdCopy ??= !LITE;
}

function applySettings() {
  const root = document.documentElement;
  root.style.setProperty("--size", settings.size + "px");
  root.style.setProperty("--font", FONTS[settings.font]);
  root.dataset.theme = settings.theme;
  // Custom theme: your four colors, plus three shades mixed from them
  const c = settings.custom, mine = settings.theme === "custom";
  const colors = { bg: c.bg, page: c.page, ink: c.ink, accent: c.accent, bar: c.page,
    line: `color-mix(in srgb, ${c.ink} 18%, ${c.page})`, dim: `color-mix(in srgb, ${c.ink} 75%, ${c.page})` };
  for (const [name, value] of Object.entries(colors)) {
    if (mine) root.style.setProperty("--" + name, value); else root.style.removeProperty("--" + name);
  }
  $("customColors").hidden = !mine;
  document.querySelectorAll("[data-color]").forEach(box => box.value = c[box.dataset.color]);
  $("font").value = settings.font;
  $("turning").value = settings.turning;
  $("titles").checked = settings.titles;
  $("pinch").checked = settings.pinch;
  $("sizeSlide").value = settings.size;
  $("hideBars").checked = settings.hideBars;
  syncTabSettings();
  applyLooks();
  $("fullCorner").value = settings.fullCorner;
  $("leaveFull").dataset.at = settings.fullCorner;
  applyHoliday();  //@ holiday
  toolsFor(view);
  $("searchRelated").checked = settings.related ?? !LITE;
  $("theme").value = settings.theme;
  $("redLetters").checked = settings.red;  //@ red
  $("edition").value = settings.edition;  //@ editions
  $("animate").checked = settings.animate;
  $("sounds").checked = $("coverSounds").checked = settings.sounds;
  $("twoPages").checked = settings.twoPages;
  $("showCover").checked = settings.showCover;
  $("mapsOn").checked = settings.maps;  //@ maps
  $("tapStyle").value = settings.tapOpen;
  $("holdCopy").checked = settings.holdCopy;
  document.body.classList.toggle("holdcopy", !!settings.holdCopy);
  $("audioChoice").hidden = !canMakeAudio();  //@ audiofile
  document.querySelectorAll("[data-show]").forEach(box => box.checked = tapShows(box.dataset.show));
  document.querySelectorAll("[data-tap]").forEach(btn => btn.classList.toggle("off", !tapShows(btn.dataset.tap)));
  document.body.classList.toggle("doubletap", settings.tapOpen === "double");
  $("pickerMaps").hidden = !settings.maps;  //@ maps
  if (!settings.maps && view === "maps") showView("read");  //@ maps
  showVoiceSettings();  //@ aloud
  document.body.classList.toggle("redletters", settings.red);  //@ red
  if (TEXT.length && $("page").firstElementChild) layout();
  colorBars();
  fillSliders();
  remember("settings", settings);
}
