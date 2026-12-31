// [PART: PDF: LAY OUT THE BIBLE]
// Two columns on US Letter paper (612 x 792 points), like a printed Bible, or one
// column for a few verses to send. "from" says what to print:
// { text, books, heads, subs, red, pos: { b, c }, source, noteOn(b,c,v), colorOn(b,c,v), pinsOn(b,c,v) }
import { nameOf } from "./markup.js";
import { textWidth, wrap } from "./pdf-lines.js";
import { pdfFile } from "./pdf-file.js";

export function buildPdf(from, scope, size, withMarks, pick) {
  const { text: all, books: names, heads, subs, pos } = from;
  const W = 612, H = 792, MARGIN = 50, GUTTER = 24;
  const COL = pick ? W - 2 * MARGIN : (W - 2 * MARGIN - GUTTER) / 2, LEAD = size * 1.3, TOP = H - 66, BOTTOM = 48;
  const RGB = { yellow: "1 .9 .43", green: ".73 .91 .63", blue: ".67 .84 1", pink: "1 .75 .83", purple: ".86 .77 1" };
  const pages = [];
  let ops = "", col = 0, y = TOP, head = "";

  const esc = s => s.replace(/[\\()]/g, "\\$&");
  const write = (s, font, sz, x, yy) => ops += `BT /${font} ${sz} Tf ${x.toFixed(1)} ${yy.toFixed(1)} Td (${esc(s)}) Tj ET\n`;

  function finishPage() {
    if (!ops) return;
    const number = String(pages.length + 1);
    write(head, "I", 9, MARGIN, H - 40);
    write(number, "R", 9, W / 2 - textWidth(number, "R", 9) / 2, 28);
    pages.push(ops);
    ops = ""; col = 0; y = TOP;
  }
  /* Make sure "height" points still fit; if not, go to next column or page */
  function room(height) {
    if (y - height >= BOTTOM) return;
    if (col === 0 && !pick) { col = 1; y = TOP; } else finishPage();
  }
  const x = () => MARGIN + col * (COL + GUTTER);

  function paragraph(s, font, sz, color, indent) {
    for (const line of wrap(s, font, sz, COL - indent, from.red)) {
      room(sz * 1.3);
      y -= sz * 1.3;
      const wide = line.reduce((n, r) => n + textWidth(r.text, r.font, sz), 0);
      if (color) ops += `${RGB[color]} rg ${x() - 2} ${(y - sz * .28).toFixed(1)} ${(wide + 4).toFixed(1)} ${(sz * 1.3).toFixed(1)} re f 0 g\n`;
      let at = x() + indent;
      for (const r of line) {
        if (r.red) ops += ".65 .07 .12 rg\n";
        write(r.text, r.font, sz, at, y);
        if (r.red) ops += "0 g\n";
        at += textWidth(r.text, r.font, sz);
      }
    }
  }
  function extra(label, text) {          // a note or pin, indented
    y -= 3;
    paragraph(label, "B", size * .75, "", 12);
    paragraph(text.replace(/[\[{]/g, "(").replace(/[\]}]/g, ")"), "I", size * .85, "", 12);
    y -= 4;
  }
  function pinsFor(b, c, v) {
    if (withMarks) from.pinsOn(b, c, v).forEach(words => extra("Pinned note", words));
  }

  const books = scope === "bible" ? all.map((_, i) => i) : [pick ? pick.b : pos.b];
  for (const b of books) {
    finishPage();
    const chapters = pick ? [pick.c] : scope === "chapter" ? [pos.c] : all[b].map((_, i) => i);
    for (const c of chapters) {
      head = pick ? pick.source : nameOf(names, b, c) + "  -  " + from.source;
      room(LEAD * 4);
      y -= size * 2;
      const title = pick ? pick.title : (b === 18 ? "PSALM " : names[b].toUpperCase() + " ") + (c + 1);
      write(title, "B", size * 1.15, x() + (COL - textWidth(title, "B", size * 1.15)) / 2, y);
      y -= size * .6;
      if (pick?.own) { paragraph(pick.own.replace(/[\[{]/g, "(").replace(/[\]}]/g, ")"), "I", size, "", 0); y -= size; }
      all[b][c].forEach((words, v) => {
        if (pick && (v < pick.from || v > pick.to)) return;
        pinsFor(b, c, v);
        if (heads[`${b}-${c}-${v}`]) { y -= 4; paragraph(heads[`${b}-${c}-${v}`], "I", size * .9, "", 0); }
        const color = withMarks && from.colorOn(b, c, v);
        room(LEAD);
        head = head || nameOf(names, b, c);
        paragraph(`${v + 1}  ${words}`, "R", size, RGB[color] ? color : "", 0);
        const note = withMarks && from.noteOn(b, c, v);
        if (note) extra(`Note on verse ${v + 1}`, note);
        if (!pick && subs[`${b}-${c}-${v}`]) paragraph(subs[`${b}-${c}-${v}`], "I", size * .85, "", 0);
      });
      if (!pick) pinsFor(b, c, all[b][c].length);
    }
  }
  finishPage();
  return pdfFile(pages, W, H);
}
