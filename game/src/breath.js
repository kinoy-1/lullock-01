// Lullock — breath.js
// One clear job: Breath Close, the short breathing cue that ends the
// session. After the last constellation settles, the dial fades away and a
// single soft circle remains. It grows as the player breathes in, holds,
// and shrinks as they breathe out — three slow breaths, in 4 seconds, hold
// 1, out 6 — then a quiet goodnight. The words change with the phase, and
// nothing else on the screen moves. This is the whole ending: no score,
// no fanfare, just breath.

import { BREATH } from './config.js';

export const BREATH_PHASES = {
  IDLE: 'idle',
  IN: 'in',
  HOLD: 'hold',
  OUT: 'out',
  DONE: 'done',
};

export class BreathClose {
  constructor(onPhase, onDone) {
    this.onPhase = onPhase; // called with (phase, phaseProgress 0..1)
    this.onDone = onDone;   // called once, after the last out-breath
    this.active = false;
    this.phase = BREATH_PHASES.IDLE;
    this.phaseTime = 0;     // seconds inside the current phase
    this.breathIndex = 0;   // 0..BREATH.breaths-1
    this.phaseProgress = 0; // 0..1 inside the current phase
  }

  start() {
    this.active = true;
    this.breathIndex = 0;
    this.setPhase(BREATH_PHASES.IN);
  }

  setPhase(phase) {
    this.phase = phase;
    this.phaseTime = 0;
    this.phaseProgress = 0;
    this.onPhase(phase, 0);
  }

  // Advance the cue. dt is seconds since the last frame. Each phase hands
  // over to the next without a gap, so the breath never stutters.
  update(dt) {
    if (!this.active || this.phase === BREATH_PHASES.DONE) return;
    this.phaseTime += dt;
    const durations = {
      [BREATH_PHASES.IN]: BREATH.inSeconds,
      [BREATH_PHASES.HOLD]: BREATH.holdSeconds,
      [BREATH_PHASES.OUT]: BREATH.outSeconds,
    };
    const dur = durations[this.phase];
    if (!dur) return;
    this.phaseProgress = Math.min(1, this.phaseTime / dur);
    this.onPhase(this.phase, this.phaseProgress);
    if (this.phaseTime < dur) return;
    if (this.phase === BREATH_PHASES.IN) {
      this.setPhase(BREATH_PHASES.HOLD);
    } else if (this.phase === BREATH_PHASES.HOLD) {
      this.setPhase(BREATH_PHASES.OUT);
    } else {
      // OUT finished: one breath done.
      this.breathIndex += 1;
      if (this.breathIndex >= BREATH.breaths) {
        this.phase = BREATH_PHASES.DONE;
        this.active = false;
        this.onPhase(BREATH_PHASES.DONE, 1);
        this.onDone();
      } else {
        this.setPhase(BREATH_PHASES.IN);
      }
    }
  }

  // The circle's radius right now: it grows through the in-breath, holds,
  // and shrinks through the out-breath. A cosine ease keeps the turn at
  // each end soft — the circle never snaps larger or smaller.
  radius() {
    const { minRadius, maxRadius } = BREATH;
    const ease = (t) => (1 - Math.cos(t * Math.PI)) / 2;
    if (this.phase === BREATH_PHASES.IN) {
      return minRadius + (maxRadius - minRadius) * ease(this.phaseProgress);
    }
    if (this.phase === BREATH_PHASES.HOLD) return maxRadius;
    if (this.phase === BREATH_PHASES.OUT) {
      return maxRadius - (maxRadius - minRadius) * ease(this.phaseProgress);
    }
    return minRadius;
  }

  // 0 when the lungs are empty, 1 when they are full — for the breath tone.
  fillLevel() {
    if (this.phase === BREATH_PHASES.IN) return this.phaseProgress;
    if (this.phase === BREATH_PHASES.HOLD) return 1;
    if (this.phase === BREATH_PHASES.OUT) return 1 - this.phaseProgress;
    return 0;
  }

  // The words under the circle, changing with the breath.
  words() {
    if (this.phase === BREATH_PHASES.IN) return 'breathe in…';
    if (this.phase === BREATH_PHASES.HOLD) return 'hold, softly…';
    if (this.phase === BREATH_PHASES.OUT) return 'breathe out…';
    if (this.phase === BREATH_PHASES.DONE) return 'goodnight';
    return '';
  }

  // "Breath 2 of 3" — a gentle count, never a score.
  countText() {
    if (!this.active && this.phase !== BREATH_PHASES.DONE) return '';
    const n = Math.min(this.breathIndex + 1, BREATH.breaths);
    return `breath ${n} of ${BREATH.breaths}`;
  }

  // Screenshot presets (?shot=breath) jump straight to a mid-breath.
  jumpTo(phase, progress, breathIndex) {
    this.active = true;
    this.phase = phase;
    this.phaseProgress = progress;
    this.phaseTime = progress * (phase === BREATH_PHASES.IN
      ? BREATH.inSeconds : phase === BREATH_PHASES.OUT ? BREATH.outSeconds : 1);
    this.breathIndex = breathIndex || 0;
  }

  reset() {
    this.active = false;
    this.phase = BREATH_PHASES.IDLE;
    this.phaseTime = 0;
    this.breathIndex = 0;
    this.phaseProgress = 0;
  }
}
