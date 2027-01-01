// [PART: NOTES AND HIGHLIGHTS: WHAT A MARK LOOKS LIKE]
// Every mark is a small object:
// { type: "hl" | "note" | "pin" | "mark" | "span" (and "fav", "inside"), b, c, v, color, text, t }
// A backup file from someone else could hold anything, so checkMark keeps only what fits.

export const COLORS = ["yellow", "green", "blue", "pink", "purple"];
export const INSIDE_FIELDS = { owner: 60, contact: 120, message: 600, notes: 5000 };  //@ inside
export const GROUPS = { note: "notes", pin: "notes", hl: "hl", mark: "fav", span: "hl" };
GROUPS.fav = "fav"; //@ favorites
GROUPS.inside = "inside"; //@ inside
export const groupFor = m => m.type === "span" && m.kind === "ul" ? "notes" : GROUPS[m.type];

export const hlId   = (b, c, v) => `hl-${b}-${c}-${v}`;
export const noteId = (b, c, v) => `note-${b}-${c}-${v}`;
export const newPinId = (b, c)  => `pin-${b}-${c}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const spanId = m => `span-${m.g}-${m.b}-${m.c}-${m.v}-${m.s}`;
export const newGroup = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function countMarks(list) {
  const names = { note: "note", pin: "pinned note", hl: "highlight", mark: "bookmark" };
  names.fav = "favorite"; //@ favorites
  names.inside = "inside cover page"; //@ inside
  const drawn = [["hl", "highlighted passage"], ["ul", "underlined note"]].map(([kind, name]) => {
    const n = new Set(list.filter(m => m.type === "span" && m.kind === kind).map(m => m.g)).size;
    return n ? `${n} ${name}${n === 1 ? "" : "s"}` : "";
  });
  return Object.entries(names).map(([type, name]) => {
    const n = list.filter(m => m.type === type).length;
    return n ? `${n} ${name}${n === 1 ? "" : "s"}` : "";
  }).concat(drawn).filter(Boolean).join(", ");
}

/* A file from someone else could hold anything, so keep only what fits */
export function checkMark(m, text) {
  if (!m || !Object.hasOwn(GROUPS, m.type)) return null;
//@begin inside
  if (m.type === "inside") {
    const card = { type: "inside", t: Number.isFinite(m.t) ? m.t : Date.now() };
    for (const key in INSIDE_FIELDS) card[key] = String(m[key] ?? "").slice(0, INSIDE_FIELDS[key]);
    return card;
  }
//@end
  const { type, b, c, v } = m;
  if (![b, c, v].every(Number.isInteger)) return null;
  const chapter = text[b]?.[c];
  if (!chapter || v < 0 || v > chapter.length - (type === "pin" ? 0 : 1)) return null;
  if (type === "span") {
    const { kind, s: from, e: to, g } = m, q = String(m.q ?? "").slice(0, 2000);
    if (!["hl", "ul"].includes(kind) || !q || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to <= from || to > 2000) return null;
    if (!/^[a-z0-9]{1,30}$/.test(g) || (kind === "hl" && !COLORS.includes(m.color))) return null;
    return { type, kind, b, c, v, s: from, e: to, q, g, color: kind === "hl" ? m.color : "",
      text: kind === "ul" ? String(m.text ?? "").slice(0, 100000) : "", t: Number.isFinite(m.t) ? m.t : Date.now() };
  }
  const words = type === "note" || type === "pin" ? String(m.text ?? "").slice(0, 100000) : "";
  if ((type === "note" || type === "pin") && !words.trim()) return null;
  const color = type === "hl" ? m.color : "";
  if (type === "hl" && !COLORS.includes(color)) return null;
  const quick = type === "mark" && typeof m.quick === "boolean" ? { quick: m.quick } : {};
  return { type, b, c, v, color, text: words, t: Number.isFinite(m.t) ? m.t : Date.now(), ...quick };
}
