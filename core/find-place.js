// [PART: UNDERSTAND A PLACE LIKE "John 3:16"]
// Also takes short names (Gen 1), one chapter books and small spelling mistakes.
// Gives { b, c, v } or null when it is not a place.
import { editDistance } from "./spelling.js";

export function parseReference(query, books, text) {
  const match = query.match(/^\s*([1-3]?\s*[a-z][a-z ]*?)\.?\s*(\d+)(?:\s*[:.]\s*(\d+))?\s*$/i);
  if (!match) return null;
  const tidy = s => s.toLowerCase().replace(/\s/g, "").replace(/^psalm$/, "psalms");
  const name = tidy(match[1]);
  let b = books.findIndex(n => tidy(n) === name);
  if (b < 0) b = books.findIndex(n => tidy(n).startsWith(name));
  if (b < 0 && name.length > 2) {          // a misspelled book name, such as "Jhon"
    let best = 3;
    books.forEach((n, i) => {
      const t = tidy(n), d = editDistance(name, t, name.length < 5 ? 1 : 2);
      if (d < best && d <= (name.length < 5 ? 1 : 2)) { best = d; b = i; }
    });
  }
  const c = match[2] - 1, v = match[3] ? match[3] - 1 : undefined;
  if (b < 0 || !text[b][c] || (v !== undefined && text[b][c][v] === undefined)) return null;
  return { b, c, v };
}
