<!-- yowanda-polish:start -->
<div align="center">

# 🎮 Stealth Game

### The Quiet Ledger — a top-down stealth game: sneak past guards and cameras, steal the cipher pages, and slip out unseen.

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=17&duration=2800&pause=900&color=8957E5&center=true&vCenter=true&width=720&lines=The+Quiet+Ledger+%E2%80%94+a+top-down+stealth+game%3A+sneak+past+guards+and%E2%80%A6;Game+%C2%B7+JavaScript;Built+by+%40yowanda" alt="Project typing banner" />

<br/>

![Stack: JavaScript](https://img.shields.io/badge/Stack-JavaScript-8957e5?style=for-the-badge&logo=javascript&logoColor=white) ![Type: Game](https://img.shields.io/badge/Type-Game-24292f?style=for-the-badge) [![Stars](https://img.shields.io/github/stars/yowanda/stealth-game-21nov?style=for-the-badge&color=8957e5)](https://github.com/yowanda/stealth-game-21nov/stargazers) [![Last commit](https://img.shields.io/github/last-commit/yowanda/stealth-game-21nov?style=for-the-badge&color=8957e5)](https://github.com/yowanda/stealth-game-21nov/commits)

</div>

---

## ✨ At a glance

| | |
|---|---|
| **Project** | `stealth-game-21nov` |
| **Category** | 🎮 Game |
| **Primary stack** | JavaScript |
| **Visibility** | Public |
| **Link** | [Open link](https://make.fun/bounty/best-stealth-game-20261121-1759) |

<details>
<summary><b>About this repository</b></summary>

Part of [@yowanda](https://github.com/yowanda)'s game portfolio. The original project documentation is preserved below.

</details>

> [!NOTE]
> Archived creative/agent experiment. The original entry and implementation are preserved below.

---

<!-- yowanda-polish:end -->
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

---

<div align="center">

Built and maintained by [@yowanda](https://github.com/yowanda) · [Back to top](#readme)

<img src="https://capsule-render.vercel.app/api?type=waving&color=2f81f7&height=70&section=footer" alt="" />

</div>
