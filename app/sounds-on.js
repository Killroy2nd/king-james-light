// [PART: SOUND EFFECTS]
// Plays the sounds of core/sounds.js, if sounds are switched on.

let audioCtx = null;
function soundContext() {
  if (!settings.sounds) return null;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  audioCtx ||= new Context();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function pageSound() { const ctx = soundContext(); if (ctx) pageRustle(ctx); }
function thump(material) { const ctx = soundContext(); if (ctx) coverThump(ctx, material); }
