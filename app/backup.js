// [PART: SAVE OR SHARE A BACKUP]
// Settings, Backup: one file with everything you made and chose, or only your settings.
// How the file looks stands in core/backup-file.js. Bringing one back: app/backup-open.js.

let others = { marks: [], settings: {}, more: {}, ...recall("others", {}) };       // kept for the other King James app

const appName = "King James " + (LITE ? "Light" : "Scholarly");
const ownSettings = () => checkSettings(settings).known;
const dayToday = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-"); };

/* Everything that is stored, as it is now */
const storedNow = () => structuredClone({ settings: ownSettings(), marks, pos, searches: recall("searches", []), others });

/* What goes into the file: all of it, less what was switched off under "Choose what goes in" */
function whatGoesIn() {
  const now = storedNow(), picked = [...document.querySelectorAll("[data-pick]")].filter(x => x.checked).map(x => x.dataset.pick), all = picked.length === document.querySelectorAll("[data-pick]").length;
  const some = picked.includes("settings") ? { settings: now.settings, pos: now.pos, searches: now.searches } : {};
  return { ...some, marks: Object.values(now.marks).filter(m => picked.includes(groupFor(m))), ...(all && { others: now.others }) };
}

/* Only the settings: no notes, no name, no place */
function onlySettings() {
  const { settings: all, others: kept } = storedNow();
  delete all.cover.name;
  return { settings: all, others: { marks: [], settings: kept.settings, more: {} } };
}

const hasNotes = what => what.marks?.some(m => m.text || m.type === "inside") || what.others?.marks.length > 0;

function makeBackup(what) {
  const words = packBackup(what, { name: appName, version: VERSION, from: what.marks ? settings.cover.name : "", saved: new Date().toISOString() });
  return { name: `King James ${what.marks ? "backup" : "settings"} ${dayToday()}`, words };
}

async function saveBackup(what) {
  const say = words => $("backupMsg").textContent = words, { name, words } = makeBackup(what);
  say("");
  try {
    say(await saveFile(name + ".json", new Blob([words], { type: "application/json" })) ? `Saved: ${saysWhat(what) || "nothing yet"}.` : "This view cannot save files.");
  } catch (e) {
    say("The file was not saved.");
  }
}

/* A browser shares only kinds of files that it knows, so there the same words travel as a text file */
const textFile = (name, words) => new File([words], name + ".txt", { type: "text/plain" });
const canShareFile = () => !!(device ? device.fileShare : navigator.canShare?.({ files: [textFile("a", "a")] }));

async function shareBackup(what) {
  const { name, words } = makeBackup(what);
  $("shareAsk").hidden = true;
  $("backupMsg").textContent = "";
  try {
    if (device) { await giveFile(name + ".json", new Blob([words], { type: "application/json" })); device.fileShare(name); }
    else await navigator.share({ files: [textFile(name, words)], title: name });
  } catch (e) {
    if (e.name !== "AbortError") $("backupMsg").textContent = "Sharing did not work here. Save the file, then send it yourself.";
  }
}

/* Before sharing notes: say so */
function askShare() {
  const what = whatGoesIn();
  if (!hasNotes(what)) return shareBackup(what);
  $("shareWarn").textContent = `This file holds your own words: ${saysWhat(what)}. Whoever gets it can read them.`;
  $("shareAsk").hidden = false;
  $("shareAsk").scrollIntoView({ block: "nearest" });
}

/* The group in the settings, as things are now */
function showBackup() {
  const has = saysWhat(whatGoesIn()), before = recall("before", null);
  $("backupHas").textContent = `One file with ${has || "nothing yet"}. Keep it outside this ${device || LITE ? "device" : "browser"} too. Anyone who has the file can read it.`;
  $("backupShare").hidden = $("settingsShare").hidden = !canShareFile();
  $("shareAsk").hidden = true;
  $("undoRow").hidden = !before;
  if (before) $("undoWhen").textContent = `${new Date(before.saved).toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" })}: ${before.says || "nothing"}`;
}

function wireBackup() {
  $("backupSave").onclick = () => saveBackup(whatGoesIn());
  $("backupShare").onclick = askShare;
  $("shareYes").onclick = () => shareBackup(whatGoesIn());
  $("shareSettings").onclick = $("settingsShare").onclick = () => shareBackup(onlySettings());
  $("shareNo").onclick = () => $("shareAsk").hidden = true;
  $("settingsSave").onclick = () => saveBackup(onlySettings());
  document.querySelectorAll("[data-pick]").forEach(box => box.onchange = showBackup);
  wireRestore();
}
