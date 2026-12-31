// [TOOL: WHAT GOES INTO WHICH APP]
// edition.json lists the "features" of an app. The parts carry small signs:
//   a line that ends in  @ maps        is only used when "maps" is in the list
//   a line that ends in  @ !maps       is only used when it is NOT in the list
//   @begin maps ... @end               the same for several lines
// (inside the comment signs of the file: //  <!-- -->  or  /* */ )
// What is not in the list does not get into the app at all: no code, no button.
"use strict";

const SIGN = /[ \t]*(?:\/\/|<!--|\/\*)@(begin |end| )(!?)(\w*)[ \t]*(?:-->|\*\/)?[ \t]*$/;

/** Keeps only the lines that belong to these features */
function pick(words, features) {
  let out = [], keep = true, open = false;
  for (const line of words.split("\n")) {
    const sign = line.match(SIGN);
    if (!sign) { if (keep) out.push(line); continue; }
    const [, kind, not, name] = sign, wanted = features.includes(name) !== (not === "!");
    if (kind === "begin ") { if (open) throw new Error("@begin inside @begin: " + line); open = true; keep = wanted; }
    else if (kind === "end") { if (!open) throw new Error("@end without @begin"); open = false; keep = true; }
    else if (keep && wanted) out.push(line.replace(SIGN, ""));
  }
  if (open) throw new Error("@begin without @end");
  return out.join("\n");
}

/* Words that promise a feature. If the feature is not in an app, none of them may
   stand anywhere a person can read it: page, settings, tour, README, release notes. */
const PROMISES = {
  aloud: /read(ing|s)? (it )?aloud|\blisten|\bhear\b|\bvoices?\b/i,
  audiofile: /audio|sound file/i,
  favorites: /favou?rite/i,
  compare: /\bcompar(e|ing|ison)|side by side/i,
  editions: /\beditions\b|1611|1769|hebrew|greek|translation|other languages|chinese|japanese|spanish|german|french|korean/i,
  words: /dictionar|old words/i,
  maps: /\bmaps?\b/i,
  red: /red letter|words of jesus|\bin red\b/i,
  fine: /candle|gilt|ribbon|title pages?/i,
  holiday: /holiday|christmas|easter|decoration/i,
  thump: /thump|high score|\bgame\b/i,
  inside: /inside (front )?cover|belongs to/i,
  cloud: /cloud|your account/i
};

/** All words of a program that a person could see: the texts in quotes */
const quoted = program => [...program.replace(/^\s*\/\/.*$/gm, "").matchAll(/"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map(m => m[1] ?? m[2]).filter(t => /[a-z]{3}/i.test(t));
/** All words of a page that a person could see: text, labels, hints, title, description */
const shown = page => [page.replace(/<!--[\s\S]*?-->|<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " "), ...[...page.matchAll(/(?:aria-label|placeholder|title|alt|content)="([^"]*)"/g)].map(m => m[1])];

/** Finds promises of things that are not in the app. texts = { name: [texts] } */
function brokenPromises(features, texts) {
  const found = [];
  for (const [feature, words] of Object.entries(PROMISES)) if (!features.includes(feature))
    for (const [name, list] of Object.entries(texts)) for (const t of list) { const m = t.match(words); if (m) found.push(`${name}: "${t.slice(Math.max(0, m.index - 30), m.index + 40).trim()}" speaks of "${feature}", which is not in this app`); }
  return found;
}

module.exports = { pick, PROMISES, quoted, shown, brokenPromises };
