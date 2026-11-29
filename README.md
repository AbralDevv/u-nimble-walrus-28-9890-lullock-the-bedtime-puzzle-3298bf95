[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/AbralDevv/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/AbralDevv/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock

A calm bedtime puzzle that dims you to sleep. Slowly turn a celestial moon dial to guide eight drifting dream pieces — star, cloud, moth, key, feather, shell, firefly, and paper boat — into their carved hollows. As each piece settles with a soft chime, the twilight sky deepens smoothly into midnight, the distant hillside candle fades, stars emerge and then soften, and a synthesized music-box lullaby gradually quiets and grows sparser. Once all eight pieces rest in the full moon ring, the session closes on three unhurried breaths (*breathe in…* / *breathe out…*) and a quiet *Good night.* — no score, no timer, no fail state, and no fast action.

Built with Canvas 2D and WebAudio synthesis, zero external libraries, zero network requests — plain static ES modules under `game/`.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## Controls

- **Space / Enter / Click** — begin session
- **Drag** (mouse or touch), **Left / Right** arrows, **A / D**, or **scroll wheel** — rotate the moon dial slowly
- **Click a drifting piece** — gently nudge the dial toward its hollow
- **M** (or top-right icon) — sound on / off
- **R** (or *begin again*) — start a fresh session

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

![Start — Dusk Opening](screenshots/1-start.jpg)
![Play — Mid-Session Dimming](screenshots/2-play.jpg)
![Late Session — Deep Midnight](screenshots/3-dim.jpg)
![End — Closing Breathing Cue](screenshots/4-end.jpg)
