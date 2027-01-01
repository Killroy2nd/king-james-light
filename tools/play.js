// [TOOL: MAKE THE FILE FOR GOOGLE PLAY]
//   node tools/build.js && node tools/android.js && node tools/play.js
// makes  packages/<name>-<version>.aab  and proves that it holds the same app as the .apk.
// Google Play takes only this kind of file (an "app bundle") and makes the packages for the phones from it.
// Needs bundletool from Google (Apache License 2.0, github.com/google/bundletool). It is not part of the app.
// Where it is: BUNDLETOOL, or "bundletool" in tools/where.json. Nothing here goes online.
//
// TWO KEYS:  <name>.p12         the key of the APP. People have the app with it already, it must never change.
//            <name>-upload.p12  only shows Google that the file comes from us. Google can replace it if it is lost.
//   [SECTION: BUNDLE]  [SECTION: PROOF]
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { APP, KEYS, TOOLS, PLATFORM, JAVA, WORK, edition, where, run, at, filesIn, key, prepare } = require("./android.js");
const ROOT = path.join(__dirname, ".."), JAR = process.env.BUNDLETOOL || where.bundletool;
const name = path.join(ROOT, "packages", `king-james-${edition.id}-${edition.version}`), apk = name + ".apk", aab = name + ".aab";
const bundletool = (...args) => run(path.join(JAVA, "bin/java"), ["-Xmx1g", "-jar", JAR, ...args]);
const sum = data => crypto.createHash("sha256").update(data).digest("hex");

// [SECTION: BUNDLE]
function uploadKey() {
  const made = key(edition.id + "-upload", APP.name + " upload"), note = path.join(KEYS, "READ ME.txt"), title = "THE UPLOAD KEYS";
  if (!fs.readFileSync(note, "utf8").includes(title)) fs.appendFileSync(note, `\n${title} (names ending in -upload)\n\nThey only prove to Google Play that a new file comes from you. If one is lost, Google can\nexchange it (Play Console, Play app signing, "Request upload key reset"). The keys without\n"-upload" are the important ones: they can not be replaced.\n`);
  run(path.join(JAVA, "bin/keytool"), ["-exportcert", "-rfc", "-keystore", made.store, "-storetype", "PKCS12", "-storepass:file", made.word, "-alias", "app", "-file", path.join(KEYS, edition.id + "-upload-certificate.pem")]);      // the public half: this one may be given to Google
  return made;
}

function bundle() {
  run(path.join(TOOLS, "aapt2"), ["link", "--proto-format", "-o", at("proto.apk"), "-I", PLATFORM, "--manifest", at("AndroidManifest.xml"), "-A", at("assets"), at("res.zip")]);
  const base = at("base");
  fs.mkdirSync(base);
  run("unzip", ["-q", at("proto.apk"), "-d", base]);
  for (const [from, to] of [["AndroidManifest.xml", "manifest/AndroidManifest.xml"], ["../classes.dex", "dex/classes.dex"]]) { fs.mkdirSync(path.dirname(path.join(base, to)), { recursive: true }); fs.renameSync(path.join(base, from), path.join(base, to)); }
  run("zip", ["-q", "-X", "-r", at("base.zip"), "."], base);
  fs.rmSync(aab, { force: true });
  bundletool("build-bundle", "--modules=" + at("base.zip"), "--output=" + aab);
  const { store, word } = uploadKey();
  run(path.join(JAVA, "bin/jarsigner"), ["-keystore", store, "-storetype", "PKCS12", "-storepass:file", word, "-sigalg", "SHA256withRSA", "-digestalg", "SHA-256", aab, "app"]);
}

// [SECTION: PROOF]   what a phone would get from Google must be the same app as our package
function facts(file) {
  const folder = fs.mkdtempSync(at("look-")), badge = run(path.join(TOOLS, "aapt2"), ["dump", "badging", file]), first = n => (badge.match(new RegExp(`${n}[=:]'([^']*)'`)) || [])[1];
  run("unzip", ["-q", file, "-d", folder]);
  const list = filesIn(folder).map(f => path.relative(folder, f)).filter(f => /^assets\/|\.dex$/.test(f) && f !== "assets/dexopt/baseline.prof").sort();
  return {
    package: first("name"), version: first("versionName"), code: first("versionCode"), min: (badge.match(/(?:minSdkVersion|sdkVersion):'(\d+)'/) || [])[1], target: first("targetSdkVersion"), label: first("application-label"),
    permissions: run(path.join(TOOLS, "aapt2"), ["dump", "permissions", file]).split("\n").filter(l => /uses-permission/.test(l)).join(", ") || "none",
    manifest: sum(run(path.join(TOOLS, "aapt2"), ["dump", "xmltree", "--file", "AndroidManifest.xml", file]).replace(/ \(line=\d+\)/g, "")
      .replace(/^ *E: meta-data\n.*"com\.android\.(dynamic\.apk\.fused\.modules|vending\.splits)".*\n.*\n/gm, "").replace(/@0x7f[0-9a-f]+/g, "@res")),        // two notes that bundletool adds for Google Play
    files: list.length + " files " + sum(list.map(f => f + sum(fs.readFileSync(path.join(folder, f)))).join("\n")),
    certificate: (run(path.join(TOOLS, "apksigner"), ["verify", "--print-certs", "--min-sdk-version", "26", file]).match(/SHA-256 digest: (\w+)/) || [])[1]
  };
}

function prove() {
  bundletool("validate", "--bundle=" + aab);
  const check = run(path.join(JAVA, "bin/jarsigner"), ["-verify", aab]);
  if (!/jar verified/.test(check)) throw new Error("The signature of the file is not good: " + check);
  const { store, word } = key();                                                   // signed the way Google Play will, once it has the key of the app
  bundletool("build-apks", "--bundle=" + aab, "--output=" + at("all.apks"), "--mode=universal", "--aapt2=" + path.join(TOOLS, "aapt2"), "--ks=" + store, "--ks-pass=file:" + word, "--ks-key-alias=app");
  run("unzip", ["-q", "-o", at("all.apks"), "universal.apk", "-d", WORK]);
  const ours = facts(apk), theirs = facts(at("universal.apk")), other = Object.keys(ours).filter(k => ours[k] !== theirs[k]);
  for (const k in ours) console.log(`  ${other.includes(k) ? "NOT THE SAME" : "same"}  ${k}: ${ours[k]}${other.includes(k) ? "  <->  " + theirs[k] : ""}`);
  if (other.length || ours.permissions !== "none" || ours.package !== APP.package) throw new Error("The file for Google Play is not the same app as the package: " + other.join(", "));
}

if (require.main === module) {
  if (!JAR || !fs.existsSync(JAR)) throw new Error("bundletool is missing. Get it from github.com/google/bundletool/releases and write its place in tools/where.json.");
  if (!fs.existsSync(apk)) throw new Error("Run  node tools/android.js  first.");
  prepare();
  bundle();
  prove();
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log(`${aab}\n  ${(fs.statSync(aab).size / 1048576).toFixed(1)} MB, valid, signed with the upload key, SHA-256 ${sum(fs.readFileSync(aab))}`);
}
