// [PART: READING ALOUD]
// One verse is spoken at a time. When it ends, the next one starts, and at the end of a
// chapter the page turns and keeps going (unless Settings say to stop there).
// It uses the voices of your phone or computer. reading-light.js shows the word.

const speech = device?.speak ? deviceSpeech() : window.speechSynthesis;
const isReading = () => !!reading;
let reading = null;      // { b, c, v, from, paused } while reading, otherwise null. from = letter to start at
let turnNumber = 0;      // goes up each time, so old "finished" events are ignored
let utterance = null;    // kept here so the browser does not throw it away early
let pace = 15;           // letters a second at normal speed, learned while reading

function playerMessage(text) {
  $("playerMsg").textContent = text;
  $("playerMsg").hidden = !text;
}

function startReading(v) {
  deselect();
  closeAudio();
  stopTrying();
  showView("read");
  reading = { b: pos.b, c: pos.c, v, from: 0, paused: false };
  $("player").hidden = false;
  pauseLabel(false);
  followAgain();
  device?.reading?.(true);                       // keep the screen on, let music pause
  playerMessage(speech ? "" : "Reading aloud is not available here. Try opening the file in your browser.");
  if (speech) speakVerse();
}

/* The language of what is on the page */
function spokenLanguage(b) {
  return isHebrew(shownEdition, b) ? "he-IL" : shownEdition === "orig" ? "el-GR" : EDITIONS[shownEdition].speak || "en-US"; //@ editions
  return "en-US"; //@ !editions
}

/* Words with the chosen voice (or the wanted one), speed and pitch */
function voiced(words, language, wanted) {
  const u = newUtterance(words), voice = pickVoice(knownVoices(), language, wanted || settings.voices[language.slice(0, 2)]);
  u.lang = voice?.lang || language;
  if (voice) u.voice = voice;
  u.rate = Number(settings.rate);
  u.pitch = Number(settings.pitch);
  return u;
}

function speakVerse() {
  const { b, c, v, from } = reading, mine = ++turnNumber;
  speech.cancel();
  const before = v === 0 ? `${reference(b, c)}. ${plain(HEADS[`${b}-${c}-0`] || "")}`.trim() : "";
  const { say, at } = TEXT[b][c][v] ? spoken(plain(TEXT[b][c][v]), before) : { say: "" };
  showVerse(b, c, v);
  if (!say) return nextVerse();                  // a verse that this edition does not have
  const lang = spokenLanguage(b), known = voicesFor(knownVoices(), lang);
  if (known.length && !pickVoice(known, lang, settings.voices[lang.slice(0, 2)])) return playerMessage("Choose a voice for this language in the settings.");
  utterance = voiced(say.slice(from), lang);

  const light = wordLight(utterance.text, (a, z) => {
    if (mine !== turnNumber || !reading) return;
    reading.from = from + a;                     // Pause goes on from this word
    showWord(b, c, v, onPage(at, from + a, from + z));
  });
  let started = false;
  utterance.onstart = () => { started = true; playerMessage(""); if (mine === turnNumber) light.start(); };
  utterance.onword = light.word;
  utterance.onboundary = e => { if (!e.name || e.name === "word") light.word(e.charIndex, e.charIndex + (e.charLength || 1)); };
  utterance.onend = () => { light.end(); if (mine === turnNumber && reading && !reading.paused) nextVerse(); };
  utterance.onerror = () => { light.end(true); if (mine === turnNumber) playerMessage("The voice could not start. Try another voice in the settings."); };
  reading.light = light;
  speech.speak(utterance);
  makeNextReady(b, c, v);  //@ finevoices
  setTimeout(() => {
    if (mine === turnNumber && !started && reading && !reading.paused) playerMessage("No sound yet. Check the volume, or choose another voice in the settings.");
  }, 4000);
}

//@begin finevoices
/* A natural voice needs a moment to think: it gets the next verse while it reads this one */
function makeNextReady(b, c, v) {
  if (!device?.prepare || !TEXT[b][c][v + 1]) return;
  const u = voiced(spoken(plain(TEXT[b][c][v + 1])).say, spokenLanguage(b));
  device.prepare(u.text, u.lang, u.rate, u.pitch, u.voice?.name || "");
}
//@end

function nextVerse() {
  let { b, c, v } = reading;
  if (++v >= TEXT[b][c].length) {
    if (!settings.readOn) return stopReading();
    v = 0;
    if (++c >= TEXT[b].length) { c = 0; if (++b >= BOOKS.length) return stopReading(); }
  }
  readFrom(b, c, v);
}

/* The two arrows of the little bar: one verse on or back, also over the edge of a chapter */
function stepVerse(step) {
  if (!reading) return;
  let { b, c, v } = reading;
  v += step;
  if (v < 0) { if (--c < 0) { if (--b < 0) return; c = TEXT[b].length - 1; } v = TEXT[b][c].length - 1; }
  else if (v >= TEXT[b][c].length) { v = 0; if (++c >= TEXT[b].length) { c = 0; if (++b >= BOOKS.length) return; } }
  followAgain();
  readFrom(b, c, v);
}

function readFrom(b, c, v) {
  const { paused, light } = reading;
  light?.end(true);
  reading = { b, c, v, from: 0, paused };
  if (paused) { showVerse(b, c, v); return; }
  speakVerse();
}

/* Show "Pause" with its icon, or "Resume" with the play icon */
function pauseLabel(paused) {
  $("pauseWord").textContent = paused ? "Resume" : "Pause";
  $("pauseIcon").hidden = paused;
  $("playIcon").hidden = !paused;
}

function pauseReading() {
  if (!reading || !speech) return;
  reading.paused = !reading.paused;
  pauseLabel(reading.paused);
  device?.reading?.(!reading.paused);
  if (reading.paused) { turnNumber++; reading.light?.end(true); speech.cancel(); }
  else { followAgain(); speakVerse(); }          // goes on at the word where it stopped
}
window.KingJamesPause = () => { if (reading && !reading.paused) pauseReading(); };     // the phone rings

function stopReading() {
  if (!reading) return;
  reading.light?.end(true);
  reading = null;
  turnNumber++;
  speech?.cancel();
  device?.reading?.(false);
  $("player").hidden = true;
  pauseLabel(false);
  clearLight();
}
