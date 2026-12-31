// [PART: THE NOTE THAT GOES WITH AN UNDERLINE]
// Opens when the underline pen is put down, or when an underline is tapped.

const groupOf = g => Object.entries(marks).filter(([, m]) => m.type === "span" && m.g === g)
  .sort((a, z) => a[1].b - z[1].b || a[1].c - z[1].c || a[1].v - z[1].v || a[1].s - z[1].s);
let noteFor = null;
function openNote(g, fresh) {
  const list = groupOf(g);
  if (!list.length) return;
  noteFor = g;
  const first = list[0][1];
  $("spanRef").textContent = reference(first.b, first.c, first.v);
  $("spanQuote").textContent = list.map(([, m]) => m.q).join(" \u2026 ");
  $("spanText").value = list.find(([, m]) => m.text)?.[1].text || "";
  $("spanDelete").textContent = fresh ? "Remove underline" : "Delete";
  $("spanDelete").dataset.sure = fresh ? "yes" : "";
  $("spanNote").showModal();
}
function saveSpanNote() {
  const text = $("spanText").value.trim();
  groupOf(noteFor).forEach(([id, m]) => setMark(id, { ...m, text }));
  $("spanNote").close();
  status("Note saved");
}
function deleteSpanNote() {
  const button = $("spanDelete");
  if (!button.dataset.sure) { button.dataset.sure = "yes"; button.textContent = "Tap again to delete"; return; }
  groupOf(noteFor).forEach(([id]) => setMark(id, null));
  $("spanNote").close();
  render();
}
