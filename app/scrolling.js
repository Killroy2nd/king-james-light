// [PART: SCROLLING THROUGH THE BIBLE]
// Chapters follow one another down the page; more are fetched at both ends.

const scrolling = () => settings.turning === "scroll";
let CHAPTERS = [];                       // every chapter in order, as [book, chapter]
let range = null;                        // first and last chapter now on the page
const indexOf = (b, c) => CHAPTERS.findIndex(x => x[0] === b && x[1] === c);
const currentBlock = () => $("page").querySelector(`.chapter[data-b="${pos.b}"][data-c="${pos.c}"]`);
const topEdge = () => barsAway ? 0 : document.querySelector("header").offsetHeight;
const bottomEdge = () => barsAway ? innerHeight : innerHeight - document.querySelector("nav").offsetHeight;

function listChapters() { CHAPTERS = TEXT.flatMap((book, b) => book.map((_, c) => [b, c])); }

/* Makes one chapter block the "current" one, so taps and tools act on it */
function activate(block) {
  if (!block) return;
  const b = Number(block.dataset.b), c = Number(block.dataset.c);
  if (pos.b === b && pos.c === c && block.querySelector(".verse[id]")) return;
  $("page").querySelectorAll(".verse[id]").forEach(v => v.removeAttribute("id"));
  block.querySelectorAll(".verse").forEach(v => v.id = "v" + v.dataset.v);
  pos = { b, c };
  remember("pos", pos);
  showWhere(b, c);
}

function scrollToChapter() {
  const block = currentBlock();
  setBars(false);
  if (block) window.scrollTo(0, Math.max(0, block.getBoundingClientRect().top + scrollY - topEdge() - 8));
}

/* Called as you scroll: follow along and fetch more chapters at both ends */
function followScroll() {
  if (!scrolling() || view !== "read" || !range || draft) return;
  const flow = $("page").firstElementChild;
  if (!flow) return;
  if (selected === null) {
    const line = topEdge() + 60;
    activate([...flow.children].find(x => x.classList.contains("chapter") && x.getBoundingClientRect().bottom > line));
  }
  if (range.hi < CHAPTERS.length - 1 && flow.getBoundingClientRect().bottom < innerHeight * 3) {
    flow.append(drawChapter(...CHAPTERS[++range.hi]));
  }
  if (range.lo > 0 && flow.getBoundingClientRect().top > -innerHeight) {
    const block = drawChapter(...CHAPTERS[--range.lo]), before = document.documentElement.scrollHeight;
    flow.prepend(block);
    window.scrollBy(0, document.documentElement.scrollHeight - before);
    scrollMark = scrollWas = scrollY;            // that was not a finger
  }
}
