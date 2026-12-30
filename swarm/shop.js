'use strict';

// Goo and what it buys. TUNE holds the starting numbers; `now` holds them with the upgrades
// added, and the fight uses `now` for everything that can be upgraded.
// Goo and upgrades last one run. Pearls, earned by clearing rounds, are kept forever
// (see pearls.js for what they buy).
// Leaving the page halfway a run is fine: it goes on from the start of the same round.

const less = (start, level) => start * 0.88 ** level;   // each level takes 12% off

// `stat` is the number in `now` that it changes, `at` gives that number for a level.
const UPGRADES = [
  { id: 'cool', name: 'Quick tongue', about: 'Grapple cooldown', stat: 'grappleEvery', price: 24, max: 10,
    at: level => less(TUNE.grappleEvery, level), show: v => `${v.toFixed(2)} s` },
  { id: 'range', name: 'Long tongue', about: 'Grapple range, so longer lines too', stat: 'grappleRange', price: 24, max: 10,
    at: level => TUNE.grappleRange + 25 * level, show: px },
  { id: 'wide', name: 'Wide bite', about: 'How far off the line the tongue still catches triangles', stat: 'biteWidth', price: 30, max: 8,
    at: level => TUNE.biteWidth + 6 * level, show: px },
  { id: 'chain', name: 'Chain bite', about: 'Chance to grapple again right away', stat: 'chain', price: 40, max: 7,
    at: level => level * 0.1, show: percent },
  { id: 'combo', name: 'Combo feast', about: 'Extra goo and health for each further meal in a combo, growing up to 10 meals', stat: 'comboBonus', price: 30, max: 10,
    at: level => level * 0.05, show: v => `+${percent(v)}` },
  { id: 'land', name: 'Heavy landing', about: 'Damage to everything around him when a grapple ends. Pops from it pay like a meal', stat: 'landDamage', price: 30, max: 6,
    at: level => 3 * level, show: String },
  { id: 'trail', name: 'Sticky trail', about: 'How much his slime slows triangles. It also gets bigger and stays longer', stat: 'trailSlow', price: 24, max: 8,
    at: level => 0.08 * level, show: percent },
  { id: 'fast', name: 'Fast spit', about: 'Time between spits', stat: 'spitEvery', price: 20, max: 10,
    at: level => less(TUNE.spitEvery, level), show: v => `${v.toFixed(2)} s` },
  { id: 'strong', name: 'Strong spit', about: 'Spit damage. What a pop leaves over hits the next one', stat: 'spitDamage', price: 20, max: 10,
    at: level => TUNE.spitDamage * (1 + SOUR * perks.sour) * (1 + 0.25 * level), show: v => String(Math.round(v * 10) / 10) },
  { id: 'swarm', name: 'Bigger swarm', about: 'How many triangles each round has. They come faster too: more goo, more danger', stat: 'crowd', price: 30, max: 10,
    at: level => 1 + 0.1 * level, show: percent },
  { id: 'tough', name: 'Tough skin', about: 'Most health', stat: 'health', price: 24, max: 10,
    at: level => TUNE.health + BELLY * perks.belly + 20 * level, show: String },
  { id: 'meals', name: 'Rich meals', about: 'Health per meal', stat: 'mealHeal', price: 24, max: 10,
    at: level => TUNE.mealHeal + 0.5 * level, show: String },
];

const KEYS = [...'1234567890-='];   // one for each card, in order
const CODES = KEYS.map(k => ({ '-': 'Minus', '=': 'Equal' }[k] ?? `Digit${k}`));

const now = {};
const levels = Object.fromEntries(UPGRADES.map(u => [u.id, 0]));
let goo = 0, crumbs = 0;   // crumbs: the part of a goo earned but not paid out yet
let pearls = 0, bestRound = 1, runRound = 1;   // runRound: the round this run is in
let resuming = false;      // the next reset goes on with a saved run

function newRun() {
  goo = POCKET * perks.pocket; crumbs = 0; runRound = 1;
  for (const u of UPGRADES) levels[u.id] = tested ? u.max : 0;
}

function applyUpgrades() {
  for (const u of UPGRADES) now[u.stat] = u.at(levels[u.id]);
  now.spawnEvery = less(TUNE.spawnEvery, levels.swarm);
  now.maxEnemies = TUNE.maxEnemies + 4 * levels.swarm;
}

// 12,345 in full, then 123K, 1.23M and so on.
const count = n => n.toLocaleString('en-US', n < 1e5 ? {} : { notation: 'compact', maximumSignificantDigits: 3 });

const priceOf = u => Math.round(u.price * TUNE.priceScale * TUNE.priceGrowth ** levels[u.id]);

function earn(amount, x, y) {
  crumbs += amount;
  const paid = Math.floor(crumbs + 1e-6);
  crumbs -= paid; goo += paid;
  if (paid > 0) number(`+${paid}`, x, y, 22, COLORS.goo, true);
}

// Makes a change, and if that raises his most health, gives him that much right away.
function withMoreHealth(change) {
  const before = now.health;
  change();
  applyUpgrades();
  if (slime.act !== 'down') { slime.health = clamp(slime.health + Math.max(now.health - before, 0), 0, now.health); slime.squashV += 6; }
}

function buy(u) {
  const price = priceOf(u);
  if (!unlocked(u) || levels[u.id] >= u.max || goo < price) return false;
  goo -= price;
  withMoreHealth(() => { levels[u.id]++; });
  sound('buy');
  saveShop();
  return true;
}

// For testing: every upgrade at its most. `tested` holds the run and the pearls from before,
// and the same button puts them back, so a test never counts.
let tested = null;
const maxButton = document.getElementById('maxAll');
const maxLevels = () => Object.fromEntries(UPGRADES.map(u => [u.id, u.max]));

function nameMaxButton() {
  maxButton.textContent = tested ? 'Put my upgrades back' : 'Max upgrades';
  maxButton.title = tested ? 'Back to the run and the pearls from before the test' : 'For testing: every upgrade at its highest level';
}
maxButton.addEventListener('click', () => {
  if (tested) {
    ({ goo, pearls, spent, bestRound, round: runRound } = tested);
    crumbs = 0; Object.assign(levels, tested.levels); Object.assign(perks, tested.perks);
    tested = null; resuming = true; reset();
  } else { tested = { goo, levels: { ...levels }, round: runRound, pearls, spent, perks: { ...perks }, bestRound }; withMoreHealth(() => Object.assign(levels, maxLevels())); }
  nameMaxButton(); saveShop();
});

// Auto-buy: gets the cheapest ticked upgrade as soon as there is goo for it. With only one
// ticked it saves up for that. The switch and the ticks are kept for every run.
let auto = false, autoIn = 0;
const skipped = new Set();   // ids without a tick

function autoBuy(dt) {
  autoIn -= dt;
  if (!auto || autoIn > 0 || slime.act === 'down') return;
  const wanted = UPGRADES.filter(u => unlocked(u) && !skipped.has(u.id) && levels[u.id] < u.max);
  if (!wanted.length) return;
  const u = wanted.reduce((a, b) => (priceOf(b) < priceOf(a) ? b : a));
  if (!buy(u)) return;
  autoIn = 0.4;   // one at a time, so you can see what he gets
  number(`${u.name} ${levels[u.id]}`, slime.x, slime.y - 58, 20, COLORS.text);
}

function loadShop() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(`${SAVE_NAME}Run`)) || {}; } catch {}
  const whole = (v, most) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, most) : 0);
  const levelsOf = (from, list = UPGRADES) => Object.fromEntries(list.map(u => [u.id, whole(from?.[u.id], u.max)]));
  const runOf = from => ({ goo: whole(from.goo, 1e9), round: Math.max(whole(from.round, 999), 1), pearls: whole(from.pearls, 1e9), spent: whole(from.spent, 1e9), perks: levelsOf(from.perks, PERKS), bestRound: Math.max(whole(from.bestRound, 999), 1) });
  const run = runOf(saved);
  ({ goo, pearls, spent, bestRound, round: runRound } = run);
  Object.assign(perks, run.perks);
  if (saved.tested) tested = { ...runOf(saved.tested), levels: levelsOf(saved.tested.levels) };
  resuming = true;
  Object.assign(levels, tested ? maxLevels() : levelsOf(saved.levels));
  auto = saved.auto === true;
  for (const u of UPGRADES) if (Array.isArray(saved.skipped) && saved.skipped.includes(u.id)) skipped.add(u.id);
  nameMaxButton(); showAuto();
}
function saveShop() {
  const run = slime.act === 'down' && !slime.rested ? { goo: POCKET * perks.pocket, levels: {}, round: 1 } : { goo, levels, round: runRound };   // a lost run stays lost
  try { localStorage.setItem(`${SAVE_NAME}Run`, JSON.stringify({ ...run, pearls, spent, perks, bestRound, tested, auto, skipped: [...skipped] })); } catch {}
}
addEventListener('pagehide', saveShop);
setInterval(saveShop, 5000);

// --- The row of cards under the arena --------------------------------------

const shop = document.getElementById('shop');
const DROP = '<svg class="drop" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 0C8 5 12 7 12 11A6 5 0 0 1 0 11C0 7 4 5 6 0Z"/></svg>';

shop.innerHTML = `<div id="purse"><div id="goo" title="Goo to spend in this run">${DROP}<b></b></div><div id="pearls" title="Pearls, kept forever">${PEARL}<b></b> pearls</div><button id="pearlShop"></button><button id="auto"></button><button id="wipe"></button><button id="refund"></button></div>
  <div id="pages"><div id="upgrades" class="cards"></div><div id="perks" class="cards"></div></div>`;

function makeCard(key, item, act) {
  const card = document.createElement('button');
  card.className = 'upgrade'; card.title = item.about;
  card.innerHTML = `<span class="name"><kbd>${key}</kbd> ${item.name}</span><span class="change"></span>
    <span class="cost"></span><span class="bar"><i></i></span>`;
  card.addEventListener('click', act);
  return card;
}
const affordable = (have, price) => (price > 0 ? have / price : 1);   // 1 or more is enough
function fillCard(item, change, cost, level, full, share) {
  const part = q => item.card.querySelector(q), ready = !full && share >= 1;
  part('.change').textContent = change;
  part('.cost').innerHTML = `${cost}<small>${level}/${item.max}</small>`;
  part('.bar i').style.width = full ? '0' : `${Math.min(share, 1) * 100}%`;
  item.card.classList.toggle('ready', ready);
  item.card.setAttribute('aria-disabled', !ready);
}

const pick = u => (unlocked(u) ? buy(u) : showPage(true));   // a locked card leads to the pearl shop
for (const [i, u] of UPGRADES.entries()) {
  const card = makeCard(KEYS[i], u, () => pick(u));
  u.tick = document.createElement('button');
  u.tick.className = 'tick'; u.tick.setAttribute('role', 'checkbox');
  u.tick.setAttribute('aria-label', `Auto-buy ${u.name}`); u.tick.title = 'Whether auto-buy may get this one';
  u.tick.addEventListener('click', () => { if (!skipped.delete(u.id)) skipped.add(u.id); showAuto(); saveShop(); });
  const slot = document.createElement('div');
  slot.className = 'slot'; slot.append(card, u.tick);
  document.getElementById('upgrades').append(slot);
  u.card = card;
}

const autoButton = document.getElementById('auto');
function showAuto() {
  autoButton.textContent = `Auto-buy: ${auto ? 'on' : 'off'} (B)`;
  autoButton.setAttribute('aria-pressed', auto);
  shop.classList.toggle('auto', auto);
  for (const u of UPGRADES) u.tick.setAttribute('aria-checked', !skipped.has(u.id));
}
function setAuto(on) { auto = on; showAuto(); saveShop(); }
autoButton.title = 'Buys the cheapest ticked upgrade as soon as there is enough goo';
autoButton.addEventListener('click', () => setAuto(!auto));

// Over the arena, only there between two runs.
const nextRun = document.getElementById('nextRun');
function startNextRun() { if (mode === 'shop') mode = 'play'; }   // and then he gets up
nextRun.addEventListener('click', startNextRun);

// Runs every frame, but only touches the page when something changed.
let shown = '';
function drawShop() {
  nextRun.hidden = mode !== 'shop';
  const state = JSON.stringify([goo, pearls, levels, perks, tested, TUNE]);
  if (state === shown) return;
  shown = state;
  document.querySelector('#goo b').textContent = count(goo);
  document.querySelector('#pearls b').textContent = count(pearls);
  for (const u of UPGRADES) {
    const level = levels[u.id], price = priceOf(u), full = level >= u.max, open = unlocked(u);
    u.card.parentElement.classList.toggle('locked', !open);
    if (!open) { fillCard(u, 'Locked', `${PEARL}Pearl shop`, 0, true, 0); continue; }
    fillCard(u, u.show(u.at(level)) + (full ? '' : ` → ${u.show(u.at(level + 1))}`), full ? 'Full' : DROP + count(price), level, full, affordable(goo, price));
  }
  drawPerks();
}

// A button that asks once more before it does something big.
function askTwice(button, name, question, act) {
  let sure = 0;
  const ask = on => { clearTimeout(sure); sure = on ? setTimeout(ask, 3000, false) : 0; button.textContent = on ? question() : name; };
  button.addEventListener('click', () => { const go = sure; ask(!go); if (go) act(); });
  ask(false);
}
function startOver() {
  pearls = 0; bestRound = 1; clearPerks();
  tested = null; nameMaxButton();
  reset(); saveShop();
}
askTwice(document.getElementById('wipe'), 'Start from zero', () => 'Sure? Click again', startOver);

// The menu can reset progress while this page is open in another tab, or kept by the browser
// for the back button. It leaves a save without goo, and then this page starts over as well,
// so it doesn't save the old progress again.
function checkReset(saved) {
  try { if (JSON.parse(saved)?.goo === undefined) startOver(); } catch {}
}
addEventListener('storage', e => { if (e.key === `${SAVE_NAME}Run`) checkReset(e.newValue); });
addEventListener('pageshow', e => { if (e.persisted) try { checkReset(localStorage.getItem(`${SAVE_NAME}Run`)); } catch {} });

addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof Element && e.target.closest('#panel')) return;   // moving a slider
  if (e.code === 'KeyB') setAuto(!auto);
  if (e.code === 'KeyP') showPage(!pearlPage);
  if (e.code === 'Enter' && !e.target.closest?.('button, a')) startNextRun();
  const i = CODES.indexOf(e.code.replace('Numpad', 'Digit').replace('DigitSubtract', 'Minus'));
  if (pearlPage && PERKS[i]) buyPerk(PERKS[i]);
  if (!pearlPage && UPGRADES[i]) pick(UPGRADES[i]);
});

buildPerks(); showPage(false); loadShop();
