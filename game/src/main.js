// Lullock — main.js
// One clear job: running the session. It wires the Moon Dial, Drift
// Dimming, Hush Fade and Breath Close together, takes the player's input,
// and moves the session through its three moods: the title card, the slow
// turning, and the breathing close. A session has no score, no timer and no
// fail state — the only thing that changes is the light, the sound, and the
// breath at the end.

import { CANVAS_W, CANVAS_H, DIAL_X, DIAL_Y } from './config.js';
import { HushFade } from './audio.js';
import { DriftDimming } from './dimming.js';
import { MoonDial } from './puzzle.js';
import { BreathClose, BREATH_PHASES } from './breath.js';
import { NightSky } from './render.js';
import { shotFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('sky');
const titleCard = document.getElementById('title-card');
const goodnightCard = document.getElementById('goodnight-card');
const beginBtn = document.getElementById('begin');
const againBtn = document.getElementById('again');
const hud = document.getElementById('hud');
const soundBtn = document.getElementById('sound');
const whisperEl = document.getElementById('whisper');

const audio = new HushFade();
const dimming = new DriftDimming();
const sky = new NightSky(canvas);

const session = {
  audio, dimming, dial: null, breath: null,
  phase: 'title',      // title | play | breath | goodnight
  breathFade: 0,       // 0 = dial visible, 1 = breathing circle visible
  lastTime: performance.now(),
  whisperTimer: null,
};

function showWhisper(text, ms = 4200) {
  whisperEl.textContent = text;
  whisperEl.classList.add('show');
  clearTimeout(session.whisperTimer);
  session.whisperTimer = setTimeout(() => whisperEl.classList.remove('show'), ms);
}

function markMoonLit(index) {
  const moon = hud.querySelector(`[data-moon="${index}"]`);
  if (moon) moon.classList.add('lit');
}

// A constellation settles: dim one step, quiet one step, ring one chime,
// whisper its name, light one small moon in the corner. Then, if that was
// the last one, let the dial drift away and let Breath Close begin.
function onSettle(constellation) {
  const count = session.dial.settledCount;
  dimming.setSettledCount(count);
  audio.setSettledCount(count);
  audio.chime();
  markMoonLit(session.dial.rings.findIndex((r) => r.def === constellation));
  showWhisper(constellation.whisper);
  if (session.dial.allSettled) {
    setTimeout(() => {
      if (session.phase !== 'play') return;
      session.phase = 'breath';
      hud.classList.add('hidden');
      session.breath.start();
    }, 2600);
  }
}

session.dial = new MoonDial(onSettle);
session.breath = new BreathClose(
  (phase, progress) => {
    // The breath tone follows the circle: swell in, fall out.
    audio.setBreathPhase(session.breath.fillLevel());
  },
  () => {
    // The last out-breath is done: fade the sound out with the light and
    // show the goodnight card.
    audio.fadeOut();
    session.phase = 'goodnight';
    goodnightCard.classList.remove('hidden');
  },
);

// ---- input: pointer and keyboard, both slow by design ----

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  if (session.phase !== 'play') return;
  const p = canvasPoint(event);
  if (session.dial.pointerDown(p.x, p.y)) {
    canvas.classList.add('dragging');
    canvas.setPointerCapture(event.pointerId);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (session.phase !== 'play') return;
  const p = canvasPoint(event);
  session.dial.pointerMove(p.x, p.y);
});

function endDrag() {
  canvas.classList.remove('dragging');
  session.dial.pointerUp();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

const keysHeld = new Set();
window.addEventListener('keydown', (event) => {
  if (session.phase !== 'play') return;
  if (event.key === '1' || event.key === '2' || event.key === '3') {
    session.dial.selectRing(Number(event.key) - 1);
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    keysHeld.add(event.key);
    event.preventDefault();
  }
});
window.addEventListener('keyup', (event) => keysHeld.delete(event.key));

// ---- buttons ----

beginBtn.addEventListener('click', () => {
  audio.start();
  titleCard.classList.add('hidden');
  hud.classList.remove('hidden');
  soundBtn.classList.remove('hidden');
  session.phase = 'play';
  showWhisper('Turn a ring, slowly. There is no hurry.', 5000);
});

againBtn.addEventListener('click', () => {
  session.dial.reset();
  session.breath.reset();
  dimming.setSettledCount(0);
  dimming.setLevelInstant(1.0);
  audio.setSettledCount(0);
  session.breathFade = 0;
  session.phase = 'play';
  goodnightCard.classList.add('hidden');
  hud.classList.remove('hidden');
  hud.querySelectorAll('.moon').forEach((m) => m.classList.remove('lit'));
  showWhisper('The night begins again, gently.', 4200);
});

soundBtn.addEventListener('click', () => {
  const on = soundBtn.textContent.trim() === 'sound on';
  audio.setEnabled(!on);
  soundBtn.textContent = on ? 'sound off' : 'sound on';
});

// ---- the frame loop ----

function frame(now) {
  const dt = Math.min(0.1, (now - session.lastTime) / 1000);
  session.lastTime = now;

  if (session.phase === 'play') {
    if (keysHeld.has('ArrowLeft')) session.dial.nudgeSelected(-1, dt);
    if (keysHeld.has('ArrowRight')) session.dial.nudgeSelected(1, dt);
    session.dial.update(dt);
  }
  dimming.update(dt);

  // The dial cross-fades into the breathing circle over about four seconds
  // once Breath Close starts: no cut, no jump, just a slow dissolve.
  const targetFade = session.phase === 'breath' || session.phase === 'goodnight' ? 1 : 0;
  const fadeRate = 1 - Math.exp(-dt * 0.9);
  session.breathFade += (targetFade - session.breathFade) * fadeRate;

  if (session.phase === 'breath') session.breath.update(dt);

  sky.draw(
    { dimming, dial: session.dial, breath: session.breath, breathFade: session.breathFade },
    now / 1000,
  );
  requestAnimationFrame(frame);
}

// ---- opening ----

const shot = shotFromUrl();
if (shot) {
  // Screenshot mode: skip the title card, put the session at the shot's
  // stage, and render. No audio (headless capture has no gestures).
  // The breath shot hides the HUD, as real play does once Breath Close starts.
  titleCard.classList.add('hidden');
  if (shot !== 'breath') hud.classList.remove('hidden');
  session.phase = shot === 'breath' ? 'breath' : 'play';
  applyShot(shot, session);
  session.dial.rings.forEach((ring, i) => {
    if (ring.settled) markMoonLit(i);
  });
  if (shot === 'breath') session.breath.update(0);
}

requestAnimationFrame(frame);
