'use strict';

// The slider panel, the keys and the main loop.

const px = v => `${v} px`, speed = v => `${v} px/s`, percent = v => `${Math.round(v * 100)}%`;
const seconds = v => `${v.toFixed(2)} s`, plain = v => String(v);

// key, label, lowest, highest, step, how to show it
const SLIDERS = {
  'General': [
    ['gameSpeed', 'Game speed', 0.1, 4, 0.1, percent],
    ['volume', 'Volume', 0, 1, 0.05, percent],
  ],
  'Walking': [
    ['walkSpeed', 'Walking speed', 20, 400, 5, speed],
    ['hopHeight', 'Hop height (0 = slide)', 0, 60, 1, px],
    ['hopTime', 'Hop length', 0.15, 0.8, 0.01, seconds],
    ['groupGap', 'Distance between groups', 250, 1200, 10, px],
    ['groupMax', 'Biggest group', 1, 6, 1, plain],
  ],
  'His attack': [
    ['attackEvery', 'Time between slams', 0.2, 3, 0.05, seconds],
    ['windTime', 'Wind-up', 0.05, 1, 0.01, seconds],
    ['slamDamage', 'Slam damage', 1, 50, 1, plain],
    ['slamWidth', 'Slam width', 0, 200, 2, px],
    ['knockback', 'Knockback', 0, 150, 2, px],
    ['stagger', 'Stagger time', 0, 1.5, 0.05, seconds],
    ['reach', 'Reach', 60, 200, 2, px],
    ['health', 'Health', 10, 300, 5, plain],
  ],
  'Eating': [
    ['eatTime', 'Time per meal', 0.2, 2, 0.05, seconds],
    ['mealHeal', 'Health per meal', 0, 50, 1, plain],
  ],
  'Triangles': [
    ['enemyHealth', 'Health', 1, 200, 1, plain],
    ['enemyDamage', 'Stab damage', 0, 50, 1, plain],
    ['enemyAttackEvery', 'Rest between stabs', 0.1, 5, 0.1, seconds],
    ['enemyWind', 'Warning before a stab', 0.05, 1.5, 0.05, seconds],
    ['enemySpeed', 'Walking speed', 10, 300, 5, speed],
  ],
  'Impact and luck': [
    ['timingLuck', 'Timing luck', 0, 0.6, 0.05, percent],
    ['hitStop', 'Freeze on a hit', 0, 0.25, 0.01, seconds],
    ['shake', 'Screen shake', 0, 15, 0.5, px],
  ],
};

const DEFAULTS = { ...TUNE };
const panel = document.getElementById('panel'), stage = document.getElementById('stage');
const copyButton = document.getElementById('copy'), copyText = document.getElementById('copyText');
const rows = new Map();
const changedKeys = () => [...rows.keys()].filter(k => TUNE[k] !== DEFAULTS[k]);

function setTune(key, value) {
  TUNE[key] = value;
  const { row, input, output, was, show } = rows.get(key);
  const changed = value !== DEFAULTS[key];
  input.value = value;
  output.textContent = show(value);
  input.setAttribute('aria-valuetext', show(value));
  row.classList.toggle('changed', changed);
  was.style.visibility = changed ? 'visible' : 'hidden';   // keeps its space, so rows never shift mid-drag
  copyButton.disabled = document.getElementById('resetAll').disabled = !changedKeys().length;
  copyText.hidden = true;
}

// Only changed values are kept, so new defaults in this file still take effect.
function saveTune() {
  const changed = Object.fromEntries(changedKeys().map(k => [k, TUNE[k]]));
  try { localStorage.setItem('blobBattlerTune', JSON.stringify(changed)); } catch {}
}

function buildPanel() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('blobBattlerTune')) || {}; } catch {}

  for (const [group, items] of Object.entries(SLIDERS)) {
    const h = document.createElement('h2');
    h.textContent = group;
    document.getElementById('sliders').append(h);
    for (const [key, name, min, max, step, show] of items) {
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `<div class="head"><label for="t-${key}">${name}</label>
        <button class="was" title="Put back the original value">was ${show(DEFAULTS[key])}</button><output></output></div>
        <input type="range" id="t-${key}" min="${min}" max="${max}" step="${step}">`;
      const [input, output, was] = ['input', 'output', '.was'].map(q => row.querySelector(q));
      rows.set(key, { row, input, output, was, show });
      input.addEventListener('input', () => { setTune(key, Number(input.value)); saveTune(); });
      was.addEventListener('click', () => { setTune(key, DEFAULTS[key]); saveTune(); });
      document.getElementById('sliders').append(row);
      const v = saved[key];
      setTune(key, Number.isFinite(v) ? clamp(v, min, max) : DEFAULTS[key]);
    }
  }
  saveTune();   // forget saved values that match the defaults by now
}

copyButton.addEventListener('click', async () => {
  const str = 'Blob Battler settings\n' + changedKeys().map(k => `${k}: ${TUNE[k]},  // was ${DEFAULTS[k]}`).join('\n');
  try {
    await navigator.clipboard.writeText(str);
    copyButton.textContent = 'Copied';
    setTimeout(() => { copyButton.textContent = 'Copy changes'; }, 1500);
  } catch {
    // No clipboard access: show the text to copy by hand.
    copyText.value = str; copyText.hidden = false; copyText.focus(); copyText.select();
  }
});
document.getElementById('resetAll').addEventListener('click', () => {
  for (const key of rows.keys()) setTune(key, DEFAULTS[key]);
  saveTune();
});
// After a mouse click in the panel, hand the keyboard straight back to the game.
addEventListener('pointerup', () => setTimeout(() => {
  const el = document.activeElement;
  if (panel.contains(el) && el !== copyText) el.blur();
}));
document.getElementById('leave').addEventListener('click', togglePanel);

// --- Input and main loop ---------------------------------------------------

function togglePanel() { panel.hidden = !panel.hidden; resize(); }

const menu = document.getElementById('menu');   // back to the hub, only shown when not playing
const inPanel = e => e.target instanceof Element && panel.contains(e.target);

addEventListener('keydown', e => {
  if (inPanel(e) && e.code !== 'KeyT') return;   // the keyboard is adjusting a slider
  wakeAudio();
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyT') togglePanel();
  if (e.code === 'KeyH' && mode !== 'play') { menu.click(); return; }
  if (e.code === 'KeyM') setMuted(!muted);
  if (e.code === 'KeyR') { reset(); mode = 'play'; }
  if (e.code === 'Space' || e.code === 'Escape') mode = mode === 'play' ? 'paused' : 'play';
});
addEventListener('pointerdown', e => {
  wakeAudio();
  if (e.button === 0 && !inPanel(e) && e.target !== menu && mode !== 'play') mode = 'play';
});
addEventListener('blur', () => { if (mode === 'play') mode = 'paused'; });

function resize() {
  const scale = Math.min(stage.clientWidth / W, stage.clientHeight / H), dpr = devicePixelRatio || 1;
  canvas.style.width = `${W * scale}px`; canvas.style.height = `${H * scale}px`;
  canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
}
addEventListener('resize', resize);

let last = performance.now(), bank = 0;
function frame(now) {
  if (mode === 'play') bank += Math.min((now - last) / 1000, 0.1) * TUNE.gameSpeed;
  last = now;
  for (; bank >= STEP; bank -= STEP) update(STEP);
  if (audio) updateSound(audio);
  menu.hidden = mode === 'play';
  draw();
  requestAnimationFrame(frame);
}

buildPanel(); reset(); resize(); requestAnimationFrame(frame);
