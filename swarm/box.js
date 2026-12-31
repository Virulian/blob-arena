'use strict';

// The cardboard box: spit bounces off it, and it's too much for one bite. The first grapple,
// or a heavy landing, rips it open. After that it can be eaten or popped like the others.
// Its numbers are the box ones in TUNE, and paper.js draws it.

const BOX_SIZE = 1.25;   // times a normal triangle
const CARDBOARD = [236, 215, 174, 199, 154, 99, 122, 84, 48];   // light, main and deep, like the slime colors

const wantsBox = () => TUNE.boxFrom > 0 && round.n >= TUNE.boxFrom && foes.filter(e => e.box).length < TUNE.boxMost && Math.random() < TUNE.boxShare;

// Turns a new triangle into a box.
function makeBox(e) {
  e.box = e.sealed = true;
  e.health = e.most = e.health * TUNE.boxHealth;
  e.damage = Math.round(e.damage * TUNE.boxDamage);
  e.speed *= TUNE.boxSpeed;
}

function bounceOff(e, s) {
  e.flutter = Math.max(e.flutter, 0.35);
  push(e, s.dx, s.dy, 3);
  sound('tok');
}

function ripBox(e) {
  e.sealed = e.caught = false;
  e.jab = null; e.rest = TUNE.boxDazed; e.flutter = 1; e.flash = 0.6;
  e.speed /= TUNE.boxSpeed;   // it's lighter now
  tear({ ...e, slime: CARDBOARD }, 9);
  sound('ripBox');
}
