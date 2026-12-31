// [TOOL: PROOF THAT NO VERSE CHANGED]
// Counts the verses and makes one checksum (a fingerprint) of all the words.
// If a single letter anywhere in the Bible text changes, the checksum changes.
// Use:  node tools/text_check.js            checks data/ against data/checksums.json
//       node tools/text_check.js FILE.html  checks a built or an old page as well
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const { readBible } = require("./read_data.js");

/** The fingerprint of one edition: text[book][chapter][verse] */
function fingerprint(text) {
  const hash = crypto.createHash("sha256");
  let books = 0, chapters = 0, verses = 0, empty = 0;
  text.forEach((book, b) => { books++; book.forEach((chapter, c) => { chapters++; chapter.forEach((words, v) => {
    verses++; if (!words) empty++;
    hash.update(`${b + 1}:${c + 1}:${v + 1}\t${words}\n`);
  }); }); });
  return { books, chapters, verses, empty, sha256: hash.digest("hex") };
}

/** The same for small lists such as the Psalm headings and the 1769 readings */
const listPrint = list => crypto.createHash("sha256").update(Object.keys(list).sort().map(k => k + "\t" + list[k] + "\n").join("")).digest("hex");

/** Fingerprints of everything in one Bible: { text, old, std, heads, subs } */
function allPrints(bible) {
  const out = { cambridge: fingerprint(bible.text) };
  if (bible.old?.length) out.original1611 = fingerprint(bible.old);
  if (Object.keys(bible.std || {}).length) out.standard1769 = { verses: Object.keys(bible.std).length, sha256: listPrint(bible.std) };
  out.headings = { count: Object.keys(bible.heads).length, sha256: listPrint(bible.heads) };
  out.endings = { count: Object.keys(bible.subs).length, sha256: listPrint(bible.subs) };
  return out;
}

/** Unpacks the text that is stored inside a finished page */
function bibleInPage(file) {
  const page = fs.readFileSync(file, "utf8"), found = page.match(/<script type="text\/plain" id="bible">([^<]+)<\/script>/);
  if (!found) throw new Error("There is no Bible text in " + file);
  return JSON.parse(zlib.gunzipSync(Buffer.from(found[1].trim(), "base64")));
}

module.exports = { fingerprint, allPrints, bibleInPage };

if (require.main === module) {
  const kept = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "checksums.json"), "utf8"));
  const sets = [["data/", allPrints(readBible())], ...process.argv.slice(2).map(f => [f, allPrints(bibleInPage(f))])];
  let bad = 0;
  for (const [name, prints] of sets) for (const [part, p] of Object.entries(prints)) {
    const same = JSON.stringify(p) === JSON.stringify(kept[part]);
    if (!same) bad++;
    console.log(`${same ? "same   " : "CHANGED"}  ${name}  ${part}: ${p.verses ?? p.count} entries, ${p.sha256.slice(0, 16)}...`);
  }
  process.exit(bad ? 1 : 0);
}
