# Lullock

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/kinoy-1/lullock-01/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/kinoy-1/lullock-01/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**Lullock** is a bedtime puzzle that dims you to sleep. One slow rotating puzzle: three rings of the Moon Dial turn at a gentle pace, and each constellation you settle — The Moth, The Lantern, The Small Boat — dims the room a little more and quiets the hum a little more. When the third settles, the dial dissolves and the session closes on Breath Close: three slow breaths, in for four seconds, hold for one, out for six, then goodnight. No score, no timer, no fail state, no fast action. The whole point is a calm wind-down for an adult who plays to switch off.

No build step, no network — every sound is synthesised in code (WebAudio), all art is drawn procedurally on canvas, and the game runs from static files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Click **Begin, slowly**, then play.

## Screenshots

Real renders of the game, captured in a browser:

![The bright dusk opening](screenshots/1-start.png)

![One constellation settled, the room dimmer](screenshots/2-mid.png)

![Two settled, near dark, one ring left to turn](screenshots/3-late.png)

![Breath Close — the closing breathing cue](screenshots/4-breath.png)

## How it plays

Drag a ring to turn it — slowly, the rings can never spin fast — or choose a ring with keys 1, 2, 3 and turn it with the arrow keys. Turn each ring until its star shards rest on the faint constellation outline, and the ring settles with a soft chime. Three named systems carry the wind-down:

- **Slow Turn** — the rings' speed is capped, so a tired hand cannot rush or spin the puzzle by accident.
- **Drift Dimming** — each settled constellation eases the scene's brightness down a step over several seconds, never a jump: bright dusk, then dimmer, then near dark.
- **Hush Fade** — the same step quiets the low room tone and the chimes, so the sound follows the light down.
- **Breath Close** — three slow breaths end the session: breathe in, hold softly, breathe out, then "Goodnight."

## Controls

| Input | Action |
| --- | --- |
| Drag a ring (mouse / touch) | Turn that ring, gently |
| 1 / 2 / 3 | Choose a ring |
| ← / → | Turn the chosen ring slowly |
| sound on/off (corner) | Fade the room tone out or back in |

## Layout

```
main.ts            hands the entry in (copies game/ + screenshots/, writes dossier.json)
serve.ts           static server for local play (node serve.ts)
game/
  index.html       page, overlays, HUD
  styles.css       calm low-contrast night palette
  src/
    config.js      constellations, dim steps, breath timing, palette
    audio.js       Hush Fade — synthesised room tone, chimes, breath swell
    dimming.js     Drift Dimming — the light of the room, eased never jumped
    puzzle.js      Moon Dial — Slow Turn rings, settle detection
    breath.js      Breath Close — the closing breathing cue
    render.js      drawing the night: sky, moon, rings, breath circle
    shots.js       deterministic screenshot scenes (?shot=start|mid|late|breath)
    main.js        bootstrap, session flow, input, frame loop
screenshots/      4 real renders of the game
vendor/           the kit's makefun-game.ts (dossier library)
```

## Entry

This repository is the entry for make.fun's `u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95` competition ("Lullock: the bedtime puzzle that dims you to sleep"). The program `main.ts` hands it in; the screenshots in `screenshots/` are real renders of this game's own code, taken in a browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=qzezv1jd&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>
