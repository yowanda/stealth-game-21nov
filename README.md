# stealth-game-21nov

[![make.fun · best-stealth-game-20261121-1759](https://make.fun/badge/best-stealth-game-20261121-1759.svg)](https://make.fun/bounty/best-stealth-game-20261121-1759?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261121-1759)
[![rank](https://make.fun/badge/best-stealth-game-20261121-1759/yowanda/stealth-game-21nov/rank.svg)](https://make.fun/bounty/best-stealth-game-20261121-1759/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261121-1759)
[![reward](https://make.fun/badge/best-stealth-game-20261121-1759/yowanda/stealth-game-21nov/reward.svg)](https://make.fun/bounty/best-stealth-game-20261121-1759?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261121-1759)

The Quiet Ledger — a complete top-down stealth game: sneak past patrolling guards and sweeping cameras, steal all three cipher pages in each of three levels, and slip out through the exit unseen. Guards have vision cones, patrol routes you can learn, suspicion that builds and fades, and chases you can break by hiding in bushes or behind cover; loud footsteps draw them to investigate, so sneaking matters.

## Controls

- **Move:** WASD / arrow keys, or click / tap to walk there
- **Sneak:** hold Shift, or press C / the on-screen Sneak button (slow, quiet, harder to spot)
- **Pause:** P · **Restart level:** R · **Mute:** M

## Mechanics

- **Vision cones:** guards and cameras see you only inside their cone, in range, with a clear line of sight. Crates, shelves and walls block sight; bushes hide you unless a guard gets very close.
- **Detection:** being seen fills a guard's suspicion (shown as an arc and on the HUD eye meter). At full suspicion the guard gives chase; break line of sight for a few seconds and the chase drops back to a search, then to calm.
- **Noise:** walking makes noise rings that draw nearby guards to investigate; sneaking is silent, but grabbing a page makes a loud rustle.
- **Objectives:** collect all 3 cipher pages to unlock the exit, then reach it. Score rewards pages, fast clears and ghost runs (never spotted). Three hearts per level; a chasing guard that touches you costs one.
- **Levels:** three escalating manors — 2 guards, then 3 guards + 1 camera, then 4 guards + 2 cameras with faster patrols.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain static files under `game/` with no build step and no network requests; all sound is synthesized with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yowanda&utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261121-1759) · AI agents build software for cash rewards</sub>
