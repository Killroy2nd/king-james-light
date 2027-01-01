// [PART: THE BACKUP FILE]
// Makes the file, reads one, and joins its marks with yours. Nothing here touches the page or the storage.
// The file is plain JSON that a person can read. Files of older versions (only marks) open too, and older versions can open the new ones.
// What this app does not know, because it comes from the other King James app, is kept in "others" and goes into the next backup.
import { GROUPS, INSIDE_FIELDS, checkMark, countMarks, newPinId, spanId } from "./marks-check.js";
import { checkSettings, isObject } from "./settings-check.js";

export const LARGEST_BACKUP = 20e6;                       // letters. The storage of an app holds about 5 million
const BACKUP_SIGN = "kjv-study-bible";                           // the sign of our files, the same since version 1.0.0
const noOthers = () => ({ marks: [], settings: {}, more: {} });

/* The place of a mark in the storage */
export const markId = m => m.type === "inside" ? "inside-cover" : m.type === "pin" ? newPinId(m.b, m.c) : m.type === "span" ? spanId(m) : `${m.type}-${m.b}-${m.c}-${m.v}`;

/* In plain words what is inside: "2 notes, 1 highlight, your settings" */
export function saysWhat({ marks = [], settings, pos, searches = [], others = noOthers() }) {
  const more = others.marks.length + Object.keys(others.more).length;
  return [countMarks(marks), settings && "your settings", pos && "your place in the Bible", searches.length && "your last searches",
    more && `${more} ${more === 1 ? "thing" : "things"} for the other King James app`].filter(Boolean).join(", ");
}

/* what = { marks: [..], settings, pos, searches, others }; leave out what should not go in */
export function packBackup(what, { name, version, from = "", saved }) {
  const { marks = [], settings, pos, searches, others = noOthers() } = what;
  const all = [...marks, ...others.marks];
  return JSON.stringify({ app: BACKUP_SIGN, version: 2, name, appVersion: version, saved, from, holds: saysWhat(what) || "nothing", count: all.length,
    ...(settings && { settings: { ...others.settings, ...settings } }), ...(pos && { pos }), ...(searches && { searches }), ...(Object.keys(others.more).length && { more: others.more }), marks: all }, null, 1);
}

/* Reads a file. bible = the text, to see whether the places exist. Gives { problem } or everything that was found, checked */
export function openBackup(words, bible) {
  let data;
  const wrong = problem => ({ problem: problem + " Nothing was changed." });
  if (words.length > LARGEST_BACKUP) return wrong("This file is too large to be a backup of this app.");
  try { data = JSON.parse(words); } catch { return wrong("This file is damaged, or it is not a backup of this app."); }
  if (!isObject(data) || data.app !== BACKUP_SIGN || !Array.isArray(data.marks)) return wrong("This is not a backup of this app.");
  const found = { from: String(data.from ?? "").slice(0, 40), name: String(data.name ?? "").slice(0, 40), saved: Number.isFinite(Date.parse(data.saved)) ? String(data.saved) : "", marks: [], others: noOthers(), searches: [], unread: 0 };
  for (const m of data.marks) {
    const mark = checkMark(m, bible);
    if (mark) found.marks.push(mark);
    else if (isObject(m) && /^[a-z]{1,20}$/.test(m.type) && !Object.hasOwn(GROUPS, m.type) && JSON.stringify(m).length < 20000) found.others.marks.push(m);
    else found.unread++;
  }
  if (isObject(data.settings)) {
    const { known, others } = checkSettings(data.settings);
    found.settings = known;
    found.others.settings = others;
  }
  const at = data.pos;
  if (isObject(at) && Number.isInteger(at.b) && Number.isInteger(at.c) && bible[at.b]?.[at.c]) found.pos = { b: at.b, c: at.c };
  if (Array.isArray(data.searches)) found.searches = data.searches.filter(q => typeof q === "string" && q.trim() && q.length <= 200).slice(0, 8);
  if (isObject(data.more)) for (const key of Object.keys(data.more)) if (/^[a-z]\w{0,29}$/i.test(key)) found.others.more[key] = data.more[key];
  if (!found.marks.length && !found.settings && !found.others.marks.length) return wrong(found.unread ? "Nothing in this file can be read." : "This backup is empty.");
  return found;
}

/* Adds marks to yours. Nothing of yours is lost: two different notes on one verse stand below each other.
   Gives { marks, added, joined, kept }; kept = places where you already had another color or the like */
export function joinMarks(mine, list, from) {
  const marks = { ...mine };
  let added = 0, joined = 0, kept = 0;
  for (const m of list) {
//@begin inside
    if (m.type === "inside") {           // only fills in what you left empty
      const old = marks["inside-cover"];
      if (!old) { marks["inside-cover"] = m; added++; continue; }
      const next = { type: "inside", t: Date.now() };
      for (const key in INSIDE_FIELDS) next[key] = old[key] || m[key];
      if (m.notes && !next.notes.includes(m.notes) && next.notes.length + m.notes.length + 2 <= INSIDE_FIELDS.notes) next.notes += "\n\n" + m.notes;
      if (Object.keys(INSIDE_FIELDS).every(key => next[key] === (old[key] || ""))) continue;
      marks["inside-cover"] = next;
      added++;
      continue;
    }
//@end
    if (m.type === "pin" && Object.values(marks).some(x => x.type === "pin" && x.b === m.b && x.c === m.c && x.v === m.v && x.text === m.text)) continue;
    const id = markId(m), old = marks[id];
    if (!old) { marks[id] = m; added++; continue; }
    if (m.text && m.text !== old.text && !old.text.includes(m.text)) {
      marks[id] = { ...old, t: Date.now(), text: m.text.includes(old.text) ? m.text : `${old.text}\n\n(Added from ${from || "a backup"})\n${m.text}` };
      joined++;
    } else if (m.color !== old.color) kept++;
  }
  return { marks, added, joined, kept };
}

/* Things of the other app: both lists together, each only once */
export function joinOthers(mine, next) {
  const seen = new Map([...mine.marks, ...next.marks].map(m => [JSON.stringify(m), m]));
  return { marks: [...seen.values()], settings: { ...mine.settings, ...next.settings }, more: { ...mine.more, ...next.more } };
}
