'use strict';

// The stack of notes: a slow, loose pile of paper. A spit or two bursts it into small quick
// notes. Eaten, it goes down whole. Its numbers are the stack ones in TUNE, and paper.js draws it.

const STACK_SIZE = 1.35, NOTE_SIZE = 0.68;   // times a normal triangle

const wantsStack = () => TUNE.stackFrom > 0 && round.n >= TUNE.stackFrom && foes.filter(e => e.stack).length < TUNE.stackMost && Math.random() < TUNE.stackShare;

// Turns a new triangle into a stack.
function makeStack(e) {
  e.stack = true;
  e.plain = e.health;   // what a triangle would have
  e.health = e.most = e.health * TUNE.stackHealth;
  e.speed *= TUNE.stackSpeed;
}

// Its notes fly out to all sides, and lie there for a moment before they get up.
function burstStack(e) {
  const n = TUNE.stackNotes, from = Math.random() * 6;
  for (let i = 0; i < n; i++) {
    const a = from + (i + Math.random() * 0.5) / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), health = e.plain * TUNE.noteHealth;
    foes.push({
      ...e, ...makePaper(), stack: false, note: true, caught: false, flash: 0,
      x: clamp(e.x + dx * 10, 10, ROOM_W - 10), feet: clamp(e.feet + dy * 10, 20, ROOM_H - 5), pushX: 0, pushY: 0, angle: a,
      health, most: health, damage: Math.max(Math.round(e.damage * TUNE.noteDamage), TUNE.noteDamage > 0 ? 1 : 0),
      speed: 1.05 + Math.random() * 0.35, flank: Math.random() * 2 - 1, rest: 0.45 + Math.random() * 0.25, flutter: 1,
    });
    push(foes.at(-1), dx, dy, 45 + Math.random() * 25);
  }
  round.total += n;   // so the bar at the top doesn't jump back
  sound('pages');
}
