// [PART: CHOOSING A VOICE]
// Gets the voices of a phone or computer as [{ name, lang, localService, default }] and
// puts them in a good order with names that people understand. localService means:
// it works without the internet. label: a name that is already good. quality: 100 to 500, from phones.

import { accentOf, sexOf } from "./voice-facts.js";

const code = v => v.lang.replace("_", "-").toLowerCase();
const short = lang => lang.slice(0, 2).toLowerCase();

/* The voices for a language, best first: without internet, then the same country, then the usual one */
export function voicesFor(voices, lang) {
  const worth = v => (v.localService !== false ? 4 : 0) + (code(v) === lang.toLowerCase() ? 2 : 0) + (v.default ? 1 : 0);
  return voices.filter(v => short(code(v)) === short(lang)).sort((a, z) => worth(z) - worth(a));
}

/* The voice to speak with: the chosen one if it is there, otherwise the best that works
   without the internet. One that needs the internet is never taken unasked. null = none */
export function pickVoice(voices, lang, wanted) {
  const fits = voicesFor(voices, lang);
  return fits.find(v => v.name === wanted) || fits.find(v => v.localService !== false) || null;
}

/* How good a phone says a voice is (100 to 500). Browsers do not tell */
const goodness = v => v.quality >= 500 ? "best quality" : v.quality >= 400 ? "high quality" : v.quality > 0 && v.quality < 300 ? "simple quality" : /\bnatural\b/i.test(v.name) || /^(piper|pocket)-/.test(v.name) ? "natural" : "";

/* A list for people: [{ name, title, accent, sex, offline, quality, own }], in groups by accent.
   name is the code. "en-us-x-iol-local" and "en-us-x-iol-network" are the same speaker, so they get the same number.
   own = what the person wrote: { code: { name, sex } } */
export function describeVoices(voices, lang, own = {}) {
  const list = voicesFor(voices, lang).map(v => {
    const mine = own[v.name] || {}, coded = /-x-|-language|-(local|network)$|SMT[a-z]\d\d/i.test(v.name);
    return { name: v.name, accent: accentOf(v.lang), sex: mine.sex || sexOf(v), offline: v.localService !== false, quality: goodness(v), own: !!(mine.name || mine.sex), given: mine.name || "",
      real: coded ? "" : (v.label || v.name).replace(/^Microsoft (\w+?)(Multilingual)?\b.*/, "$1").replace(/ \((natural|simple system voice).*/, ""), speaker: v.name.replace(/-(local|network)$/, "") };
  });
  // numbers go by the code, so a voice keeps its number whatever the filter shows
  const kinds = {};
  for (const v of [...list].sort((a, z) => a.speaker < z.speaker ? -1 : a.speaker > z.speaker ? 1 : 0)) {
    if (v.real) continue;
    const kind = kinds[v.accent + "|" + v.sex] ||= [];
    if (!kind.includes(v.speaker)) kind.push(v.speaker);
  }
  for (const v of list) {
    const kind = kinds[v.accent + "|" + v.sex], who = v.sex || "voice";
    v.title = v.given || v.real || `${v.accent} ${who}${kind.length > 1 ? " " + (kind.indexOf(v.speaker) + 1) : ""}`.trim().replace(/^./, c => c.toUpperCase());
  }
  const first = ["American", "British"], place = v => first.includes(v.accent) ? first.indexOf(v.accent) : v.accent ? 2 : 3;
  return list.sort((a, z) => place(a) - place(z) || a.accent.localeCompare(z.accent) || z.offline - a.offline || a.title.localeCompare(z.title, "en", { numeric: true }));
}

/* The line below the name */
export const voiceLine = v => [v.real || v.given ? [v.accent, v.sex].filter(Boolean).join(" ") : "", v.offline ? "works offline" : "needs internet", v.quality].filter(Boolean).join("\u00a0\u00b7 ").replace(/^./, c => c.toUpperCase());
