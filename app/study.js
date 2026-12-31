// [PART: MY STUDY]
// Your notes, highlights and bookmarks (and favorites), each on its own tab, with a search box.

function showStudy() {
  const wanted = clean($("studySearch").value.trim()), list = $("libraryList");
  list.textContent = "";
  document.querySelectorAll("[data-tab]").forEach(btn => btn.classList.toggle("on", btn.dataset.tab === tab));
  $("studySearch").placeholder = "Search my " + document.querySelector(`[data-tab="${tab}"]`).textContent.toLowerCase();

  const seen = new Set();                 // one line for each note or highlight drag
  const wantedKind = m => m.type === "span" ? (tab === "notes" && m.kind === "ul") || (tab === "hl" && m.kind === "hl")
    : tab === "notes" ? m.type === "note" || m.type === "pin" : m.type === tab;
  const rows = Object.values(marks)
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
      const detail = m.type === "note" || m.type === "pin" ? m.text : plain(TEXT[m.b][m.c][m.v]);
      return { m, verse, title, detail };
    })
    .filter(Boolean)
    // search looks at your words, the reference and the verse itself
    .filter(r => clean(`${r.title} ${r.detail} ${TEXT[r.m.b][r.m.c][r.verse]}`).includes(wanted));

  if (!rows.length) list.append(el("p", "hint", wanted ? "Nothing matches." : "Nothing here yet. Use the buttons on the reading screen."));
  $("tabSettingsOpen").hidden = tab !== "mark";
  rows.forEach(r => {
    list.append(jumpButton(r.title, r.detail, () => goTo(r.m.b, r.m.c, r.verse)));
    if (tab !== "mark") return;
    const id = `mark-${r.m.b}-${r.m.c}-${r.m.v}`, on = isQuick(r.m);
    const toggleTab = el("button", "tabToggle", on ? "\u2713 Side tab (tap to remove)" : "+ Add side tab");
    toggleTab.onclick = () => { setQuick(id, !on); showStudy(); };
    list.append(toggleTab);
  });
}
