// [PART: PDF: FIT WORDS INTO LINES]
// Knows how wide every letter of the Times fonts is and breaks text into lines,
// so italic and red words can stand beside ordinary ones.
import { pieces } from "./markup.js";

/* Letter widths (per 1000) for characters 32..126 of the three Times fonts */
export const WIDTHS = {
  R: "250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541".split(",").map(Number),
  B: "250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,444,389,333,556,500,722,500,500,444,394,220,394,520".split(",").map(Number),
  I: "250,333,420,500,500,833,778,214,333,333,500,675,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,675,675,675,500,920,611,611,667,722,611,611,722,722,333,444,667,556,833,667,722,611,722,611,500,556,722,611,833,611,556,556,389,278,389,422,500,333,500,500,444,500,444,278,500,500,278,278,444,278,722,500,500,500,500,389,389,278,500,444,667,444,444,389,400,275,400,541".split(",").map(Number)
};

/* PDF's built-in fonts only know Western characters; swap or replace the rest */
export function printable(s) {
  return s.replace(/[\u0101\u0113\u014d\u016b]/g, ch => ch.normalize("NFD")[0]).replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
          .replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...")
          .replace(/[^\n\x20-\x7E\xA0-\xFF]/g, "?");
}

export function textWidth(s, font, size) {
  let w = 0;
  for (const ch of s) w += ch === "\u00e6" ? 667 : ch === "\u00c6" ? 889 : WIDTHS[font][ch.charCodeAt(0) - 32] || 500;
  return w * size / 1000;
}

/* Break a paragraph into lines no wider than "width". A line is a list of
   runs, so that italic and red words can sit beside ordinary ones. */
export function wrap(s, font, size, width, red) {
  const lines = [];
  for (const block of s.split("\n")) {
    // 1. cut into words, each word made of one or more styled runs
    const words = [[]];
    for (const p of pieces(block)) {
      const style = { font: p.italic ? "I" : font, red: red && p.red };
      printable(p.text).split(" ").forEach((bit, i) => {
        if (i) words.push([]);
        if (bit) words[words.length - 1].push({ text: bit, ...style });
      });
    }
    // 2. fill the lines
    let line = [], used = 0;
    const space = textWidth(" ", font, size);
    const newLine = () => { lines.push(line); line = []; used = 0; };
    for (const word of words) {
      if (!word.length) continue;
      const wide = word.reduce((n, r) => n + textWidth(r.text, r.font, size), 0);
      if (line.length && used + space + wide > width) newLine();
      if (wide > width) {                              // one giant word: cut it up
        for (const run of word) for (const ch of run.text) {
          const w = textWidth(ch, run.font, size);
          if (used + w > width) newLine();
          line.push({ ...run, text: ch }); used += w;
        }
        continue;
      }
      if (line.length) { line.push({ ...word[0], text: " " }); used += space; }
      line.push(...word); used += wide;
    }
    lines.push(line);
  }
  return lines;
}
