'use strict';

// The paper plane: flies around him just out of reach of his spit, and throws paper pellets.
// Its numbers are the shooter ones in TUNE, and paper.js draws it.

const HOVER = 11;   // how high it flies

const planesUp = () => foes.filter(e => e.plane).length;
const wantsPlane = () => TUNE.shooterFrom > 0 && round.n >= TUNE.shooterFrom && planesUp() < TUNE.shooterMost && Math.random() < TUNE.shooterShare;

// Turns a new triangle into a plane.
function makePlane(e) {
  e.plane = true;
  e.health = e.most = e.health * TUNE.shooterHealth;
  e.damage = Math.max(Math.round(e.damage * TUNE.shooterDamage), TUNE.shooterDamage > 0 ? 1 : 0);
  e.vx = Math.cos(e.angle) * TUNE.shooterSpeed; e.vy = Math.sin(e.angle) * TUNE.shooterSpeed;
  e.circling = Math.random() < 0.5 ? -1 : 1;
  e.loadIn = 0.8 + Math.random() * TUNE.shooterEvery;
}

const swing = (e, to, speed, dt) => { const turn = to - e.angle; e.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-speed * dt)); };

// d is how far away he is, dx and dy which way.
function updatePlane(e, dt, d, dx, dy, down) {
  if (e.jab !== null) {
    e.vx *= Math.exp(-6 * dt); e.vy *= Math.exp(-6 * dt);
    if (!aimed(e)) swing(e, aimThrow(e, d), 12, dt);
    const before = e.jab, lean = leanTime(e);
    e.jab += dt;
    if (before < lean && e.jab >= lean) throwPellet(e);
    if (e.jab >= lean + STAB_TIME) e.jab = null;
  } else {
    // Closer when he's far, away when he's near, and around him in between.
    const off = clamp((d - TUNE.shooterKeep) / 60, -1, 1), around = (1 - 0.7 * Math.abs(off)) * e.circling;
    const wall = (at, size) => clamp(1 - (at - 20) / 60, 0, 1) - clamp(1 - (size - 20 - at) / 60, 0, 1);
    const wallX = wall(e.x, ROOM_W), wallY = wall(e.feet, ROOM_H);
    const x = dx * off - dy * around + wallX * 1.6, y = dy * off + dx * around + wallY * 1.6, length = Math.max(Math.hypot(x, y), 0.4);
    const ease = 1 - Math.exp(-3 * dt);
    e.vx += (x / length * TUNE.shooterSpeed - e.vx) * ease; e.vy += (y / length * TUNE.shooterSpeed - e.vy) * ease;
    // Turns back where a wall is in the way.
    if ((-dy * e.circling) * wallX + (dx * e.circling) * wallY < -0.6) e.circling = -e.circling;
    swing(e, Math.atan2(e.vy, e.vx), 7, dt);
    e.loadIn -= dt;
    const inRoom = e.x > 10 && e.x < ROOM_W - 10 && e.feet > 20 && e.feet < ROOM_H - 5;
    if (e.loadIn <= 0 && !down && !slime.grapple && inRoom && d < TUNE.shooterKeep + 90) {
      e.jab = 0; e.loadIn = TUNE.shooterEvery * (0.8 + Math.random() * 0.4);
      sound('lean');
    }
  }
  e.x += e.vx * dt; e.feet += e.vy * dt;
}

// Aims at where he'll be when the pellet gets there.
function aimThrow(e, d) {
  const ahead = Math.max(leanTime(e) - e.jab, 0) + d / TUNE.shotSpeed;
  return Math.atan2(slime.feet + slime.my * ahead - e.feet, slime.x + slime.mx * ahead - e.x);
}

function throwPellet(e) {
  const dx = Math.cos(e.angle), dy = Math.sin(e.angle);
  shots.push({ x: e.x + dx * 16, feet: e.feet + dy * 16, dx, dy, angle: e.angle, height: 12 + e.lift, left: TUNE.shooterKeep * 1.7, damage: e.damage, slime: e.slime, turn: 0 });
  e.vx -= dx * 90; e.vy -= dy * 90;   // the throw pushes it back
  sound('throw');
}

function updateShots(dt) {
  const p = slime;
  for (const s of shots) {
    const step = TUNE.shotSpeed * dt;
    s.x += s.dx * step; s.feet += s.dy * step; s.left -= step; s.turn += 9 * dt;
    s.height += (14 - s.height) * (1 - Math.exp(-3 * dt));
    if (s.left > 0 && !p.grapple && p.act !== 'down' && Math.hypot(s.x - p.x, s.feet - p.feet) < BLOB_R + 2) {
      s.left = 0;
      if (p.safe <= 0) hurtSlime(s.damage, s.dx, s.dy, 0.4);
    }
    if (s.left <= 0) tear({ x: s.x, feet: s.feet, lift: s.height - 10, slime: s.slime, boss: false }, 3);
  }
  shots = shots.filter(s => s.left > 0 && s.x > -20 && s.x < ROOM_W + 20 && s.feet > -20 && s.feet < ROOM_H + 40);
}

function drawShots() {
  for (const s of shots) {
    drawShadow(s.x, s.feet, 6);
    ctx.beginPath(); ctx.arc(s.x, s.feet - s.height, 7.6, 0, 7); ctx.fillStyle = COLORS.enemyEdge; ctx.fill();   // so it stands out
    drawWad(s.x, s.feet - s.height, 6.6, s.slime, s.turn, 1);
  }
}
