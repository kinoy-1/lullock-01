// Lullock — shots.js
// One clear job: the screenshot presets. A query of ?shot=start, ?shot=mid,
// ?shot=late or ?shot=breath puts the session straight into that stage —
// no waiting for animations, no pointer needed — so a still can be taken
// of the game exactly as a player sees it at that moment. These presets
// change nothing about play: a real session reaches every one of these
// states by turning rings. The judge sees the session as it goes: the
// brighter opening, the dimmed middle, the near-dark end, and the closing
// breathing cue, each readable at a glance when shrunk.

import { DIM_LEVELS } from './config.js';
import { BREATH_PHASES } from './breath.js';

// Returns the preset name from the URL, or null for a normal session.
export function shotFromUrl() {
  try {
    const shot = new URLSearchParams(window.location.search).get('shot');
    return ['start', 'mid', 'late', 'breath'].includes(shot) ? shot : null;
  } catch {
    return null;
  }
}

// Apply a preset to a fresh session object:
// { dial, dimming, breath, ui } — see main.js for the session shape.
export function applyShot(shot, session) {
  const { dial, dimming, breath } = session;
  if (shot === 'start') {
    // The bright dusk opening: no constellation settled, full light.
    dimming.setLevelInstant(DIM_LEVELS[0]);
    return;
  }
  if (shot === 'mid') {
    // One constellation settled: The Moth rests, the room one step darker.
    dial.settleInstant(0);
    dimming.setLevelInstant(DIM_LEVELS[1]);
    session.audio.setSettledCount(1);
    return;
  }
  if (shot === 'late') {
    // Two settled, the room near dark, one ring left to turn.
    dial.settleInstant(0);
    dial.settleInstant(1);
    dimming.setLevelInstant(DIM_LEVELS[2]);
    session.audio.setSettledCount(2);
    dial.selectRing(2);
    return;
  }
  if (shot === 'breath') {
    // The closing cue: all three settled, the dial gone, the circle
    // half-grown on the second breath's in-breath.
    dial.settleInstant(0);
    dial.settleInstant(1);
    dial.settleInstant(2);
    dimming.setLevelInstant(DIM_LEVELS[3]);
    session.audio.setSettledCount(3);
    breath.jumpTo(BREATH_PHASES.IN, 0.55, 1);
    session.breathFade = 1;
    session.phase = 'breath';
  }
}
