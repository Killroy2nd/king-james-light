// [PART: WHAT A SEARCH IS LOOKING FOR]
// Turns the typed words into a plan: old forms (you = thee), word endings,
// related words, and the nearest real word for a spelling mistake.
// "text" is always text[book][chapter][verse].
import { plain, clean } from "./markup.js";
import { editDistance } from "./spelling.js";
import { RELATED, OLD_SAME, AS_PRINTED } from "./related-words.js";

export const WORD = /[\p{L}\p{M}'\u2019\u00e6\u00c6]+/gu;
export const NO_SPACES = /[\u3040-\u30ff\u3400-\u9fff]/;       // Chinese and Japanese
export const tokens = text => [...text.matchAll(WORD)].map(m => ({ at: m.index, end: m.index + m[0].length, w: clean(m[0]).replace(/^'+|'+$/g, "") }));

let vocabFor, vocab;
export function wordCounts(text) {
  if (vocabFor !== text) {
    vocabFor = text; vocab = new Map();
    text.forEach(b => b.forEach(c => c.forEach(v => tokens(plain(v)).forEach(t => vocab.set(t.w, (vocab.get(t.w) || 0) + 1)))));
  }
  return vocab;
}

/* The nearest real word to a misspelled one */
export function fixSpelling(word, text) {
  if (AS_PRINTED[word] && wordCounts(text).has(AS_PRINTED[word])) return AS_PRINTED[word];
  const known = wordCounts(text);
  if (word.length < 3 || known.has(word) || familyOf(word) || OLD_SAME.some(g => g.split(" ").includes(word))) return word;
  for (const k of known.keys()) if (k.startsWith(word)) return word;     // half-typed word
  const limit = word.length <= 4 ? 1 : 2;
  let best = word, score = Infinity;
  known.forEach((count, k) => {
    const d = editDistance(word, k, limit);
    if (d > limit) return;
    const sameLetters = [...word].sort().join("") === [...k].sort().join("");
    const s = d * 100 - (sameLetters ? 30 : 0) - (k[0] === word[0] ? 20 : 0) - Math.log(count) * 5;
    if (s < score) { score = s; best = k; }
  });
  return best;
}

export const familyOf = word => {
  for (const group of RELATED) {
    const families = group.split("|").map(f => f.split(" ").map(x => x.replace(/_/g, " ")));
    const mine = families.find(f => f.includes(word));
    if (mine) return { mine, others: families.filter(f => f !== mine).flat() };
  }
  return null;
};

/* What a search is looking for: the forms accepted at each place in the phrase */
export function searchPlan(query, related, fix, text) {
  const wanted = clean(query);
  if (NO_SPACES.test(wanted)) return { plain: wanted };
  const typed = tokens(query).map(t => t.w).filter(Boolean);
  if (!typed.length) return { plain: wanted };
  const words = fix ? typed.map(w => fixSpelling(w, text)) : typed;
  const known = wordCounts(text);
  const places = words.map((w, i) => {
    const family = familyOf(w), same = OLD_SAME.find(g => g.split(" ").includes(w));
    const own = new Set(same ? same.split(" ") : family ? family.mine : [w]);
    if (!family && !same && known.has(w)) ["s", "es", "'s", "ed", "d", "eth", "est", "th", "st", "ing"].forEach(end => own.add(w + end));
    const prefix = !family && !same && !known.has(w) && i === words.length - 1 ? w : null;
    const extra = new Set(related && family ? family.others : []);
    return { own, extra, prefix };
  });
  return { places, words, fixed: words.join(" ") !== typed.join(" ") ? words.join(" ") : null,
    also: [...new Set(places.flatMap(p => [...p.extra]))] };
}
