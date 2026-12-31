// [PART: THE BOOKMARK BUTTON]
// Places a bookmark on a verse you can see.

let placing = false;
function versesOnScreen() {
  return [...$("page").querySelectorAll(".verse")].filter(verse => {
    if (isSpread()) return spreadOf(verse) === spread;
    return [...verse.getClientRects()].some(r => r.bottom > topEdge() + 8 && r.top < bottomEdge() - 8);
  });
}
function stopPlacing() {
  placing = false;
  $("placeBar").hidden = true;
  drawToolButton();
}
function startPlacing() {
  if (placing) return stopPlacing();
  if (pen) setPen(pen);
  if ($("spanNote").open) return;
  deselect();
  const box = $("placeList");
  box.textContent = "";
  versesOnScreen().forEach(verse => {
    const block = verse.closest(".chapter"), b = Number(block.dataset.b), c = Number(block.dataset.c), v = Number(verse.dataset.v);
    const has = !!marks[`mark-${b}-${c}-${v}`];
    const button = el("button", has ? "on" : "", `${c + 1}:${v + 1}`);
    button.setAttribute("aria-label", (has ? "Remove the bookmark from " : "Bookmark ") + reference(b, c, v));
    button.onclick = () => placeMark(b, c, v);
    box.append(button);
  });
  placing = true;
  $("placeBar").hidden = false;
  drawToolButton();
}
function placeMark(b, c, v) {
  const id = `mark-${b}-${c}-${v}`, had = !!marks[id];
  setMark(id, had ? null : { type: "mark", b, c, v, color: "", text: "", t: Date.now() });
  stopPlacing();
  render();
  status(`${had ? "Bookmark removed from" : "Bookmark placed at"} ${reference(b, c, v)}`);
  offerQuick(id);
}

/* Show the buttons only on the reading screen */
function toolsFor(name) {
  if (name !== "read") { if (pen) setPen(pen); stopPlacing(); $("toolMenu").hidden = true; setFull(false); }
  if (name !== "read") $("tabOffer").hidden = true;
  drawTabs();
}
