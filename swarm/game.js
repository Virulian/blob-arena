'use strict';

// ---------------------------------------------------------------------------
// Tuning: change these numbers and refresh, or use the sliders while it runs.
// Distances are in px of the game world, times in seconds.
// ---------------------------------------------------------------------------
const TUNE = {
  gameSpeed: 1,
  volume: 0.6,
  // Moving
  moveSpeed: 150,
  hopHeight: 12,
  hopTime: 0.3,
  caution: 110,            // how close triangles can come before he backs away
  health: 100,
  // Hopping aside from a jab he sees coming
  dodge: 60,               // how far, 0 for never
  dodgeHeight: 24,
  dodgeEvery: 3,           // the rest in between, when jabs can catch him
  // Grapple: tongue out, wind up, fly in eating everything in line, slide on
  grappleEvery: 1.8,       // the cooldown, from one meal to the next grapple
  grappleRange: 260,
  biteWidth: 26,           // how far off the line a triangle can be and still get speared
  tongueSpeed: 2600,
  windTime: 0.12,
  pullAccel: 6000,
  pullMaxSpeed: 1300,
  flingKeep: 0.45,         // how much of the flight speed he keeps after the bite
  chainRush: 0.25,         // each link of a chain is this much faster than the first grapple
  shoveRange: 95,          // the bite pushes other triangles this close away
  mealHeal: 1,
  // Spitting slime in between
  spitEvery: 0.45,
  spitRange: 230,
  spitDamage: 9,
  spitSpeed: 520,
  spitPush: 10,            // how far a hit pushes a triangle back
  // Triangles
  spawnEvery: 0.4,
  maxEnemies: 30,
  enemyHealth: 18,
  enemyDamage: 12,
  enemySpeed: 125,
  // Their attack: lean back, stab, then recover. Touching him does nothing
  jabReach: 58,
  jabLean: 0.5,
  jabRest: 0.8,
  // Paper planes, which keep away from him and throw pellets (see plane.js)
  shooterFrom: 3,          // the first round with them, 0 for never
  shooterShare: 0.15,
  shooterMost: 4,          // at the same time
  shooterKeep: 240,        // further than he can spit, closer than he can grapple
  shooterSpeed: 130,
  shooterHealth: 0.7,      // compared to a triangle
  shooterDamage: 0.7,
  shooterEvery: 4,
  shooterLean: 0.6,
  shotSpeed: 320,
  // Stacks of notes, which burst into small ones when popped but not when eaten (see stack.js)
  stackFrom: 6,            // the first round with them, 0 for never
  stackShare: 0.1,
  stackMost: 3,            // at the same time
  stackNotes: 4,           // how many small ones come out
  stackHealth: 0.15,       // compared to a triangle, like the rest of these. So low that a spit or two bursts it
  stackSpeed: 0.7,
  noteHealth: 0.3,
  noteDamage: 0.4,
  // Cardboard boxes, which spit bounces off until a grapple rips them open (see box.js)
  boxFrom: 8,              // the first round with them, 0 for never
  boxShare: 0.1,
  boxMost: 3,              // at the same time
  boxHealth: 1,            // once it's open, compared to a triangle, like the rest of these
  boxDamage: 1.4,
  boxSpeed: 0.65,          // while it's closed
  boxAgain: 0.35,          // the cooldown after opening one, compared to the usual
  boxDazed: 0.9,           // how long it stands still after being ripped open
  // Paper (how they look and hop, see paper.js)
  enemyHop: 8,
  enemyHopTime: 0.28,
  enemyDroop: 1,           // how far their corners flop over as they soak up damage
  enemyScraps: 7,          // when one bursts
  // Rounds: each has a set number of triangles, tougher every time. The numbers above are for round 1
  roundSize: 30,
  roundMore: 6,            // extra triangles each round
  roundHealth: 0.3,        // each round their health grows by this much, on top of the round before
  roundDamage: 0.15,
  roundBreak: 2.5,
  bossEvery: 5,            // every fifth round has a boss, 0 for none
  bossHealth: 20,          // as much health as this many triangles
  bossBite: 0.1,           // a grapple bites off this much of its health, until it's small enough to eat
  // Pearls, kept forever: round 7 pays 7 times this, and a boss round twice that
  pearlPay: 1,
  pearlPrices: 1,          // 0 makes the whole pearl shop free (what it sells is in pearls.js)
  // Goo, the money of a run (upgrades and their prices are in shop.js)
  gooPop: 1,
  gooEat: 3,
  gooStack: 6,             // for eating a whole stack
  gooBox: 8,               // for eating a box, once it's open
  gooNote: 1,              // for a small note, popped or eaten
  gooBoss: 30,
  priceScale: 1,           // 0 makes every upgrade free
  priceGrowth: 1.7,        // each level costs this many times the one before
  // Impact
  hitStop: 0.04,           // everything freezes this long on a bite
  shake: 3,
};
const SAVE_NAME = 'blobSwarm';

// key, label, lowest, highest, step, how to show it
const SLIDERS = {
  'General': [
    ['gameSpeed', 'Game speed', 0.1, 4, 0.1, percent],
    ['volume', 'Volume', 0, 1, 0.05, percent],
  ],
  'Grapple': [
    ['grappleEvery', 'Cooldown', 0, 10, 0.1, seconds],
    ['grappleRange', 'Range', 80, 600, 10, px],
    ['biteWidth', 'Line width (each side)', 0, 100, 2, px],
    ['tongueSpeed', 'Tongue speed', 500, 6000, 100, speed],
    ['windTime', 'Wind-up', 0, 0.6, 0.01, seconds],
    ['pullAccel', 'Pull acceleration', 1000, 12000, 100, plain],
    ['pullMaxSpeed', 'Top flight speed', 400, 2500, 50, speed],
    ['flingKeep', 'Slide after a bite', 0, 1, 0.05, percent],
    ['chainRush', 'Speed-up per chain link', 0, 1, 0.05, percent],
    ['shoveRange', 'Bite shove range', 0, 300, 5, px],
    ['mealHeal', 'Health per meal', 0, 10, 0.5, plain],
  ],
  'Spit': [
    ['spitEvery', 'Time between spits', 0.05, 2, 0.05, seconds],
    ['spitDamage', 'Damage', 0, 40, 1, plain],
    ['spitRange', 'Range', 60, 600, 10, px],
    ['spitSpeed', 'Speed', 150, 1200, 10, speed],
    ['spitPush', 'Push', 0, 80, 1, px],
  ],
  'Moving': [
    ['moveSpeed', 'Speed', 40, 400, 5, speed],
    ['caution', 'Keeps this far away', 40, 350, 10, px],
    ['hopHeight', 'Hop height (0 = slide)', 0, 50, 1, px],
    ['hopTime', 'Hop length', 0.15, 0.8, 0.01, seconds],
    ['health', 'Health', 10, 300, 5, plain],
  ],
  'Dodge': [
    ['dodge', 'Distance (0 = never)', 0, 160, 5, px],
    ['dodgeHeight', 'Hop height', 0, 80, 1, px],
    ['dodgeEvery', 'Rest between dodges', 0, 10, 0.1, seconds],
  ],
  'Triangles (round 1)': [
    ['spawnEvery', 'Time between arrivals', 0.1, 4, 0.05, seconds],
    ['maxEnemies', 'Most at once', 1, 80, 1, plain],
    ['enemyHealth', 'Health', 1, 100, 1, plain],
    ['enemyDamage', 'Damage', 0, 50, 1, plain],
    ['enemySpeed', 'Speed', 10, 250, 2, speed],
  ],
  'Jab': [
    ['jabReach', 'Reach', 10, 150, 2, px],
    ['jabLean', 'Lean back first', 0.05, 1.5, 0.05, seconds],
    ['jabRest', 'Rest after', 0, 3, 0.1, seconds],
  ],
  'Paper planes': [
    ['shooterFrom', 'First round (0 = never)', 0, 20, 1, plain],
    ['shooterShare', 'Share of the triangles', 0, 1, 0.01, percent],
    ['shooterMost', 'Most at once', 1, 30, 1, plain],
    ['shooterKeep', 'Keeps this far away', 60, 500, 10, px],
    ['shooterSpeed', 'Speed', 20, 400, 5, speed],
    ['shooterHealth', 'Health, next to a triangle', 0.1, 3, 0.05, percent],
    ['shooterDamage', 'Damage, next to a jab', 0, 3, 0.05, percent],
    ['shooterEvery', 'Time between throws', 0.3, 10, 0.1, seconds],
    ['shooterLean', 'Lean back first', 0.05, 2, 0.05, seconds],
    ['shotSpeed', 'Pellet speed', 50, 800, 10, speed],
  ],
  'Stacks of notes': [
    ['stackFrom', 'First round (0 = never)', 0, 20, 1, plain],
    ['stackShare', 'Share of the triangles', 0, 1, 0.01, percent],
    ['stackMost', 'Most at once', 1, 30, 1, plain],
    ['stackNotes', 'Small notes inside', 0, 12, 1, plain],
    ['stackHealth', 'Health, next to a triangle', 0.05, 3, 0.05, percent],
    ['stackSpeed', 'Speed, next to a triangle', 0.1, 2, 0.05, percent],
    ['noteHealth', 'Health of a small note', 0.05, 2, 0.05, percent],
    ['noteDamage', 'Damage of a small note', 0, 2, 0.05, percent],
  ],
  'Cardboard boxes': [
    ['boxFrom', 'First round (0 = never)', 0, 20, 1, plain],
    ['boxShare', 'Share of the triangles', 0, 1, 0.01, percent],
    ['boxMost', 'Most at once', 1, 30, 1, plain],
    ['boxHealth', 'Health once open', 0.1, 5, 0.1, percent],
    ['boxDamage', 'Damage, next to a triangle', 0, 4, 0.1, percent],
    ['boxSpeed', 'Speed while closed', 0.1, 2, 0.05, percent],
    ['boxAgain', 'Cooldown after opening', 0, 1, 0.05, percent],
    ['boxDazed', 'Dazed after opening', 0, 4, 0.1, seconds],
  ],
  'Paper look': [
    ['enemyHop', 'Hop height (0 = slide)', 0, 40, 1, px],
    ['enemyHopTime', 'Hop length', 0.1, 0.8, 0.01, seconds],
    ['enemyDroop', 'Droop when wet', 0, 2, 0.05, percent],
    ['enemyScraps', 'Scraps from a pop', 0, 30, 1, plain],
  ],
  'Rounds': [
    ['roundSize', 'Triangles in round 1', 1, 100, 1, plain],
    ['roundMore', 'More each round', 0, 30, 1, plain],
    ['roundHealth', 'Health growth per round', 0, 1, 0.01, percent],
    ['roundDamage', 'Damage growth per round', 0, 0.5, 0.01, percent],
    ['roundBreak', 'Break between rounds', 0, 10, 0.5, seconds],
    ['pearlPay', 'Pearls, times the round', 0, 10, 1, plain],
    ['pearlPrices', 'Pearl prices (0 = free)', 0, 3, 0.1, percent],
  ],
  'Boss': [
    ['bossEvery', 'Every so many rounds (0 = never)', 0, 10, 1, plain],
    ['bossHealth', 'Health, in triangles', 1, 100, 1, plain],
    ['bossBite', 'Bite size', 0.02, 1, 0.01, percent],
    ['gooBoss', 'Goo for beating it', 0, 200, 5, plain],
  ],
  'Goo': [
    ['gooPop', 'For popping one', 0, 20, 1, plain],
    ['gooEat', 'For eating one', 0, 50, 1, plain],
    ['gooStack', 'For eating a whole stack', 0, 50, 1, plain],
    ['gooNote', 'For a small note', 0, 20, 1, plain],
    ['gooBox', 'For eating a box', 0, 50, 1, plain],
    ['priceScale', 'Prices (0 = free)', 0, 3, 0.1, percent],
    ['priceGrowth', 'Price rise per level', 1, 3, 0.05, v => `x ${v.toFixed(2)}`],
  ],
  'Impact': [
    ['hitStop', 'Freeze on a bite', 0, 0.25, 0.01, seconds],
    ['shake', 'Screen shake', 0, 15, 0.5, px],
  ],
};

const W = 1280, H = 720, ZOOM = 1.25;           // the canvas, and how much the world is magnified
const ROOM_W = W / ZOOM, ROOM_H = H / ZOOM;     // so this much of the world fits on screen
const EDGE = 34, ENEMY_R = 14, STEP = 1 / 120;  // EDGE: how close he gets to the sides
const DODGE_TIME = 0.26;
const STAB_TIME = 0.1;                          // how long the stab itself takes
const BOSS_SIZE = 3;                            // times a normal triangle
const RUSH_MAX = 3;                             // a chain never gets more than this many times faster
const COMBO_FULL = 10;                          // the combo bonus stops growing after this many
const DOWN_TIME = 2.2;                          // how long he lies there after losing, before the shop opens

const COLORS = {
  floor: '#1a2030', speck: '#232b40', edge: '#39415a', shadow: 'rgba(5, 7, 12, 0.45)',
  enemyEdge: '#f4ecff', tongue: '#ffd9a0', text: '#eef2ff', goo: '#ffe27a', pearl: '#f4f8ff', dim: '#a7b0cc', bar: '#0b0d12',
};

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

let mode = 'title';        // title | play | paused | shop (a run is over, and the next one waits for the button)
let slime, foes, spits, shots, trail, rings, wake, bits, scraps, wads, numbers, spawnIn, freeze, jolt, totals;
let round;   // { n, left, total, boss, t, cleared }: left still have to arrive, t runs since it began or was cleared

// The slime's place on the floor is (x, feet). His middle, slime.y, is above that by his
// own size and the height of his hop. Everything measures distances along the floor.
function reset() {
  if (!resuming) newRun();   // goo and upgrades only last one run
  resuming = false;
  if (mode === 'shop') { mode = 'paused'; showPage(false); }
  applyUpgrades();
  slime = makeSlime(ROOM_W / 2, ROOM_H / 2, 1e4);
  Object.assign(slime, {
    health: now.health, feet: ROOM_H / 2, height: 0, mx: 0, my: 0,   // mx, my: speed along the floor
    hopT: 0, circling: 1, turnIn: 3,
    cool: 1, spitIn: 0.5, safe: 0,
    act: null, t: 0, grapple: null, inside: drawWads,
    dodge: null, dodgeIn: 0,
  });
  foes = []; spits = []; shots = []; trail = []; rings = []; wake = []; bits = []; scraps = []; wads = []; numbers = [];
  freeze = 0; jolt = 0;
  totals = { time: 0, eaten: 0, popped: 0, combo: 0, pearls: 0 };
  startRound(runRound);
}

// --- Rounds ----------------------------------------------------------------

const isBossRound = n => TUNE.bossEvery > 0 && n % TUNE.bossEvery === 0;

function startRound(n) {
  const boss = isBossRound(n), size = Math.round((TUNE.roundSize + TUNE.roundMore * (n - 1)) * now.crowd * (boss ? 0.5 : 1));
  runRound = n; bestRound = Math.max(bestRound, n);
  round = { n, left: size, total: size + (boss ? 1 : 0), boss, t: 0, cleared: false, paid: 0 };
  spawnIn = 0.8;
  if (boss) sound('boss');
  saveShop();
}

const remaining = () => round.left + (round.boss ? 1 : 0) + foes.length;   // round.boss: it still has to arrive

function updateRound(dt) {
  round.t += dt;
  if (slime.act === 'down') return;
  if (round.cleared) { if (round.t >= TUNE.roundBreak) startRound(round.n + 1); return; }
  if (remaining() > 0) return;
  round.cleared = true; round.t = 0;
  runRound = round.n + 1;   // coming back later goes on from the next one
  round.paid = round.n * TUNE.pearlPay * (isBossRound(round.n) ? 2 : 1);
  pearls += round.paid; totals.pearls += round.paid;
  sound('clear');
  saveShop();
}

const away = (a, b) => Math.hypot(a.x - b.x, a.feet - b.feet);
const radius = e => ENEMY_R * (e.boss ? BOSS_SIZE : e.stack ? STACK_SIZE : e.box ? BOX_SIZE : e.note ? NOTE_SIZE : 1);
const bulk = e => radius(e) - ENEMY_R;   // how much closer its edge is than a normal triangle's, less than 0 for a small note

// --- Triangles -------------------------------------------------------------

function spawn(boss = false) {
  const along = boss ? 0.5 : Math.random(), side = Math.floor(Math.random() * 4), out = boss ? 70 : 30;
  const grown = round.n - 1, health = TUNE.enemyHealth * (1 + TUNE.roundHealth) ** grown * (boss ? TUNE.bossHealth : 1);
  const x = side === 0 ? -out : side === 1 ? ROOM_W + out : along * ROOM_W;
  const feet = side === 2 ? -out : side === 3 ? ROOM_H + out : along * ROOM_H;
  const colors = SLIMES.filter(c => c !== slime.slime);
  foes.push({
    x, feet, pushX: 0, pushY: 0, angle: Math.atan2(slime.feet - feet, slime.x - x),
    boss, health, most: health, damage: Math.round(TUNE.enemyDamage * (1 + TUNE.roundDamage) ** grown * (boss ? 1.5 : 1)),
    slime: colors[Math.floor(Math.random() * colors.length)],
    speed: boss ? 0.55 : 0.8 + Math.random() * 0.4, flank: Math.random() * 2 - 1, flash: 0, rest: 0, caught: false, ...makePaper(),
  });
  if (boss) return;
  if (wantsPlane()) makePlane(foes.at(-1)); else if (wantsStack()) makeStack(foes.at(-1)); else if (wantsBox()) makeBox(foes.at(-1));
}

// How far its point sticks out in a stab.
const point = e => radius(e) * 1.3;
const jabReach = e => TUNE.jabReach * (e.boss ? 1.2 : e.note ? 0.7 : 1);
const leanTime = e => (e.plane ? TUNE.shooterLean : TUNE.jabLean * (e.boss ? 1.5 : 1));

const aimed = e => e.jab >= leanTime(e) * 0.7;   // from here on it no longer turns with him

// Where it aims: the way to where he'll be when it stabs, if he keeps going like this.
function aimJab(e) {
  const p = slime, wait = Math.max(leanTime(e) - (e.jab ?? 0), 0) + STAB_TIME / 2;
  const x = clamp(p.x + p.mx * wait, EDGE, ROOM_W - EDGE) - e.x, y = clamp(p.feet + p.my * wait, EDGE, ROOM_H - EDGE) - e.feet;
  return { angle: Math.atan2(y, x), d: Math.hypot(x, y) };
}

// Leans back while it aims, holds that aim for the last moment, then stabs straight ahead.
function updateJab(e, dt) {
  const p = slime, lean = leanTime(e), before = e.jab;
  e.jab += dt;
  if (e.jab < lean) return;
  if (before < lean) sound('jab');
  const step = jabReach(e) / STAB_TIME * dt, cos = Math.cos(e.angle), sin = Math.sin(e.angle);
  e.x += cos * step; e.feet += sin * step;
  const hit = p.safe <= 0 && !p.grapple && Math.hypot(e.x + cos * point(e) - p.x, e.feet + sin * point(e) - p.feet) < BLOB_R;
  if (hit) { hurtSlime(e.damage, cos, sin); push(e, -cos, -sin, 40); }
  if (hit || e.jab >= lean + STAB_TIME) { e.jab = null; e.bent = 1; e.rest = TUNE.jabRest; }
}

function updateFoes(dt) {
  const p = slime, down = p.act === 'down';
  spawnIn -= dt;
  if (spawnIn <= 0 && !down && !round.cleared) {
    spawnIn = now.spawnEvery * (0.7 + Math.random() * 0.6);
    if (round.boss) { round.boss = false; spawn(true); }
    else if (round.left > 0 && foes.length < now.maxEnemies) { round.left--; spawn(); }
  }
  for (const e of foes) {
    e.flash = Math.max(0, e.flash - dt * 7);
    if (e.caught || down) e.jab = null;
    if (e.caught) { updatePaper(e, dt, 0); continue; }
    const fade = Math.exp(-8 * dt);
    e.x += e.pushX * dt; e.feet += e.pushY * dt; e.pushX *= fade; e.pushY *= fade;
    e.rest = Math.max(0, e.rest - dt);
    const d = away(p, e) || 1, dx = (p.x - e.x) / d, dy = (p.feet - e.feet) / d;
    if (e.plane) { if (e.rest <= 0) updatePlane(e, dt, d, dx, dy, down); updatePaper(e, dt, 0); continue; }
    // From far off each heads for its own side of him, so they surround him instead of queueing up.
    const jabbing = e.jab !== null, aiming = !jabbing || !aimed(e);
    const turn = (jabbing ? aimJab(e).angle : Math.atan2(dy, dx) + e.flank * clamp((d - 70) / 200, 0, 1)) - e.angle;
    if (aiming) e.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-(jabbing ? 14 : 6) * dt));
    if (jabbing) { updateJab(e, dt); updatePaper(e, dt, 0); continue; }
    const pace = e.rest > 0 || down ? 0 : e.speed * (onTrail(e) ? 1 - now.trailSlow : 1);
    const step = TUNE.enemySpeed * pace * stride(e) * dt;
    updatePaper(e, dt, pace);
    if (e.rest > 0 || down) continue;
    e.x += Math.cos(e.angle) * step; e.feet += Math.sin(e.angle) * step;
    if (p.grapple) continue;   // he's too fast to aim at
    const most = BLOB_R + point(e) + jabReach(e) * 0.8;
    if (d < most + 60 && aimJab(e).d < most) { e.jab = 0; sound('lean'); }
  }
  // Keep them from piling up on one spot.
  for (let i = 0; i < foes.length; i++) for (let k = i + 1; k < foes.length; k++) {
    const a = foes[i], b = foes[k], dx = b.x - a.x, dy = b.feet - a.feet, d = Math.hypot(dx, dy) || 0.01, room = radius(a) + radius(b);
    if (d >= room || a.caught || b.caught) continue;
    const half = (room - d) / d * 0.15;
    if (!a.boss) { a.x -= dx * half; a.feet -= dy * half; }
    if (!b.boss) { b.x += dx * half; b.feet += dy * half; }
  }
}

// Splats get bigger, and stay longer, the stickier they are.
const splatSize = t => t.size * (1 + now.trailSlow);
function onTrail(e) {
  return now.trailSlow > 0 && trail.some(t => {
    const size = splatSize(t);
    return Math.hypot((e.x - t.x) / (20 * size), (e.feet - t.feet) / (12 * size)) < 1;
  });
}

function push(e, dx, dy, distance) {
  if (e.boss) distance *= 0.12; else if (e.sealed) distance *= 0.4;   // hard to move
  e.pushX += dx * distance * 8; e.pushY += dy * distance * 8;
}

function hurtFoe(e, damage, dx, dy, pay = TUNE.gooPop) {
  e.health -= damage; e.flash = 1;
  soak(e, slime.slime);
  push(e, dx, dy, TUNE.spitPush);
  if (e.health > 0) { sound('hit'); return; }
  foes.splice(foes.indexOf(e), 1);
  totals.popped++;
  earn(e.boss ? TUNE.gooBoss : e.note ? TUNE.gooNote : pay, e.x, e.feet - 34);
  if (e.stack) burstStack(e);
  tear(e, TUNE.enemyScraps * (e.boss ? 5 : 1), dx, dy);
  burst(e.x, e.feet - 12, shade(slime.slime, MAIN), 4);
  sound('rip');
}

// --- What the slime does ---------------------------------------------------

// dx, dy: which way it knocks him, and how hard.
function hurtSlime(damage, dx, dy, knock = 1) {
  const p = slime;
  p.health = Math.max(0, p.health - damage);
  p.flash = 1; p.safe = 0.6; p.squashV -= 5; p.dodge = null;
  p.mx += dx * 160 * knock; p.my += dy * 160 * knock;
  number(`-${damage}`, p.x, p.feet - 62, 26, COLORS.tongue);
  sound('hurt');
  if (p.health > 0) return;
  p.act = 'down'; p.t = 0; p.dizzy = DOWN_TIME - 0.4; p.dentV += 14;
  burst(p.x, p.y, shade(p.slime, MAIN), 14);
  sound('over');
}

// The run is over. Everything stops, and what he buys now is for the next run.
function openShop() {
  slime.rested = true; mode = 'shop';
  newRun(); showPage(true); saveShop();
}

function getUp() {
  const left = foes, { x, feet, slime: color } = slime;
  const { sides, squash } = slime;
  resuming = true;   // openShop already made the new run
  reset(); showPage(false);
  Object.assign(slime, { x, feet, y: feet - BLOB_R, slime: color, oldSlime: color, sides, squash, squashV: -9 });
  for (const e of left) tear(e, 4);
  sound('wake');
}

// He keeps his distance from triangles, stays off the edges, and circles around the crowd
// instead of standing still.
function steer(dt) {
  const p = slime;
  let x = 0, y = 0, crowdX = 0, crowdY = 0, near = null, nearD = Infinity;
  for (const e of foes) {
    const d = Math.max(away(p, e) - bulk(e), 1), close = clamp(1 - d / (TUNE.caution * 1.3), 0, 1);
    x += (p.x - e.x) / d * close * 2.4; y += (p.feet - e.feet) / d * close * 2.4;
    crowdX += (e.x - p.x) / d / d; crowdY += (e.feet - p.feet) / d / d;
    if (d < nearD) { near = e; nearD = d; }
  }
  if (near && nearD > TUNE.caution) { x += (near.x - p.x) / nearD * 0.7; y += (near.feet - p.feet) / nearD * 0.7; }
  p.turnIn -= dt;
  if (p.turnIn < 0) { p.turnIn = 2.5 + Math.random() * 3; p.circling = -p.circling; }
  const crowd = Math.hypot(crowdX, crowdY) || 1;
  x += -crowdY / crowd * 0.55 * p.circling; y += crowdX / crowd * 0.55 * p.circling;
  const wall = (at, size) => clamp(1 - (at - EDGE) / 140, 0, 1) - clamp(1 - (size - EDGE - at) / 140, 0, 1);
  x += wall(p.x, ROOM_W) * 1.8 + (ROOM_W / 2 - p.x) / ROOM_W * 2;
  y += wall(p.feet, ROOM_H) * 1.8 + (ROOM_H / 2 - p.feet) / ROOM_H * 2;
  const length = Math.hypot(x, y);
  return length < 0.25 ? [0, 0] : [x / Math.max(length, 1), y / Math.max(length, 1)];
}

// The jab or pellet that is about to hit him, if he keeps going like this: who it comes
// from, its direction, and if it's time to hop.
function findThreat() {
  const p = slime;
  let threat = null, soonest = Infinity;
  for (const e of foes) {
    const wait = leanTime(e) - e.jab;
    if (e.plane || e.jab === null || wait < 0 || wait < p.safe - STAB_TIME || wait > soonest) continue;
    const x = p.x + p.mx * wait - e.x, y = p.feet + p.my * wait - e.feet, cos = Math.cos(e.angle), sin = Math.sin(e.angle);
    const along = x * cos + y * sin, off = Math.abs(y * cos - x * sin);
    if (along > -BLOB_R && along < point(e) + jabReach(e) + BLOB_R && off < BLOB_R + 6) { threat = { from: e, angle: e.angle, now: aimed(e) }; soonest = wait; }
  }
  for (const s of shots) {
    const wait = Math.max((p.x - s.x) * s.dx + (p.feet - s.feet) * s.dy - BLOB_R, 0) / TUNE.shotSpeed;
    if (wait > 0.45 || wait > soonest || wait < p.safe || (p.x - s.x) * s.dx + (p.feet - s.feet) * s.dy < 0) continue;
    const off = Math.abs((p.feet + p.my * wait - s.feet) * s.dx - (p.x + p.mx * wait - s.x) * s.dy);
    if (off < BLOB_R + 6) { threat = { from: s, angle: s.angle, now: wait < 0.2 }; soonest = wait; }
  }
  return threat;
}

// Hops to one side of it, whichever has more room.
function startDodge({ from, angle }) {
  const p = slime, room = side => {
    const x = p.x - Math.sin(angle) * side * TUNE.dodge, y = p.feet + Math.cos(angle) * side * TUNE.dodge;
    const wall = Math.min(x - EDGE, ROOM_W - EDGE - x, y - EDGE - 14, ROOM_H - 12 - y);
    return Math.min(wall < 0 ? wall * 5 : 100, ...foes.filter(o => o !== from).map(o => Math.hypot(o.x - x, o.feet - y) - bulk(o)));
  };
  const side = room(1) > room(-1) ? 1 : -1;
  p.dodge = { t: 0, x: -Math.sin(angle) * side, y: Math.cos(angle) * side, from };
  p.dodgeIn = TUNE.dodgeEvery; p.hopT = 0; p.squashV -= 4;
  sound('dodge');
}

function updateDodge(dt) {
  const p = slime, d = p.dodge, pace = TUNE.dodge / DODGE_TIME;
  d.t = Math.min(d.t + dt / DODGE_TIME, 1);
  p.mx = d.x * pace; p.my = d.y * pace;
  p.height = 4 * TUNE.dodgeHeight * d.t * (1 - d.t);
  if (d.t < 1) return;
  p.dodge = null; p.mx *= 0.4; p.my *= 0.4;
  touch(p, 'down', 450);
  trail.push({ x: p.x, feet: p.feet, slime: p.slime, size: 1.3, life: 1 });
  sound('step');
}

function lookAt(e) {
  const d = away(e, slime) || 1;
  slime.gazeX = (e.x - slime.x) / d * 0.8; slime.gazeY = (e.feet - slime.feet) / d * 0.7;
}

// Everything the tongue would spear on its way to e, e included.
function lineTo(e) {
  const p = slime, d = away(p, e) || 1, dx = (e.x - p.x) / d, dy = (e.feet - p.feet) / d;
  return foes.filter(o => {
    const x = o.x - p.x, y = o.feet - p.feet, along = x * dx + y * dy;
    return o === e || (along > 0 && along < d && Math.abs(x * dy - y * dx) <= now.biteWidth + bulk(o));
  });
}

// Shoots the tongue along the line with the most triangles on it. Between equal lines, at
// the healthiest one, since a bite finishes any of them. A boss counts double. `combo` is what he ate so far, and
// `link` counts the grapples before this one in the chain. Each link is faster than the last.
function startGrapple(combo, link = 0) {
  let target = null, best = -Infinity;
  for (const e of foes) {
    const d = away(slime, e);
    if (e.caught || d > now.grappleRange || e.x < 0 || e.feet < 10 || e.x > ROOM_W || e.feet > ROOM_H) continue;
    const line = lineTo(e), score = (line.length + line.filter(o => o.boss).length) * 10 + e.health / e.most * 2 + d / now.grappleRange;
    if (score > best) { target = e; best = score; }
  }
  slime.grapple = target && { target, phase: 'out', reach: 0, t: 0, combo, link, pace: Math.min(1 + TUNE.chainRush * link, RUSH_MAX), healed: 0 };
  if (target) sound('tongue', link);
}

function updateGrapple(dt) {
  const p = slime, g = p.grapple;
  g.t += dt;
  if (!foes.includes(g.target)) {   // a spit that was still flying got it first
    const others = foes.filter(e => e.caught).sort((a, b) => away(p, b) - away(p, a));
    if (!others.length) { startGrapple(g.combo, g.link); return; }
    g.target = others[0];
  }
  const e = g.target, dx = e.x - p.x, dy = e.feet - 12 - e.lift - p.y, d = Math.hypot(dx, dy) || 1;
  p.coilX = p.mawX = dx / d; p.coilY = p.mawY = dy / d;
  p.gazeX = p.mawX; p.gazeY = p.mawY;
  if (g.phase === 'out') {
    g.reach += TUNE.tongueSpeed * g.pace * dt;
    for (const o of lineTo(e)) if (!o.caught && away(p, o) <= g.reach) { o.caught = true; sound('latch'); }
    if (e.caught) { g.phase = 'wind'; g.t = 0; }
  }
  // Whatever it caught off to the side is drawn in to the tongue.
  const floorD = away(p, e) || 1, ux = (e.x - p.x) / floorD, uy = (e.feet - p.feet) / floorD, pullIn = 1 - Math.exp(-14 * dt);
  for (const o of foes) if (o.caught && o !== e && !o.boss) {
    const off = ((o.x - p.x) * -uy + (o.feet - p.feet) * ux) * pullIn;
    o.x += uy * off; o.feet -= ux * off;
  }
  if (g.phase === 'wind') {
    const time = TUNE.windTime / (g.link ? 2 * g.pace : 1);   // quicker within a chain
    p.wind = clamp(g.t / (time || 0.01), 0, 1);
    if (p.wind === 1) { g.phase = 'pull'; g.speed = 400 * g.pace; g.from = away(p, e) || 1; p.wind = 0; }
  }
  if (g.phase !== 'pull') {
    p.mx *= Math.exp(-14 * dt); p.my *= Math.exp(-14 * dt);
    return;
  }
  // He can't leave the room, so a triangle caught at the edge is dragged inside to meet him.
  const drag = 1 - Math.exp(-18 * dt);
  e.x += (clamp(e.x, EDGE, ROOM_W - EDGE) - e.x) * drag;
  e.feet += (clamp(e.feet, EDGE + 14, ROOM_H - 12) - e.feet) * drag;
  const far = away(p, e) || 0.01, fx = (e.x - p.x) / far, fy = (e.feet - p.feet) / far;
  g.speed = Math.min(g.speed + TUNE.pullAccel * g.pace ** 2 * dt, TUNE.pullMaxSpeed * g.pace);
  if (g.link) wake.push({ x: p.x, y: p.y, slime: p.slime, life: 1 });
  p.mx = fx * g.speed; p.my = fy * g.speed;
  const k = clamp(1 - far / g.from, 0, 1);
  p.height = Math.max(p.height * Math.exp(-20 * dt), 4 * 16 * k * (1 - k));
  if (far <= g.speed * dt + 6 + (tooBig(e) ? radius(e) : 0)) { land(fx, fy); return; }
  // The ones in between go down on the way.
  for (const o of foes.filter(o => o.caught && o !== e)) {
    const ahead = (o.x - p.x) * fx + (o.feet - p.feet) * fy;
    if (!tooBig(o)) o.crush = clamp(1.3 - ahead / (g.speed * 0.09), 0, 1);
    if (ahead <= g.speed * dt + 8 + bulk(o)) chomp(o);
    else if (ahead < g.speed * 0.13) p.gape = true;
  }
  if (far < g.speed * 0.13 + bulk(e)) p.gape = true;
  if (!tooBig(e)) e.crush = clamp(1.3 - far / (g.speed * 0.09), 0, 1);
}

// A closed box, or a boss with more health than one bite takes.
const tooBig = e => e.sealed || (e.boss && e.health > e.most * TUNE.bossBite);

// Eats one, or a mouthful of a boss. Every further one in a combo is worth more, once that upgrade is bought.
function chomp(e) {
  if (e.sealed) { ripBox(e); freeze = TUNE.hitStop / 2 / slime.grapple.pace; jolt = Math.max(jolt, 0.7); return; }
  const p = slime, g = p.grapple, worth = 1 + now.comboBonus * Math.min(g.combo, COMBO_FULL);
  const mouthful = tooBig(e);
  g.combo++;
  if (mouthful) { e.health -= e.most * TUNE.bossBite; e.flash = 1; e.caught = false; e.rest = 0.7; }
  else { foes.splice(foes.indexOf(e), 1); totals.eaten++; swallowWad(e); }
  swallow(p, e.slime);
  const healed = clamp(now.mealHeal * worth, 0, now.health - p.health);
  p.health += healed; g.healed += healed;
  totals.combo = Math.max(totals.combo, g.combo);
  earn((e.boss && !mouthful ? TUNE.gooBoss : e.stack ? TUNE.gooStack : e.box ? TUNE.gooBox : e.note ? TUNE.gooNote : TUNE.gooEat) * worth, e.x + 26, e.feet - 44);
  freeze = TUNE.hitStop / 2 / g.pace; jolt = Math.max(jolt, 0.5);
  tear(e, Math.ceil(TUNE.enemyScraps * (e.boss ? 2 : 0.5)));
  sound('eatPaper', SLIMES.indexOf(e.slime), g.link);
}

// The end of the line: eats what is left on the tongue, shoves the rest away and slides on.
function land(dx, dy) {
  const p = slime, g = p.grapple;
  for (const e of foes.filter(e => e.caught && e !== g.target)) chomp(e);
  const opens = g.target.sealed, off = tooBig(g.target);   // he bounces back off a boss or a closed box
  if (!off) { p.x = g.target.x; p.feet = g.target.feet; }
  chomp(g.target);
  p.grapple = null; p.cool = now.grappleEvery * (opens ? TUNE.boxAgain : 1); p.safe = Math.max(p.safe, 0.35);
  const slide = Math.min(g.speed, TUNE.pullMaxSpeed * 1.4) * TUNE.flingKeep * (off ? -1 : 1);
  p.mx = dx * slide; p.my = dy * slide;
  touch(p, 'down', 700);
  trail.push({ x: p.x, feet: p.feet, slime: p.slime, size: 2, life: 1 });
  if (now.landDamage > 0) { rings.push({ x: p.x, feet: p.feet, t: 0 }); sound('slam', 0.4 + now.landDamage / 40); }
  for (const o of foes.slice()) {
    const d = away(o, p) || 1, ox = (o.x - p.x) / d, oy = (o.feet - p.feet) / d;
    if (d >= TUNE.shoveRange || (o.box && o === g.target)) continue;   // the box he just ripped open is enough for one landing
    push(o, ox, oy, (TUNE.shoveRange - d) * 0.8 + 10); o.rest = 0.25; o.jab = null;
    if (now.landDamage > 0 && o.sealed) ripBox(o);
    else if (now.landDamage > 0) hurtFoe(o, now.landDamage, ox, oy, TUNE.gooEat);   // pays like a meal
  }
  if (g.healed >= 0.1) number(`+${Math.round(g.healed * 10) / 10} health`, p.x, p.feet - 88, 20, COLORS.text);
  if (g.combo > 1) number(`Combo x${g.combo}`, p.x, p.feet - 110, 22 + 2 * Math.min(g.combo, 10), COLORS.tongue);
  freeze = TUNE.hitStop / g.pace; jolt = 1;
  if (Math.random() < now.chain) startGrapple(g.combo, g.link + 1);
}

// Spits at the closest triangle, aiming at where it is about to be.
function spit() {
  const p = slime;
  let target = null, d = TUNE.spitRange;
  for (const e of foes) if (away(p, e) - bulk(e) < d) { target = e; d = away(p, e) - bulk(e); }
  if (!target) return;
  const ahead = target.rest > 0 || target.jab !== null ? 0 : d / TUNE.spitSpeed * (target.plane ? Math.hypot(target.vx, target.vy) : TUNE.enemySpeed * target.speed);
  const dx = target.x + Math.cos(target.angle) * ahead - p.x, dy = target.feet + Math.sin(target.angle) * ahead - p.feet;
  const length = Math.hypot(dx, dy) || 1;
  p.aimX = dx / length; p.aimY = dy / length; p.aiming = 0.25;
  spits.push({
    x: p.x + p.aimX * 14, feet: p.feet + p.aimY * 14, dx: p.aimX, dy: p.aimY,
    height: 20 + p.height, left: TUNE.spitRange * 1.25, damage: now.spitDamage, slime: p.slime,
  });
  p.spitIn = now.spitEvery; p.squashV += 2.5;
  sound('spit');
}

function updateSpits(dt) {
  for (const s of spits) {
    const step = TUNE.spitSpeed * dt;
    s.x += s.dx * step; s.feet += s.dy * step; s.left -= step;
    s.height += (12 - s.height) * (1 - Math.exp(-6 * dt));
    const hit = foes.find(e => !e.caught && away(e, s) < radius(e) + 6);
    if (hit?.sealed) { bounceOff(hit, s); s.left = 0; }
    else if (hit) {   // damage left over after a pop flies on to the next one
      const used = Math.min(s.damage, hit.health);
      s.damage -= used;
      if (s.damage < 0.01) s.left = 0;
      hurtFoe(hit, used, s.dx, s.dy);
    }
    if (s.left <= 0) burst(s.x, s.feet - s.height, shade(s.slime, LIGHT), 3);
  }
  spits = spits.filter(s => s.left > 0);
}

function updatePlayer(dt) {
  const p = slime;
  p.t += dt; p.safe = Math.max(0, p.safe - dt);
  p.health = Math.min(p.health, now.health);   // the slider may have been lowered
  p.rest = 0; p.gape = false; p.wind = 0;
  p.aiming = Math.max(0, (p.aiming || 0) - dt); p.dodgeIn = Math.max(0, p.dodgeIn - dt);
  p.startled = false;

  if (p.act === 'down') {
    p.rest = 0.42; p.gazeX = p.gazeY = 0;
    p.mx *= Math.exp(-6 * dt); p.my *= Math.exp(-6 * dt); p.height *= Math.exp(-20 * dt);
    if (p.t >= DOWN_TIME) { if (p.rested) getUp(); else openShop(); return; }
  } else {
    totals.time += dt;
    if (!p.grapple) {
      p.cool = Math.max(0, p.cool - dt); p.spitIn = Math.max(0, p.spitIn - dt);
      if (!p.dodge && p.cool <= 0) startGrapple(0);
      if (!p.dodge && !p.grapple && p.spitIn <= 0) spit();
    }
    // He sees a jab or a pellet coming, eyes wide, and hops at the last moment.
    const threat = p.grapple || p.dodge || p.dodgeIn > 0 || TUNE.dodge === 0 ? null : findThreat();
    if (threat?.now) startDodge(threat);
    if (p.grapple) updateGrapple(dt); else if (p.dodge) updateDodge(dt); else walk(dt);
    const scare = p.dodge ? p.dodge.from : threat?.from;
    if (scare) { p.startled = true; lookAt(scare); }
  }

  const wasX = p.x, wasY = p.y;
  p.x = clamp(p.x + p.mx * dt, EDGE, ROOM_W - EDGE);
  p.feet = clamp(p.feet + p.my * dt, EDGE + 14, ROOM_H - 12);
  p.y = p.feet - BLOB_R - p.height;
  p.vx = clamp((p.x - wasX) / dt, -1800, 1800); p.vy = clamp((p.y - wasY) / dt, -1800, 1800);
  if (p.height < 0.5) touch(p, 'down', 0);
}

// Hops along in the direction he is steering. A slide from a bite fades into it.
function walk(dt) {
  const p = slime, [x, y] = steer(dt);
  const fast = Math.hypot(p.mx, p.my) > TUNE.moveSpeed * 1.2, ease = 1 - Math.exp(-(fast ? 5 : 9) * dt);
  p.mx += (x * TUNE.moveSpeed - p.mx) * ease; p.my += (y * TUNE.moveSpeed - p.my) * ease;
  const moving = Math.hypot(p.mx, p.my);
  if (p.hopT > 0 || moving > 25) {
    p.hopT += dt / TUNE.hopTime;
    if (p.hopT >= 1) {
      p.hopT = 0;
      touch(p, 'down', TUNE.hopHeight * 16);
      trail.push({ x: p.x, feet: p.feet, slime: p.slime, size: 0.7 + Math.random() * 0.5, life: 1 });
      if (TUNE.hopHeight > 0) sound('step');
    }
  }
  p.height = 4 * TUNE.hopHeight * p.hopT * (1 - p.hopT);
  if (p.aiming > 0) { p.gazeX = p.aimX * 0.8; p.gazeY = p.aimY * 0.7; }
  else { p.gazeX = p.mx / Math.max(moving, 60) * 0.7; p.gazeY = p.my / Math.max(moving, 60) * 0.5; }
}

// --- One step of the game --------------------------------------------------

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 150;
    bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, color });
  }
}

function number(str, x, y, size, color, drop = false) {   // drop: with a drop of goo in front
  numbers.push({ str, drop, x: x + Math.random() * 10 - 5, y, size, color, life: 0.9 });
}

function update(dt) {
  applyUpgrades();   // every step, so the sliders work right away
  jolt = Math.max(0, jolt - dt * 6);
  for (const n of numbers) { n.y -= 60 * dt * n.life; n.life -= dt; }
  numbers = numbers.filter(n => n.life > 0);
  if (freeze > 0) { freeze -= dt; return; }
  updatePlayer(dt);
  updateFoes(dt);
  updateSpits(dt);
  updateShots(dt);
  updateRound(dt);
  autoBuy(dt);
  updateSlime(slime, dt);
  for (const t of trail) t.life -= dt / (2.5 + 5 * now.trailSlow);
  for (const w of wake) w.life -= dt / 0.22;
  wake = wake.filter(w => w.life > 0);
  for (const ring of rings) ring.t += dt / 0.35;
  rings = rings.filter(ring => ring.t < 1);
  trail = trail.filter(t => t.life > 0);
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 4 * dt; b.vy *= 1 - 4 * dt; b.life -= dt; }
  bits = bits.filter(b => b.life > 0);
  updateScraps(dt);
}

// --- Drawing ---------------------------------------------------------------

// The same every time for the same number, so the floor never changes.
const scatter = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function drawFloor() {
  ctx.fillStyle = COLORS.floor; ctx.fillRect(0, 0, ROOM_W, ROOM_H);
  ctx.fillStyle = COLORS.speck;
  for (let i = 0; i < 90; i++) {
    ctx.beginPath();
    ctx.ellipse(scatter(i) * ROOM_W, scatter(i + 0.3) * ROOM_H, 4 + 14 * scatter(i + 0.6), 2 + 5 * scatter(i + 0.6), 0, 0, 7);
    ctx.fill();
  }
  ctx.lineWidth = 6; ctx.strokeStyle = COLORS.edge; ctx.strokeRect(0, 0, ROOM_W, ROOM_H);
  for (const t of trail) {
    const size = splatSize(t);
    ctx.beginPath(); ctx.ellipse(t.x, t.feet - 2, 17 * size, 7 * size, 0, 0, 7);
    ctx.fillStyle = shade(t.slime, MAIN, (0.2 + 0.4 * now.trailSlow) * Math.min(t.life * (1 + 2 * now.trailSlow), 1)); ctx.fill();
  }
  // The shock of a heavy landing, as wide as it reaches.
  for (const ring of rings) {
    const reach = TUNE.shoveRange * (1 - (1 - ring.t) ** 2);
    ctx.beginPath(); ctx.ellipse(ring.x, ring.feet - 2, reach, reach, 0, 0, 7);
    ctx.lineWidth = 9 * (1 - ring.t); ctx.strokeStyle = `rgba(255, 217, 160, ${0.8 * (1 - ring.t)})`; ctx.stroke();
  }
}

function drawShadow(x, feet, size) {
  ctx.beginPath(); ctx.ellipse(x, feet - 1, size, size * 0.38, 0, 0, 7);
  ctx.fillStyle = COLORS.shadow; ctx.fill();
}

// A ring at his feet that fills up as the grapple recharges, and brightens when it's ready.
function drawCooldown() {
  const p = slime, ready = 1 - clamp(p.cool / (now.grappleEvery || 0.01), 0, 1);
  if (p.act === 'down' || p.grapple) return;
  ctx.lineWidth = ready === 1 ? 3.5 : 2.5;
  ctx.beginPath(); ctx.ellipse(p.x, p.feet - 2, 40, 17, 0, 0, 7);
  ctx.strokeStyle = 'rgba(167, 176, 204, 0.22)'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(p.x, p.feet - 2, 40, 17, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ready);
  ctx.strokeStyle = COLORS.tongue; ctx.globalAlpha = ready === 1 ? 1 : 0.6; ctx.stroke(); ctx.globalAlpha = 1;
}

function drawBar(x, y, w, h, share) {
  ctx.fillStyle = COLORS.bar; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = COLORS.text; ctx.fillRect(x - w / 2, y, w * clamp(share, 0, 1), h);
}

function drawTongue() {
  const p = slime, g = p.grapple;
  if (!g) return;
  const x = g.phase === 'out' ? p.x + p.mawX * g.reach : g.target.x, y = g.phase === 'out' ? p.y + p.mawY * g.reach : g.target.feet - 12 - g.target.lift;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y);
  ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = COLORS.tongue; ctx.stroke(); ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fillStyle = COLORS.tongue; ctx.fill();
}

function drawHero() {
  const p = slime;
  // The tail he pulls behind him in a chain.
  for (const w of wake) {
    ctx.beginPath(); ctx.arc(w.x, w.y, BLOB_R * (0.25 + 0.65 * w.life), 0, 7);
    ctx.fillStyle = shade(w.slime, LIGHT, 0.22 * w.life); ctx.fill();
  }
  drawTongue();
  // Blinks while nothing can hurt him.
  if (p.act !== 'down' && !p.grapple && p.safe > 0.35 && Math.floor(p.safe * 14) % 2) ctx.globalAlpha = 0.45;
  drawSlime(p);
  ctx.globalAlpha = 1;
  if (p.act !== 'down') drawBar(p.x, p.y - 40, 44, 4, p.health / now.health);
}

function text(str, x, y, size, color = COLORS.text, align = 'center', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

// A drop of goo, about 22 px tall at size 1.
function drawDrop(x, y, size) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size, size);
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.bezierCurveTo(2, -4, 7, -1, 7, 4); ctx.ellipse(0, 4, 7, 6, 0, 0, Math.PI); ctx.bezierCurveTo(-7, -1, -2, -4, 0, -10); ctx.closePath();
  ctx.lineWidth = 3; ctx.strokeStyle = COLORS.bar; ctx.stroke(); ctx.fillStyle = COLORS.goo; ctx.fill(); ctx.restore();
}

function draw() {
  drawShop();
  const p = slime, scale = canvas.width / W;
  ctx.setTransform(scale * ZOOM, 0, 0, scale * ZOOM, 0, 0);
  ctx.save(); ctx.translate(TUNE.shake * jolt * Math.sin(jolt * 25), 0);
  drawFloor();
  drawScraps(true);
  drawCooldown();
  for (const e of foes) drawShadow(e.x, e.feet, radius(e) * (1 - clamp(e.lift / 60, 0, 0.4)));
  drawShadow(p.x, p.feet, 26 - p.height * 0.25);
  // Whatever is lower on the screen is closer, so it goes on top.
  let heroDrawn = false;
  for (const e of foes.slice().sort((a, b) => a.feet - b.feet)) {
    if (!heroDrawn && e.feet > p.feet && !e.caught) { drawHero(); heroDrawn = true; }
    drawFoe(e);
  }
  if (!heroDrawn) drawHero();
  for (const s of spits) {
    drawShadow(s.x, s.feet, 5);
    ctx.save(); ctx.translate(s.x, s.feet - s.height); ctx.rotate(Math.atan2(s.dy, s.dx));
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, 7);
    ctx.fillStyle = shade(s.slime, MAIN); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = PALE; ctx.stroke();
    ctx.restore();
  }
  drawShots();
  drawScraps(false);
  for (const b of bits) {
    ctx.globalAlpha = clamp(b.life * 2.5, 0, 1);
    ctx.fillStyle = b.color; ctx.fillRect(b.x - 2.5, b.y - 2.5, 5, 5);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  for (const n of numbers) {
    const x = n.x * ZOOM, y = n.y * ZOOM;
    ctx.globalAlpha = clamp(n.life * 3, 0, 1);
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = COLORS.bar;
    ctx.font = `800 ${n.size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(n.str, x, y);
    text(n.str, x, y, n.size, n.color, 'center', 800);
    if (n.drop) drawDrop(x - ctx.measureText(n.str).width / 2 - 10, y, n.size / 22);
  }
  ctx.globalAlpha = 1;
  drawHud();
}

const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// The news in the middle: a round begins, a round is cleared, or the run is over.
function drawBanner() {
  if (mode !== 'play') return;
  const down = slime.act === 'down', t = down ? slime.t : round.t;
  let big, small = '', pay = 0, shown = 1.6;
  if (down) {
    big = `Down in round ${round.n}`; small = `${clock(totals.time)}, best combo ${totals.combo}, pearls this run:`; pay = totals.pearls; shown = DOWN_TIME;
  } else if (round.cleared) { big = `Round ${round.n} cleared`; pay = round.paid; shown = TUNE.roundBreak; }
  else { big = `Round ${round.n}`; small = isBossRound(round.n) ? 'Here comes a big one!' : round.n === TUNE.shooterFrom ? 'Watch out for paper planes!' : round.n === TUNE.stackFrom ? 'Stacks burst when popped, not when eaten' : round.n === TUNE.boxFrom ? 'Boxes have to be ripped open first' : ''; }
  ctx.globalAlpha = clamp(Math.min(t * 6, (shown - t) * 4), 0, 1);
  if (ctx.globalAlpha > 0) {
    const say = (str, x, y, size, color, weight) => {
      ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = COLORS.bar; ctx.strokeText(str, x, y);
      text(str, x, y, size, color, 'center', weight);
    };
    say(big, W / 2, 170, 54 + 14 * (1 - clamp(t * 6, 0, 1)), COLORS.text, 800);
    if (small) say(small, W / 2, 222, 26, COLORS.tongue, 600);
    if (down || pay) { const y = small ? 264 : 226; say(`+${pay}`, W / 2 + 14, y, 32, COLORS.pearl, 800); drawPearl(W / 2 - 14 - ctx.measureText(`+${pay}`).width / 2, y, 1.1); }
  }
  ctx.globalAlpha = 1;
}

function drawPearl(x, y, size) {
  ctx.beginPath(); ctx.arc(x, y, 10 * size, 0, 7);
  ctx.fillStyle = COLORS.pearl; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.bar; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 6 * size, 0.3, 1.5); ctx.strokeStyle = '#9fb2dd'; ctx.stroke();
}

function drawHud() {
  text(`Health ${Math.ceil(slime.health)} / ${now.health}`, 24, 36, 24, COLORS.text, 'left');
  text(`Round ${round.n}`, W / 2, 34, 32);
  ctx.fillStyle = COLORS.bar; ctx.fillRect(W / 2 - 91, 57, 182, 10);
  ctx.fillStyle = COLORS.text; ctx.fillRect(W / 2 - 90, 58, 180 * (round.total ? clamp(1 - remaining() / round.total, 0, 1) : 1), 8);
  if (bestRound > 1) text(`Best: round ${bestRound}`, W / 2, 84, 18, COLORS.dim);
  drawDrop(36, 74, 1.5);
  text(count(goo), 56, 75, 30, COLORS.goo, 'left', 800);
  drawPearl(36, 112, 1);
  text(count(pearls), 56, 113, 26, COLORS.pearl, 'left', 800);
  drawBanner();
  text(`Best combo ${totals.combo}     Eaten ${totals.eaten}     Popped ${totals.popped}`, W - 24, 36, 22, COLORS.dim, 'right');
  if (muted) text('Sound off (M)', W - 24, 690, 18, COLORS.dim, 'right');
  if (mode === 'play') return;
  ctx.fillStyle = 'rgba(8, 10, 16, 0.72)'; ctx.fillRect(0, 0, W, H);
  if (mode === 'shop') {   // the button is in the middle, see shop.js
    text(`Down in round ${round.n}`, W / 2, 150, 64);
    text(`${clock(totals.time)}      Best combo ${totals.combo}      Eaten ${totals.eaten}      Popped ${totals.popped}`, W / 2, 212, 24, COLORS.dim, 'center', 400);
    const pay = `+${count(totals.pearls)} ${totals.pearls === 1 ? 'pearl' : 'pearls'}`;
    text(pay, W / 2 + 14, 258, 32, COLORS.pearl, 'center', 800);
    drawPearl(W / 2 - 14 - ctx.measureText(pay).width / 2, 258, 1.1);
    if (PERKS.some(canBuyPerk)) text('You can buy something in the pearl shop below.', W / 2, 462, 24, COLORS.tongue, 'center', 400);
    return;
  }
  const title = mode === 'title';
  text(title ? 'Blob Swarm' : 'Paused', W / 2, 200, 64);
  const lines = title ? ['Paper triangles swarm in, tougher every round. He moves, spits and grapples by himself, and eats whole lines at once.',
    'Spend goo in the shop below: click, or press the key on the card. Goo and upgrades last until he goes down.',
    'Every round he clears pays pearls, more for later rounds. Those buy lasting upgrades in the pearl shop: P',
    'Auto-buy: B      Pause: Space      New run: R      Sound on or off: M      Show or hide the sliders: T'] : [];
  lines.forEach((line, i) => text(line, W / 2, 290 + i * 36, 24, COLORS.dim, 'center', 400));
  text(`Click or press Space to ${title ? 'start' : 'continue'}`, W / 2, 312 + lines.length * 36, 26, COLORS.tongue);
}
