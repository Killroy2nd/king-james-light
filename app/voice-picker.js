// [PART: THE LIST OF VOICES]
// Settings, Listening, Voice: every voice with an easy name, its accent, man or woman, and whether it needs the
// internet. Listen to one, choose one, or give it a name of your own. The names come from core/voice-list.js.

let voiceSex = "", voiceOffline = false, voiceOpen = "";     // what the list shows, and the voice whose "more" is open

const keepNumber = title => title.replace(/ (\d+)$/, "\u00a0$1");       // "woman 2" stays on one line
const voiceLanguage = () => spokenLanguage(pos.b);
const voiceList = () => describeVoices(knownVoices(), voiceLanguage(), settings.myVoices);
const chosenVoice = () => pickVoice(knownVoices(), voiceLanguage(), settings.voices[voiceLanguage().slice(0, 2)])?.name ?? "";

function openVoices() {
  voiceSex = voiceOpen = "";
  voiceOffline = false;
  showVoices();
  $("voices").showModal();
  $("voiceChoices").querySelector(".chosen")?.scrollIntoView({ block: "center" });
}

function chooseVoice(name) {
  stopTrying();
  settings.voices = { ...settings.voices, [voiceLanguage().slice(0, 2)]: name };
  voiceChanged();
}

/* A name or a mark of your own. Empty = as it was */
function changeVoice(name, change) {
  const mine = { ...settings.myVoices[name], ...change };
  for (const key in mine) if (!mine[key]) delete mine[key];
  settings.myVoices = { ...settings.myVoices, [name]: mine };
  if (!Object.keys(mine).length) delete settings.myVoices[name];
  remember("settings", settings);
  loadVoices();
}

function showVoices() {
  const all = voiceList(), box = $("voiceChoices"), chosen = chosenVoice();
  document.querySelectorAll("[data-sex]").forEach(b => { b.classList.toggle("on", b.dataset.sex === voiceSex); b.setAttribute("aria-pressed", String(b.dataset.sex === voiceSex)); });
  $("voiceOffline").checked = voiceOffline;
  const seen = all.filter(v => (!voiceSex || v.sex === voiceSex) && (!voiceOffline || v.offline));
  const untold = voiceSex ? all.filter(v => !v.sex && (!voiceOffline || v.offline)).length : 0;
  const at = $("voiceScroll").scrollTop;
  box.textContent = "";
  let accent = null, group;
  for (const v of seen) {
    if (v.accent !== accent) { accent = v.accent; group = el("div", "rows"); box.append(el("h3", "", accent || "Other voices"), group); }
    group.append(voiceRow(v, v.name === chosen));
  }
  $("voiceCount").textContent = [seen.length ? "" : all.length ? "No voice fits this choice." : "There is no voice for this language here yet.",
    untold ? `${untold} more ${untold === 1 ? "voice does" : "voices do"} not say if ${untold === 1 ? "it is" : "they are"} a man or a woman. You find ${untold === 1 ? "it" : "them"} under All.` : ""].filter(Boolean).join(" ");
  $("voiceScroll").scrollTop = at;
  markTrying();
}

/* One voice: play, name and line (tap = choose), and "more" with the code, a name of your own, man or woman */
function voiceRow(v, chosen) {
  const row = el("div", "voiceChoice" + (chosen ? " chosen" : "")), play = el("button", "play"), pick = el("button", "pick"), more = el("button", "quiet", "\u22ef");
  play.dataset.play = v.name;
  play.dataset.who = v.title;
  play.onclick = () => trying?.name === v.name ? stopTrying() : tryVoice(v.name);
  const words = el("span");
  words.append(el("b", "", keepNumber(v.title)), el("small", "hint", voiceLine(v)));
  pick.append(words, el("i", "tick"));
  pick.dataset.voice = v.name;
  pick.setAttribute("aria-pressed", String(chosen));
  pick.onclick = () => chooseVoice(v.name);
  more.setAttribute("aria-label", "More about " + v.title);
  more.setAttribute("aria-expanded", String(voiceOpen === v.name));
  more.onclick = () => { voiceOpen = voiceOpen === v.name ? "" : v.name; showVoices(); };
  row.append(play, pick, more);
  if (voiceOpen === v.name) row.append(voiceMore(v));
  return row;
}

function voiceMore(v) {
  const box = el("div", "voiceMore"), name = el("input"), sex = el("select"), nameRow = el("label", "", "Your name for it "), sexRow = el("label", "", "Man or woman ");
  name.type = "text"; name.maxLength = 40; name.value = v.given; name.placeholder = v.title;
  name.onchange = () => changeVoice(v.name, { name: name.value.trim() });
  for (const [value, words] of [["", "Not told"], ["woman", "Woman"], ["man", "Man"]]) sex.add(new Option(words, value));
  sex.value = v.sex;
  sex.onchange = () => changeVoice(v.name, { sex: sex.value });
  nameRow.append(name); sexRow.append(sex);
  box.append(nameRow, sexRow);
  if (v.own) { const back = el("button", "", "Take my changes back"); back.onclick = () => changeVoice(v.name, { name: "", sex: "" }); box.append(back); }
  box.append(el("p", "hint code", "Name in the device: " + v.name));
  return box;
}

/* The play buttons show which voice is speaking */
function markTrying() {
  document.querySelectorAll("[data-play]").forEach(b => {
    const on = trying?.name === b.dataset.play;
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? "M7 7h10v10H7z" : "M8 5l11 7-11 7z"}"/></svg>`;
    b.setAttribute("aria-label", (on ? "Stop " : "Hear ") + b.dataset.who);
  });
  $("tryVoice").textContent = trying && !trying.name ? "Stop" : "Try it";
}

function wireVoices() {
  $("voiceOpen").onclick = openVoices;
  document.querySelectorAll("[data-sex]").forEach(b => b.onclick = () => { voiceSex = b.dataset.sex; showVoices(); });
  $("voiceOffline").onchange = e => { voiceOffline = e.target.checked; showVoices(); };
  $("voices").addEventListener("close", stopTrying);
}
