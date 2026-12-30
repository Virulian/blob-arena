'use strict';

// The slider panel, the keys and the main loop, shared by the demos that tune themselves.
// A game loads this last. It provides TUNE, SLIDERS and SAVE_NAME, plus reset(), update(dt),
// draw(), mode and slime.

const DEFAULTS = { ...TUNE };
const panel = document.getElementById('panel'), stage = document.getElementById('stage');
const copyButton = document.getElementById('copy'), copyText = document.getElementById('copyText');
const rows = new Map();
const folds = [], foldButton = document.getElementById('fold');   // the slider groups, each folds open and closed
const changedKeys = () => [...rows.keys()].filter(k => TUNE[k] !== DEFAULTS[k]);

function setTune(key, value) {
  TUNE[key] = value;
  const { row, input, output, was, show, fold } = rows.get(key);
  const changed = value !== DEFAULTS[key];
  input.value = value;
  output.textContent = show(value);
  input.setAttribute('aria-valuetext', show(value));
  row.classList.toggle('changed', changed);
  was.style.visibility = changed ? 'visible' : 'hidden';   // keeps its space, so rows never shift mid-drag
  // A closed group still tells how many of its sliders were changed.
  const n = fold.keys.filter(k => TUNE[k] !== DEFAULTS[k]).length;
  fold.note.textContent = n ? `${n} changed` : '';
  copyButton.disabled = document.getElementById('resetAll').disabled = !changedKeys().length;
  copyText.hidden = true;
}

// Only changed values are kept, so new defaults in this file still take effect.
function saveTune() {
  const changed = Object.fromEntries(changedKeys().map(k => [k, TUNE[k]]));
  try { localStorage.setItem(`${SAVE_NAME}Tune`, JSON.stringify(changed)); } catch {}
}

// Which groups are open is kept between visits.
function foldChanged() {
  foldButton.textContent = folds.some(f => f.box.open) ? 'Close all' : 'Open all';
  try { localStorage.setItem(`${SAVE_NAME}Open`, JSON.stringify(folds.filter(f => f.box.open).map(f => f.name))); } catch {}
}
foldButton.addEventListener('click', () => {
  const open = !folds.some(f => f.box.open);
  for (const f of folds) f.box.open = open;
});

function buildPanel() {
  let saved = {}, open = [];
  try { open = JSON.parse(localStorage.getItem(`${SAVE_NAME}Open`)) || []; } catch {}
  try { saved = JSON.parse(localStorage.getItem(`${SAVE_NAME}Tune`)) || {}; } catch {}

  for (const [group, items] of Object.entries(SLIDERS)) {
    const box = document.createElement('details');
    box.innerHTML = `<summary>${group}<span></span></summary>`;
    box.open = Array.isArray(open) && open.includes(group);
    box.addEventListener('toggle', foldChanged);
    const fold = { name: group, box, note: box.querySelector('span'), keys: items.map(i => i[0]) };
    folds.push(fold);
    document.getElementById('sliders').append(box);
    for (const [key, name, min, max, step, show] of items) {
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `<div class="head"><label for="t-${key}">${name}</label>
        <button class="was" title="Put back the original value">was ${show(DEFAULTS[key])}</button><output></output></div>
        <input type="range" id="t-${key}" min="${min}" max="${max}" step="${step}">`;
      const [input, output, was] = ['input', 'output', '.was'].map(q => row.querySelector(q));
      rows.set(key, { row, input, output, was, show, fold });
      input.addEventListener('input', () => { setTune(key, Number(input.value)); saveTune(); });
      was.addEventListener('click', () => { setTune(key, DEFAULTS[key]); saveTune(); });
      box.append(row);
      const v = saved[key];
      setTune(key, Number.isFinite(v) ? clamp(v, min, max) : DEFAULTS[key]);
    }
  }
  foldChanged();
  saveTune();   // forget saved values that match the defaults by now
}

copyButton.addEventListener('click', async () => {
  const str = `${document.title} settings\n` + changedKeys().map(k => `${k}: ${TUNE[k]},  // was ${DEFAULTS[k]}`).join('\n');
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
  if (el?.closest('#panel, #shop') && el !== copyText) el.blur();
}));
document.getElementById('leave').addEventListener('click', togglePanel);

// --- Input and main loop ---------------------------------------------------

function togglePanel() { panel.hidden = !panel.hidden; resize(); }

const menu = document.getElementById('menu');   // back to the hub, only shown when not playing
const inPanel = e => e.target instanceof Element && Boolean(e.target.closest('#panel, #shop'));   // some games have a shop

addEventListener('keydown', e => {
  if (inPanel(e) && e.code !== 'KeyT') return;   // the keyboard is adjusting a slider
  wakeAudio();
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyT') togglePanel();
  if (e.code === 'KeyH' && mode !== 'play') { menu.click(); return; }
  if (e.code === 'KeyM') setMuted(!muted);
  if (e.code === 'KeyR') { reset(); mode = 'play'; }
  if (e.code === 'Space' || (e.code === 'Escape' && mode !== 'shop')) mode = mode === 'play' ? 'paused' : 'play';
});
addEventListener('pointerdown', e => {
  wakeAudio();
  if (e.button === 0 && !inPanel(e) && e.target !== menu && mode !== 'play' && mode !== 'shop') mode = 'play';
});

function resize() {
  const scale = Math.min(stage.clientWidth / W, stage.clientHeight / H), dpr = devicePixelRatio || 1;
  canvas.style.width = `${W * scale}px`; canvas.style.height = `${H * scale}px`;
  canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
}
addEventListener('resize', resize);
new ResizeObserver(resize).observe(stage);   // also when a shop below it grows or shrinks

let last = performance.now(), bank = 0, held = false;   // held: the browser stopped drawing the page
const CATCH_UP = 120;   // seconds, the most to play at once after being held

// Plays the time since the last call.
function advance(now) {
  if (mode === 'play') bank += clamp((now - last) / 1000, 0, CATCH_UP) * TUNE.gameSpeed;
  last = Math.max(last, now);
  for (; mode === 'play' && bank >= STEP; bank -= STEP) update(STEP);
  if (mode !== 'play') bank = 0;   // a run that ended leaves nothing to catch up on
}

// In another window or tab the fight goes on without sound. Browsers don't draw a hidden page
// and only wake it now and then (at first every second, later about once a minute), so each
// time it wakes it plays everything it missed.
function setUnfocused(on) { unfocused = on; if (audio) updateSound(audio); }
addEventListener('blur', () => setUnfocused(true));
addEventListener('focus', () => setUnfocused(false));
setInterval(() => {
  if (performance.now() - last < 500) return;   // still being drawn
  held = true; setUnfocused(true);
  advance(performance.now());
}, 1000);

function frame(now) {
  advance(now);
  if (held) { held = false; setUnfocused(!document.hasFocus()); }
  if (audio) updateSound(audio);
  menu.hidden = mode === 'play';
  draw();
  requestAnimationFrame(frame);
}

buildPanel(); reset(); resize(); requestAnimationFrame(frame);
