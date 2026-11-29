// Lullock — dimming.js
// One clear job: Drift Dimming, the light of the room. It holds one number —
// the scene's brightness — and eases it toward its target over several
// seconds whenever a constellation settles. The renderer asks it every
// frame how bright the world is right now; the number never jumps, so the
// dimming feels like evening arriving, not a light being switched off.

import { DIM_LEVELS, DIM_EASE_SECONDS } from './config.js';

export class DriftDimming {
  constructor() {
    this.level = 1.0;   // current brightness, 1 = bright dusk opening
    this.target = 1.0;  // where the light is drifting to
  }

  // The puzzle calls this with the settled count (0..3) after each settle.
  setSettledCount(count) {
    const idx = Math.max(0, Math.min(DIM_LEVELS.length - 1, count));
    this.target = DIM_LEVELS[idx];
  }

  // Direct set, used by the screenshot presets (?shot=) so a still can be
  // taken at an exact stage of the evening without waiting for the ease.
  setLevelInstant(level) {
    this.level = level;
    this.target = level;
  }

  // Advance the ease. dt is seconds since the last frame. The step is
  // exponential: the light moves quickly at first, then ever more slowly,
  // and never overshoots — the same curve a real dusk follows.
  update(dt) {
    const rate = 1 - Math.exp(-dt * (3 / DIM_EASE_SECONDS));
    this.level += (this.target - this.level) * rate;
  }

  // 1.0 at the bright opening, DIM_LEVELS[3] at the near-dark end.
  brightness() {
    return this.level;
  }

  // How much of the overlay veil to paint over the scene: 0 at the start,
  // growing as the room darkens.
  veilAlpha() {
    return (1 - this.level) * 0.85;
  }

  // The sky stars fade a little slower than the dial, so the night keeps
  // its depth even as the room goes dark.
  starAlpha() {
    return 0.35 + 0.65 * this.level;
  }
}
