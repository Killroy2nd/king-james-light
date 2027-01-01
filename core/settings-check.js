// [PART: WHICH SETTINGS ARE ALLOWED]
// A backup file could hold anything. Here stands, for every setting, what may be in it. What does not fit is left out.
// A new setting needs a line here, or the tests stop: otherwise it would be missing from the backup.

export const isObject = v => !!v && typeof v === "object" && !Array.isArray(v);
const may = {
  be: v => typeof v === "boolean",
  one: (...list) => v => list.includes(v),
  from: (low, high) => v => typeof v === "number" && v >= low && v <= high,
  text: most => v => typeof v === "string" && v.length <= most,
  color: v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v),
  speed: (low, high) => v => typeof v === "string" && /^\d(\.\d+)?$/.test(v) && Number(v) >= low && Number(v) <= high,
  parts: rules => ({ rules }),                          // several parts: keeps the parts that fit
  named: (name, value) => ({ name, value })             // names that are not known before: the name and what it holds must fit
};

/* [EDIT HERE: WHAT EACH SETTING MAY BE] */
export const SETTINGS = {
  size: may.from(14, 40), font: may.one("classic", "times", "modern", "garamond", "baskerville"),
  theme: may.one("paper", "sepia", "night", "custom"), //@ !fine
  theme: may.one("paper", "sepia", "night", "custom", "candle"), //@ fine
  custom: may.parts({ bg: may.color, page: may.color, ink: may.color, accent: may.color }),
  animate: may.be, sounds: may.be, hideBars: may.be, twoPages: may.be, showCover: may.be, dropCap: may.be, runHead: may.be, titles: may.be, pinch: may.be, holdCopy: may.be,
  tap: may.named(/^[a-z]{1,20}$/i, may.be), tapOpen: may.one("double", "single", "off"), turning: may.one("swipe", "scroll"),
  fullCorner: may.one("top right", "top left", "bottom right", "bottom left"), pen: may.one("yellow", "green", "blue", "pink", "purple"),
  sendAs: may.one("text", "pdf"), related: v => v === null || may.be(v),
  tabs: may.be, tabSide: may.one("right", "left"), tabStrength: may.from(15, 100), tabWidth: may.from(10, 30), allTabs: may.be, toolButton: may.one("tab", "bubble", "none"),
  toured: may.be, tourAlways: may.be,
  cover: may.parts({ material: may.one("leather", "wood", "cloth", "metal"), color: may.color, letters: may.color, name: may.text(30) }),
  aloud: may.be, readOn: may.be, rate: may.speed(0.5, 2), pitch: may.speed(0.5, 1.5), //@ aloud
  voices: may.named(/^[a-z]{2,3}$/, may.text(300)), myVoices: may.named(/^[^]{1,300}$/, may.parts({ name: may.text(40), sex: may.one("man", "woman") })), //@ aloud
  compare: v => Array.isArray(v) && v.length < 30 && v.every(may.text(20)), //@ compare
  edition: may.text(20), //@ editions
  bookTitles: may.be, gilt: may.be, grain: may.be, //@ fine
  favTabs: may.be, //@ favorites
  holiday: may.one("auto", "christmas", "easter", "off"), //@ holiday
  maps: may.be, //@ maps
  red: may.be, //@ red
};

/* What fits the rule, or undefined */
function fitting(rule, value) {
  if (typeof rule === "function") return rule(value) ? value : undefined;
  if (!isObject(value)) return undefined;
  const names = rule.rules ? Object.keys(rule.rules) : Object.keys(value).filter(k => k !== "__proto__" && rule.name.test(k)).slice(0, 500);
  return Object.fromEntries(names.filter(k => Object.hasOwn(value, k)).map(k => [k, fitting(rule.rules ? rule.rules[k] : rule.value, value[k])]).filter(([, v]) => v !== undefined));
}

/* { known: settings of this app that are fine, others: settings that only the other app knows } */
export function checkSettings(found) {
  const known = {}, others = {};
  if (!isObject(found)) return { known, others };
  for (const key of Object.keys(found).slice(0, 500)) {
    if (Object.hasOwn(SETTINGS, key)) {
      const value = fitting(SETTINGS[key], found[key]);
      if (value !== undefined) known[key] = value;
    } else if (/^[a-z]\w{0,29}$/i.test(key) && JSON.stringify(found[key]).length <= 5000) others[key] = found[key];
  }
  return { known, others };
}

/* Puts settings over the ones in use. What is missing in the new ones stays */
export function joinSettings(mine, next) {
  const all = { ...mine, ...next };
  for (const key of ["cover", "tap", "voices", "myVoices", "custom"]) if (isObject(mine[key]) && isObject(next[key])) all[key] = { ...mine[key], ...next[key] };
  return all;
}
