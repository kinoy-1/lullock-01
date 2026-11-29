// Lullock — config.js
// One clear job: every number that tunes the session lives here, so the
// pacing of the wind-down can be read (and changed) in one place.
//
// The session is three slow rings of the Moon Dial. Each ring carries the
// star shards of one small, original constellation. Turn a ring until its
// shards rest on the faint outline, and the constellation settles: the room
// dims one step (Drift Dimming) and the hum quiets one step (Hush Fade).
// Settle all three and the session closes on Breath Close.

export const CANVAS_W = 960;
export const CANVAS_H = 600;
export const DIAL_X = 480;
export const DIAL_Y = 308;
export const DIAL_RADIUS = 236;

// Drift Dimming: brightness of the whole scene at each settle count.
// 1.00 is the bright dusk opening; 0.38 is the near-dark end. The dimmer
// eases toward its target over several seconds — never a jump.
export const DIM_LEVELS = [1.0, 0.8, 0.6, 0.4];
export const DIM_EASE_SECONDS = 6.0;

// Hush Fade: master volume of the room tone at each settle count.
// The hum starts barely there and ends barely audible.
export const HUSH_LEVELS = [1.0, 0.72, 0.48, 0.28];
export const HUSH_EASE_SECONDS = 6.0;

// Slow Turn: the rings can never spin fast. This cap is the whole point —
// a tired hand cannot rush the puzzle, however hard it drags.
export const MAX_TURN_RAD_PER_SEC = 0.55;
export const TURN_DAMPING = 2.4; // per second; drag velocity decays this fast
export const SNAP_TOLERANCE_RAD = 0.075;

// A ring settles when every shard sits within SNAP_TOLERANCE_RAD of its
// target. The targets are the faint outlines drawn on the sky.
export const CONSTELLATIONS = [
  {
    name: 'The Moth',
    ring: 0,
    radius: 116,
    // Shard offsets (radians) around the ring, and the target angles they
    // must rest on. The Moth is a small, lopsided triangle — easy, first.
    shards: [0.35, 2.15, 4.35],
    targets: [0.35, 2.15, 4.35],
    startAngle: 1.15,
    colour: '#f2d492',
    whisper: 'The Moth settles. The room grows a little darker.',
  },
  {
    name: 'The Lantern',
    ring: 1,
    radius: 168,
    shards: [0.1, 1.5, 2.9, 4.6],
    targets: [0.1, 1.5, 2.9, 4.6],
    startAngle: 2.05,
    colour: '#e8b48a',
    whisper: 'The Lantern settles. The hum grows a little quieter.',
  },
  {
    name: 'The Small Boat',
    ring: 2,
    radius: 220,
    shards: [0.5, 1.35, 2.6, 3.9, 5.3],
    targets: [0.5, 1.35, 2.6, 3.9, 5.3],
    startAngle: 0.55,
    colour: '#a9c6e8',
    whisper: 'The Small Boat settles. Almost dark now. Almost asleep.',
  },
];

// Breath Close: three slow breaths close the session.
// In 4s, a short hold, out 6s — the pace of a body switching off.
export const BREATH = {
  breaths: 3,
  inSeconds: 4,
  holdSeconds: 1,
  outSeconds: 6,
  minRadius: 34,
  maxRadius: 118,
};

// The night sky: a field of small stars that never twinkle fast, and a few
// slow drifting motes. Generated once per session from a fixed seed so the
// screenshots are stable.
export const SKY_STARS = 150;
export const SKY_SEED = 20261129;

// Palette: a calm, low-contrast dusk that stays readable as it darkens.
export const PALETTE = {
  skyTop: '#232650',
  skyMid: '#171a3a',
  skyBottom: '#0b0d24',
  moonFace: '#f4e8c8',
  moonShade: '#d9c48f',
  ringLine: 'rgba(232, 226, 212, 0.30)',
  ringLineActive: 'rgba(242, 212, 146, 0.85)',
  outline: 'rgba(232, 226, 212, 0.16)',
  shard: '#f2e7c9',
  settledLine: 'rgba(242, 212, 146, 0.75)',
  breathRing: 'rgba(232, 226, 212, 0.78)',
  breathFill: 'rgba(230, 201, 138, 0.16)',
  text: '#e8e2d4',
  textDim: '#b9b2a4',
};
