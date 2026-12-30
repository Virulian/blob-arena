'use strict';

// The slime: how it looks, squashes and moves its face. Taken from Blob Arena, with
// everything about that game's rules left out. A game sets where the slime is and what it
// is doing (see makeSlime), calls touch() while it rests on something, then updateSlime().

const LOOK = {
  restFlatten: 0.3,   // how much it flattens against a surface it rests on
  hitFlatten: 1,      // how hard it splats when it hits one
  lean: 1,            // how far it leans into its movement, and stretches when it flies
  wobble: 1,          // how much its surface ripples after being disturbed
  solidness: 0.8,     // how hard it is to see through (1 = solid)
  biteTime: 0.13,     // how long the jaws stay open after a bite
};
const BLOB_R = 24, EYE_W = 3.7, EYE_H = 5.4;
const INK = '#0d1220', PALE = '#e4f9ff';
const SIDES = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Triangle colors, which the blob takes on by eating them: light, main and deep shades as
// red, green, blue. Picked to stay
// distinct for red/green colorblind eyes. They mean nothing in play.
const SLIMES = [
  [150, 242, 255, 118, 230, 255, 40, 146, 232],   // aqua, which the blob starts as
  [255, 250, 196, 255, 236, 120, 240, 164, 40],   // lemon
  [255, 176, 100, 246, 122, 40, 224, 72, 30],     // tangerine
  [255, 180, 212, 255, 112, 170, 206, 40, 120],   // pink
  [222, 200, 255, 190, 150, 255, 120, 72, 228],   // violet
  [122, 156, 255, 66, 104, 245, 28, 48, 190],     // blue
];
const LIGHT = 0, MAIN = 3, DEEP = 6;
const shade = (slime, from, alpha = 1, white = 0) =>
  `rgba(${[0, 1, 2].map(i => Math.round(lerp(slime[from + i], 255, white))).join()}, ${alpha})`;

function makeSlime(x, y, floor) {
  return {
    // Set by the game:
    x, y, vx: 0, vy: 0, floor,         // position of its middle, speed, and height of the ground
    gazeX: 0, gazeY: 0,                // where it looks, -1 to 1 each way
    wind: 0, coilX: 1, coilY: 0,       // squeezed like a spring (0 to 1), and facing which way
    gape: false, mawX: 1, mawY: 0,     // jaws open, and facing which way
    rest: 0,                           // how flat it wants to be: 0 normal, 0.5 a puddle
    dizzy: 0, spin: 1,                 // seconds of dizziness left, and which way it turns
    flash: 0,                          // white flash after being hit, 1 to 0
    startled: false,
    inside: null,                      // draws whatever is inside him, from his middle
    // Kept up to date by updateSlime:
    age: 0, blinkIn: 2, lookX: 0, lookY: 0, lastVx: 0,
    sides: Object.fromEntries(Object.keys(SIDES).map(k => [k, { flat: 0, v: 0, hold: 0, touching: false, was: false }])),
    lean: 0, leanV: 0, trail: { x: 0, y: 0 }, ripple: 0, coil: 0, maw: 0, bite: 0,
    dent: 0, dentV: 0, squash: 0, squashV: 0, lump: 0, roll: 0, swirl: 0,
    slime: SLIMES[0], oldSlime: SLIMES[0], wash: 1,
  };
}

function updateSlime(p, dt) {
  p.age += dt;
  const breath = p.rest + 0.02 * Math.sin(p.age * 3);
  p.squashV += ((breath - p.squash) * 420 - p.squashV * 19) * dt;
  p.squash = clamp(p.squash + p.squashV * dt, -0.45, 0.55);
  updateShape(p, dt);

  p.dizzy = Math.max(0, p.dizzy - dt); p.flash = Math.max(0, p.flash - dt * 7);
  const x = p.dizzy > 0 ? 0.3 * Math.cos(p.age * 7) : p.gazeX;
  const y = p.dizzy > 0 ? 0.25 * Math.sin(p.age * 7) * p.spin : p.gazeY;
  const ease = 1 - Math.exp(-16 * dt);
  p.lookX += (x - p.lookX) * ease; p.lookY += (y - p.lookY) * ease;
  p.blinkIn -= dt;
  if (p.blinkIn <= 0) p.blinkIn = 2.5 + Math.random() * 3;
  p.swirl += ((p.dizzy > 0 ? 1 : 0) - p.swirl) * (1 - Math.exp(-10 * dt));
  p.wash = Math.min(p.wash + dt / 0.35, 1);

  p.bite = Math.max(0, p.bite - dt);
  p.maw = clamp(p.maw + (p.gape || p.bite > 0 ? dt / 0.07 : -dt / 0.1), 0, 1);
}

// Snaps the jaws shut on something, and turns the slime that color.
function swallow(p, slime) {
  p.oldSlime = p.slime; p.slime = slime; p.wash = 0;
  p.bite = LOOK.biteTime; p.squashV = 9; p.gape = false;
}

// Called on every step the blob is against a surface. Only the first one is a splat.
function touch(p, side, speed) {
  const s = p.sides[side];
  if (!s.was && !s.touching) {
    s.v += clamp(speed / 70, 0, 18) * LOOK.hitFlatten;
    p.ripple += speed / 6000;
  }
  s.touching = true;
}

function updateShape(p, dt) {
  // The top leans the way the blob is moving, and springs further when it speeds up or
  // turns. Hitting a wall is the exception: the top carries on into the wall.
  const change = clamp(p.vx - p.lastVx, -500, 500), grounded = p.sides.down.touching;
  p.lastVx = p.vx;
  p.leanV += change * (p.sides.left.touching || p.sides.right.touching ? -0.024 : 0.014);
  const forward = clamp(p.vx / 330 * 0.25, -0.35, 0.35);
  p.leanV += ((forward - p.lean) * 260 - p.leanV * 13) * dt;
  p.lean = clamp(p.lean + p.leanV * dt, -0.6, 0.6);

  const fast = Math.hypot(p.vx, p.vy) || 1, pull = grounded ? 0 : clamp(fast / 3500, 0, 0.35);
  const ease = 1 - Math.exp(-14 * dt);
  p.trail.x += (p.vx / fast * pull - p.trail.x) * ease;
  p.trail.y += (p.vy / fast * pull - p.trail.y) * ease;

  p.dentV += (-p.dent * 300 - p.dentV * 16) * dt;
  p.dent = clamp(p.dent + p.dentV * dt, -0.3, 1);

  p.ripple = clamp(p.ripple + Math.abs(change) / 9000, 0, 0.14) * Math.exp(-5 * dt);

  if (p.wind > 0) p.ripple = Math.max(p.ripple, 0.05 * p.coil);
  p.coil += (p.wind - p.coil) * (1 - Math.exp(-30 * dt));

  for (const s of Object.values(p.sides)) {
    const rest = s.touching ? LOOK.restFlatten : 0;
    s.v += ((rest - s.flat) * 420 - s.v * 17) * dt;
    s.flat = clamp(s.flat + s.v * dt, -0.1, 0.6);
    s.hold = s.touching ? 1 : Math.max(0, s.hold - dt * 10);
    s.was = s.touching; s.touching = false;
  }
}

// Wound up for a grapple: short and fat along the line to the target, and drawn back.
function windUp(p, x, y) {
  const toward = x * p.coilX + y * p.coilY, short = -0.35 * p.coil * toward - 7 * p.coil;
  const beside = (x * -p.coilY + y * p.coilX) * 0.25 * p.coil;
  return [x + p.coilX * short - p.coilY * beside, y + p.coilY * short + p.coilX * beside];
}

// Sinks the middle of the top, and pushes that slime up into a hump on either side.
function caveIn(points, dent) {
  const xs = points.map(q => q[0]), ys = points.map(q => q[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  for (const q of points) {
    const across = (q[0] - left) / (right - left) * 2 - 1, high = (bottom - q[1]) / (bottom - top);
    const middle = Math.exp(-((across / 0.35) ** 2)), side = Math.exp(-(((Math.abs(across) - 0.55) / 0.3) ** 2));
    q[1] += dent * (0.6 * (bottom - top) * high * middle - 7 * Math.min(high * 2, 1) * side);
  }
}

// Outline of the blob around its center, plus how far to shift it so that the
// flattened sides sit exactly on their surfaces.
function blobShape(p) {
  const wide = 1 + p.squash * 0.75, tall = 1 - p.squash;
  const shift = { x: 0, y: 0 }, points = [];
  const planes = Object.entries(p.sides).map(([k, s]) => {
    const [nx, ny] = SIDES[k], extent = BLOB_R * (nx ? wide : tall), flat = Math.max(s.flat, 0);
    const at = extent * (1 - flat);
    shift.x += nx * (BLOB_R - at) * s.hold; shift.y += ny * (BLOB_R - at) * s.hold;
    // Once the blob has left a surface, that side eases back to round and stays round.
    const grip = s.was ? 1 : s.hold * clamp(flat / 0.08, 0, 1);
    return { nx, ny, extent, at, flat, grip };
  }).filter(plane => plane.grip > 0);
  const stretch = Math.hypot(p.trail.x, p.trail.y) * LOOK.lean;
  const tx = p.trail.x * LOOK.lean / (stretch || 1), ty = p.trail.y * LOOK.lean / (stretch || 1);
  // On the ground the base stays put and the top tilts; in the air it tilts around the middle.
  const lean = clamp(p.lean * LOOK.lean, -0.75, 0.75);
  const tilt = y => lean * (BLOB_R * p.sides.down.hold - y);
  const ripple = p.ripple * LOOK.wobble;
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2;
    const r = BLOB_R * (1 + 0.03 * LOOK.wobble * Math.sin(a * 3 + p.age * 5)
      + p.lump * (0.13 * Math.cos(2 * (a - p.roll)) + 0.06 * Math.cos(3 * (a - p.roll) + 1))
      + ripple * (0.6 * Math.sin(a * 2 + p.age * 21) + 0.4 * Math.sin(a * 5 - p.age * 27)));
    let x = Math.cos(a) * r * wide, y = Math.sin(a) * r * tall;
    // Stretch along the direction of travel, mostly behind, like a droplet with a tail.
    const along = x * tx + y * ty, longer = along * stretch * (along < 0 ? 2 : 0.5);
    const across = (x * -ty + y * tx) * stretch * -0.6;
    x += tx * longer - ty * across; y += ty * longer + tx * across;
    x += tilt(y);
    [x, y] = windUp(p, x, y);
    // Bulge out along each surface, most of all right next to it...
    let bulgeX = 1, bulgeY = 1;
    for (const { nx, ny, extent, flat, grip } of planes) {
      const bulge = 1.1 * flat * grip * clamp(((x * nx + y * ny) / extent + 1) / 2, 0, 1);
      if (nx) bulgeY += bulge; else bulgeX += bulge;
    }
    x *= bulgeX; y *= bulgeY;
    // ...then press in whatever sticks out past one, with rounded corners. This comes
    // last so that a bulge from one side can't push through another.
    for (const { nx, ny, at, flat, grip } of planes) {
      const out = x * nx + y * ny, soft = Math.max(flat, 0.02) * 8, inside = (at - out) / soft;
      const pressed = inside > 30 ? out : at - soft * Math.log(1 + Math.exp(inside));
      x += nx * (pressed - out) * grip; y += ny * (pressed - out) * grip;
    }
    points.push([x, y]);
  }
  if (Math.abs(p.dent) > 0.01) caveIn(points, p.dent);
  return { points, shift, wide, tall, tilt };
}

function isInside(outline, x, y) {
  let inside = false;
  outline.forEach(([x1, y1], i) => {
    const [x2, y2] = outline[(i || outline.length) - 1];
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside;
  });
  return inside;
}

// Where to draw the eyes. If either would poke out of the body, both move toward a safe
// spot together, so they stay the same distance apart.
function fitEyes(eyes, outline, angle, safe) {
  const cx = safe[0] - (eyes[0][0] + eyes[1][0]) / 2, cy = safe[1] - (eyes[0][1] + eyes[1][1]) / 2;
  const far = Math.hypot(cx, cy) || 1, cos = Math.cos(angle), sin = Math.sin(angle);
  const rim = [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
    const a = i * Math.PI / 4, x = Math.cos(a) * (EYE_W + 2.5), y = Math.sin(a) * (EYE_H + 2.5);
    return [x * cos - y * sin, x * sin + y * cos];
  });
  let moved = eyes;
  for (let step = 0; step < far; step += 0.5) {
    moved = eyes.map(([x, y]) => [x + cx / far * step, y + cy / far * step]);
    if (moved.every(([x, y]) => rim.every(([rx, ry]) => isInside(outline, x + rx, y + ry)))) break;
  }
  return moved;
}

// x across the body from -1 to 1, size, rising speed, head start
const BUBBLES = [[-0.45, 2.2, 0.21, 0.1], [0.35, 3, 0.15, 0.55], [0.05, 1.5, 0.27, 0.8], [0.6, 1.7, 0.19, 0.3], [-0.15, 2.5, 0.13, 0.95]];


// See-through slime: clearer at the top and denser below, with liquid sloshing inside,
// bubbles drifting up and a wet shine that follows the outline. All of it turns with the
// roll, so "top" and "left" here are the blob's own.
function paintGel(p, outline, body) {
  const cos = Math.cos(p.roll), sin = Math.sin(p.roll);
  const turned = points => points.map(([x, y]) => [x * cos + y * sin, y * cos - x * sin]);
  outline = turned(outline); body = turned(body);
  const xs = outline.map(q => q[0]), ys = outline.map(q => q[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const mx = (left + right) / 2, my = (top + bottom) / 2, wide = right - left, high = bottom - top;
  const [mawX, mawY] = turned([[p.mawX * BLOB_R, p.mawY * BLOB_R]])[0];
  const path = new Path2D();
  for (const [x, y] of outline) path.lineTo(x, y);
  path.closePath();

  const box = { left, right, top, bottom, mx, my, wide, high };
  ctx.save(); ctx.rotate(p.roll);
  // After a meal the new color spreads out from the mouth, pushing the old one back.
  const reach = p.wash * BLOB_R * 3.5;
  for (const slime of p.wash < 1 ? [p.oldSlime, p.slime] : [p.slime]) {
    ctx.save();
    if (p.wash < 1) {
      ctx.beginPath(); ctx.arc(mawX, mawY, reach, 0, Math.PI * 2);
      if (slime === p.oldSlime) ctx.rect(-200, -200, 400, 400);
      ctx.clip('evenodd');
    }
    ctx.save(); ctx.clip(path);
    fillGel(p, slime, box);
    // A darker skin just inside the edge gives it thickness.
    ctx.lineWidth = 9; ctx.strokeStyle = shade(slime, DEEP, 0.24); ctx.stroke(path);
    ctx.restore();
    ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.strokeStyle = shade(slime, LIGHT, 1, 0.75); ctx.stroke(path);
    ctx.restore();
  }

  // The wet shine hugs the blob's upper left.
  const count = body.length, shift = p.roll / (2 * Math.PI) * count;
  const shine = (from, to, width) => {
    ctx.beginPath();
    for (let i = from; i <= to; i += 0.5) {
      const at = ((i + shift) % count + count) % count, k = Math.floor(at);
      const [x1, y1] = body[k], [x2, y2] = body[(k + 1) % count];
      ctx.lineTo(lerp(lerp(x1, x2, at - k), mx, 0.24), lerp(lerp(y1, y2, at - k), my, 0.24));
    }
    ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.stroke();
  };
  shine(43, 49, 3.6); shine(39.5, 40, 3);
  ctx.restore();
}

// What is inside the outline, in one color.
function fillGel(p, slime, { left, right, top, bottom, mx, my, wide, high }) {
  const a = LOOK.solidness;
  const depth = ctx.createLinearGradient(0, top, 0, bottom);
  depth.addColorStop(0, shade(slime, LIGHT, a));
  depth.addColorStop(0.55, shade(slime, MAIN, a));
  depth.addColorStop(1, shade(slime.map((c, i) => i < MAIN ? lerp(slime[MAIN + i], slime[DEEP + i], 0.5) : c), LIGHT, Math.min(a * 1.2, 1)));
  ctx.fillStyle = depth; ctx.fillRect(left, top, wide, high);

  // The liquid level tips against the lean and ripples with the body. When dizzy, waves
  // run across it the way everything else is turning.
  ctx.beginPath(); ctx.moveTo(left, bottom);
  for (let i = 0; i <= 16; i++) {
    const x = lerp(left, right, i / 16);
    ctx.lineTo(x, top + high * 0.52 + (x - mx) * p.lean * 0.7
      + Math.sin(i * 0.8 + p.age * 4) * (1 + p.ripple * 25) * (1 - p.swirl)
      + Math.sin(i * 0.8 - p.age * 9 * p.spin) * 2.5 * p.swirl);
  }
  ctx.lineTo(right, bottom); ctx.closePath();
  ctx.fillStyle = shade(slime, DEEP, 0.28 * a); ctx.fill();

  // Light gathers at the bottom, the way it does in a drop of water.
  const glow = ctx.createRadialGradient(mx + 5, bottom - 4, 1, mx + 5, bottom - 4, wide * 0.42);
  glow.addColorStop(0, shade(slime, LIGHT, 0.6, 0.65)); glow.addColorStop(1, shade(slime, LIGHT, 0, 0.65));
  ctx.fillStyle = glow; ctx.fillRect(left, top, wide, high);

  // Bubbles drift up and fade. When dizzy they whirl around the middle instead, with tails.
  BUBBLES.forEach(([across, size, rise, start], i) => {
    const t = (p.age * rise + start) % 1, fade = lerp(Math.sin(t * Math.PI), 1, p.swirl);
    const orbit = 0.56 + 0.12 * (i % 3), spin = p.age * 9 * p.spin + i * Math.PI * 0.4;
    const whirl = angle => [mx + Math.cos(angle) * wide / 2 * orbit, my + Math.sin(angle) * high / 2 * orbit];
    const [wx, wy] = whirl(spin);
    const x = lerp(mx + across * wide * 0.36 + Math.sin(t * 11) * 1.5, wx, p.swirl);
    const y = lerp(bottom - 4 - t * (high - 9), wy, p.swirl);
    if (p.swirl > 0.02) {
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) ctx.lineTo(...whirl(spin - k * 0.09 * p.spin));
      ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.strokeStyle = shade(slime, LIGHT, 0.4 * p.swirl ** 3, 0.7); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, size, 0, 7);
    ctx.fillStyle = shade(slime, LIGHT, 0.22 * fade, 0.8); ctx.fill();
    ctx.lineWidth = 0.9; ctx.strokeStyle = shade(slime, LIGHT, 0.8 * fade, 0.85); ctx.stroke();
  });
}

function drawSlime(p) {
  const { points: body, shift, wide, tall, tilt } = blobShape(p);
  // Open jaws are bigger than the slime, so keep them out of the floor.
  const points = p.maw <= 0 ? body : openJaws(p, body).map(([x, y]) => [
    x, Math.min(y, p.floor - p.y - shift.y)]);
  ctx.save();
  ctx.translate(p.x + shift.x, p.y + shift.y);
  paintGel(p, points, body);
  if (p.inside) p.inside(wide, tall);   // what he swallowed, behind his face
  if (p.flash > 0) {   // just been hit
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * p.flash})`; ctx.fill();
  }

  const cos = Math.cos(p.roll), sin = Math.sin(p.roll);
  // Facing sideways brings the eyes closer together, as if the head had turned. Not while
  // wound up for a grapple, which already squeezes them.
  const dent = Math.max(p.dent, 0);   // a heavy landing throws one eye to each side
  const spread = 8 * (1 - 0.25 * Math.abs(p.lookX) * (1 - p.coil));
  const eyeTilt = p.roll + p.lean * 0.6, flip = p.mawX < 0 ? -1 : 1;
  // Normally the middle of the body. With the jaws open that is the gap between them, so
  // the eyes go up and back instead, onto the upper jaw.
  const jaw = clamp(p.maw * 3, 0, 1), middle = [0, 1].map(k => body.reduce((sum, q) => sum + q[k], 0) / body.length);
  const onJaw = (back, up) => [-p.mawX * back + p.mawY * flip * up, -p.mawY * back - p.mawX * flip * up];
  const mix = ([x1, y1], [x2, y2]) => [lerp(x1, x2, jaw), lerp(y1, y2, jaw)];
  const eyes = fitEyes([-1, 1].map(side => {
    const ex = side * (spread + 9 * dent) + p.lookX * 15 * (1 - dent), ey = p.lookY * 8 - BLOB_R * 0.15;
    const rx = ex * cos - ey * sin, ry = ex * sin + ey * cos;
    const [jx, jy] = onJaw(4, 18);
    return mix(windUp(p, rx * wide + tilt(ry), ry * tall), [jx + side * 6.5, jy]);
  }), points, eyeTilt, mix(middle, onJaw(13, 7)));
  if (p.dizzy > 0) {
    // Spinning spirals with their tails trailing, which shrink back into normal eyes at the end.
    const apart = Math.hypot(eyes[0][0] - eyes[1][0], eyes[0][1] - eyes[1][1]);
    const size = lerp(4.5, Math.min(7, apart / 2 - 0.5), clamp(p.dizzy / 0.2, 0, 1));
    ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.strokeStyle = INK;
    for (const [x, y] of eyes) {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (p.age * 12 - i / 40 * Math.PI * 4.5) * p.spin, d = size * i / 40;
        ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  } else {
    // Tall ovals that tip with the body, each with a small shine near the top. They droop
    // shut before a snooze and go wide when the blob is startled.
    const blink = clamp(Math.abs(p.blinkIn - 0.07) / 0.07, 0, 1);
    const open = Math.min(blink, 1), big = p.startled ? 1.3 : 1;
    for (const [x, y] of eyes) {
      ctx.beginPath();
      if (open < 0.25) {
        ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = INK;
        ctx.arc(x, y - 2, 4.2, 0.45, Math.PI - 0.45); ctx.stroke();
        ctx.lineCap = 'butt';
        continue;
      }
      ctx.fillStyle = INK;
      ctx.ellipse(x, y, EYE_W * big, EYE_H * big * open, eyeTilt, 0, 7); ctx.fill();
      if (open < 0.7) continue;
      ctx.fillStyle = PALE;
      ctx.beginPath(); ctx.arc(x - 0.9, y - 1.9 * big, 1.35 * big, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

// Opens the outline into a pair of jaws facing the target. The teeth are the body itself,
// pulled into soft peaks, and the two rows fit between each other when they close.
function openJaws(p, outline) {
  const o = p.maw, angle = Math.atan2(p.mawY, p.mawX), flip = p.mawX < 0 ? -1 : 1;
  const cos = Math.cos(angle), sin = Math.sin(angle), turn = Math.PI * 2;
  // The outline as distances around the blob, starting from the front.
  const around = outline.map(([x, y]) => {
    const along = x * cos + y * sin, across = (y * cos - x * sin) * flip;
    return [(Math.atan2(across, along) + turn) % turn, Math.hypot(along, across)];
  }).sort((m, n) => m[0] - n[0]);
  const reach = a => {
    const i = around.findIndex(q => q[0] >= a), next = around[Math.max(i, 0)], prev = around.at(i < 0 ? -1 : i - 1);
    const gap = (next[0] - prev[0] + turn) % turn || 1;
    // Rounder and bigger than the stretched shape it flies in, so both jaws are plump.
    return lerp(lerp(prev[1], next[1], (a - prev[0] + turn) % turn / gap), BLOB_R * 1.35, 0.8 * o);
  };
  const gape = 0.75 * o, jaws = [];
  for (let i = 0; i <= 48; i++) {
    const a = i / 48 * turn, r = reach(a % turn), at = gape + a * (1 - gape * 2 / turn);
    jaws.push([Math.cos(at) * r, Math.sin(at) * r]);
  }
  const lip = reach(0), hinge = lerp(lip, -5, clamp(o * 2, 0, 1));
  const row = (side, start) => {
    const lx = Math.cos(gape) * lip, ly = Math.sin(gape) * lip * side, points = [];
    const length = Math.hypot(lx - hinge, ly) || 1, nx = ly / length, ny = -(lx - hinge) / length;
    [10, 9, 7].forEach((size, tooth) => {
      for (let i = 0; i <= 8; i++) {
        const t = start + (tooth + i / 8) * 0.27, peak = size * o * Math.sin(i / 8 * Math.PI) ** 1.4 * side;
        points.push([lerp(lx, hinge, t) + nx * peak, lerp(ly, 0, t) + ny * peak]);
      }
    });
    return points;
  };
  jaws.push(...row(-1, 0.02), [hinge, 0], ...row(1, 0.14).reverse());
  return jaws.map(([x, y]) => [x * cos - y * flip * sin, x * sin + y * flip * cos]);
}
