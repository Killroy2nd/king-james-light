// [TOOL: READS THE BIBLE TEXT FROM data/]
// The text lies in data/ as plain files, one per book, one verse per line.
"use strict";
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "..", "data");

const readJson = file => JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));

/** All books of one edition, in Bible order: text[book][chapter][verse] */
function readEdition(folder) {
  const place = path.join(DATA, "text", folder);
  if (!fs.existsSync(place)) return [];
  return fs.readdirSync(place).filter(f => f.endsWith(".json")).sort().map(f => readJson(`text/${folder}/${f}`).chapters);
}

/** Everything the page needs about the English Bible */
function readBible() {
  const maybe = file => fs.existsSync(path.join(DATA, file)) ? readJson(file) : {};
  return { books: readJson("text/books.json"), text: readEdition("cambridge"), heads: readJson("text/headings.json"),
    subs: readJson("text/endings.json"), std: maybe("text/standard1769.json"), old: readEdition("original1611") };
}

/** One book as a file: every verse on its own line, so a change is easy to see */
function bookFile(name, chapters) {
  return `{ "book": ${JSON.stringify(name)}, "chapters": [\n` + chapters.map(ch => "[\n" + ch.map(v => JSON.stringify(v)).join(",\n") + "\n]").join(",\n") + "\n] }\n";
}

module.exports = { DATA, readJson, readEdition, readBible, bookFile };
