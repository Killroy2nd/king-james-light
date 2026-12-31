// [PART: HIGHLIGHTS AND UNDERLINES ON THE PAGE]
// One mark per verse: { type:"span", kind:"hl"|"ul", b, c, v, s, e, q, color, text, g, t }
// s and e count letters in the verse, q is what they cover and g ties
// together everything drawn for one note.

let spanIndex = new Map();
function indexSpans() {
  spanIndex = new Map();
  for (const [id, m] of Object.entries(marks)) {
    if (m.type !== "span") continue;
    const key = `${m.b}-${m.c}-${m.v}`;
    if (!spanIndex.has(key)) spanIndex.set(key, []);
    spanIndex.get(key).push({ ...m, id });
  }
}

/* Draws the marks over one verse's words */
function decorate(words, list) {
  words.querySelectorAll(".mk").forEach(x => x.replaceWith(...x.childNodes));
  words.normalize();
  const text = words.textContent;
  const found = list.map(m => ({ m, at: place(text, m) })).filter(x => x.at).sort((a, z) => a.m.t - z.m.t);
  if (!found.length) return;
  const walker = document.createTreeWalker(words, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  let start = 0;
  for (const node of nodes) {
    const end = start + node.data.length;
    const cuts = [...new Set([start, end, ...found.flatMap(x => x.at).filter(n => n > start && n < end)])].sort((a, z) => a - z);
    const parts = cuts.slice(0, -1).map((a, i) => {
      const bit = node.data.slice(a - start, cuts[i + 1] - start);
      const here = found.filter(x => x.at[0] <= a && x.at[1] >= cuts[i + 1]).map(x => x.m);
      if (!here.length) return bit;
      const color = here.filter(m => m.kind === "hl").pop(), line = here.filter(m => m.kind === "ul").pop();
      const wrap = el("span", "mk" + (color ? " hl-" + color.color : "") + (line ? " ul" : ""), bit);
      if (line) wrap.dataset.g = line.g;
      return wrap;
    });
    node.replaceWith(...parts);
    start = end;
  }
}

const wordsIn = block => [...block.querySelectorAll(".words")];
function redecorate(block, extra = [], hidden = null) {
  indexSpans();
  const b = Number(block.dataset.b), c = Number(block.dataset.c);
  wordsIn(block).forEach(words => {
    const v = Number(words.dataset.v);
    let list = spanIndex.get(`${b}-${c}-${v}`) || [];
    if (hidden) list = list.flatMap(m => m.kind === hidden.kind ? cutAway(m, hidden.ranges.find(r => r.v === v), words.textContent) : [m]);
    decorate(words, [...list, ...extra.filter(m => m.v === v)]);
  });
}
