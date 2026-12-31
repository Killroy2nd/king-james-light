// [PART: MY STUDY]
// Your notes, highlights and bookmarks (and favorites). The four numbers on top open one list each;
// with none chosen you see the latest of everything. The search box looks in what is open.

const KINDS = [...document.querySelectorAll("[data-tab]")].map(btn => ({ tab: btn.dataset.tab, name: btn.querySelector("span").textContent }));
const LATEST = 3;

/* One line for each mark of a kind, in Bible order: { m, verse, title, detail } */
function studyRows(kind) {
  const seen = new Set();                 // one line for each note or highlight drag
  const wantedKind = m => m.type === "span" ? (kind === "notes" && m.kind === "ul") || (kind === "hl" && m.kind === "hl")
    : kind === "notes" ? m.type === "note" || m.type === "pin" : m.type === kind;
  return Object.values(marks)
    .filter(m => TEXT[m.b]?.[m.c] && wantedKind(m))
    .sort((x, y) => x.b - y.b || x.c - y.c || x.v - y.v || (x.s || 0) - (y.s || 0) || x.t - y.t)
    .map(m => {
      if (m.type === "span") {
        if (seen.has(m.g)) return null;
        seen.add(m.g);
        const quote = groupOf(m.g).map(([, x]) => x.q).join(" \u2026 ");
        return { m, verse: m.v, title: reference(m.b, m.c, m.v), detail: m.kind === "ul" && m.text ? `${m.text} \u2014 \u201c${quote}\u201d` : quote };
      }
      const verse = m.type === "pin" ? Math.max(m.v - 1, 0) : m.v;
      const place = reference(m.b, m.c, verse);
      const title = m.type === "pin" ? `Pinned ${m.v ? "after" : "above"} ${place}` : place;
      const detail = m.type === "note" || m.type === "pin" ? m.text : plain(TEXT[m.b][m.c][m.v]).replace(/\u00b6\s*/g, "");
      return { m, verse, title, detail };
    })
    .filter(Boolean);
}

/* A line of a list. Highlights show their color; bookmarks have the switch for a side tab */
function studyRow(r) {
  const row = el("div", "studyRow"), jump = jumpButton(r.title, r.detail, () => goTo(r.m.b, r.m.c, r.verse));
  if (COLORS.includes(r.m.color)) jump.prepend(el("span", "spot hl-" + r.m.color));
  row.append(jump);
  if (r.m.type === "mark" && tab === "mark") {
    const id = `mark-${r.m.b}-${r.m.c}-${r.m.v}`, on = isQuick(r.m), button = el("button", "tabToggle" + (on ? " on" : ""), "Side tab");
    if (on) button.prepend(icon("check"));
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", "Side tab for " + r.title);
    button.onclick = () => { setQuick(id, !on); showStudy(); };
    row.append(button);
  }
  return row;
}

/* Nothing here yet: a picture and how to begin */
function nothingYet(title, words) {
  const box = el("div", "nothing"), read = el("button", "primary", "Open the Bible"), picture = icon("");
  picture.setAttribute("viewBox", "0 0 120 80");
  picture.firstChild.setAttribute("href", "#d-empty");
  read.onclick = () => showView("read");
  box.append(picture, el("b", "", title), el("p", "", words), read);
  return box;
}

const HOW = { notes: "Open a verse and tap Note. What you write will be waiting here.", hl: "Open a verse and tap a color.", mark: "Open a verse and tap Bookmark.",
  fav: "Open a verse and tap Favorite.", //@ favorites
  "": "Notes, highlights and bookmarks you make while reading come together here." };

function showStudy() {
  const wanted = clean($("studySearch").value.trim()), list = $("libraryList"), rows = {};
  // search looks at your words, the reference and the verse itself
  const fits = r => clean(`${r.title} ${r.detail} ${TEXT[r.m.b][r.m.c][r.verse]}`).includes(wanted);
  KINDS.forEach(k => rows[k.tab] = studyRows(k.tab));
  const all = KINDS.some(k => rows[k.tab].length), open = KINDS.find(k => k.tab === tab);
  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.classList.toggle("on", btn.dataset.tab === tab);
    btn.setAttribute("aria-pressed", String(btn.dataset.tab === tab));
    btn.querySelector("b").textContent = rows[btn.dataset.tab].length;
  });
  $("studySearch").placeholder = open ? "Search my " + open.name.toLowerCase() : "Search all of it";
  $("studyField").hidden = !(open ? rows[tab].length : all);
  $("tabSettingsOpen").hidden = tab !== "mark";
  list.textContent = "";
  list.className = "";

  for (const k of open ? [open] : KINDS) {
    const found = wanted ? rows[k.tab].filter(fits) : open ? rows[k.tab] : [...rows[k.tab]].sort((x, y) => (y.m.t || 0) - (x.m.t || 0)).slice(0, LATEST);
    if (!found.length) continue;
    if (!open) {
      const head = el("h3", "", wanted ? k.name : "Latest " + k.name.toLowerCase());
      if (rows[k.tab].length > found.length) { const more = el("button", "quiet", "See all"); more.onclick = () => { tab = k.tab; showStudy(); }; head.append(more); }
      list.append(head);
    }
    found.forEach(r => list.append(studyRow(r)));
  }
  if (list.firstChild) return;
  if (wanted && (open ? rows[tab].length : all)) list.append(el("p", "hint", "Nothing matches."));
  else list.append(nothingYet(open ? `No ${open.name.toLowerCase()} yet` : "Your study begins with a verse", HOW[tab]));
}
