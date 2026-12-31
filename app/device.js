// [PART: WHAT THE PHONE OR COMPUTER DOES FOR US]
// Inside the phone app the browser part cannot save files or share by itself.
// There the app shell gives us window.KingJamesDevice with a few small jobs (see the
// android/ folder). In a normal browser "device" is null and the browser does it all.

const device = window.KingJamesDevice || null;
const asked = {};                            // number -> who waits for the answer
let askNumber = 0;

/* The shell answers here: (number, "done" | "stopped" | "failed" | "start" | "word" | "end", words) */
window.KingJamesAnswer = (number, kind, words) => asked[number]?.(kind, words);

/* Ask for a job that takes a moment. Gives [kind, words] */
function askDevice(job) {
  const number = ++askNumber;
  return new Promise(done => {
    asked[number] = (kind, words) => { delete asked[number]; done([kind, words]); };
    job(number);
  });
}

/* Hand over a file in pieces, so that a large PDF fits through */
async function giveFile(name, data) {
  const bytes = new Uint8Array(await data.arrayBuffer()), PIECE = 3 * 65536;
  device.fileStart(name, data.type || "application/octet-stream");
  for (let i = 0; i < bytes.length; i += PIECE) {
    let letters = "";
    for (let k = i; k < Math.min(bytes.length, i + PIECE); k += 8192) letters += String.fromCharCode(...bytes.subarray(k, Math.min(bytes.length, k + 8192, i + PIECE)));
    device.fileAdd(btoa(letters));
  }
}

const canShareText = () => !!(device?.shareText || navigator.share);
async function shareText(title, text) {
  if (device?.shareText) return device.shareText(title, text);
  await navigator.share({ title, text });
}

/* Put words on the clipboard. True when it worked */
function toClipboard(text) {
  if (!device?.copyText) return copyText(text);
  device.copyText(text);
  return Promise.resolve(true);
}

//@begin aloud
/* A voice of the phone that looks like the browser's own speechSynthesis */
function deviceSpeech() {
  let now = 0;
  window.KingJamesVoices = () => loadVoices();           // the phone's voices are ready a moment later, or have changed
  return {
    getVoices: () => JSON.parse(device.voices()),
    cancel() {
      delete asked[now];
      soundPlayer.stop();  //@ finevoices
      device.stopSpeaking();
    },
    speak(u) {
      const number = now = ++askNumber;
      soundPlayer.begin(u);  //@ finevoices
      asked[number] = (kind, words) => {
        if (kind === "sound") return soundPlayer.add(JSON.parse(words));  //@ finevoices
        if (kind === "pieces-done") { delete asked[number]; return soundPlayer.finish(); }  //@ finevoices
        if (kind === "start") return u.onstart?.();
        if (kind === "word") return u.onword?.(...words.split("-").map(Number));       // "12-17": these letters are spoken now
        delete asked[number];
        if (kind === "end") u.onend?.(); else u.onerror?.();
      };
      device.speak(number, u.text, u.lang || "en-US", u.rate || 1, u.pitch || 1, u.voice?.name || "");
    }
  };
}
const newUtterance = words => window.SpeechSynthesisUtterance && !device?.speak ? new SpeechSynthesisUtterance(words) : { text: words };
//@end

/* The back button of the phone: close what is open. False = nothing was open */
window.KingJamesBack = () => {
  const box = [...document.querySelectorAll("dialog[open]")].pop();
  if (box?.id === "display" && settingsBack()) return true;
  if (box) { box.close(); return true; }
  if (!$("cover").hidden) {
    if (game) { showCover(); return true; } //@ thump
    if ($("coverPanel").hidden) return false;
    $("doneCustomize").click();
    return true;
  }
  if (!$("toolMenu").hidden) { $("toolMenu").hidden = true; return true; }
  if (armed !== null) { hideTabName(); return true; }
  if (pen) { setPen(pen); return true; }
  if (placing) { stopPlacing(); return true; }
  if (draft) { document.querySelector(".editor .primary")?.click(); return true; }     // keep the words
  if (!$("actions").hidden) { deselect(); return true; }
  if (!$("audioBox").hidden) { closeAudio(); return true; } //@ audiofile
  if (reading) { stopReading(); return true; } //@ aloud
  if (fullPage) { setFull(false); return true; }
  if (view !== "read") { showView("read"); return true; }
  return false;
};
