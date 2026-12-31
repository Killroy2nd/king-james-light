// [PART: NOTES AND PINNED NOTES]
// The cards on the page and the box you type in.

/* One gap between verses: the pins already there, then the "+" strip */
function addSpot(page, v, b, c) {
  pinsAt(b, c, v).forEach(([id, m]) => {
    page.append(draft && draft.id === id ? editorBox() : noteCard(id, m, "Pinned"));
  });
  if (draft && draft.type === "pin" && draft.v === v && draft.b === b && draft.c === c && !marks[draft.id]) {
    page.append(editorBox());
  }
  const gap = el("button", "gap");
  gap.setAttribute("aria-label", "Pin a note " + (v ? "after verse " + v : "above verse 1"));
  gap.onclick = () => startPin(v);
  page.append(gap);
}

/* A saved note or pin. Tap it to edit. */
function noteCard(id, mark, label) {
  const card = el("div", "card");
  card.append(el("b", "", label), mark.text);
  card.onclick = () => { draft = { ...mark, id }; render(); focusEditor(); };
  return card;
}

/* The box you type a note into */
function editorBox() {
  const box = el("div", "card editor");
  const area = el("textarea");
  area.id = "draftText";
  area.value = draft.text;
  area.maxLength = 5000;
  area.placeholder = "Write your note...";
  area.oninput = () => draft.text = area.value;

  const save = el("button", "primary", "Save");
  save.onclick = () => {
    const { id, ...mark } = draft;
    mark.text = mark.text.trim();
    mark.t = mark.t || Date.now();
    draft = null;
    if (mark.text) setMark(id, mark); else if (marks[id]) setMark(id, null);
    render();
  };
  const cancel = el("button", "", "Cancel");
  cancel.onclick = () => { draft = null; render(); };
  const row = el("div", "noteButtons");
  row.append(save, cancel);
  box.append(el("b", "", draft.type === "pin" ? "Pinned note" : "Note on " + reference(draft.b, draft.c, draft.v)), area, row);

  if (marks[draft.id]) {                        // deleting takes two taps
    const remove = el("button", "", "Delete");
    remove.onclick = () => {
      if (remove.textContent === "Delete") { remove.textContent = "Tap again to delete"; return; }
      const id = draft.id;
      draft = null;
      setMark(id, null);
      render();
    };
    row.append(remove);
  }
  return box;
}

function focusEditor() {
  const area = $("draftText");
  if (!area) return;
  reveal(area);
  area.focus({ preventScroll: false });
}

function startNote() {
  const { b, c } = pos, v = selected, id = noteId(b, c, v);
  draft = marks[id] ? { ...marks[id], id } : { id, type: "note", b, c, v, color: "", text: "", t: 0 };
  deselect();
  render();
  focusEditor();
}

function startPin(v) {
  const { b, c } = pos;
  draft = { id: newPinId(b, c), type: "pin", b, c, v, color: "", text: "", t: 0 };
  deselect();
  render();
  focusEditor();
}
