// [PART: THE PLAYER]
// The slim bar while the app reads aloud: place, voice, back, pause, on, speed and stop.

/* [EDIT HERE: SPEEDS]  the speed button goes through these */
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function playerMessage(text) {
  $("playerMsg").textContent = text;
  $("playerMsg").hidden = !text;
}

/* Place, voice, speed, and how far the chapter has come */
function drawPlayer() {
  if (!reading) return;
  const { b, c, v } = reading, count = TEXT[b][c].length;
  const place = reference(b, c, v);
  $("playerPlace").textContent = place.length > 12 ? place.replace(BOOKS[b], shortName(b)) : place;
  $("playerVoice").textContent = $("voiceNow").textContent;
  $("playerDone").style.width = (v + 1) / count * 100 + "%";
  $("playerSpeed").textContent = Number(settings.rate) + "\u00d7";
  $("playerSpeed").setAttribute("aria-label", `Speed ${Number(settings.rate)}, tap to change`);
}

/* Show "Pause" with its icon, or "Resume" with the play icon */
function pauseLabel(paused) {
  $("pauseWord").textContent = paused ? "Resume" : "Pause";
  $("pauseIcon").hidden = paused;
  $("playIcon").hidden = !paused;
}

function nextSpeed() {
  settings.rate = String(SPEEDS.find(s => s > Number(settings.rate) + .01) ?? SPEEDS[0]);
  voiceChanged();
  drawPlayer();
}

/* Two pages at once: the pages get shorter, so that the bar lies below them and not on them */
function roomForPlayer(on) {
  const at = anchor;
  document.body.classList.toggle("playing", on);
  if (isSpread()) { anchor = at; relayout(); }
}
