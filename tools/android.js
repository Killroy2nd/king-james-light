// [TOOL: MAKE THE PHONE APP]
//   node tools/build.js && node tools/android.js
// makes  packages/<name>-<version>.apk, signed. Needs only a Java compiler and Google's build tools,
// no Gradle and no internet. Where they are: ANDROID_SDK and JAVA_HOME, or a file tools/where.json that stays on your PC.
// The signing key lies OUTSIDE this folder (see KEYS) and is never printed.
//   [SECTION: ICON]  [SECTION: SIGNING KEY]  [SECTION: PREPARE]  [SECTION: BUILD]
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), { execFileSync } = require("child_process");
const { readEditionFile } = require("./build.js"), { pick } = require("./features.js");
const ROOT = path.join(__dirname, ".."), HOME = os.homedir();
const own = path.join(__dirname, "where.json"), where = fs.existsSync(own) ? JSON.parse(fs.readFileSync(own, "utf8")) : {};       // { "sdk": "...", "java": "..." } on your PC only
const SDK = process.env.ANDROID_SDK || where.sdk || path.join(HOME, "Android/Sdk"), JAVA = where.java || process.env.JAVA_HOME || "/usr/lib/jvm/java-17";
const TOOLS = path.join(SDK, "build-tools/36.1.0"), PLATFORM = path.join(SDK, "platforms/android-36/android.jar");
const KEYS = process.env.KING_JAMES_KEYS || path.join(HOME, ".local/share/king-james-keys");
const edition = readEditionFile(), WORK = path.join(ROOT, "built/android"), at = (...p) => path.join(WORK, ...p);
const run = (tool, args, cwd) => execFileSync(tool, args, { cwd, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, JAVA_HOME: JAVA, PATH: path.join(JAVA, "bin") + ":" + process.env.PATH } }).toString();
const write = (file, words) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, words); };
const filesIn = folder => fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name));

/* [EDIT HERE: NAME ON THE PHONE]  The package name can never change once people have the app */
const APP = { package: "io.github.killroy2nd.kingjames." + edition.id, name: edition.lite ? "King James Light" : "King James Scholarly" };

// [SECTION: ICON]   icon.svg as an Android drawing: book in front, plain color behind, the phone cuts the shape
function icon() {
  const svg = fs.readFileSync(path.join(ROOT, "icon.svg"), "utf8"), value = (tag, name, or) => (tag.match(new RegExp(` ${name}="([^"]*)"`)) || [])[1] ?? or;
  const shapes = [...svg.matchAll(/<(rect|path)\b[^>]*>/g)].map(m => m[0]), paper = value(shapes[0], "fill");
  const one = tag => {
    const [x, y, w, h, r] = ["x", "y", "width", "height", "rx"].map(n => Number(value(tag, n, 0)));
    const d = tag.startsWith("<path") ? value(tag, "d") : `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
    const fill = value(tag, "fill", "#000000"), line = value(tag, "stroke");
    return `<path android:pathData="${d}"` + (fill === "none" ? "" : ` android:fillColor="${fill}"`) + (line ? ` android:strokeColor="${line}" android:strokeWidth="${value(tag, "stroke-width", 1)}"` : "") + "/>";
  };
  const size = 0.138, head = '<?xml version="1.0" encoding="utf-8"?>\n', ns = 'xmlns:android="http://schemas.android.com/apk/res/android"';
  write(at("res/drawable/icon_front.xml"), `${head}<vector ${ns} android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><group android:scaleX="${size}" android:scaleY="${size}" android:translateX="${54 - 255 * size}" android:translateY="${54 - 270 * size}">${shapes.slice(1).map(one).join("")}</group></vector>`);
  write(at("res/drawable/icon.xml"), `${head}<adaptive-icon ${ns}><background android:drawable="@color/icon_back"/><foreground android:drawable="@drawable/icon_front"/></adaptive-icon>`);
  write(at("res/values/names.xml"), `${head}<resources><string name="name">${APP.name}</string><color name="icon_back">${paper}</color></resources>`);
}

// [SECTION: SIGNING KEY]   made once. Without the same key nobody can update the app on their phone
function key(id = edition.id, owner = APP.name) {
  const store = path.join(KEYS, id + ".p12"), word = path.join(KEYS, id + ".password");
  fs.mkdirSync(KEYS, { recursive: true, mode: 0o700 });
  fs.chmodSync(KEYS, 0o700);
  if (fs.existsSync(store) !== fs.existsSync(word)) throw new Error("In " + KEYS + " one of the two files is missing. Put it back from your backup.");
  if (!fs.existsSync(store)) {
    fs.writeFileSync(word, crypto.randomBytes(24).toString("base64url") + "\n", { mode: 0o600, flag: "wx" });
    run(path.join(JAVA, "bin/keytool"), ["-genkeypair", "-storetype", "PKCS12", "-keystore", store, "-storepass:file", word, "-alias", "app", "-keyalg", "RSA", "-keysize", "4096", "-validity", "18250", "-dname", `CN=${owner}`]);
    fs.chmodSync(store, 0o600);
    if (!fs.existsSync(path.join(KEYS, "READ ME.txt"))) fs.writeFileSync(path.join(KEYS, "READ ME.txt"), "KEYS FOR THE KING JAMES PHONE APPS\n\nEvery update must be signed with the same key. If this folder is lost, nobody can update the app;\nthey would have to remove it and lose their notes. So keep a copy of the whole folder in a safe place,\nsuch as a USB stick in a drawer. Never put it on GitHub and never send it to anyone.\n", { mode: 0o600 });
    console.log("A new signing key was made in " + KEYS + ". Please keep a backup of that folder.");
  }
  return { store, word };
}

// [SECTION: PREPARE]   all parts of the app in built/android: manifest, res, assets, classes.dex. Used by the package and by tools/play.js
function prepare() {
  const app = path.join(ROOT, "built/app"), out = path.join(ROOT, "packages");
  if (!fs.existsSync(path.join(app, "index.html"))) throw new Error("Run  node tools/build.js  first.");
  fs.rmSync(WORK, { recursive: true, force: true });
  fs.mkdirSync(at("classes"), { recursive: true });
  fs.mkdirSync(out, { recursive: true });
  fs.cpSync(app, at("assets/app"), { recursive: true });
  fs.cpSync(path.join(ROOT, "android/res"), at("res"), { recursive: true });
  icon();
  const fill = words => pick(words, edition.features).replaceAll("__PACKAGE__", APP.package).replaceAll("__ID__", edition.id).replaceAll("__VERSION__", edition.version).replaceAll("__CODE__", edition.version.split(".").reduce((n, x) => n * 100 + Number(x), 0));
  write(at("AndroidManifest.xml"), fill(fs.readFileSync(path.join(ROOT, "android/AndroidManifest.xml"), "utf8")));
  for (const f of fs.readdirSync(path.join(ROOT, "android/java"))) if (f !== "Voice.java" || edition.features.includes("aloud")) write(at("java", f), fill(fs.readFileSync(path.join(ROOT, "android/java", f), "utf8")));
  run(path.join(TOOLS, "aapt2"), ["compile", "--dir", at("res"), "-o", at("res.zip")]);
  run(path.join(JAVA, "bin/javac"), ["-Xlint:all,-deprecation,-options", "-Werror", "-source", "11", "-target", "11", "-classpath", PLATFORM, "-d", at("classes"), ...filesIn(at("java"))]);
  run(path.join(TOOLS, "d8"), ["--release", "--min-api", "26", "--lib", PLATFORM, "--output", WORK, ...filesIn(at("classes"))]);
}

// [SECTION: BUILD]
function build() {
  const result = path.join(ROOT, "packages", `king-james-${edition.id}-${edition.version}.apk`);
  prepare();
  run(path.join(TOOLS, "aapt2"), ["link", "-o", at("plain.apk"), "-I", PLATFORM, "--manifest", at("AndroidManifest.xml"), "-A", at("assets"), at("res.zip")]);
  run("zip", ["-q", "-X", "plain.apk", "classes.dex"], WORK);
  run(path.join(TOOLS, "zipalign"), ["-f", "4", at("plain.apk"), at("even.apk")]);
  const { store, word } = key();
  run(path.join(TOOLS, "apksigner"), ["sign", "--ks", store, "--ks-type", "PKCS12", "--ks-pass", "file:" + word, "--v4-signing-enabled", "false", "--out", result, at("even.apk")]);
  run(path.join(TOOLS, "apksigner"), ["verify", "--min-sdk-version", "26", result]);
  const asks = run(path.join(TOOLS, "aapt2"), ["dump", "permissions", result]).split("\n").filter(l => /uses-permission/.test(l));
  if (asks.length) throw new Error("The app asks for permissions: " + asks.join(", "));
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log(`${result}\n  ${(fs.statSync(result).size / 1048576).toFixed(1)} MB, signed, no permissions, SHA-256 ${crypto.createHash("sha256").update(fs.readFileSync(result)).digest("hex")}`);
}
module.exports = { icon, WORK, APP, KEYS, TOOLS, PLATFORM, JAVA, edition, where, run, at, filesIn, key, prepare };
if (require.main === module) build();
