// [PART: WHAT THE VOICE SAYS]
// The voice gets a copy of the verse that is easy to say. The text itself never changes.
// For every letter the voice says, "at" remembers where it stands in the printed verse,
// so the spoken word can be shown on the page.

const EASY = { "\u2019": "'", "\u00e6": "ae", "\u00c6": "Ae", "\u017f": "s", "\u00b6": "" };

/* { say, at }. before = words that are said but do not stand in the verse, such as "Psalm 23." */
export function spoken(text, before = "") {
  let say = before ? before + " " : "", next = 0;
  const at = Array(say.length).fill(-1);
  const add = (words, i, step = 0) => { for (let k = 0; k < words.length; k++) { say += words[k]; at.push(i + step * k); } };
  for (const [part] of text.matchAll(/\u00fe[et]\b|[A-Z]{2,}|[^]/g)) {
    const i = next;
    next += part.length;
    if (/^\u00fe./.test(part)) { add(part[1] === "e" ? "the" : "that", i); at[at.length - 1] = i + 1; }    // the short signs of 1611
    else if (part.length > 1) add(part[0] + part.slice(1).toLowerCase(), i, 1);        // LORD: a word, not four letters
    else if (part in EASY) add(EASY[part], i);
    else if (part !== " " || (say && !say.endsWith(" "))) add(part, i);
  }
  return { say, at };
}

/* Letters from..to of what is said, as [from, to] in the printed verse. null = not printed there */
export function onPage(at, from, to) {
  const spots = at.slice(from, to).filter(i => i >= 0);
  return spots.length ? [Math.min(...spots), Math.max(...spots) + 1] : null;
}

/* The words of a text as [from, to]. Chinese and Japanese have no spaces: there the browser cuts */
export function wordSpots(say) {
  if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(say) && typeof Intl !== "undefined" && Intl.Segmenter)
    return [...new Intl.Segmenter("ja", { granularity: "word" }).segment(say)].filter(x => x.isWordLike).map(x => [x.index, x.index + x.segment.length]);
  return [...say.matchAll(/[^\s\u05be\u2014]+/g)].filter(m => /[\p{L}\p{N}]/u.test(m[0])).map(m => [m.index, m.index + m[0].length]);
}
