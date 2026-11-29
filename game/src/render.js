// Lullock — render.js
// One clear job: drawing the night. The sky, the sleeping moon, the three
// rings of the Moon Dial, the faint constellation outlines, the settled
// constellations, the breathing circle — and Drift Dimming's veil over all
// of it. Everything is drawn procedurally on one canvas: soft gradients,
// low-contrast dusk colours, nothing sharp or bright. The art direction is
// the calm: the scene must stay readable as it darkens, and nothing may
// flash, flicker or startle.

import {
  CANVAS_W, CANVAS_H, DIAL_X, DIAL_Y, DIAL_RADIUS, PALETTE, SKY_STARS, SKY_SEED,
} from './config.js';
import { BREATH_PHASES } from './breath.js';

const TAU = Math.PI * 2;

// A tiny seeded random, so the star field is the same every session and
// the screenshots are stable.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function starPoints(cx, cy, rOuter, rInner, points, rot) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = rot + (i * Math.PI) / points;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

export class NightSky {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const rnd = mulberry32(SKY_SEED);
    this.stars = [];
    for (let i = 0; i < SKY_STARS; i++) {
      this.stars.push({
        x: rnd() * CANVAS_W,
        y: rnd() * CANVAS_H,
        r: 0.5 + rnd() * 1.4,
        phase: rnd() * TAU,
        // Stars breathe almost imperceptibly — a slow shimmer, never a blink.
        speed: 0.05 + rnd() * 0.12,
      });
    }
    // A few slow drifting motes, like dust in lamplight.
    this.motes = [];
    for (let i = 0; i < 24; i++) {
      this.motes.push({
        x: rnd() * CANVAS_W, y: rnd() * CANVAS_H,
        r: 1 + rnd() * 2.2, drift: 1.5 + rnd() * 3, phase: rnd() * TAU,
      });
    }
  }

  // Draw one frame. `world` carries the dial, the dimmer, the breath cue
  // and the clock; the renderer only reads, never changes, the session.
  draw(world, timeSec) {
    const ctx = this.ctx;
    const { dimming, dial, breath, breathFade } = world;
    const bright = dimming.brightness();

    // Sky: a dusk gradient that deepens with Drift Dimming.
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    sky.addColorStop(0, this.shade(PALETTE.skyTop, bright));
    sky.addColorStop(0.55, this.shade(PALETTE.skyMid, bright));
    sky.addColorStop(1, this.shade(PALETTE.skyBottom, bright));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Stars, fading a little slower than the dial so the night keeps depth.
    const starA = dimming.starAlpha();
    for (const s of this.stars) {
      const tw = 0.75 + 0.25 * Math.sin(timeSec * s.speed + s.phase);
      ctx.globalAlpha = starA * tw * 0.9;
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Drifting motes.
    for (const m of this.motes) {
      const x = (m.x + Math.sin(timeSec * 0.05 + m.phase) * 14 + CANVAS_W) % CANVAS_W;
      const y = m.y + Math.sin(timeSec * 0.03 + m.phase) * 8;
      ctx.globalAlpha = 0.10 * bright;
      ctx.fillStyle = '#f2d492';
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (breathFade < 1) this.drawDial(ctx, world, timeSec, bright);
    if (breathFade > 0) this.drawBreath(ctx, world, bright);

    // Drift Dimming's veil: a soft indigo wash over everything, growing as
    // the room darkens. Painted last, so even the moon goes quiet.
    const veil = dimming.veilAlpha();
    if (veil > 0.001) {
      ctx.fillStyle = `rgba(5, 6, 20, ${veil.toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * f);
    const g = Math.round(((n >> 8) & 255) * f);
    const b = Math.round((n & 255) * f);
    return `rgb(${r},${g},${b})`;
  }

  drawDial(ctx, world, timeSec, bright) {
    const { dial } = world;
    const fade = 1 - world.breathFade;

    // The sleeping moon at the centre: a soft disc with closed-eye curves,
    // gently rising and falling as if it were breathing in its sleep.
    const breathe = 1 + 0.02 * Math.sin(timeSec * 0.35);
    const moonR = 58 * breathe;
    const moon = ctx.createRadialGradient(
      DIAL_X - 14, DIAL_Y - 16, 6, DIAL_X, DIAL_Y, moonR);
    moon.addColorStop(0, this.shade(PALETTE.moonFace, bright));
    moon.addColorStop(1, this.shade(PALETTE.moonShade, bright));
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(DIAL_X, DIAL_Y, moonR, 0, TAU);
    ctx.fill();
    // Closed eyes and a small, content mouth.
    ctx.strokeStyle = `rgba(90, 78, 52, ${0.75 * bright})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const ex of [-20, 20]) {
      ctx.beginPath();
      ctx.arc(DIAL_X + ex, DIAL_Y - 8, 9, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(DIAL_X, DIAL_Y + 14, 8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();

    // The three rings, outermost last so the selected ring draws on top.
    const order = [...dial.rings].sort((a, b) => {
      if (a.selected !== b.selected) return a.selected ? 1 : -1;
      return 0;
    });
    for (const ring of order) this.drawRing(ctx, ring, fade, bright);
  }

  drawRing(ctx, ring, fade, bright) {
    const { def } = ring;
    const R = def.radius;
    ctx.save();
    ctx.globalAlpha = fade;

    // The ring's circle. The selected ring glows gold; the others are
    // faint, so the eye always knows which ring the hand is holding.
    ctx.strokeStyle = ring.selected
      ? PALETTE.ringLineActive : PALETTE.ringLine;
    ctx.lineWidth = ring.selected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(DIAL_X, DIAL_Y, R, 0, TAU);
    ctx.stroke();

    // The faint constellation outline: where the shards belong. It stays
    // visible all session — the puzzle never hides its own answer.
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    def.targets.forEach((t, i) => {
      const x = DIAL_X + Math.cos(t) * R;
      const y = DIAL_Y + Math.sin(t) * R;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    for (const t of def.targets) {
      ctx.globalAlpha = fade * 0.5;
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath();
      ctx.arc(DIAL_X + Math.cos(t) * R, DIAL_Y + Math.sin(t) * R, 3, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = fade;

    // The shards themselves, riding the ring as it turns.
    for (const shard of def.shards) {
      const a = ring.angle + shard;
      const x = DIAL_X + Math.cos(a) * R;
      const y = DIAL_Y + Math.sin(a) * R;
      const glow = ring.settled ? 0.6 + 0.4 * ring.settleGlow : 1;
      ctx.save();
      ctx.shadowColor = def.colour;
      ctx.shadowBlur = ring.settled ? 18 * ring.settleGlow : 8;
      ctx.fillStyle = def.colour;
      ctx.globalAlpha = fade * glow;
      const pts = starPoints(x, y, 11, 4.5, 4, a);
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // A settled constellation draws its lines in gold and holds them.
    if (ring.settled) {
      ctx.save();
      ctx.globalAlpha = fade * (0.35 + 0.65 * ring.settleGlow);
      ctx.strokeStyle = PALETTE.settledLine;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      def.targets.forEach((t, i) => {
        const x = DIAL_X + Math.cos(t) * R;
        const y = DIAL_Y + Math.sin(t) * R;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // The constellation's name, written small at the top of the sky while
    // its ring is selected — the only text on the canvas.
    if (ring.selected && !ring.settled) {
      ctx.save();
      ctx.globalAlpha = fade * 0.85;
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = 'italic 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(def.name, DIAL_X, 30);
      ctx.restore();
    }
    ctx.restore();
  }

  drawBreath(ctx, world, bright) {
    const { breath } = world;
    const a = world.breathFade;
    if (breath.phase === BREATH_PHASES.IDLE) return;
    const r = breath.radius();
    ctx.save();
    ctx.globalAlpha = a;

    // The breathing circle: a soft filled disc and a thin ring, both
    // easing with the breath. It is the only thing moving now.
    ctx.fillStyle = PALETTE.breathFill;
    ctx.beginPath();
    ctx.arc(DIAL_X, DIAL_Y - 10, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PALETTE.breathRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DIAL_X, DIAL_Y - 10, r, 0, TAU);
    ctx.stroke();

    // The words under the circle, and the gentle count beneath them.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'italic 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(breath.words(), DIAL_X, DIAL_Y + 176);
    const count = breath.countText();
    if (count) {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = 'italic 15px Georgia, serif';
      ctx.fillText(count, DIAL_X, DIAL_Y + 204);
    }
    ctx.restore();
  }
}
