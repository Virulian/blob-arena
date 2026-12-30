'use strict';

// Pearls and what they buy, for good. The first three make every run begin stronger, the
// others add a locked upgrade to the goo shop. A refund gives every pearl back and starts a new run.

const BELLY = 25, SOUR = 0.25, POCKET = 60;   // what one level of the first three gives

const PERKS = [
  { id: 'belly', name: 'Big belly', about: 'More health in every run', price: 30, max: 5, what: 'Health', show: level => `+${BELLY * level}` },
  { id: 'sour', name: 'Sour spit', about: 'More spit damage in every run', price: 30, max: 5, what: 'Spit', show: level => `+${percent(SOUR * level)}` },
  { id: 'pocket', name: 'Goo pocket', about: 'Goo at the start of every new run', price: 30, max: 5, what: 'Goo', show: level => `+${POCKET * level}` },
  { id: 'wide', price: 50, max: 1 },     // these four unlock the upgrade with the same id
  { id: 'trail', price: 80, max: 1 },
  { id: 'combo', price: 120, max: 1 },
  { id: 'land', price: 160, max: 1 },
];

const perks = Object.fromEntries(PERKS.map(k => [k.id, 0]));   // the level of each
let spent = 0;             // all the pearls in them, for a refund

// An upgrade bought earlier in this run stays usable until the run ends.
const unlocked = u => Boolean(tested || perks[u.id] !== 0 || levels[u.id]);
const perkPrice = k => Math.round(k.price * TUNE.pearlPrices * 1.6 ** perks[k.id]);
const canBuyPerk = k => perks[k.id] < k.max && pearls >= perkPrice(k);

function buyPerk(k) {
  if (!canBuyPerk(k)) return;
  const price = perkPrice(k);
  pearls -= price; spent += price;
  withMoreHealth(() => { perks[k.id]++; });
  if (k.id === 'pocket' && mode === 'shop') goo += POCKET;   // the next run is already waiting
  sound('buy');
  saveShop();
}

function refund() {
  pearls += spent;
  clearPerks();
  if (mode === 'shop') newRun(); else reset();
  saveShop();
}
function clearPerks() { spent = 0; for (const k of PERKS) perks[k.id] = 0; }

// --- The page with pearl cards ---------------------------------------------

const PEARL = '<i class="pearl"></i>';
let pearlPage = false;

function buildPerks() {
  for (const [i, k] of PERKS.entries()) {
    const u = UPGRADES.find(u => u.id === k.id);
    if (u) Object.assign(k, { name: u.name, about: `Adds this to the goo shop. ${u.about}` });
    k.card = makeCard(KEYS[i], k, () => buyPerk(k));
    document.getElementById('perks').append(k.card);
  }
  document.getElementById('pearlShop').addEventListener('click', () => showPage(!pearlPage));
  askTwice(document.getElementById('refund'), 'Refund all', () => (mode === 'shop' ? 'Sure? Click again' : 'Sure? New run'), refund);
}

function showPage(on) {
  pearlPage = on;
  shop.classList.toggle('pearlPage', on);
  document.getElementById('pearlShop').textContent = on ? 'Goo shop (P)' : 'Pearl shop (P)';
}

function drawPerks() {
  for (const k of PERKS) {
    const level = perks[k.id], full = level >= k.max;
    const change = k.what ? `${k.what} ${k.show(level)}${full ? '' : ` → ${k.show(level + 1)}`}` : full ? 'In the goo shop' : 'New goo upgrade';
    fillCard(k, change, full ? 'Full' : PEARL + count(perkPrice(k)), level, full, affordable(pearls, perkPrice(k)));
  }
  document.getElementById('pearlShop').classList.toggle('ready', PERKS.some(canBuyPerk));
  document.getElementById('refund').disabled = !spent;
}
