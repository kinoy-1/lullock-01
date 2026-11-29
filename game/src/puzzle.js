// Lullock — puzzle.js
// One clear job: the Moon Dial, the one slow rotating puzzle. Three
// concentric rings turn around a sleeping moon. Each ring carries the star
// shards of one constellation; the player turns the ring — by dragging it,
// or with the arrow keys — until the shards rest on the faint outline drawn
// on the sky. When they do, the ring settles with a soft chime and locks in
// place. There is no wrong move: a ring that is not settled simply waits.
//
// Slow Turn: however hard the player drags, a ring never turns faster than
// MAX_TURN_RAD_PER_SEC. The puzzle cannot be rushed, and a tired hand
// cannot spin it by accident.

import {
  CONSTELLATIONS, DIAL_X, DIAL_Y,
  MAX_TURN_RAD_PER_SEC, TURN_DAMPING, SNAP_TOLERANCE_RAD,
} from './config.js';

const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export class MoonDial {
  constructor(onSettle) {
    this.onSettle = onSettle; // called with the constellation when one settles
    this.rings = CONSTELLATIONS.map((c) => ({
      def: c,
      angle: c.startAngle,   // current rotation of the ring
      velocity: 0,           // radians per second; damped, capped, gentle
      settled: false,
      settleGlow: 0,         // 0..1, fades in on settle, then softens
      selected: false,
    }));
    this.selectedRing = 0;
    this.rings[0].selected = true;
    this.dragging = null;    // { ring, lastPointerAngle, lastTime }
  }

  get settledCount() {
    return this.rings.filter((r) => r.settled).length;
  }

  get allSettled() {
    return this.rings.every((r) => r.settled);
  }

  selectRing(i) {
    if (i < 0 || i >= this.rings.length) return;
    this.rings.forEach((r) => { r.selected = false; });
    this.selectedRing = i;
    this.rings[i].selected = true;
  }

  // Keyboard turning: hold an arrow and the selected ring turns at half
  // the cap — slower than dragging, for the sleepiest hands.
  nudgeSelected(direction, dt) {
    const ring = this.rings[this.selectedRing];
    if (!ring || ring.settled) return;
    ring.angle += direction * MAX_TURN_RAD_PER_SEC * 0.5 * dt;
    this.checkSettle(ring);
  }

  // Pointer down on the canvas: find the ring band nearest the pointer
  // (within 26px of a ring's circle) and start dragging it.
  pointerDown(x, y) {
    const dx = x - DIAL_X;
    const dy = y - DIAL_Y;
    const dist = Math.hypot(dx, dy);
    let best = null;
    let bestGap = Infinity;
    for (const ring of this.rings) {
      if (ring.settled) continue;
      const gap = Math.abs(dist - ring.def.radius);
      if (gap < bestGap) { bestGap = gap; best = ring; }
    }
    if (!best || bestGap > 26) return false;
    this.selectRing(this.rings.indexOf(best));
    this.dragging = {
      ring: best,
      lastAngle: Math.atan2(dy, dx),
      lastTime: performance.now(),
    };
    return true;
  }

  // Pointer move while dragging: the ring follows the pointer's angle, but
  // its speed is capped at MAX_TURN_RAD_PER_SEC — Slow Turn. A fast flick
  // becomes a slow drift, and the ring keeps a little of the motion after
  // the pointer lifts, decaying like a music box winding down.
  pointerMove(x, y) {
    if (!this.dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - this.dragging.lastTime) / 1000;
    const a = Math.atan2(y - DIAL_Y, x - DIAL_X);
    let d = angleDiff(a, this.dragging.lastAngle);
    const maxStep = MAX_TURN_RAD_PER_SEC * dt;
    if (d > maxStep) d = maxStep;
    if (d < -maxStep) d = -maxStep;
    const ring = this.dragging.ring;
    ring.angle += d;
    ring.velocity = d / dt;
    this.dragging.lastAngle = a;
    this.dragging.lastTime = now;
    this.checkSettle(ring);
  }

  pointerUp() {
    this.dragging = null;
  }

  // Per frame: let go of a ring and it coasts on, slowing exponentially,
  // never faster than the cap. A settled ring never moves again.
  update(dt) {
    for (const ring of this.rings) {
      if (ring.settled) {
        ring.velocity = 0;
        ring.settleGlow = Math.min(1, ring.settleGlow + dt * 0.4);
        continue;
      }
      if (this.dragging && this.dragging.ring === ring) continue;
      if (Math.abs(ring.velocity) > 0.001) {
        const step = ring.velocity * dt;
        const capped = Math.sign(step) * Math.min(Math.abs(step), MAX_TURN_RAD_PER_SEC * dt);
        ring.angle += capped;
        ring.velocity *= Math.exp(-TURN_DAMPING * dt);
        this.checkSettle(ring);
      }
    }
  }

  // A ring settles when every shard sits within the snap tolerance of its
  // target angle. The ring snaps the last hair into place, locks, glows,
  // and tells the session — which dims the room and quiets the hum.
  checkSettle(ring) {
    if (ring.settled) return;
    const ok = ring.def.shards.every((shard, i) => {
      const pos = (ring.angle + shard) % TAU;
      return Math.abs(angleDiff(pos, ring.def.targets[i])) <= SNAP_TOLERANCE_RAD;
    });
    if (!ok) return;
    ring.settled = true;
    ring.velocity = 0;
    // Snap the ring exactly onto its targets: the constellation sits true.
    ring.angle = ring.def.targets[0] - ring.def.shards[0];
    ring.settleGlow = 0.01;
    this.onSettle(ring.def);
  }

  // Screenshot presets (?shot=) settle rings instantly, without sound.
  settleInstant(index) {
    const ring = this.rings[index];
    if (!ring || ring.settled) return;
    ring.settled = true;
    ring.velocity = 0;
    ring.angle = ring.def.targets[0] - ring.def.shards[0];
    ring.settleGlow = 1;
  }

  reset() {
    this.rings.forEach((ring) => {
      ring.angle = ring.def.startAngle;
      ring.velocity = 0;
      ring.settled = false;
      ring.settleGlow = 0;
    });
    this.selectRing(0);
    this.dragging = null;
  }
}
