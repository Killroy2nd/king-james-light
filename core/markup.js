// [PART: THE MARKS INSIDE A VERSE]
// In the stored text [ ] stands around words printed in italics (added by the
// translators) and { } around the words of Jesus (red letters).
// These functions read those marks. They never change a word.

/* The words only, with the marking characters taken out */
export const plain = s => s.replace(/[\[\]{}]/g, "");

/* Cut a verse into pieces, each knowing if it is italic and/or red */
export function pieces(s) {
  const out = [];
  let italic = false, red = false;
  for (const part of s.split(/([\[\]{}])/)) {
    if (part === "[") italic = true;
    else if (part === "]") italic = false;
    else if (part === "{") red = true;
    else if (part === "}") red = false;
    else if (part) out.push({ text: part, italic, red });
  }
  return out;
}

/* The words only, on one line and without the paragraph sign: for comparing */
export const bare = s => plain(s).replace(/\u00b6/g, "").replace(/\s+/g, " ").trim();

/* Lets "Caesar" find "C\u00e6sar" and a straight ' find a curly one */
export const clean = s => plain(s).toLowerCase().replace(/\u05be/g, " ").replace(/[\u0591-\u05c7]/g, "").replace(/\u2019/g, "'").replace(/\u00e6/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/* "John 3:16". All numbers start at 0, so John 3:16 is book 42, chapter 2, verse 15 */
export function nameOf(books, b, c, v) { return `${books[b]} ${c + 1}` + (v === undefined ? "" : `:${v + 1}`); }
