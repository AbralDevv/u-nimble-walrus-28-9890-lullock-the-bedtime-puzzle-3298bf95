[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/AbralDevv/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/AbralDevv/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock

A calm bedtime puzzle that dims you to sleep. A large moon dial turns at the centre of a dusk
hillside; eight dream pieces — star, cloud, moth, key, feather, shell, firefly and paper boat —
wait in the dark and drift in on dotted trails, one at a time. Turn the dial slowly (drag it, or
hold ← →) so each piece's hollow passes under the notch and rests there for a moment: the piece
settles with a warm glow and a soft chime, and the moon's phase steps from crescent to half to
full as the eighth piece comes home.

The scene dims in five stops as the pieces settle — the indigo dusk gives way to a mid-evening
where the cottage candle is still lit on the hillside, then to deep night with only the moon and
the settled pieces bright — while the music-box lullaby (a pentatonic music box over a soft pad)
quiets from full to about a quarter. With 8 of 8 rested, the session closes on three unhurried
breaths, four seconds in and six seconds out: the full moon keeps its halo behind a breathing
ring that swells and settles, three dots filling one per breath, and the words *breathe in…* /
*breathe out…* follow you there. No score, no timer, no fail state, and no fast action.

Built with Canvas 2D and WebAudio synthesis — no library, no network request, plain static ES
modules under `game/`.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Press **Space** to begin.

## Controls

- **Space** — begin a session (and *R* to begin again afterwards)
- **Drag the dial** or hold **← / →** — rotate the moon dial slowly (cap ≈ 0.46 rad/s)
- **M** — sound on / off (shown bottom-left, next to the progress dots)
- **R** — a fresh session

## Staged screenshots (deterministic)

`?shot=start|play|dim|end&seed=1` freezes the session at 1, 4, 7 and 8 settled pieces; the scene is
driven by a seeded mulberry32 RNG, so the same URL always paints the same frame. The game raises
`window.__shotReady` (and `data-shot-ready="1"` on the root element) once the still is painted.

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

## Screenshots

![Start — Dusk Opening](screenshots/1-start.jpg)
![Play — Mid-Session Dimming](screenshots/2-play.jpg)
![Late Session — Deep Night](screenshots/3-dim.jpg)
![End — Closing Breathing Cue](screenshots/4-end.jpg)