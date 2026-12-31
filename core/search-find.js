// [PART: FIND THE WORDS]
// Looks for a search plan in one verse, or in the whole Bible.
// Gives back the places with the exact letters, so they can be marked.
import { plain, clean } from "./markup.js";
import { tokens } from "./search-plan.js";

/* Where the search matches in one verse: a list of [start, end], and whether only related words matched */
export function findIn(text, plan, anyOrder) {
  const spans = [];
  let exact = false;
  if (plan.plain !== undefined) {
    const low = text.toLowerCase();
    if (clean(text).includes(plan.plain)) {
      for (let i = low.indexOf(plan.plain); plan.plain && i >= 0; i = low.indexOf(plan.plain, i + plan.plain.length)) spans.push([i, i + plan.plain.length]);
      return { spans, exact: true };
    }
    return null;
  }
  const list = tokens(text);
  // How many words match this place at token i: 0 for none
  const fits = (place, i, related) => {
    const w = list[i].w;
    if (place.own.has(w) || (place.prefix && w.startsWith(place.prefix))) return 1;
    if (!related) return 0;
    for (const form of place.extra) {
      const parts = form.split(" ");
      if (parts.every((p, k) => list[i + k] && list[i + k].w === p)) return parts.length;
    }
    return 0;
  };
  const phraseAt = (i, related) => {
    let at = i;
    for (const place of plan.places) {
      const n = at < list.length ? fits(place, at, related) : 0;
      if (!n) return 0;
      at += n;
    }
    return at - i;
  };
  if (anyOrder) {
    const hits = plan.places.map(p => list.map((t, i) => [i, fits(p, i, true)]).filter(x => x[1]));
    if (hits.some(h => !h.length)) return null;
    hits.flat().forEach(([i, n]) => spans.push([list[i].at, list[i + n - 1].end]));
    return { spans: spans.sort((a, b) => a[0] - b[0]), exact: false };
  }
  for (let i = 0; i < list.length; i++) {
    let n = phraseAt(i, false);
    if (n) exact = true; else n = phraseAt(i, true);
    if (n) { spans.push([list[i].at, list[i + n - 1].end]); i += n - 1; }
  }
  return spans.length ? { spans, exact } : null;
}

/* Every verse that fits the plan, exact matches apart from related ones */
export function searchText(text, plan, anyOrder) {
  const exact = [], related = [];
  text.forEach((book, b) => book.forEach((chapter, c) => chapter.forEach((words, v) => {
    const plainWords = plain(words), hit = findIn(plainWords, plan, anyOrder);
    if (hit) (hit.exact ? exact : related).push({ b, c, v, text: plainWords, spans: hit.spans, anyOrder });
  })));
  return { exact, related };
}

/* Which related words actually turned up */
export function usedWords(results) {
  const seen = new Set();
  results.forEach(r => r.spans.forEach(([a, b]) => seen.add(clean(r.text.slice(a, b)))));
  return [...seen].slice(0, 8);
}
