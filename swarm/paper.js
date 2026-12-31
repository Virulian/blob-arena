'use strict';

// The enemies are folded paper: dry, stiff and pointy where he is wet, soft and round. This
// is only how they look and move their bodies. Where they go and what they do is in game.js.

const ON_FLOOR = 0.35;       // this part of a hop is spent on the floor, where they hardly move
const FLOOR_PACE = 0.25;
const AIR_PACE = (1 - ON_FLOOR * FLOOR_PACE) / (1 - ON_FLOOR);   // so hopping is as fast as sliding would be
const SCRAPS_MOST = 160, WADS_MOST = 4;

const makePaper = () => ({
  hop: Math.random(),        // how far into the hop it is, 0 to 1
  lift: 0,                   // how high off the floor
  tilt: Math.random() < 0.5 ? -1 : 1,   // it rocks to the other side every hop
  age: Math.random() * 6,
  soggy: 0,                  // follows the damage: 0 is dry, 1 falls apart
  spots: [],                 // where his slime hit it
  flutter: 0,                // how hard it still shakes from the last hit
  jab: null,                 // seconds into a stab, leaning back included
  bent: 0,                   // its point buckles from a stab, then straightens
  crush: 0,                  // how crumpled it is, set as he is about to bite
});

const stride = e => (TUNE.enemyHop === 0 ? 1 : e.hop < ON_FLOOR ? FLOOR_PACE : AIR_PACE);

// `pace` is how fast it wants to move right now, 0 when it stands still.
function updatePaper(e, dt, pace) {
  e.age += dt;
  e.soggy += (1 - e.health / e.most - e.soggy) * (1 - Math.exp(-12 * dt));
  e.flutter *= Math.exp(-5 * dt); e.bent *= Math.exp(-4 * dt);
  if (e.caught) { e.lift *= Math.exp(-20 * dt); return; }
  if (e.plane) { e.lift += (HOVER + 2.5 * Math.sin(e.age * 3.2) - 5 * e.soggy - e.lift) * (1 - Math.exp(-6 * dt)); return; }
  if (pace > 0 || e.hop >= ON_FLOOR) e.hop += dt / TUNE.enemyHopTime * (pace || 1);   // always lands first
  if (e.hop >= 1) { e.hop = pace > 0 ? e.hop % 1 : 0; e.tilt = -e.tilt; }
  const air = clamp((e.hop - ON_FLOOR) / (1 - ON_FLOOR), 0, 1);
  e.lift = 4 * air * (1 - air) * TUNE.enemyHop * (1 - 0.6 * e.soggy) * (e.boss ? 1.8 : 1);
}

function soak(e, slime) {
  e.flutter = e.boss ? 0.15 : 1;
  if (e.spots.length >= (e.boss ? 12 : 4)) e.spots.shift();
  const along = Math.random(), side = Math.random() < 0.5 ? -1 : 1;   // somewhere on one of the wings
  e.spots.push({ x: lerp(-0.6, 0.35, along), y: side * lerp(0.55, 0.22, along), size: (e.boss ? 0.12 : 0.2) + Math.random() * 0.08, slime });
}

// --- What is left of them --------------------------------------------------

// Torn off scraps, which flutter down and lie there for a moment. dx, dy: which way it was hit.
function tear(e, n, dx = 0, dy = 0) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 20 + Math.random() * 110, size = e.boss ? 1.7 : 1;
    scraps.push({
      x: e.x + Math.cos(a) * radius(e) * 0.5, feet: e.feet + Math.sin(a) * radius(e) * 0.3, height: 10 + e.lift + Math.random() * 8,
      vx: Math.cos(a) * s + dx * 70, vy: Math.sin(a) * s * 0.7 + dy * 70, vh: 50 + Math.random() * 110,
      turn: a, turnV: Math.random() * 10 - 5, flip: Math.random() * 6, flipV: 7 + Math.random() * 7,
      size: size * (3.5 + Math.random() * 3), corners: Math.random() < 0.6 ? 3 : 4, slime: e.slime, life: 1,
    });
  }
  if (scraps.length > SCRAPS_MOST) scraps.splice(0, scraps.length - SCRAPS_MOST);
}

// The crumpled ball he swallows, which dissolves inside him.
function swallowWad(e) {
  wads.push({ slime: e.slime, x: Math.random() * 16 - 8, y: 3 + Math.random() * 7, turn: Math.random() * 6, size: e.boss ? 13 : 9, life: 1 });
  if (wads.length > WADS_MOST) wads.shift();
}

function updateScraps(dt) {
  for (const s of scraps) {
    if (s.height <= 0) { s.life -= dt / 0.9; continue; }
    const drag = Math.exp(-3 * dt);
    s.vx *= drag; s.vy *= drag;
    s.vh = Math.max(s.vh - 420 * dt, -42);   // paper falls slowly
    s.flip += s.flipV * dt; s.turn += s.turnV * dt;
    s.x += (s.vx + (s.vh < 0 ? Math.sin(s.flip) * 26 : 0)) * dt; s.feet += s.vy * dt;
    s.height = Math.max(0, s.height + s.vh * dt);
  }
  scraps = scraps.filter(s => s.life > 0);
  for (const w of wads) { w.life -= dt / 0.6; w.turn += dt * 3; }
  wads = wads.filter(w => w.life > 0);
}

// --- Drawing ---------------------------------------------------------------

// A color between its deep (0), main (0.5) and light (1) shades.
function tint(slime, t, alpha = 1) {
  const [from, to, part] = t < 0.5 ? [DEEP, MAIN, t * 2] : [MAIN, LIGHT, Math.min(t * 2 - 1, 1)];
  return `rgba(${[0, 1, 2].map(i => Math.round(lerp(slime[from + i], slime[to + i], Math.max(part, 0)))).join()}, ${alpha})`;
}

function facet(color, ...points) {
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

const between = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// The other side of the line from a to b, where a corner ends up when it folds over.
function mirror([x, y], a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1);
  return [2 * (a[0] + dx * t) - x, 2 * (a[1] + dy * t) - y];
}

function drawFoe(e) {
  const size = radius(e) * 1.1, air = clamp((e.hop - ON_FLOOR) / (1 - ON_FLOOR), 0, 1);
  let wide = 1, long = 1, turn = e.angle, x = e.x, y = e.feet - 12 - bulk(e) * 0.5 - e.lift;
  if (e.caught) {   // stuck on the tongue, and flapping for its life
    wide = 0.72 + 0.34 * Math.sin(e.age * 60); turn += 0.25 * Math.sin(e.age * 47);
  } else if (e.jab !== null) {   // squeezed back like a spring, trembling, then long and thin
    const lean = leanTime(e), k = 1 - (1 - Math.min(e.jab / lean, 1)) ** 2;
    if (e.jab < lean) {
      long = 1 - 0.45 * k; wide = 1 + 0.35 * k; turn += 0.1 * k * Math.sin(e.age * 80);
      x -= Math.cos(e.angle) * size * 0.8 * k; y -= Math.sin(e.angle) * size * 0.8 * k;
    } else { long = 1.45; wide = 0.6; }
  } else if (e.plane) wide = 0.92 + 0.1 * Math.sin(e.age * 2.3);   // rocks on the air
  else if (TUNE.enemyHop > 0) {   // the wings fold up in the air and slap down flat on landing
    wide = air > 0 ? 1 - 0.34 * Math.sin(air * Math.PI) : 1 + 0.14 * (1 - e.hop / ON_FLOOR);
    turn += e.tilt * 0.13 * Math.sin(air * Math.PI);
  }
  turn += e.flutter * 0.45 * Math.sin(e.age * 38); wide *= 1 - 0.25 * e.flutter * Math.abs(Math.sin(e.age * 29));
  if (e.crush > 0.55) { drawWad(x, y, size * lerp(0.95, 0.7, e.crush), e.slime, e.age * 9, 1); return; }
  const small = 1 - 0.35 * e.crush;

  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size * small * long, size * small);
  const droop = clamp(e.soggy * TUNE.enemyDroop, 0, 1);
  if (e.box) { drawBox(e, size, wide, turn); ctx.restore(); return; }
  if (e.stack || e.note) { drawNotes(e, size, wide, turn, droop); ctx.restore(); return; }
  // A plane is a long dart with swept back wings, cut open at the back up to the fold it's held by.
  const reach = e.plane ? 1.5 : 1.22, tip = e.plane ? -1.05 : -0.88;
  const nose = [reach - 0.2 * droop - 0.3 * e.bent, (0.2 * droop + 0.6 * e.bent) * e.tilt], notch = [-0.45, 0], tail = [e.plane ? -0.85 : -1.08, 0];
  // The light comes from the top left, so the folds brighten and darken as it turns.
  const light = side => 0.52 - side * 0.1 + 0.36 * side * (Math.sin(turn) * 0.5 - Math.cos(turn) * 0.87) - 0.2 * e.soggy;
  const wings = [-1, 1].map(side => {
    const corner = [tip, side * wide], inner = e.plane ? [-0.6, side * 0.2] : notch;
    const front = between(corner, nose, 0.42 * droop), back = between(corner, inner, 0.75 * droop);
    return { side, corner, inner, front, back };
  });
  const [a, b] = wings;

  const outline = () => {
    ctx.beginPath();
    for (const [px, py] of e.plane ? [nose, b.front, b.back, b.inner, tail, a.inner, a.back, a.front] : [nose, b.front, b.back, tail, a.back, a.front]) ctx.lineTo(px, py);
    ctx.closePath();
  };
  outline(); ctx.lineJoin = 'round'; ctx.lineWidth = (e.boss ? 4 : 2.4) / size; ctx.strokeStyle = COLORS.enemyEdge; ctx.stroke();
  if (!e.plane) facet(tint(e.slime, 0.95 - 0.3 * e.soggy), a.back, notch, b.back, tail);
  for (const w of wings) facet(tint(e.slime, light(w.side)), nose, w.front, w.back, w.inner);
  if (e.plane) facet(tint(e.slime, 0.12), nose, a.inner, tail, b.inner);
  if (e.spots.length) {
    ctx.save(); outline(); ctx.clip();
    for (const s of e.spots) {
      ctx.beginPath(); ctx.ellipse(s.x, s.y * wide, s.size * 1.25, s.size, 0.6, 0, 7);
      ctx.fillStyle = tint(s.slime, 0.1, 0.6); ctx.fill();
    }
    ctx.restore();
  }
  if (e.boss) {   // more folds, because there's room for them
    ctx.lineWidth = 1.6 / size; ctx.strokeStyle = tint(e.slime, 0, 0.55); ctx.beginPath();
    for (const w of wings) { ctx.moveTo(...between(nose, w.front, 0.35)); ctx.lineTo(...notch); ctx.lineTo(...between(nose, w.front, 0.7)); }
    ctx.stroke();
  }
  ctx.lineWidth = 1.3 / size; ctx.strokeStyle = tint(e.slime, 0, 0.8);
  ctx.beginPath(); ctx.moveTo(...nose); ctx.lineTo(...notch); ctx.stroke();
  // Wet corners flop over and show the pale back of the paper.
  if (droop > 0.03) for (const w of wings) {
    facet(shade(e.slime, LIGHT, 1, 0.55), w.front, w.back, mirror(w.corner, w.front, w.back));
    ctx.beginPath(); ctx.moveTo(...w.front); ctx.lineTo(...w.back); ctx.stroke();
  }
  if (e.flash > 0) { outline(); ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * e.flash})`; ctx.fill(); }

  drawEyes(e, wide, nose[1] * (0.32 - notch[0]) / (nose[0] - notch[0]));
  ctx.restore();
  if (e.boss) drawBar(e.x, e.feet - 92, 96, 7, e.health / e.most);   // on the others you can see how wet they are
}

// On either side of the middle fold, wherever that bends to.
function drawEyes(e, wide, fold) {
  const eyeball = e.jab !== null && !e.boss ? 1.6 : 1;
  for (const side of [-1, 1]) {
    if (e.boss || e.jab !== null) {   // angry
      ctx.beginPath(); ctx.ellipse(0.3, fold + side * 0.24 * eyeball ** 0.5, 0.16 * eyeball, 0.11 * eyeball, side * 0.5, 0, 7); ctx.fillStyle = COLORS.enemyEdge; ctx.fill();
      ctx.beginPath(); ctx.arc(0.37, fold + side * 0.24 * eyeball ** 0.5, 0.06 * eyeball, 0, 7); ctx.fillStyle = INK; ctx.fill();
      continue;
    }
    if (e.caught) { ctx.beginPath(); ctx.arc(0.3, fold + side * 0.25, 0.27, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(0.32, fold + side * 0.25 * Math.min(wide, 1), e.caught ? 0.12 : 0.135, 0, 7); ctx.fillStyle = INK; ctx.fill();
  }
}

// Square notes, one corner first: a single small one, or a messy pile of them.
function drawNotes(e, size, wide, turn, droop) {
  const edge = 2.2 / size, sheets = e.stack ? 5 : 1;
  for (let i = 0; i < sheets; i++) {
    const top = i === sheets - 1, up = (i - (sheets - 1) / 2) * 3.4 / size;   // piled up toward the top of the screen
    ctx.save(); ctx.translate(-Math.sin(turn) * up, -Math.cos(turn) * up);
    if (!top) ctx.rotate([0.2, -0.16, 0.1, -0.22][i] * (1 + 0.6 * e.flutter));
    const nose = [1.15 - 0.3 * e.bent, 0.5 * e.bent * e.tilt], back = [-1.05, 0], bend = top ? droop : 0;
    const corners = [-1, 1].map(side => {
      const corner = [0, side * 1.08 * wide];
      return { corner, front: between(corner, nose, 0.42 * bend), back: between(corner, back, 0.42 * bend) };
    });
    const [a, b] = corners;
    const outline = () => { ctx.beginPath(); for (const [x, y] of [nose, b.front, b.back, back, a.back, a.front]) ctx.lineTo(x, y); ctx.closePath(); };
    outline(); ctx.lineJoin = 'round'; ctx.lineWidth = edge; ctx.strokeStyle = COLORS.enemyEdge; ctx.stroke();
    ctx.fillStyle = tint(e.slime, (top ? 0.72 : i % 2 ? 0.45 : 0.15) - 0.2 * e.soggy); ctx.fill();
    if (top) {
      ctx.save(); outline(); ctx.clip();
      ctx.lineWidth = 1.2 / size; ctx.strokeStyle = tint(e.slime, 0, 0.55); ctx.beginPath();   // ruled lines
      for (const x of e.stack ? [-0.62, -0.36, -0.1] : [-0.45, -0.1]) { ctx.moveTo(x, -1); ctx.lineTo(x, 1); }
      ctx.stroke();
      for (const s of e.spots) { ctx.beginPath(); ctx.ellipse(s.x, s.y * wide, s.size * 1.25, s.size, 0.6, 0, 7); ctx.fillStyle = tint(s.slime, 0.1, 0.6); ctx.fill(); }
      ctx.restore();
      if (bend > 0.03) for (const c of corners) facet(shade(e.slime, LIGHT, 1, 0.55), c.front, c.back, mirror(c.corner, c.front, c.back));
      if (e.flash > 0) { outline(); ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * e.flash})`; ctx.fill(); }
      drawEyes(e, wide, nose[1] * 0.4);
    }
    ctx.restore();
  }
}

// A cardboard box, taped shut in the color of what's inside. Open, its flaps hang out and you
// see who was in there.
function drawBox(e, size, wide, turn) {
  const w = 0.92, h = 0.92 * wide, corners = [[-w, -h], [w, -h], [w, h], [-w, h]];
  const wall = up => [-Math.sin(turn) * up / size, -Math.cos(turn) * up / size];   // toward the top of the screen
  const box = (grow = 0) => { ctx.beginPath(); for (const [x, y] of corners) ctx.lineTo(x + Math.sign(x) * grow, y + Math.sign(y) * grow); ctx.closePath(); };
  ctx.lineJoin = 'round';
  // Its sides, seen below the lid.
  for (const up of [-6, -4, -2]) {
    ctx.save(); ctx.translate(...wall(up)); box(); ctx.lineWidth = 2.4 / size; ctx.strokeStyle = up === -6 ? COLORS.enemyEdge : tint(CARDBOARD, 0); ctx.stroke();
    ctx.fillStyle = tint(CARDBOARD, 0.05); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.translate(...wall(1));
  const edge = () => { ctx.lineWidth = 2.4 / size; ctx.strokeStyle = COLORS.enemyEdge; ctx.stroke(); };
  if (e.sealed) {
    box(); edge(); ctx.fillStyle = tint(CARDBOARD, 0.5); ctx.fill();
    ctx.fillStyle = tint(e.slime, 0.6); ctx.fillRect(-w, -0.24 * wide, 2 * w, 0.48 * wide);   // tape
    ctx.lineWidth = 1.4 / size; ctx.strokeStyle = tint(CARDBOARD, 0);
    ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(w, 0);
    for (const side of [-1, 1]) for (const x of [-0.7, -0.5, -0.3]) { ctx.moveTo(x, side * h * 0.86); ctx.lineTo(x, side * h * 0.6); }   // the wavy layer inside the cardboard
    ctx.stroke();
  } else {
    corners.forEach((a, i) => {   // the flaps
      const b = corners[(i + 1) % 4], out = i % 2 ? [Math.sign(a[0]) * 0.62, 0] : [0, Math.sign(a[1]) * 0.62 * wide], flap = [a, [a[0] * 0.86 + out[0], a[1] * 0.86 + out[1]], [b[0] * 0.86 + out[0], b[1] * 0.86 + out[1]], b];
      ctx.beginPath(); for (const [x, y] of flap) ctx.lineTo(x, y); ctx.closePath(); edge();
      ctx.fillStyle = tint(CARDBOARD, 0.85 - 0.12 * i); ctx.fill();
    });
    box(); edge(); ctx.fillStyle = tint(CARDBOARD, 0); ctx.fill();
    drawWad(0.02, 0, 0.8, e.slime, 0.4, 1);
    for (const s of e.spots) { ctx.beginPath(); ctx.ellipse(s.x * 0.8, s.y * wide, s.size * 1.1, s.size * 0.9, 0.6, 0, 7); ctx.fillStyle = tint(s.slime, 0.1, 0.6); ctx.fill(); }
  }
  if (e.flash > 0) { box(); ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * e.flash})`; ctx.fill(); }
  drawEyes(e, wide, 0);
  ctx.restore();
}

// Paper crumpled into a ball: an uneven rim of creases around four in the middle.
const WAD_RIM = [1, 0.8, 0.97, 0.74, 1, 0.87, 0.76, 1.02], WAD_SHADES = [0.9, 0.3, 0.7, 0.1, 0.55, 0.25, 0.8, 0.45];
function drawWad(x, y, size, slime, turn, alpha) {
  const at = (angle, far) => [Math.cos(angle) * far, Math.sin(angle) * far];
  const rim = i => at(i * Math.PI / 4, WAD_RIM[i % 8]), mid = i => at(i * Math.PI / 2 + 0.55, i % 2 ? 0.3 : 0.52);
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size);
  for (let i = 0; i < 8; i++) facet(tint(slime, WAD_SHADES[i], alpha), rim(i), rim(i + 1), mid(i >> 1));
  for (let i = 0; i < 4; i++) facet(tint(slime, WAD_SHADES[7 - i], alpha), mid(i), rim(i * 2 + 2), mid(i + 1));
  facet(tint(slime, 1, alpha), mid(0), mid(1), mid(2)); facet(tint(slime, 0.4, alpha), mid(2), mid(3), mid(0));
  ctx.restore();
}

function drawScraps(lying) {
  for (const s of scraps) if ((s.height <= 0) === lying) {
    ctx.save(); ctx.translate(s.x, s.feet - s.height); ctx.rotate(s.turn); ctx.scale(1, lying ? 0.6 : Math.max(Math.abs(Math.cos(s.flip)), 0.15));
    ctx.beginPath();
    for (let i = 0; i < s.corners; i++) ctx.lineTo(Math.cos(i * Math.PI * 2 / s.corners) * s.size, Math.sin(i * Math.PI * 2 / s.corners) * s.size);
    ctx.fillStyle = tint(s.slime, Math.cos(s.flip) > 0 ? 0.85 : 0.3, clamp(s.life * 2, 0, 1)); ctx.fill();
    ctx.restore();
  }
}

// Inside him. wide, tall: how he is squashed.
function drawWads(wide, tall) {
  for (const w of wads) drawWad(w.x * wide, w.y * tall, w.size * (0.45 + 0.55 * w.life), w.slime, w.turn, 0.75 * w.life);
}
