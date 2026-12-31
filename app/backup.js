// [PART: BACK UP AND SHARE YOUR NOTES]
// The file is plain JSON. Opening one only ever adds to what you have:
// your own notes and colors are never replaced or removed.

let incoming = null;                   // checked marks from a file, waiting for a yes

async function exportMarks() {
  const picked = [...document.querySelectorAll("[data-pick]")].filter(x => x.checked).map(x => x.dataset.pick);
  const list = Object.values(marks).filter(m => picked.includes(groupFor(m)))
    .map(m => m.type === "inside" || m.type === "span" ? { ...m } : (({ type, b, c, v, color, text, t }) => ({ type, b, c, v, color, text, t }))(m));
  const say = text => $("backupMsg").textContent = text;
  if (!list.length) return say("There is nothing to save yet.");
  const file = { app: "kjv-study-bible", version: 1, from: settings.cover.name || "", saved: new Date().toISOString(), marks: list };
  try {
    const ok = await saveFile(`My Bible notes ${file.saved.slice(0, 10)}.json`, new Blob([JSON.stringify(file)], { type: "application/json" }));
    say(ok ? `Saved ${countMarks(list)}.` : "This view cannot save files.");
  } catch (e) {
    say("The file was not saved.");
  }
}

async function readBackup(input) {
  const file = input.files[0];
  input.value = "";                    // so the same file can be picked again
  incoming = null;
  $("importAsk").hidden = true;
  $("backupMsg").textContent = "";
  if (!file) return;
  try {
    if (file.size > 5e6) throw new Error("too big");
    const data = JSON.parse(await file.text());
    if (data?.app !== "kjv-study-bible" || !Array.isArray(data.marks)) throw new Error("not ours");
    const list = data.marks.slice(0, 20000).map(m => checkMark(m, BASE)).filter(Boolean);
    if (!list.length) throw new Error("empty");
    const from = String(data.from ?? "").slice(0, 40);
    incoming = { list, from };
    $("importInfo").textContent = `This file${from ? " from " + from : ""} has ${countMarks(list)}. Add them to yours?`;
    $("importAsk").hidden = false;
  } catch (e) {
    $("backupMsg").textContent = "That is not a notes file from this app.";
  }
}

function addBackup() {
  if (!incoming) return;
  const { list, from } = incoming;
  let added = 0;
  for (const m of list) {
//@begin inside
    if (m.type === "inside") {           // only fill in what you left empty
      const mine = inside(), next = { type: "inside", t: Date.now() };
      for (const key in INSIDE_FIELDS) next[key] = mine[key] || m[key];
      if (m.notes && !next.notes.includes(m.notes)) next.notes = `${next.notes}\n\n${m.notes}`.slice(0, INSIDE_FIELDS.notes);
      if (Object.keys(INSIDE_FIELDS).every(key => next[key] === (mine[key] || ""))) continue;
      marks["inside-cover"] = next;
      pending["inside-cover"] = next; //@ cloud
      added++;
      dressInside();
      continue;
    }
//@end
    let id = m.type === "pin" ? newPinId(m.b, m.c) : m.type === "span" ? spanId(m) : `${m.type}-${m.b}-${m.c}-${m.v}`;
    let next = m;
    if (m.type === "pin") {
      if (Object.values(marks).some(x => x.type === "pin" && x.b === m.b && x.c === m.c && x.v === m.v && x.text === m.text)) continue;
    } else if (marks[id]) {
      // You already have one here. Only notes can be combined
      if (m.type !== "note" || marks[id].text.includes(m.text)) continue;
      next = { ...marks[id], text: `${marks[id].text}\n\n(Added from ${from || "a file"})\n${m.text}`, t: Date.now() };
    }
    marks[id] = next;
    pending[id] = next; //@ cloud
    added++;
  }
  remember("marks", marks);
  remember("pending", pending); //@ cloud
  upload(); //@ cloud
  incoming = null;
  $("importAsk").hidden = true;
  $("backupMsg").textContent = added ? `Added ${added}. Anything you already had was kept.` : "You already have everything in that file.";
  render();
  showStudy();
}
