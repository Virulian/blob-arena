'use strict';

// Goo and what it buys. TUNE holds the starting numbers; `now` holds them with the upgrades
// added, and the fight uses `now` for everything that can be upgraded.
// Goo and upgrades are kept when he goes down, when the fight starts over, and between visits.

const less = (start, level) => start * 0.88 ** level;   // each level takes 12% off

// `stat` is the number in `now` that it changes, `at` gives that number for a level.
const UPGRADES = [
  { id: 'cool', name: 'Quick tongue', about: 'Grapple cooldown', stat: 'grappleEvery', price: 12, max: 10,
    at: level => less(TUNE.grappleEvery, level), show: v => `${v.toFixed(2)} s` },
  { id: 'chain', name: 'Chain bite', about: 'Chance to grapple again right away', stat: 'chain', price: 20, max: 7,
    at: level => level * 0.1, show: percent },
  { id: 'fast', name: 'Fast spit', about: 'Time between spits', stat: 'spitEvery', price: 10, max: 10,
    at: level => less(TUNE.spitEvery, level), show: v => `${v.toFixed(2)} s` },
  { id: 'strong', name: 'Strong spit', about: 'Spit damage. What a pop leaves over hits the next one', stat: 'spitDamage', price: 10, max: 10,
    at: level => TUNE.spitDamage * (1 + 0.25 * level), show: v => String(Math.round(v * 10) / 10) },
  { id: 'swarm', name: 'Bigger swarm', about: 'Triangles per minute: more goo, more danger', stat: 'spawnEvery', price: 15, max: 10,
    at: level => less(TUNE.spawnEvery, level), show: v => String(Math.round(60 / v)) },
  { id: 'tough', name: 'Tough skin', about: 'Most health', stat: 'health', price: 12, max: 10,
    at: level => TUNE.health + 20 * level, show: String },
  { id: 'meals', name: 'Rich meals', about: 'Health per meal', stat: 'mealHeal', price: 12, max: 10,
    at: level => TUNE.mealHeal + level, show: String },
];

const now = {};
const levels = Object.fromEntries(UPGRADES.map(u => [u.id, 0]));
let goo = 0;

function applyUpgrades() {
  for (const u of UPGRADES) now[u.stat] = u.at(levels[u.id]);
  now.maxEnemies = TUNE.maxEnemies + 4 * levels.swarm;
}

const priceOf = u => Math.round(u.price * TUNE.priceScale * TUNE.priceGrowth ** levels[u.id]);

function earn(amount, x, y) {
  goo += amount;
  if (amount > 0) number(`+${amount}`, x, y, 22, COLORS.goo, true);
}

function buy(u) {
  const price = priceOf(u);
  if (levels[u.id] >= u.max || goo < price) return false;
  goo -= price; levels[u.id]++;
  const before = now.health;
  applyUpgrades();
  if (slime.act !== 'down') { slime.health += now.health - before; slime.squashV += 6; }
  sound('buy');
  saveShop();
  return true;
}

function loadShop() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(`${SAVE_NAME}Shop`)) || {}; } catch {}
  const whole = (v, most) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, most) : 0);
  goo = whole(saved.goo, 1e9);
  for (const u of UPGRADES) levels[u.id] = whole(saved.levels?.[u.id], u.max);
}
function saveShop() {
  try { localStorage.setItem(`${SAVE_NAME}Shop`, JSON.stringify({ goo, levels })); } catch {}
}
addEventListener('pagehide', saveShop);
setInterval(saveShop, 5000);

// --- The row of cards under the arena --------------------------------------

const shop = document.getElementById('shop');
const DROP = '<svg class="drop" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 0C8 5 12 7 12 11A6 5 0 0 1 0 11C0 7 4 5 6 0Z"/></svg>';

shop.innerHTML = `<div id="purse"><div id="goo" title="Goo to spend">${DROP}<b></b></div><button id="wipe"></button></div>`;
for (const [i, u] of UPGRADES.entries()) {
  const card = document.createElement('button');
  card.className = 'upgrade'; card.title = u.about;
  card.innerHTML = `<span class="name"><kbd>${i + 1}</kbd> ${u.name}</span><span class="change"></span>
    <span class="cost"></span><span class="bar"><i></i></span>`;
  card.addEventListener('click', () => buy(u));
  shop.append(card);
  u.card = card;
}

// Runs every frame, but only touches the page when something changed.
let shown = '';
function drawShop() {
  const state = JSON.stringify([goo, levels, TUNE]);
  if (state === shown) return;
  shown = state;
  document.querySelector('#goo b').textContent = goo.toLocaleString('en-US');
  for (const u of UPGRADES) {
    const level = levels[u.id], price = priceOf(u), full = level >= u.max;
    const part = q => u.card.querySelector(q);
    part('.change').textContent = u.show(u.at(level)) + (full ? '' : ` → ${u.show(u.at(level + 1))}`);
    part('.cost').innerHTML = `${full ? 'Full' : DROP + price.toLocaleString('en-US')}<small>${level}/${u.max}</small>`;
    part('.bar i').style.width = full ? '0' : `${Math.min(goo / (price || 1), 1) * 100}%`;
    u.card.classList.toggle('ready', !full && goo >= price);
    u.card.setAttribute('aria-disabled', full || goo < price);
  }
}

// Asks once more before throwing everything away.
const wipe = document.getElementById('wipe');
let sure = 0;
function askWipe(on) { clearTimeout(sure); sure = on ? setTimeout(askWipe, 3000, false) : 0; wipe.textContent = on ? 'Sure? Click again' : 'Start from zero'; }
wipe.addEventListener('click', () => {
  if (!sure) { askWipe(true); return; }
  askWipe(false);
  goo = 0; bestTime = 0;
  for (const u of UPGRADES) levels[u.id] = 0;
  saveShop(); reset();
});

addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof Element && e.target.closest('#panel')) return;   // moving a slider
  const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (n && UPGRADES[n[1] - 1]) buy(UPGRADES[n[1] - 1]);
});

askWipe(false); loadShop();
