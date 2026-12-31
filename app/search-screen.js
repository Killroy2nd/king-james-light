// [PART: THE SEARCH SCREEN]
// Type words or a place. The searching itself is in core/search-*.js.

/* Text with the found words marked */
function marked(node, text, spans) {
  let done = 0;
  spans.forEach(([a, b]) => {
    if (a < done) return;
    node.append(text.slice(done, a), el("mark", "found", text.slice(a, b)));
    done = b;
  });
  node.append(text.slice(done));
  return node;
}

/* Marks the found words in the verse on the page */
function markOnPage(v, plan, anyOrder) {
  const verse = $("v" + v);
  if (!verse) return;
  const walker = document.createTreeWalker(verse, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) if (!walker.currentNode.parentElement.closest("sup, .num, .note")) nodes.push(walker.currentNode);
  const whole = nodes.map(n => n.data).join("");
  const hit = findIn(whole, plan, anyOrder);
  if (!hit) return;
  let start = 0;
  nodes.forEach(node => {
    const end = start + node.data.length;
    const mine = hit.spans.filter(([a, b]) => a < end && b > start).map(([a, b]) => [Math.max(a, start) - start, Math.min(b, end) - start]);
    if (mine.length) {
      const piece = marked(document.createDocumentFragment(), node.data, mine);
      node.replaceWith(piece);
    }
    start = end;
  });
}

function runSearch(fix = true) {
  const query = $("search").value.trim();
  if (!query) return;
  const ref = parseReference(query, BOOKS, TEXT);
  if (fix) keepSearch(query);
  $("searchHome").hidden = true;
  if (ref) { $("resultsTitle").textContent = $("resultsList").textContent = ""; goTo(ref.b, ref.c, ref.v); return; }

  if (waitForText(() => runSearch(fix))) { $("resultsTitle").textContent = "Opening the text..."; return; }
  const plan = searchPlan(query, $("searchRelated").checked, fix, TEXT);
  let { exact, related } = searchText(TEXT, plan, false), loose = false;
  if (!exact.length && !related.length && plan.places && plan.places.length > 1) { loose = true; ({ exact, related } = searchText(TEXT, plan, true)); }

  const title = $("resultsTitle"), list = $("resultsList");
  list.textContent = "";
  title.textContent = "";
  if (plan.fixed) {
    title.append(`Showing results for "${plan.fixed}". `);
    const back = el("button", "linkish", `Search for "${query}" instead`);
    back.onclick = () => runSearch(false);
    title.append(back, el("br"));
  }
  const count = n => n + (n === 1 ? " verse" : " verses");
  const shown = plan.fixed || query;
  title.append(loose ? `No verse has that exact phrase. ${count(related.length)} with all of those words.`
    : `${count(exact.length)} with "${shown}"` + (related.length ? `, and ${count(related.length)} with related words.` : "."));

  const addGroup = (heading, found) => {
    if (!found.length) return;
    if (heading) list.append(el("h3", "", heading));
    const box = el("div"), more = el("button", "morebtn", "Show more");
    let at = 0;
    const next = () => {
      found.slice(at, at += 100).forEach(r => {
        const button = el("button", "item", reference(r.b, r.c, r.v));
        button.append(marked(el("small"), r.text, r.spans));
        button.onclick = () => { goTo(r.b, r.c, r.v); markOnPage(r.v, plan, r.anyOrder); };
        box.append(button);
      });
      more.hidden = at >= found.length;
    };
    more.onclick = next;
    list.append(box, more);
    next();
  };
  if (related.length && !loose) {
    const jump = el("button", "linkish", "Jump to related words");
    title.append(" ");
    if (exact.length > 20) { title.append(jump); jump.onclick = () => list.querySelectorAll("h3")[1].scrollIntoView(); }
    addGroup(exact.length ? "Your words" : "", exact);
    addGroup("Related: " + usedWords(related).join(", "), related);
  } else addGroup("", loose ? related : exact);
}

/* A button in a list that jumps somewhere */
function jumpButton(title, detail, jump) {
  const button = el("button", "item", title);
  button.append(el("small", "", detail));
  button.onclick = jump;
  return button;
}
