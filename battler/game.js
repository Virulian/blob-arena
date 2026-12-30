'use strict';

// ---------------------------------------------------------------------------
// Tuning: change these numbers and refresh, or use the sliders while it runs.
// Distances are in px of the game world, times in seconds.
// ---------------------------------------------------------------------------
const TUNE = {
  gameSpeed: 1,
  volume: 0.6,
  // Walking
  walkSpeed: 95,           // px per second
  hopHeight: 14,           // he travels in little hops (0 = slides)
  hopTime: 0.36,           // how long each one takes
  groupGap: 380,           // distance from the end of one fight to the next group
  groupMax: 3,             // the biggest group
  // His attack: wind up, slam into the front triangle, bounce back
  health: 100,
  reach: 84,               // how close a triangle has to be
  attackEvery: 1.1,       // from the start of one slam to the start of the next
  windTime: 0.26,          // how long he squeezes up first
  slamDamage: 12,
  slamWidth: 44,           // triangles this close to the one he hits are hurt too
  knockback: 16,           // how far a slam pushes them
  stagger: 0.2,            // how long a slam stops them from acting
  // Eating the beaten ones after the fight
  eatTime: 0.5,            // for each one
  mealHeal: 10,
  // Triangles
  enemyHealth: 30,
  enemyDamage: 7,
  enemySpeed: 60,
  enemyAttackEvery: 0.8,   // rest between two stabs
  enemyWind: 0.35,        // the warning before a stab
  // Impact
  timingLuck: 0.2,         // how much the time between attacks varies, so no two fights match (0 = never)
  hitStop: 0.05,           // everything freezes this long when a slam lands
  shake: 3,                // how far the screen jolts
};

const SAVE_NAME = 'blobBattler';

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

const W = 1280, H = 720, ZOOM = 2;              // the canvas, and how much the world is magnified
const VIEW_W = W / ZOOM, VIEW_H = H / ZOOM;     // so this much of the world fits on screen
const GROUND = 292, ENEMY_R = 17, STEP = 1 / 120;
const STAND = 64;                               // how close the front triangle comes to him
const SPACING = 36;                             // and how far apart they queue up
const TOUCH = BLOB_R + 11;                      // middle to middle when he slams into one
const DOWN_TIME = 2.4;                          // how long he lies there after losing

const COLORS = {
  sky: '#141823', far: '#1a2030', near: '#222a3e', ground: '#39415a', groundTop: '#8d99bd', mark: '#4a5474',
  enemyEdge: '#f4ecff', tongue: '#ffd9a0', text: '#eef2ff', dim: '#a7b0cc', bar: '#0b0d12',
};

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

let mode = 'title';        // title | play | paused
let slime, foes, bits, numbers, camera, freeze, jolt, totals, fight;

function reset() {
  slime = makeSlime(0, GROUND - BLOB_R, GROUND);
  Object.assign(slime, {
    health: TUNE.health, home: 0,   // home: where he stands, ignoring the slams
    act: null, move: null, wait: 0, // what he is doing, the hop he is in, and time until the next slam
    meal: null, tongue: null,
  });
  foes = []; bits = []; numbers = [];
  camera = slime.x; freeze = 0; jolt = 0;
  totals = { group: 0, eaten: 0, losses: 0 };
  fight = null;                     // the running fight: how long, how much health it cost
  spawnGroup(1);
}

const luck = () => 1 + (Math.random() * 2 - 1) * TUNE.timingLuck;

// --- Triangles -------------------------------------------------------------

const alive = e => e.state !== 'beaten';
const front = () => foes.filter(alive).sort((a, b) => a.x - b.x)[0];

function spawnGroup(size) {
  const count = size || 1 + Math.floor(Math.random() * TUNE.groupMax);
  totals.group++;
  totals.size = count;
  const colors = SLIMES.filter(c => c !== slime.slime).sort(() => Math.random() - 0.5);
  for (let i = 0; i < count; i++) {
    foes.push({
      x: slime.home + TUNE.groupGap + i * SPACING, h: 0, vh: 0, push: 0,   // height above the ground, and sliding speed
      health: TUNE.enemyHealth, slime: colors[i % colors.length],
      state: 'march', t: 0, wait: 0.3 + Math.random() * 0.3,
      lunge: 0, tilt: 0, flash: 0, bob: Math.random() * 6,
    });
  }
}

function setState(e, state) { e.state = state; e.t = 0; }

function updateFoes(dt) {
  let line = slime.home + STAND, first = true;
  for (const e of foes.slice().sort((a, b) => a.x - b.x)) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt * 7);
    e.x += e.push * dt; e.push *= Math.exp(-9 * dt);
    if (e.h > 0 || e.vh !== 0) {
      e.vh -= 900 * dt; e.h += e.vh * dt;
      if (e.h <= 0) { e.h = 0; e.vh = e.state === 'beaten' && e.vh < -130 ? -e.vh * 0.4 : 0; }
    }
    if (!alive(e)) {
      e.tilt += (Math.PI * 1.17 - e.tilt) * (1 - Math.exp(-7 * dt));   // tumbles onto its back
      e.lunge = 0;
      continue;
    }
    // They queue up: the front one stops within stabbing distance, the rest behind it.
    const goal = line, near = e.x - slime.home < VIEW_W * 0.75;
    line = Math.max(e.x, goal) + SPACING;
    const leader = first; first = false;
    const down = slime.act === 'down';
    if (near) e.wait = Math.max(0, e.wait - dt);
    if (e.state === 'march') {
      e.lunge *= Math.exp(-18 * dt); e.tilt *= Math.exp(-18 * dt);
      const left = e.x - goal, walking = near && left > 0.5 && !down;
      if (walking) { e.x -= Math.min(TUNE.enemySpeed * dt, left); e.bob += dt * 11; }
      if (leader && left < 8 && e.wait <= 0 && !down) setState(e, 'wind');
    } else if (e.state === 'wind') {
      // The warning: it leans back and stretches.
      const k = clamp(e.t / (TUNE.enemyWind || 0.01), 0, 1);
      e.lunge = 12 * k; e.tilt = 0.3 * k;
      if (k === 1) { setState(e, 'stab'); e.from = e.lunge; }
    } else if (e.state === 'stab') {
      const k = clamp(e.t / 0.08, 0, 1);
      e.lunge = lerp(e.from, slime.home + TOUCH - 4 - e.x, k * k); e.tilt = 0.3 * (1 - k);
      if (k === 1) { hurtSlime(); setState(e, 'march'); e.wait = TUNE.enemyAttackEvery * luck(); }
    } else if (e.state === 'stagger') {
      e.lunge *= Math.exp(-25 * dt); e.tilt = 0.35 * Math.sin(e.t * 40) * Math.exp(-9 * e.t);
      if (e.t >= TUNE.stagger) setState(e, 'march');
    }
  }
}

function hurtFoe(e, damage) {
  e.health -= damage; e.flash = 1;
  e.push = TUNE.knockback * 9;
  number(`${damage}`, e.x, GROUND - 50, 30, COLORS.text);
  if (e.health > 0) {
    setState(e, 'stagger');
    e.vh = Math.max(e.vh, 70);
  } else {
    setState(e, 'beaten');
    e.vh = 230; e.push *= 1.4;
    burst(e.x, GROUND - 20, shade(e.slime, MAIN), 12);
    sound('ko');
  }
}

// --- The slime -------------------------------------------------------------

function hurtSlime() {
  const p = slime;
  if (p.act === 'down') return;
  p.health = Math.max(0, p.health - TUNE.enemyDamage);
  p.flash = 1; p.squashV -= 5; p.leanV -= 5;
  touch(p, 'right', 500);
  if (fight) fight.lost += TUNE.enemyDamage;
  number(`-${TUNE.enemyDamage}`, p.x - 6, p.y - 34, 26, COLORS.tongue);
  sound('hurt');
  if (p.health <= 0) begin('down');
}

function begin(act) {
  const p = slime;
  p.act = act; p.t = 0; p.wind = 0;
  p.tongue = null; p.gape = false;
  if (act === 'down') {
    p.move = null; p.meal = null;
    p.dizzy = DOWN_TIME - 0.4; p.dentV += 14;
    burst(p.x, p.y, shade(p.slime, MAIN), 14);
    totals.losses++; fight = null;
    sound('over');
  }
}

// Sends him through the air to x, landing after some time.
function hop(x, height, time, onLand) {
  const p = slime;
  p.move = { from: p.x, to: x, height, time: Math.max(time, STEP), t: 0, onLand };
}

// Picks what to do next, whenever he has finished something.
function decide() {
  const p = slime, enemy = front();
  p.act = null;
  if (enemy) {
    const gap = enemy.x - p.home;
    if (!fight && gap < VIEW_W * 0.5) fight = { time: 0, lost: 0 };
    if (gap <= TUNE.reach) {
      if (p.wait <= 0) begin('wind');
      return;
    }
    step(Math.min(p.home + TUNE.walkSpeed * TUNE.hopTime, enemy.x - Math.min(TUNE.reach, STAND) + 1));
    return;
  }
  if (fight) { totals.last = fight; fight = null; }
  const beaten = foes.filter(e => e.h === 0 && Math.abs(e.push) < 20).sort((a, b) => a.x - b.x)[0];
  if (beaten) { p.meal = beaten; begin('eat'); sound('tongue'); return; }
  if (foes.length) return;   // one is still tumbling
  spawnGroup();
}

function step(x) {
  if (x - slime.home < 2) return;   // close enough
  hop(x, TUNE.hopHeight, TUNE.hopTime, () => { slime.home = slime.x; if (TUNE.hopHeight > 0) sound('step'); });
}

function slam(target) {
  const p = slime;
  touch(p, 'right', 900); p.ripple += 0.08; p.vx = 0;
  freeze = TUNE.hitStop; jolt = 1;
  sound('slam', clamp(TUNE.slamDamage / 25, 0, 1));
  burst(p.x + BLOB_R, p.y, shade(p.slime, LIGHT), 6);
  for (const e of foes.filter(alive)) if (Math.abs(e.x - target.x) <= TUNE.slamWidth) hurtFoe(e, TUNE.slamDamage);
}

function updateActs(dt) {
  const p = slime;
  p.t += dt; p.wait = Math.max(0, p.wait - dt);
  if (fight) fight.time += dt;

  if (p.move) {
    const m = p.move, wasX = p.x, wasY = p.y;
    m.t += dt;
    const k = clamp(m.t / m.time, 0, 1);
    p.x = lerp(m.from, m.to, k);
    p.y = GROUND - BLOB_R - 4 * m.height * k * (1 - k);
    p.vx = (p.x - wasX) / dt; p.vy = (p.y - wasY) / dt;
    if (k === 1) { p.move = null; touch(p, 'down', p.vy * 2.5); if (m.onLand) m.onLand(); }
  } else p.vx = p.vy = 0;
  if (!p.move) touch(p, 'down', 0);

  // Slams speed up to fit if attacks come faster than one takes.
  const pace = Math.min(1, TUNE.attackEvery / (TUNE.windTime + 0.4));
  const enemy = front();
  p.gazeX = 0.7; p.gazeY = 0;
  p.rest = 0;
  if (p.act === 'wind') {
    if (!enemy) { begin(null); return; }
    p.coilX = 1; p.coilY = 0;
    p.wind = clamp(p.t / (TUNE.windTime * pace || 0.01), 0, 1);
    if (p.wind === 1) {
      begin('slam');
      p.wait = Math.max(0, TUNE.attackEvery * luck() - TUNE.windTime * pace);
      hop(enemy.x - TOUCH, 12, 0.11 * pace, () => {
        slam(enemy);
        hop(p.home, 16, 0.25 * pace, () => begin(null));
      });
    }
  } else if (p.act === 'eat') {
    eat(p.meal);
  } else if (p.act === 'down') {
    p.rest = 0.42; p.gazeX = 0;
    if (p.t >= DOWN_TIME) getUp();
  } else if (!p.act && !p.move) decide();
}

// The tongue shoots out, drags the beaten triangle in, and the jaws snap shut on it.
function eat(meal) {
  const p = slime, k = clamp(p.t / TUNE.eatTime, 0, 1), y = GROUND - 14;
  const d = Math.hypot(meal.x - p.x, y - p.y) || 1;
  if (!p.tongue) { p.tongue = { from: meal.x, x: p.x, y: p.y }; p.mawX = (meal.x - p.x) / d; p.mawY = (y - p.y) / d; }
  const g = p.tongue;
  if (k < 0.25) { g.x = lerp(p.x, g.from, k / 0.25); g.y = lerp(p.y, y, k / 0.25); return; }
  if (k < 0.7) {
    const pull = ((k - 0.25) / 0.45) ** 2;
    p.gape = true;
    meal.x = g.x = lerp(g.from, p.x + 12, pull);
    meal.h = 6 * pull; meal.shrink = 1 - 0.45 * pull;
    g.y = lerp(y, p.y + 4, pull);
    return;
  }
  if (foes.includes(meal)) {
    foes.splice(foes.indexOf(meal), 1);
    swallow(p, meal.slime);
    sound('eat', SLIMES.indexOf(meal.slime));
    burst(p.x + BLOB_R, p.y, shade(meal.slime, MAIN), 10);
    totals.eaten++;
    const healed = Math.min(TUNE.mealHeal, TUNE.health - p.health);
    p.health += Math.max(healed, 0);
    if (healed > 0) number(`+${healed}`, p.x, p.y - 34, 26, COLORS.text);
  }
  p.tongue = null;
  if (k === 1) { p.meal = null; begin(null); }
}

// After losing he gets up at full health, and a new group comes.
function getUp() {
  const p = slime;
  p.health = TUNE.health; p.wait = 0.3;
  foes = [];
  begin(null);
  p.squashV = -9;
  hop(p.home, 26, 0.36, () => { p.startled = false; });
  p.startled = true;
  sound('wake');
  spawnGroup(totals.size);
}

// --- One step of the game --------------------------------------------------

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 130;
    bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.5, color });
  }
}

function number(str, x, y, size, color) {
  numbers.push({ str, x: x + Math.random() * 10 - 5, y, size, color, life: 0.9 });
}

function update(dt) {
  jolt = Math.max(0, jolt - dt * 6);
  for (const n of numbers) { n.y -= 60 * dt * n.life; n.life -= dt; }
  numbers = numbers.filter(n => n.life > 0);
  if (freeze > 0) { freeze -= dt; return; }
  slime.health = Math.min(slime.health, TUNE.health);   // the slider may have been lowered
  updateActs(dt);
  updateFoes(dt);
  updateSlime(slime, dt);
  for (const b of bits) { b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  bits = bits.filter(b => b.life > 0);
  camera += (slime.home - camera) * (1 - Math.exp(-5 * dt));
}

// --- Drawing ---------------------------------------------------------------

// The same every time for the same number, so the scenery never changes while scrolling.
const scatter = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function drawHills(left, share, color, base, gap, size) {
  const shift = left * share;
  ctx.fillStyle = color;
  for (let i = Math.floor(shift / gap) - 2; i * gap - shift < VIEW_W + gap * 2; i++) {
    const r = size * (0.6 + 0.7 * scatter(i + size)), x = i * gap - shift + gap * 0.5 * scatter(i * 3 + size);
    ctx.beginPath(); ctx.ellipse(x, base, r * 1.5, r, 0, Math.PI, 0); ctx.fill();
  }
}

function drawScenery(left) {
  ctx.fillStyle = COLORS.sky; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHills(left, 0.15, COLORS.far, GROUND, 150, 120);
  drawHills(left, 0.4, COLORS.near, GROUND, 110, 58);
  ctx.fillStyle = COLORS.ground; ctx.fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND);
  ctx.fillStyle = COLORS.groundTop; ctx.fillRect(0, GROUND, VIEW_W, 1.5);
  ctx.fillStyle = COLORS.mark;
  for (let i = Math.floor(left / 46) - 1; i * 46 - left < VIEW_W; i++) {
    const x = i * 46 + 30 * scatter(i) - left, y = GROUND + 12 + 40 * scatter(i + 0.5);
    ctx.beginPath(); ctx.ellipse(x, y, 5 + 9 * scatter(i + 0.2), 2, 0, 0, 7); ctx.fill();
  }
}

function drawBar(x, y, w, h, share) {
  ctx.fillStyle = COLORS.bar; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = COLORS.text; ctx.fillRect(x - w / 2, y, w * clamp(share, 0, 1), h);
}

function drawFoe(e) {
  const size = ENEMY_R * (e.shrink || 1), beaten = !alive(e);
  const hopping = e.state === 'march' ? Math.abs(Math.sin(e.bob)) * 2.5 : 0;
  ctx.save();
  ctx.translate(e.x + e.lunge, GROUND - ENEMY_R - e.h - hopping + (beaten ? 3 : 0));
  ctx.scale(-1, 1); ctx.rotate(-e.tilt);
  const stretch = e.state === 'wind' ? 0.25 * e.t / (TUNE.enemyWind || 1) : e.state === 'stab' ? 0.5 : 0;
  ctx.beginPath();
  ctx.moveTo(size * (1.05 + stretch), 0); ctx.lineTo(-size * 0.85, -size * 0.95); ctx.lineTo(-size * 0.85, size * 0.95);
  ctx.closePath();
  ctx.fillStyle = shade(e.slime, MAIN); ctx.fill();
  if (beaten) { ctx.fillStyle = 'rgba(20, 24, 35, 0.45)'; ctx.fill(); }
  if (e.flash > 0) { ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * e.flash})`; ctx.fill(); }
  ctx.lineWidth = e.state === 'wind' ? 3.5 : 2.5; ctx.lineJoin = 'round'; ctx.strokeStyle = COLORS.enemyEdge; ctx.stroke();
  ctx.restore();
  if (!beaten && e.health < TUNE.enemyHealth) drawBar(e.x, GROUND - 48, 30, 3, e.health / TUNE.enemyHealth);
}

function text(str, x, y, size, color = COLORS.text, align = 'center', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

function draw() {
  const p = slime, scale = canvas.width / W;
  const left = camera - 200;   // he stays about a third of the way across
  ctx.setTransform(scale * ZOOM, 0, 0, scale * ZOOM, 0, 0);
  drawScenery(left);
  const shake = TUNE.shake * jolt * Math.sin(jolt * 25);
  ctx.save(); ctx.translate(-left + shake, 0);

  for (const e of foes) if (e !== p.meal) drawFoe(e);
  if (p.tongue) {
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.tongue.x, p.tongue.y);
    ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = COLORS.tongue; ctx.stroke(); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(p.tongue.x, p.tongue.y, 6, 0, 7); ctx.fillStyle = COLORS.tongue; ctx.fill();
  }
  if (p.meal && foes.includes(p.meal)) drawFoe(p.meal);
  drawSlime(p);
  if (p.act !== 'down') drawBar(p.x, p.y - 42, 44, 4, p.health / TUNE.health);
  for (const b of bits) {
    ctx.globalAlpha = clamp(b.life * 2, 0, 1);
    ctx.fillStyle = b.color; ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  for (const n of numbers) {
    const x = (n.x - left) * ZOOM, y = n.y * ZOOM;
    ctx.globalAlpha = clamp(n.life * 3, 0, 1);
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = COLORS.bar;
    ctx.font = `800 ${n.size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(n.str, x, y);
    text(n.str, x, y, n.size, n.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
  drawHud();
}

function drawHud() {
  text(`Health ${Math.ceil(slime.health)} / ${TUNE.health}`, 24, 36, 24, COLORS.text, 'left');
  text(`Group ${totals.group}     Eaten ${totals.eaten}     Losses ${totals.losses}`, W - 24, 36, 22, COLORS.dim, 'right');
  const f = fight || totals.last;
  if (f) text(`${fight ? 'This' : 'Last'} fight: ${f.time.toFixed(1)} s, lost ${f.lost} health`, 24, 68, 20, COLORS.dim, 'left', 400);
  if (muted) text('Sound off (M)', W - 24, 690, 18, COLORS.dim, 'right');
  if (mode === 'play') return;
  ctx.fillStyle = 'rgba(8, 10, 16, 0.72)'; ctx.fillRect(0, 0, W, H);
  const title = mode === 'title';
  text(title ? 'Blob Battler' : 'Paused', W / 2, 220, 64);
  const lines = title ? ['He walks, fights and eats by himself. Watch, and tune him with the sliders.',
    'Pause: Space      Start over: R      Sound on or off: M      Show or hide the sliders: T'] : [];
  lines.forEach((line, i) => text(line, W / 2, 310 + i * 36, 24, COLORS.dim, 'center', 400));
  text(`Click or press Space to ${title ? 'start' : 'continue'}`, W / 2, 322 + lines.length * 36, 26, COLORS.tongue);
}
