// [PART: THE HIGHLIGHTER AND THE UNDERLINE PEN]
// Drag over the words; the marks follow your finger, letter by letter.

let pen = null;                  // "hl", "ul" or null
let stroke = null;               // the drag happening now
let session = null;              // the underlines drawn since the pen was picked up
let erasing = false;

/* Which letter is under the finger */
function letterAt(x, y) {
  let node, offset;
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y);
    if (p) { node = p.offsetNode; offset = p.offset; }
  } else {
    const r = document.caretRangeFromPoint?.(x, y);
    if (r) { node = r.startContainer; offset = r.startOffset; }
  }
  if (!node || node.nodeType !== 3) return null;
  const words = node.parentElement.closest("#page .words");
  if (!words) return null;
  const walker = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
  while (walker.nextNode() && walker.currentNode !== node) offset += walker.currentNode.data.length;
  return { words, offset };
}

/* The stretch of each verse between where the drag began and where it is */
function strokeRanges() {
  const list = wordsIn(stroke.block);
  let a = [list.indexOf(stroke.from.words), stroke.from.offset], z = [list.indexOf(stroke.to.words), stroke.to.offset];
  if (z[0] < a[0] || (z[0] === a[0] && z[1] < a[1])) [a, z] = [z, a];
  const out = [];
  for (let i = a[0]; i <= z[0] && i >= 0; i++) {
    const text = list[i].textContent;
    let s = i === a[0] ? a[1] : 0, e = i === z[0] ? z[1] : text.length;
    while (s < e && /\s/.test(text[s])) s++;
    while (e > s && /\s/.test(text[e - 1])) e--;
    if (e > s) out.push({ v: Number(list[i].dataset.v), s, e, q: text.slice(s, e) });
  }
  return out;
}

function preview() {
  if (!stroke) return;
  const ranges = strokeRanges(), b = Number(stroke.block.dataset.b), c = Number(stroke.block.dataset.c);
  if (erasing) return redecorate(stroke.block, [], { kind: pen, ranges });
  redecorate(stroke.block, ranges.map(r => ({ ...r, b, c, kind: pen, color: settings.pen, g: session?.g || "new", t: Infinity })));
}

function commit() {
  const ranges = strokeRanges(), b = Number(stroke.block.dataset.b), c = Number(stroke.block.dataset.c), block = stroke.block;
  const texts = new Map(wordsIn(block).map(w => [Number(w.dataset.v), w.textContent]));
  indexSpans();
  if (erasing || pen === "hl") {             // a new color replaces the one under it
    for (const r of ranges) {
      for (const m of spanIndex.get(`${b}-${c}-${r.v}`) || []) {
        if (m.kind !== pen) continue;
        const left = cutAway(m, r, texts.get(r.v));
        if (left.length === 1 && left[0] === m) continue;
        setMark(m.id, null);
        left.forEach(({ id, ...piece }) => setMark(spanId(piece), piece));
      }
    }
  }
  if (!erasing) {
    const g = pen === "ul" ? (session ||= { g: newGroup(), made: false }).g : newGroup();
    for (const r of ranges) {
      const mark = { type: "span", kind: pen, b, c, v: r.v, s: r.s, e: r.e, q: r.q, color: pen === "hl" ? settings.pen : "", text: "", g, t: Date.now() };
      setMark(spanId(mark), mark);
      if (pen === "ul") session.made = true;
    }
  }
  redecorate(block);
}

const nearEdge = () => {
  if (!stroke || isSpread()) return;
  const speed = stroke.y > bottomEdge() - 70 ? 7 : stroke.y < topEdge() + 50 ? -7 : 0;
  if (!speed) return;
  window.scrollBy(0, speed);
  extend(stroke.x, stroke.y);
};
function extend(x, y) {
  const to = letterAt(x, y);
  if (!to || to.words.closest(".chapter") !== stroke.block) return;
  if (to.words === stroke.to.words && to.offset === stroke.to.offset) return;
  const from = { words: stroke.from.words, offset: stroke.from.offset };
  stroke.from = from;
  stroke.to = to;
  preview();                 // redraws text nodes, so keep verse and offset only
}
function endStroke(keep) {
  if (!stroke) return;
  clearInterval(stroke.timer);
  if (keep) commit(); else redecorate(stroke.block);
  stroke = null;
}

function setPen(kind) {
  endStroke(false);
  const was = pen;
  pen = was === kind ? null : kind;
  erasing = false;
  stopPlacing();
  deselect();
  document.body.classList.toggle("penning", !!pen);
  drawTabs();
  $("penBar").hidden = !pen;
  $("penColors").hidden = pen !== "hl";
  $("penErase").classList.remove("on");
  $("penHint").textContent = pen === "hl" ? "Drag over the words to highlight." : "Drag under the words for your note.";
  if (was === "ul" && session) {             // the underline pen was put down: ask for the note
    const { g, made } = session;
    session = null;
    if (made && groupOf(g).length) openNote(g, true);
  }
}
