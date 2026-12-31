'use strict';

// Every sound is made here from tones and noise, with no files. From Blob Arena.

let audio = null;          // made on the first key or click, because browsers require one
let muted = false;
try { muted = localStorage.getItem('blobDemosMuted') === 'yes'; } catch {}

function makeAudio(ac) {
  const out = ac.createGain(), limit = ac.createDynamicsCompressor(), muffle = ac.createBiquadFilter();
  muffle.type = 'lowpass'; muffle.frequency.value = 18000;
  limit.threshold.value = -10; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = 0.001;
  muffle.connect(limit); limit.connect(out); out.connect(ac.destination);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const a = { ac, out, muffle, noise, voices: {}, lastPlayed: {}, paused: false };

  // Sounds that run all the time, silent until updateSound turns them up.
  const voice = (name, source, pitch, last) => {
    const gain = ac.createGain();
    gain.gain.value = 0; last.connect(gain); gain.connect(muffle); source.start();
    a.voices[name] = { gain: gain.gain, pitch };
  };
  for (const [name, q] of [['wind', 0.8], ['slide', 2.5]]) {
    const source = ac.createBufferSource(), band = ac.createBiquadFilter();
    source.buffer = noise; source.loop = true;
    band.type = 'bandpass'; band.Q.value = q; source.connect(band);
    voice(name, source, band.frequency, band);
  }
  for (const [name, type] of [['daze', 'sine'], ['slow', 'triangle']]) {
    const source = ac.createOscillator();
    source.type = type;
    voice(name, source, source.frequency, source);
  }
  return a;
}

const loudness = () => 1.3 * TUNE.volume ** 2;

function wakeAudio() {
  try {
    if (!audio) audio = makeAudio(new AudioContext());
    else if (audio.ac.state === 'suspended' && !audio.paused) audio.ac.resume();
  } catch {}   // no sound on this device, so the game plays silently
}

function fadeInOut(a, vol, t, time) {
  const gain = a.ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.008, time / 4));
  gain.gain.exponentialRampToValueAtTime(vol * 0.06, t + time);
  gain.gain.linearRampToValueAtTime(0, t + time + 0.015);   // no click at the end
  gain.connect(a.muffle);
  return gain;
}

// A note that slides from one pitch to another while it fades.
function tone(a, type, from, to, time, vol, delay = 0) {
  const t = a.ac.currentTime + delay, osc = a.ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t); osc.frequency.exponentialRampToValueAtTime(to, t + time);
  osc.connect(fadeInOut(a, vol, t, time)); osc.start(t); osc.stop(t + time + 0.02);
}

// A burst of noise around a sliding pitch. Higher focus sounds more like a note.
function hiss(a, from, to, focus, time, vol, delay = 0) {
  const t = a.ac.currentTime + delay, source = a.ac.createBufferSource(), band = a.ac.createBiquadFilter();
  source.buffer = a.noise; source.loop = true;
  band.type = 'bandpass'; band.Q.value = focus;
  band.frequency.setValueAtTime(from, t); band.frequency.exponentialRampToValueAtTime(to, t + time);
  source.connect(band); band.connect(fadeInOut(a, vol, t, time));
  source.start(t, Math.random()); source.stop(t + time + 0.02);
}

const lift = link => 2 ** (Math.min(link, 8) * 2 / 12);   // up a whole tone per link

// Swallowing, then a note that belongs to the color.
function gulp(a, color, link) {
  tone(a, 'sine', 300, 120, 0.09, 0.4, 0.14); tone(a, 'sine', 130, 380, 0.09, 0.35, 0.22);
  const note = 523 * 2 ** ([0, 2, 4, 7, 9, 12][color] / 12) * lift(link);
  tone(a, 'sine', note, note, 0.4, 0.22, 0.16); tone(a, 'sine', note * 2, note * 2, 0.25, 0.08, 0.16);
}

// Creasing paper: n sharp little clicks within `time`.
function crackle(a, n, time, vol) {
  for (let i = 0; i < n; i++) {
    const from = 2600 + Math.random() * 3400;
    hiss(a, from, from * 0.7, 1.5, 0.012 + Math.random() * 0.02, vol * (0.5 + Math.random() * 0.5), (i + Math.random() * 0.8) / n * time);
  }
}

const SOUNDS = {
  // Hitting a surface: a soft pat when gentle, a big wet slap when hard.
  splat(a, hard) {
    tone(a, 'triangle', lerp(210, 170, hard), lerp(120, 60, hard), lerp(0.08, 0.24, hard), lerp(0.05, 0.6, hard ** 1.5));
    hiss(a, lerp(700, 1500, hard), 260, 1.2, lerp(0.06, 0.26, hard), lerp(0.06, 0.8, hard ** 1.5));
    if (hard > 0.7) tone(a, 'sine', 130, 330, 0.2, 0.25, 0.16);   // and he springs back
  },
  // `link`: how far into a chain he is. Every link sounds a step higher.
  tongue(a, link = 0) { const up = lift(link); hiss(a, 900 * up, 3800 * up, 2.5, 0.1, 0.6); tone(a, 'sine', 420 * up, 1100 * up, 0.08, 0.15 + 0.1 * Math.min(link, 1)); },
  // Crunch, crunch, gulp.
  eat(a, color, link = 0) {
    hiss(a, 2400, 700, 1.5, 0.05, 0.9); hiss(a, 1700, 450, 1.5, 0.07, 0.9, 0.07);
    tone(a, 'triangle', 200, 90, 0.09, 0.4);
    gulp(a, color, link);
  },
  // The same with paper: it crumples instead of crunching.
  eatPaper(a, color, link = 0) { crackle(a, 6, 0.13, 0.9); hiss(a, 1500, 500, 1.2, 0.1, 0.45); gulp(a, color, link); },
  // He hops out of the way.
  dodge(a) { tone(a, 'sine', 360, 920, 0.11, 0.24); hiss(a, 900, 2200, 1.5, 0.08, 0.12); },
  // Spit bounces off cardboard, and a box gets ripped open.
  tok(a) { tone(a, 'triangle', 210, 130, 0.06, 0.22); hiss(a, 800, 500, 2, 0.03, 0.12); },
  ripBox(a) { hiss(a, 480, 1900, 1, 0.24, 0.6); crackle(a, 6, 0.22, 0.4); tone(a, 'triangle', 150, 70, 0.12, 0.35); },
  // A stack of notes bursts, and its pages fly.
  pages(a) { hiss(a, 900, 3600, 0.9, 0.16, 0.4); crackle(a, 7, 0.24, 0.35); },
  // A paper plane flicks a pellet.
  throw(a) { hiss(a, 2600, 900, 2, 0.07, 0.3); tone(a, 'triangle', 520, 260, 0.06, 0.12); },
  // It creases as it leans back, and swishes as it stabs.
  lean(a) { crackle(a, 2, 0.09, 0.12); },
  jab(a) { hiss(a, 3800, 1300, 1.6, 0.08, 0.22); },
  // A paper triangle bursts.
  rip(a) { hiss(a, 1700, 5200, 1, 0.1, 0.5); crackle(a, 3, 0.1, 0.4); tone(a, 'triangle', 300, 140, 0.08, 0.15); },
  hurt(a) { tone(a, 'square', 330, 95, 0.24, 0.16); hiss(a, 1300, 300, 1, 0.18, 0.5); },
  over(a) { [392, 330, 262, 196].forEach((f, i) => tone(a, 'triangle', f, f * 0.94, i < 3 ? 0.2 : 0.6, 0.35, 0.2 + i * 0.19)); },
  wake(a) { tone(a, 'sine', 480, 1150, 0.09, 0.3); tone(a, 'sine', 700, 1500, 0.1, 0.25, 0.09); },
  latch(a) { tone(a, 'sine', 950, 420, 0.06, 0.35); tone(a, 'triangle', 130, 300, 0.12, 0.2, 0.03); },
  // A small wet flick, quiet because it happens all the time.
  spit(a) { tone(a, 'sine', 620, 260, 0.06, 0.1); hiss(a, 1500, 700, 2, 0.04, 0.1); },
  hit(a) { hiss(a, 1100, 500, 2, 0.05, 0.16); },
  buy(a) { [660, 880, 1320].forEach((f, i) => tone(a, 'sine', f, f, 0.12, 0.2, i * 0.06)); },
  // One soft footstep of a hop.
  step(a) { tone(a, 'sine', 240, 150, 0.06, 0.07); },
  // Body slam: the harder it is, the deeper and longer.
  slam(a, hard) {
    tone(a, 'triangle', lerp(240, 170, hard), 70, 0.16, 0.5); hiss(a, 1400, 300, 1.2, 0.13, 0.55);
  },
  // A round is cleared, and a boss is coming.
  clear(a) { [523, 659, 784, 1047].forEach((f, i) => tone(a, 'triangle', f, f, i < 3 ? 0.14 : 0.5, 0.3, i * 0.1)); },
  boss(a) { [0, 0.35].forEach(t => { tone(a, 'sawtooth', 98, 73, 0.3, 0.22, t); tone(a, 'triangle', 196, 147, 0.3, 0.3, t); }); },
  ko(a) { tone(a, 'triangle', 620, 180, 0.22, 0.25); hiss(a, 2200, 600, 1.5, 0.08, 0.4); },
};

let unfocused = false;   // silent while you're in another window or tab

function sound(name, ...args) {
  if (!audio || muted || unfocused || audio.ac.state !== 'running') return;
  const now = audio.ac.currentTime;
  if (now - (audio.lastPlayed[name] ?? -1) < 0.05) return;   // never the same one twice at once
  audio.lastPlayed[name] = now;
  SOUNDS[name](audio, ...args);
}

function setMuted(on) {
  muted = on;
  try { localStorage.setItem('blobDemosMuted', on ? 'yes' : 'no'); } catch {}
}

// Follows the game every frame: volume, pausing and the dizzy warble.
function updateSound(a) {
  const paused = mode !== 'play' && mode !== 'shop', now = a.ac.currentTime;
  if (paused !== a.paused) { a.paused = paused; if (paused) a.ac.suspend(); else a.ac.resume(); }
  a.out.gain.setTargetAtTime(muted || unfocused ? 0 : loudness(), now, 0.02);
  a.voices.daze.gain.setTargetAtTime(0.07 * clamp(slime.dizzy / 0.3, 0, 1), now, 0.03);
  a.voices.daze.pitch.setTargetAtTime(560 + 130 * Math.sin(slime.age * 12), now, 0.03);
}

// How sliders show their values.
const px = v => `${v} px`, speed = v => `${v} px/s`, percent = v => `${Math.round(v * 100)}%`;
const seconds = v => `${v.toFixed(2)} s`, plain = v => String(v);
