// Lullock — audio.js
// One clear job: the Hush Fade sound engine. Everything here is synthesised
// with WebAudio — no audio files, no network. A low room tone hums under the
// session; a soft chime answers each settled constellation; a slow swell
// follows the breathing cue. Volume only ever moves by slow easing, so the
// sound quiets the way the light dims: gradually, with no sudden change.
//
// Audio starts only after the player's first gesture (the Begin button),
// which is also what browsers require.

import { BREATH, HUSH_LEVELS, HUSH_EASE_SECONDS } from './config.js';

export class HushFade {
  constructor() {
    this.ctx = null;          // AudioContext, created on first gesture
    this.master = null;       // master gain — Hush Fade moves this, slowly
    this.padGain = null;
    this.chimeGain = null;
    this.breathGain = null;
    this.targetLevel = 1.0;   // index into HUSH_LEVELS by settled count
    this.currentLevel = 1.0;  // eased toward targetLevel every frame
    this.baseVolume = 0.05;   // the room tone is barely there, by design
    this.enabled = true;
    this.started = false;
  }

  // Called from the Begin button (a user gesture). Builds the graph once.
  start() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);

    // The room tone: two detuned sines a fifth apart through a low-pass,
    // breathing almost imperceptibly on a 24-second LFO. Nothing rhythmic
    // enough to count, nothing bright enough to wake anyone.
    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 1;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(this.padGain);
    this.padGain.connect(this.master);
    for (const [freq, detune] of [[110, 0], [164.81, 4], [220, -3]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start();
    }
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 1 / 24;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.18;
    lfo.connect(lfoGain);
    lfoGain.connect(this.padGain.gain);
    lfo.start();

    this.chimeGain = this.ctx.createGain();
    this.chimeGain.gain.value = 0.9;
    this.chimeGain.connect(this.master);

    this.breathGain = this.ctx.createGain();
    this.breathGain.gain.value = 0;
    this.breathGain.connect(this.master);
    const breathOsc = this.ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 261.63;
    breathOsc.connect(this.breathGain);
    breathOsc.start();

    // Fade the master in over four slow seconds: no pop, no startle.
    this.master.gain.linearRampToValueAtTime(
      this.baseVolume * HUSH_LEVELS[0], this.ctx.currentTime + 4);
    this.started = true;
  }

  // The puzzle calls this with the settled count (0..3). Hush Fade eases
  // the master gain toward the new level over HUSH_EASE_SECONDS.
  setSettledCount(count) {
    const idx = Math.max(0, Math.min(HUSH_LEVELS.length - 1, count));
    this.targetLevel = HUSH_LEVELS[idx];
    if (!this.ctx || !this.started) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(
      this.baseVolume * this.targetLevel * (this.enabled ? 1 : 0),
      now + HUSH_EASE_SECONDS);
  }

  // A settled constellation rings once: three soft sine notes, high and
  // slow, each decaying over four seconds. Never loud, never sudden.
  chime() {
    if (!this.ctx || !this.started || !this.enabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      const t0 = now + i * 0.35;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 4);
      osc.connect(g);
      g.connect(this.chimeGain);
      osc.start(t0);
      osc.stop(t0 + 4.2);
    });
  }

  // Breath Close calls this with the breath phase (0 = empty, 1 = full).
  // The tone swells with the in-breath and falls with the out-breath.
  setBreathPhase(phase) {
    if (!this.ctx || !this.started || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.breathGain.gain.cancelScheduledValues(now);
    this.breathGain.gain.setValueAtTime(this.breathGain.gain.value, now);
    this.breathGain.gain.linearRampToValueAtTime(0.05 + 0.10 * phase, now + 0.4);
  }

  // Mute is a slow fade too: the sound never cuts out mid-note.
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!this.ctx || !this.started) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(
      this.baseVolume * this.targetLevel * (enabled ? 1 : 0), now + 1.5);
  }

  // Called when the session ends, so the room goes quiet with the lights.
  fadeOut() {
    if (!this.ctx || !this.started) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0.0001, now + 5);
    this.breathGain.gain.linearRampToValueAtTime(0.0001, now + 2);
  }
}
