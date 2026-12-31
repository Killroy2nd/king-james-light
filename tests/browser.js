// [SECTION: TEST BROWSER]  Starts the installed Brave without a window, with its own throwaway profile, and drives it.
// It never touches your own Brave profile and it cannot reach the internet (every outside address is blocked).
"use strict";
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "..");
const sleep = ms => new Promise(r => setTimeout(r, ms));

// A tiny web server for one folder, so the site can be tested the way it runs online.
function serve(folder, ...more) {
  const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".pdf": "application/pdf", ".woff2": "font/woff2" };
  const missing = [];
  const s = http.createServer((q, a) => {
    const name = decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"), file = [folder, ...more].map(f => path.join(f, name)).find(f => fs.existsSync(f)) || path.join(folder, name);
    if (name.includes("..") || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { missing.push(q.url); a.writeHead(404); return a.end("not found"); }
    const size = fs.statSync(file).size, r = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ""), h = { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "accept-ranges": "bytes" };
    if (r) { const from = +r[1], to = r[2] ? +r[2] : size - 1; a.writeHead(206, { ...h, "content-range": `bytes ${from}-${to}/${size}`, "content-length": to - from + 1 }); return fs.createReadStream(file, { start: from, end: to }).pipe(a); }
    a.writeHead(200, { ...h, "content-length": size }); fs.createReadStream(file).pipe(a);
  });
  return new Promise(done => s.listen(0, "127.0.0.1", () => done({ url: "http://127.0.0.1:" + s.address().port + "/", missing, close: () => { s.closeAllConnections(); s.close(); } })));
}

async function browser(more = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "king-james-test-"));
  const proc = spawn("flatpak", ["run", "--die-with-parent", "--filesystem=" + dir, "--filesystem=" + ROOT + ":ro", "com.brave.Browser", "--headless=new", "--user-data-dir=" + dir + "/profile", "--remote-debugging-port=0", "--no-first-run",
    "--disable-gpu", "--disable-background-networking", "--disable-component-update", "--disable-sync", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1", ...more, "about:blank"], { stdio: "ignore" });
  let port; for (let i = 0; i < 120 && !port; i++) { try { port = fs.readFileSync(dir + "/profile/DevToolsActivePort", "utf8").split("\n")[0]; } catch { await sleep(250); } }
  if (!port) { proc.kill(); throw new Error("Brave did not start"); }
  const tab = (await (await fetch("http://127.0.0.1:" + port + "/json")).json()).find(t => t.type === "page");
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let n = 0; const wait = {}, B = { errors: [], dir };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { wait[m.id](m); delete wait[m.id]; }
    if (m.method === "Runtime.exceptionThrown") B.errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) B.errors.push("console: " + m.params.args.map(a => a.value || a.description).join(" "));
    if (m.method === "Log.entryAdded" && ["error", "warning"].includes(m.params.entry.level)) B.errors.push("log: " + m.params.entry.text + " " + (m.params.entry.url || ""));
  };
  B.cdp = (method, params = {}) => new Promise(r => { wait[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  for (const d of ["Runtime", "Page", "Log", "DOM"]) await B.cdp(d + ".enable");
  await B.cdp("Page.setDownloadBehavior", { behavior: "allow", downloadPath: dir });
  B.js = async code => { const r = (await B.cdp("Runtime.evaluate", { expression: "(async()=>{" + code + "\n})()", awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r.exceptionDetails) throw new Error(code + " -> " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  B.until = async (code, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await B.js("return !!(" + code + ")")) return true; } catch { /* page still loading */ } await sleep(100); } throw new Error("waited in vain for: " + code); };
  B.size = (width, height) => B.cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
  B.open = async (url, wait = 500) => { await B.cdp("Page.navigate", { url }); await sleep(wait); };
  B.shot = async (file, full) => { const r = await B.cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, ...(full ? { clip: { x: 0, y: 0, width: await B.js("return innerWidth"), height: Math.min(6000, await B.js("return document.documentElement.scrollHeight")), scale: 1 } } : {}) }); fs.writeFileSync(file, Buffer.from(r.result.data, "base64")); };
  B.key = async (key, code, vk, modifiers = 0) => { for (const type of ["keyDown", "keyUp"]) await B.cdp("Input.dispatchKeyEvent", { type, key, code: code || key, windowsVirtualKeyCode: vk, modifiers, ...(key === "Enter" && type === "keyDown" ? { text: "\r" } : {}) }); };
  B.files = async (selector, files) => { const root = (await B.cdp("DOM.getDocument")).result.root.nodeId, id = (await B.cdp("DOM.querySelector", { nodeId: root, selector })).result.nodeId; return B.cdp("DOM.setFileInputFiles", { nodeId: id, files }); };
  B.close = async () => { B.cdp("Browser.close"); await Promise.race([new Promise(r => proc.on("exit", r)), sleep(8000)]); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); };
  return B;
}
module.exports = { browser, serve, sleep, ROOT };
