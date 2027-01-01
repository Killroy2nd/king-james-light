// [PART: BRING BACK A BACKUP]
// First it shows what is in the file. Then: add it to what is here (nothing gets lost), or replace everything.
// Before any change the old state is kept as a whole, so that "Undo" can bring it back.
// Words from a file are only ever shown as text, never as part of the page.

let found = null;                      // a checked file, waiting for a yes

const sayRestore = words => $("restoreMsg").textContent = words;

/* A file was picked */
async function readBackup(input) {
  const file = input.files[0];
  input.value = "";                    // so the same file can be picked again
  if (!file) return;
  if (file.size > LARGEST_BACKUP) return sayRestore("This file is too large to be a backup of this app. Nothing was changed.");
  try { await openBackupWords(await file.text()); } catch (e) { sayRestore("This file cannot be read. Nothing was changed."); }
}

async function openBackupWords(words) {
  found = null;
  sayRestore("");
  if (!textReady) await textDone;       // places are checked against the whole text
  const file = openBackup(words, BASE);
  if (file.problem) return sayRestore(file.problem);
  found = file;
  showFound();
}

/* On a phone: a backup file was tapped outside the app */
async function openGivenFile() {
  const words = device?.openedFile?.();
  if (!words) return;
  if (!$("cover").hidden) hideCover();
  if ($("tour").open) $("tour").close();
  document.querySelectorAll("dialog[open]").forEach(box => box.close());
  openGroup("backup");
  if (words === "?") return sayRestore("This file cannot be read. Nothing was changed.");
  await openBackupWords(words);
}
window.KingJamesFile = openGivenFile;

/* The page "What is in this backup" */
function showFound() {
  const { marks: list, settings: looks, others: more, from, name, saved, unread } = found, rows = $("restoreList");
  const line = (words, small) => { const row = el("div", "row"), span = el("span", "", words); if (small) span.append(el("small", "", small)); row.append(span); rows.append(row); };
  $("restoreFrom").textContent = ["Saved", saved && new Date(saved).toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" }), name && "with " + name, from && "by " + from].filter(Boolean).join(" ") + ".";
  rows.textContent = "";
  countMarks(list).split(", ").filter(Boolean).forEach(words => line(words));
  const away = more.marks.length + Object.keys(more.more).length;
  if (away) line(`${away} ${away === 1 ? "thing" : "things"} for the other King James app`, "This app cannot show them. They are kept, and go into your next backup.");
  if (looks) line("Settings", [`Text size ${looks.size ?? settings.size}`, looks.theme && "theme " + [...$("theme").options].find(o => o.value === looks.theme)?.text, found.pos && "your place: " + reference(found.pos.b, found.pos.c)].filter(Boolean).join(", "));
  if (unread) line(`${unread} ${unread === 1 ? "entry" : "entries"} cannot be read`, "Left out.");
  const onlyLooks = !list.length && !away;
  $("restoreLooks").hidden = !looks || onlyLooks;
  $("restoreSettings").checked = !!looks && (onlyLooks || !Object.keys(marks).length);     // an empty app is a new phone: then take all of it
  $("restoreAdd").textContent = onlyLooks ? "Use these settings" : "Add to what I have";
  $("restoreAddHint").textContent = onlyLooks ? "Your notes and marks stay as they are." : "Nothing of yours gets lost. Two different notes on one verse are both kept.";
  $("restoreAll").hidden = onlyLooks;
  $("replaceAsk").hidden = true;
  $("restoreProblem").textContent = "";
  if (!$("restore").open) $("restore").showModal();
}

/* The state after adding. Yours comes first; settings only when wanted */
function stateAfterAdding(now) {
  const sum = joinMarks(now.marks, found.marks, found.from), looks = found.settings && $("restoreSettings").checked;
  const both = joinOthers(now.others, found.others);
  if (!looks) both.settings = { ...found.others.settings, ...now.others.settings };
  return { sum, state: { marks: sum.marks, others: both, settings: looks ? joinSettings(now.settings, found.settings) : now.settings, pos: looks && found.pos || now.pos,
    searches: [...new Set([...now.searches, ...found.searches])].slice(0, RECENT) } };
}
/* The state after replacing. What the file does not have (an older file has no settings) stays */
function stateAfterReplacing(now) {
  const { added } = joinMarks({}, found.marks, ""), all = joinMarks({}, found.marks, "").marks;
  return { sum: { added, joined: 0, kept: 0 }, state: { marks: all, others: found.others, settings: found.settings ? joinSettings(structuredClone(DEFAULTS), found.settings) : now.settings, pos: found.pos || now.pos, searches: found.settings ? found.searches : now.searches } };
}

/* Stores a whole state. When the storage is full, everything stays as it was */
function putState(state, now) {
  const keep = { saved: new Date().toISOString(), says: saysWhat({ ...now, marks: Object.values(now.marks) }), state: now }, old = recall("before", null);
  const put = all => Object.entries(all).every(([key, value]) => remember(key, value));
  if (put({ before: keep }) && put(state)) return true;
  for (const key in now) remember(key, now[key]);                // each one by itself: a part may have been written already
  if (old) remember("before", old); else localStorage.removeItem(storeName("before"));
  return false;
}

/* Shows a stored state on the screen, without starting the app again */
function useState(state) {
  stopReading();  //@ aloud
  deselect();
  const gone = Object.keys(marks).filter(id => !state.marks[id]);  //@ cloud
  for (const id of gone) pending[id] = null;  //@ cloud
  for (const id in state.marks) if (JSON.stringify(marks[id]) !== JSON.stringify(state.marks[id])) pending[id] = state.marks[id];  //@ cloud
  remember("pending", pending);  //@ cloud
  marks = state.marks;
  others = state.others;
  for (const key in settings) delete settings[key];
  Object.assign(settings, structuredClone(DEFAULTS), state.settings);
  tidySettings();
  pos = state.pos;
  range = null;
  useEdition();
  applySettings();
  render();
  if (view !== "read") showView(view); else if (scrolling()) scrollToChapter();
  dressCover();
  dressInside();  //@ inside
  syncCompare();  //@ compare
  followBars();
  upload();  //@ cloud
}

function restore(after) {
  if (!found) return;
  document.querySelector(".editor .primary")?.click();          // a note being written is saved first
  const now = storedNow(), { sum, state } = after(now);
  if (!putState(state, now)) return $("restoreProblem").textContent = "There is not enough room on this device. Nothing was changed.";
  useState(state);
  const looks = after === stateAfterReplacing ? found.settings : found.settings && $("restoreSettings").checked;
  found = null;
  $("restore").close();
  showBackup();
  sayRestore([after === stateAfterReplacing ? `Everything was replaced: ${saysWhat({ marks: Object.values(marks) }) || "no notes or marks"}.` : sum.added ? `Added ${sum.added}.` : sum.joined ? "" : "You already have every note and mark of this file.",
    sum.joined && `${sum.joined} ${sum.joined === 1 ? "verse has" : "verses have"} both notes now.`, sum.kept && `${sum.kept} already had another color; yours stayed.`, looks && "The settings were taken over.", "With Undo you go back."].filter(Boolean).join(" "));
  $("undoRow").scrollIntoView({ block: "nearest" });
}

/* Back to the kept state. The state of now is kept in its place, so that Undo can be undone */
function undoRestore() {
  const before = recall("before", null);
  if (!before) return;
  if (!putState(before.state, storedNow())) return sayRestore("There is not enough room on this device. Nothing was changed.");
  useState(before.state);
  showBackup();
  sayRestore("Done. Everything is as it was. Undo once more takes you forward again.");
}

function wireRestore() {
  $("backupPick").onclick = () => $("backupFile").click();
  $("backupFile").onchange = e => readBackup(e.target);
  $("restoreAdd").onclick = () => restore(stateAfterAdding);
  $("restoreAll").onclick = () => {
    const mine = countMarks(Object.values(marks));
    $("replaceWarn").textContent = `Everything here${mine ? ` (${mine})` : ""} gives way to what is in the file. A copy of it is kept for Undo.`;
    $("replaceAsk").hidden = false;
    $("replaceAsk").scrollIntoView({ block: "nearest" });
  };
  $("replaceYes").onclick = () => restore(stateAfterReplacing);
  $("replaceNo").onclick = () => $("replaceAsk").hidden = true;
  // This message comes a moment late: by then another file may be open already, and that one stays
  $("restore").addEventListener("close", () => { if (!$("restore").open) found = null; });
  $("undoRestore").onclick = undoRestore;
}
