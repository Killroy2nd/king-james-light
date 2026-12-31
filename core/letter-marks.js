// [PART: MARKS ON EXACT LETTERS]
// A highlight or underline is kept as { s, e, q }: from letter s to letter e, and the
// words q it covers. In another edition the same words are looked for again.

/* Where a mark sits in this wording, or nowhere if the words are not here */
export function place(text, m) {
  if (text.slice(m.s, m.e) === m.q) return [m.s, m.e];
  const i = text.indexOf(m.q);
  return i < 0 ? null : [i, i + m.q.length];
}

/* What is left of a mark after erasing the range r */
export function cutAway(m, r, text) {
  const at = r && place(text, m);
  if (!at || at[1] <= r.s || at[0] >= r.e) return [m];
  return [[at[0], r.s], [r.e, at[1]]].filter(([s, e]) => e > s && text.slice(s, e).trim())
    .map(([s, e]) => ({ ...m, s, e, q: text.slice(s, e) }));
}
