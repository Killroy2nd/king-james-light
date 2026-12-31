// [PART: WHO THE VOICES ARE]
// Phones and computers do not say whether a voice is a man or a woman. These lists do, for the voices that are known.
// Source: the voice lists of the Readium Foundation, github.com/readium/speech, folder "json", commit 195b2e25
// (BSD 3-Clause, see LICENSES.md), looked up on December 31, 2026. Samsung: the names under which its two English voice packs
// were published, "US English Female" (lang_en_us_f00) and "US English Male" (lang_en_us_m00).
// A voice that is not in a list is "not told". Nothing is guessed from the sound of a name.
//   [EDIT HERE: GOOGLE VOICES]  [EDIT HERE: COMPUTER VOICES]  [EDIT HERE: ACCENTS]

/* [EDIT HERE: GOOGLE VOICES]  language: [women, men]. The code in "en-us-x-tpc-local" is tpc */
const GOOGLE = {
  "en-au": ["aua auc language", "aub aud"],
  "en-gb": ["gba gbc gbg language", "gbb gbd rjs"],
  "en-in": ["ena enc language", "end ene"],
  "en-us": ["iob iog language sfg tpc tpf", "iol iom tpd"],
//@begin editions
  "de-de": ["dea language nfh", "deb deg"],
  "el-gr": ["language vfz", ""],
  "es-es": ["eea eec eee language", "eed eef"],
  "es-us": ["esc language sfb", "esd esf"],
  "fr-ca": ["caa cac language", "cab cad"],
  "fr-fr": ["fra frc language vlf", "frb frd"],
  "he-il": ["hec hee", "heb hed language"],
  "ja-jp": ["htm jab language", "jac jad"],
  "ko-kr": ["ism kob language", "koc kod"],
  "nl-be": ["bec language", "bed"],
  "nl-nl": ["language lfc tfb yfr", "bmh dma"],
  "pl-pl": ["afb language oda zfg", "bmg jmk"],
  "pt-br": ["afs language pte", "ptd"],
  "pt-pt": ["jfb language sfs", "jmn pmj"],
  "ru-ru": ["dfc ruc rue", "rud ruf"],
//@end
};

/* [EDIT HERE: COMPUTER VOICES]  English voices of Windows and Edge ("Microsoft Zira"), and of Apple ("Samantha"): [women, men] */
const MICROSOFT = ["Ana Aria Asilia Ava Catherine Clara Emily Emma Ezinne Hayley Hazel Heather Heera Imani Jenny Leah Libby Linda Luna Maisie Michelle Molly Natasha Neerja Rosa Sonia Susan Yan Zira", "Abeo Andrew Brian Chilemba Christopher Connor David Elimu Eric George Guy James Liam Luke Mark Mitchell Prabhat Ravi Richard Roger Ryan Sam Sean Steffan Thomas Wayne William"];
const APPLE = ["Allison Ava Catherine Fiona Isha Joelle Karen Kate Martha Matilda Moira Nicky Samantha Sangeeta Serena Stephanie Tara Tessa Veena Zoe", "Aaron Alex Aman Arthur Daniel Evan Gordon Jamie Lee Nathan Oliver Rishi Tom"];
/* Voices that this app offers to download, as their makers describe them */
const DOWNLOADS = ["kristin cori", "norman john joe"];  //@ finevoices

/* [EDIT HERE: ACCENTS]  English, by country. For other languages the name of the country is shown */
const ACCENTS = { US: "American", GB: "British", AU: "Australian", CA: "Canadian", IE: "Irish", IN: "Indian", NZ: "New Zealand", ZA: "South African", NG: "Nigerian", KE: "Kenyan", GH: "Ghanaian", PH: "Philippine", SG: "Singapore", HK: "Hong Kong", TZ: "Tanzanian" };

const inList = (lists, word) => ["woman", "man"].find((_, i) => lists?.[i].toLowerCase().split(" ").includes(word.toLowerCase())) || "";

/* "woman", "man", or "" when nobody has told */
export function sexOf(v) {
  const google = v.name.match(/\b([a-z]{2}-[a-z]{2})-x-([a-z0-9]+)/i) || v.name.match(/^([a-z]{2}-[a-z]{2})-(language)\b/i);
  if (google) return inList(GOOGLE[google[1].toLowerCase()], google[2]);
  if (/^en[-_]US[-_]SMT[fm]00/i.test(v.name)) return /SMTf/i.test(v.name) ? "woman" : "man";
  if (v.name.startsWith("piper-")) return inList(DOWNLOADS, v.name.split("-")[2] || "");  //@ finevoices
  const said = v.name.match(/\b(female|male)\b/i);                    // "Google UK English Female"
  if (said) return said[1].toLowerCase() === "male" ? "man" : "woman";
  const windows = v.name.match(/^Microsoft (\w+?)(Multilingual)?\b/);
  if (windows) return /^en/i.test(v.lang) ? inList(MICROSOFT, windows[1]) : "";
  return /^en/i.test(v.lang) ? inList(APPLE, v.name.split(" (")[0]) : "";
}

/* "American", "British" ... or the country; "" when the voice names no country */
export function accentOf(lang) {
  const [language, ...more] = lang.replace(/_/g, "-").split("-"), land = more.find(x => /^[a-z]{2}$/i.test(x))?.toUpperCase();
  if (!land) return "";
  if (/^en$/i.test(language) && ACCENTS[land]) return ACCENTS[land];
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(land); } catch (e) { return land; }
}
