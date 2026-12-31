// [PART: SETTINGS FOR READING ALOUD]
// On or off, voice, speed, pitch, a try, and the way to the phone's own voice settings.

const TRY = "The heavens declare the glory of God; and the firmament sheweth his handywork.";       // Psalm 19:1
let voiceCache = null, trying = null;
const knownVoices = () => voiceCache ||= speech ? [...speech.getVoices()].filter(mayUse) : [];
const mayUse = v => v.localService !== false || !onDesktop();          // the desktop app stays offline  //@ updates
const mayUse = () => true; //@ !updates

/* Fill the list for the language that is on the page */
function loadVoices() {
  showVoiceStore();  //@ finevoices
  voiceCache = null;
  const list = $("voice"), lang = spokenLanguage(pos.b), names = voiceLabels(knownVoices(), lang);
  list.textContent = "";
  names.forEach(v => list.add(new Option(v.label, v.name)));
  const picked = pickVoice(knownVoices(), lang, settings.voices[lang.slice(0, 2)]);
  if (!picked) list.prepend(new Option(names.length ? "Choose a voice" : "No voice for this language", ""));
  list.value = picked?.name ?? "";
  $("pitchRow").hidden = picked?.pitch === false;        // natural voices have one pitch
  $("voiceHint").textContent = picked ? "" : names.length ? "The voices for this language need the internet. Choose one if that is all right; the phone then sends it the words to read." : "There is no voice for this language here yet. " + (device?.voiceSettings ? "You can add one in the phone's voice settings." : "Add one in the settings of your computer.");
}

function showVoiceSettings() {
  $("aloud").checked = settings.aloud;
  $("aloudChoices").hidden = !settings.aloud;
  $("listen").hidden = !settings.aloud;
  $("rate").value = settings.rate;
  $("rateNow").textContent = Number(settings.rate).toFixed(2).replace(/0$/, "") + "\u00d7";
  $("pitch").value = settings.pitch;
  $("pitchNow").textContent = Number(settings.pitch).toFixed(2).replace(/0$/, "") + "\u00d7";
  $("readOn").checked = settings.readOn;
  $("phoneVoices").hidden = !device?.voiceSettings;
  showVoiceStore();  //@ finevoices
}

/* The change is heard at once, from the word that is being read */
function voiceChanged() {
  applySettings();
  loadVoices();
  if (reading && !reading.paused) { reading.light?.end(true); speakVerse(); } else if (trying) tryVoice();
}

function stopTrying() { if (trying) { trying = null; speech.cancel(); } $("tryVoice").textContent = "Try it"; }
function tryVoice() {
  if (reading) stopReading();
  const mine = trying = {}, lang = spokenLanguage(pos.b), words = /^en/.test(lang) ? TRY : spoken(plain(TEXT[pos.b][pos.c].find(x => x) || "")).say;
  speech.cancel();
  utterance = voiced(words, lang);
  utterance.onend = () => { if (mine === trying) stopTrying(); };
  utterance.onerror = () => { if (mine === trying) { stopTrying(); $("voiceHint").textContent = "This voice could not start. Try another one."; } };
  $("tryVoice").textContent = "Stop";
  speech.speak(utterance);
}

function wireReading() {
  $("listen").onclick = () => startReading(selected ?? firstOnScreen());
  $("listenHere").onclick = () => startReading(selected);
  $("pause").onclick = pauseReading;
  $("stop").onclick = stopReading;
  $("verseBack").onclick = () => stepVerse(-1);
  $("verseOn").onclick = () => stepVerse(1);
  $("backToReading").onclick = backToReading;
  $("playerSettings").onclick = () => { openSettings(); $("aloudSettings").scrollIntoView({ block: "start" }); };
  $("aloud").onchange = e => { settings.aloud = e.target.checked; if (!settings.aloud) { stopTrying(); stopReading(); } applySettings(); };
  $("rate").oninput = () => { settings.rate = $("rate").value; showVoiceSettings(); };
  $("pitch").oninput = () => { settings.pitch = $("pitch").value; showVoiceSettings(); };
  $("rate").onchange = $("pitch").onchange = voiceChanged;
  $("voice").onchange = e => { settings.voices = { ...settings.voices, [spokenLanguage(pos.b).slice(0, 2)]: e.target.value }; voiceChanged(); };
  $("readOn").onchange = e => { settings.readOn = e.target.checked; applySettings(); };
  $("tryVoice").onclick = () => trying ? stopTrying() : tryVoice();
  $("phoneVoices").onclick = () => { stopTrying(); device.voiceSettings(); };
  $("display").addEventListener("close", stopTrying);
  wireLetGo();
  loadVoices();
  speech?.addEventListener?.("voiceschanged", loadVoices);
  addEventListener("pagehide", stopReading);
}

/* "Listen" starts at the first verse that is on the screen */
function firstOnScreen() { noteAnchor(); return $("v" + anchor) ? anchor : 0; }
