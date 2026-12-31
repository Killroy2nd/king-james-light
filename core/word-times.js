// [PART: WHEN EACH WORD IS SPOKEN]
// Many voices tell which word they say. Some do not. Then the time is worked out from the
// length of the words and the pauses at commas and stops, and set right at every verse.

import { wordSpots } from "./spoken-words.js";

const PAUSE = { ",": 4, ";": 6, ":": 6, ".": 9, "?": 9, "!": 9 };

/* { total, words: [{ from, to, begin }] }. Begin and total are counted in "letters of time" */
export function wordPlan(say) {
  let total = 0;
  const words = wordSpots(say).map(([from, to], i, all) => {
    const begin = total, last = say.slice(from, to).match(/[,;:.?!]/)?.[0];
    const letters = [...say.slice(from, to)].length;
    total += (/[\u3040-\u9fff]/.test(say[from]) ? 3 * letters : letters) + 1.5 + (i < all.length - 1 ? PAUSE[last] || 0 : 0);
    return { from, to, begin };
  });
  return { total, words };
}

/* The word that is due after this many letters of time */
export function wordDue(plan, letters) {
  let due = null;
  for (const w of plan.words) { if (w.begin > letters) break; due = w; }
  return due;
}

/* Letters a second for the next verse, learned from the verse that has just ended */
export function learnPace(pace, total, seconds) {
  if (total < 25 || seconds < .5) return pace;             // too short to learn from
  return Math.min(60, Math.max(4, pace * .4 + total / seconds * .6));
}
