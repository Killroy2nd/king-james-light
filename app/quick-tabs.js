// [PART: QUICK TABS]
// Bookmarks you can reach from the page edge. A bookmark is a side tab if you said so
// for that one (quick: true/false). If you never said, two settings decide.

//@begin favorites
const favoriteTab = m => settings.favTabs && !!marks[`fav-${m.b}-${m.c}-${m.v}`];
//@end
const favoriteTab = () => false; //@ !favorites
const isQuick = m => m.type === "mark" && (m.quick ?? (settings.allTabs || favoriteTab(m)));
const TAB_COLORS = ["#9b2d20", "#1d5c8a", "#2f6b3a", "#8a5a14", "#5b3a7e", "#1f6f6b", "#8c2f5c", "#5a4a3a"];
const shortName = b => BOOKS[b] === "Song of Solomon" ? "Song" : BOOKS[b].length <= 8 ? BOOKS[b]
  : BOOKS[b].replace(/^(\d?) ?(\w{3}).*$/, "$1 $2").trim();
let drawnTabs = new Set();    // so that only a new tab slides in

let tabList = [];             // the bookmarks now drawn, top to bottom
let armed = null;             // the tab whose name is showing

function setQuick(id, on) { setMark(id, { ...marks[id], quick: on }); }

function drawTabs() {
  const strip = $("quickTabs");
  if (!strip || !BOOKS.length) return;
  drawToolButton();
  tabList = Object.values(marks).filter(m => isQuick(m) && TEXT[m.b]?.[m.c]?.[m.v] !== undefined)
    .sort((x, y) => x.b - y.b || x.c - y.c || x.v - y.v);
  hideTabName();
  strip.textContent = "";
  strip.hidden = !settings.tabs || view !== "read" || !!pen || !tabList.length;
  strip.classList.toggle("left", settings.tabSide === "left");
  strip.style.setProperty("--strength", settings.tabStrength / 100);
  strip.style.setProperty("--wide", settings.tabWidth + "px");
  tabList.forEach((m, i) => {
    const key = `${m.b}-${m.c}-${m.v}`;
    const tab = el("button", "qtab" + (drawnTabs.has(key) ? "" : " new"));
    tab.style.setProperty("--c", TAB_COLORS[m.b % TAB_COLORS.length]);
    tab.setAttribute("aria-label", "Go to " + reference(m.b, m.c, m.v));
    tab.append(el("span", "", shortName(m.b)));
    tab.onclick = e => { if (e.detail === 0) openTab(i); };     // keyboard; fingers are handled below
    strip.append(tab);
  });
  drawnTabs = new Set(tabList.map(m => `${m.b}-${m.c}-${m.v}`));
}

/* One button holds the bookmark, highlighter and underline. It can be a tab on
   the edge or a round button, and it stays lit while a pen is in your hand. */
function drawToolButton() {
  const at = settings.toolButton, read = view === "read", tab = $("toolTab"), bubble = $("tools");
  tab.hidden = !read || at !== "tab";
  bubble.hidden = !read || at !== "bubble";
  const left = settings.tabSide === "left", busy = !!pen || placing;
  [tab, bubble].forEach(box => box.classList.toggle("left", left));
  tab.classList.toggle("on", busy);
  $("toolBtn").classList.toggle("on", busy);
  tab.style.setProperty("--strength", settings.tabStrength / 100);
  tab.style.setProperty("--wide", settings.tabWidth + "px");
  document.body.classList.toggle("tooltab", at === "tab");
  if (tab.hidden && bubble.hidden) $("toolMenu").hidden = true;
}

/* A tap puts away whatever you are holding; otherwise it opens the menu */
function pressTools() {
  if (pen) return setPen(pen);
  if (placing) return stopPlacing();
  deselect();
  $("toolMenu").hidden = !$("toolMenu").hidden;
}

function openTab(i) {
  const m = tabList[i];
  hideTabName();
  if (m) goTo(m.b, m.c, m.v);
}

function showTabName(i) {
  const tab = $("quickTabs").children[i], m = tabList[i], tag = $("tabName");
  if (!tab || !m) return;
  armed = i;
  $("tabGoes").textContent = "Goes to " + reference(m.b, m.c, m.v);
  tag.hidden = false;
  tag.classList.toggle("left", settings.tabSide === "left");
  const box = tab.getBoundingClientRect();
  tag.style.top = Math.max(topEdge() + 4, Math.min(bottomEdge() - tag.offsetHeight - 4, box.top + box.height / 2 - tag.offsetHeight / 2)) + "px";
}
function hideTabName() {
  armed = null;
  $("tabName").hidden = true;
  $("quickTabs").classList.remove("touching");
  [...$("quickTabs").children].forEach(t => t.style.setProperty("--grow", 0));
}

/* The tab nearest the finger, with its neighbours swelling like a wave */
function fanTabs(y) {
  let best = 0, least = Infinity;
  [...$("quickTabs").children].forEach((tab, i) => {
    const box = tab.getBoundingClientRect(), d = Math.abs(y - (box.top + box.height / 2));
    tab.style.setProperty("--grow", calm() ? 0 : Math.max(0, 1 - d / 110).toFixed(3));
    if (d < least) { least = d; best = i; }
  });
  return best;
}

/* Just after a bookmark is placed, offer to make it a side tab */
let offerTimer = 0;
function offerQuick(id) {
  const box = $("tabOffer");
  clearTimeout(offerTimer);
  box.hidden = !marks[id] || isQuick(marks[id]) || !settings.tabs;
  box.dataset.id = id;
  offerTimer = setTimeout(() => box.hidden = true, 6000);
}

function syncTabSettings() {
  $("toolButton").value = settings.toolButton;
  $("tabsOn").checked = settings.tabs;
  $("tabSide").value = settings.tabSide;
  $("tabStrength").value = settings.tabStrength;
  $("tabWidth").value = settings.tabWidth;
  $("allTabs").checked = settings.allTabs;
  $("favTabs").checked = settings.favTabs;  //@ favorites
  $("tourAlways").checked = settings.tourAlways;
  drawTabs();
}
