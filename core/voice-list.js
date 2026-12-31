// [PART: CHOOSING A VOICE]
// Gets the voices of a phone or computer as [{ name, lang, localService, default }] and
// puts them in a good order with names that people understand. localService means:
// it works without the internet. label: a name that is already good.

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

/* [{ name, label }] for a list. Phones call a voice "en-us-x-iol-local"; people read "United States 1" */
export function voiceLabels(voices, lang) {
  const count = {};
  return voicesFor(voices, lang).map(v => {
    const land = code(v).split("-").find((x, i) => i && /^[a-z]{2}$/.test(x));
    if (v.label) return { name: v.name, label: v.label };
    let nice = v.name;
    if (/^[a-z]{2,3}[-_][a-z]{2}\b.*(x-|language|local|network)/i.test(v.name)) {
      let country = land ? land.toUpperCase() : "Voice";
      try { if (land) country = new Intl.DisplayNames(["en"], { type: "region" }).of(land.toUpperCase()); } catch (e) {}
      nice = `${country} ${count[country] = (count[country] || 0) + 1}`;
    }
    return { name: v.name, label: nice + (v.localService !== false ? " (works offline)" : " (needs internet)") };
  });
}
