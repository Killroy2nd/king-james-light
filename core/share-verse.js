// [PART: A VERSE AS A MESSAGE]
// The words, your own few words, and where they stand. copyText puts text on the clipboard.
import { plain } from "./markup.js";

/* verses = the chapter's list of verses; from and to count from 0; where = "John 3:16" */
export function verseMessage({ verses, from, to, where, source, own }) {
  const lines = [];
  for (let v = from; v <= to; v++) {
    const words = plain(verses[v] || "").replace(/\u00b6\s*/g, "").trim();
    if (words) lines.push((to > from ? `${v + 1} ` : "") + words);
  }
  return { subject: where, body: (own ? own + "\n\n" : "") + (lines.join("\n") || "(not translated yet)") + `\n\n${where} (${source})` };
}

export function copyText(body) {
  const byHand = () => {
    const box = document.createElement("textarea");
    box.value = body; box.readOnly = true; box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.append(box);
    box.select(); box.setSelectionRange(0, body.length);
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  };
  if (!navigator.clipboard) return Promise.resolve(byHand());
  return navigator.clipboard.writeText(body).then(() => true, byHand);
}
