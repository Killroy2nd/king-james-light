// [PART: THE VERSE SHEET]
// The sheet from below after tapping a verse: its place and first words, five colors, and the buttons.

/* Open or shut the part behind More */
function openMore(on) {
  $("actions").classList.toggle("open", on);
  $("moreActions").setAttribute("aria-expanded", String(on));
  $("moreActions").firstChild.textContent = on ? "Less" : "More";
  if (on && selected !== null) clearOfSheet(selected);
}

function fillSheet(v) {
  const { b, c } = pos, id = `${b}-${c}-${v}`, color = marks[hlId(b, c, v)]?.color || "";
  $("actionRef").textContent = reference(b, c, v);
  $("actionWords").textContent = plain(TEXT[b][c][v] || "").replace(/\u00b6\s*/g, "");
  document.querySelectorAll("#swatches [data-color-name]").forEach(s => {
    s.classList.toggle("chosen", s.dataset.colorName === color);
    s.setAttribute("aria-pressed", String(s.dataset.colorName === color));
  });
  $("eraseColor").disabled = !color;
  $("addNote").classList.toggle("on", !!marks[noteId(b, c, v)]);
  $("underline").classList.toggle("on", verseLines(v).length > 0);
  $("bookmark").classList.toggle("on", !!marks["mark-" + id]);
  $("favorite").classList.toggle("on", !!marks["fav-" + id]);  //@ favorites
}

/* The sheet must not lie over the verse it is about */
function clearOfSheet(v) {
  const verse = $("v" + v);
  if (!verse || isSpread()) return;
  const over = verse.getBoundingClientRect().bottom + 16 - (innerHeight - $("actions").offsetHeight);          // it may still be on its way up
  if (over > 0) window.scrollBy({ top: Math.min(over, Math.max(0, verse.getBoundingClientRect().top - topEdge() - 8)), behavior: calm() ? "auto" : "smooth" });
}

/* The lines under the words of a verse */
function verseLines(v) { indexSpans(); return (spanIndex.get(`${pos.b}-${pos.c}-${v}`) || []).filter(m => m.kind === "ul"); }

/* Underline the whole verse, or take the line away. A line with a note opens the note instead */
function underlineVerse() {
  const { b, c } = pos, v = selected, lines = verseLines(v), words = $("v" + v)?.querySelector(".words"), noted = lines.find(m => m.text);
  if (noted) { deselect(); return openNote(noted.g, false); }
  if (lines.length) lines.forEach(m => setMark(m.id, null));
  else if (words) {
    const text = words.textContent, s = text.search(/[^\s\u00b6]/), e = text.trimEnd().length;
    const mark = { type: "span", kind: "ul", b, c, v, s, e, q: text.slice(s, e), color: "", text: "", g: newGroup(), t: Date.now() };
    setMark(spanId(mark), mark);
  }
  deselect();
  render();
}

function copyChosen() { const verse = $("v" + selected); if (verse) copyHeld(verse); deselect(); }

/* The share menu of the phone; without one, the screen for sending */
function shareVerse() {
  const { b, c } = pos, v = selected, { subject, body } = verseMessage({ verses: TEXT[b][c], from: v, to: v, where: reference(b, c, v), source: sourceName(), own: "" });
  deselect();
  if (canShareText()) return shareText(subject, body).catch(e => { if (e.name !== "AbortError") toast("Sharing is not available here"); });
  showView("print");
  fillSend(c, v);
  $("sendBox").scrollIntoView({ block: "start" });
}

function wireSheet() {
  const sheet = $("actions"), grips = [$("actionHandle"), sheet.querySelector(".actionTop > div")];
  let from = null;
  COLORS.forEach(color => {
    const swatch = el("button", "swatch hl-" + color);
    swatch.dataset.colorName = color;
    swatch.setAttribute("aria-label", "Highlight " + color);
    swatch.append(icon("check"));
    swatch.onclick = () => highlight(color);
    $("swatches").append(swatch);
  });
  const erase = el("button", "swatch none");
  erase.id = "eraseColor";
  erase.setAttribute("aria-label", "Take the color away");
  erase.append(icon("none"));
  erase.onclick = () => highlight(null);
  $("swatches").append(erase);
  $("addNote").onclick = startNote;
  $("underline").onclick = underlineVerse;
  $("copyHere").onclick = copyChosen;
  $("shareHere").onclick = shareVerse;
  $("pinAbove").onclick = () => startPin(selected);
  $("pinBelow").onclick = () => startPin(selected + 1);
  $("favorite").onclick = () => toggle("fav");  //@ favorites
  $("bookmark").onclick = () => toggle("mark");
  $("closeActions").onclick = deselect;
  $("moreActions").onclick = () => openMore(!sheet.classList.contains("open"));
  $("tapSetup").onclick = () => { deselect(); openGroup("reading", "tapButtons"); };
  // the handle: pull down to close, up for more, or just tap it
  grips.forEach(grip => {
    grip.onpointerdown = e => { from = e.clientY; grip.setPointerCapture(e.pointerId); sheet.style.transition = "none"; };
    grip.onpointermove = e => { if (from !== null) sheet.style.setProperty("--pull", Math.max(0, e.clientY - from) + "px"); };
    grip.onpointerup = grip.onpointercancel = e => {
      if (from === null) return;
      const way = e.type === "pointerup" ? e.clientY - from : 0;
      from = null;
      sheet.style.transition = "";
      sheet.style.setProperty("--pull", "0px");
      if (way > 50) deselect(); else if (way < -24) openMore(true);
      else if (e.type === "pointerup" && grip === grips[0] && Math.abs(way) < 6) openMore(!sheet.classList.contains("open"));
    };
  });
  $("actionHandle").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMore(!sheet.classList.contains("open")); } };
}
