// [PART: SMALL SOUNDS WITHOUT SOUND FILES]
// The browser makes them while they play. "ctx" is an AudioContext.

/* A burst of hiss through a filter: the basis of rustles and knocks */
export function hiss(ctx, { at = 0, length, type, from, to = from, volume, attack = .005, q = .8, crackle = 0 }) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let grain = 1;
  for (let i = 0; i < data.length; i++) {
    if (i % 220 === 0) grain = 1 - crackle * Math.random();      // uneven, like paper
    data[i] = (Math.random() * 2 - 1) * grain;
  }
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  const t = ctx.currentTime + at;
  source.buffer = buffer;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, t + length);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(t);
}

/* A single tone that dies away */
export function tone(ctx, { at = 0, freq, to = freq, length, volume, type = "sine" }) {
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}

/* A page being turned */
export function pageRustle(ctx) {
  hiss(ctx, { length: .38, type: "bandpass", from: 1400, to: 4200, volume: .22, attack: .12, crackle: .8 });
  hiss(ctx, { at: .3, length: .12, type: "highpass", from: 2500, volume: .09, crackle: .5 });
}

/* The sound of the cover, depending on what it is made of */
export function coverThump(ctx, material) {
  if (material === "wood") {
    tone(ctx, { freq: 190, to: 130, length: .18, volume: .5, type: "triangle" });
    tone(ctx, { freq: 410, to: 360, length: .09, volume: .25 });
    hiss(ctx, { length: .07, type: "bandpass", from: 900, volume: .5, q: 2 });
  } else if (material === "metal") {
    tone(ctx, { freq: 120, to: 70, length: .25, volume: .5 });
    [[523, .9], [1187, .7], [2093, .5], [3140, .3]].forEach(([freq, length], i) => tone(ctx, { freq, length, volume: .1 / (i + 1) }));
    hiss(ctx, { length: .05, type: "highpass", from: 2000, volume: .25 });
  } else if (material === "cloth") {
    tone(ctx, { freq: 85, to: 55, length: .2, volume: .45 });
    hiss(ctx, { length: .16, type: "lowpass", from: 500, volume: .35, attack: .02 });
  } else {                                                      // leather
    tone(ctx, { freq: 110, to: 48, length: .32, volume: .7 });
    hiss(ctx, { length: .12, type: "lowpass", from: 800, volume: .5 });
    hiss(ctx, { at: .06, length: .2, type: "bandpass", from: 1700, volume: .05, crackle: .9 });   // creak
  }
}
