// [PART: SMALL HELPERS FOR THE PAGE]
// $ finds an element by its id, el makes one, icon draws one of page/body/0-icons.html, addWords writes a verse with italics and red letters.

/* Put a verse on the page with its italics and red letters */
function addWords(parent, s) {
  for (const p of pieces(s)) {
    const node = p.italic ? el("i", "", p.text) : p.red ? el("span", "", p.text) : p.text;
    if (p.red) node.className = "jesus";
    parent.append(node);
  }
}

/* A tiny helper so we can write $("page") instead of the long version */
const $ = id => document.getElementById(id);

/* Makes a new element. Text is always set with textContent, so nothing
   typed into a note can ever run as code. */
function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

function icon(name) {
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), use = document.createElementNS(NS, "use");
  svg.setAttribute("class", "i");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}
