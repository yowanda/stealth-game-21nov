// main.js — game state machine, loop, HUD, scoring and overlays.
// Screens: title -> intro -> playing <-> paused -> caught / levelclear
// -> gameclear / gameover. Shot modes (?shot=cover|alarm|patrol|win)
// stage deterministic states of the real game for screenshots.

const Game = {
  screen: "title", // title | intro | playing | paused | caught | levelclear | gameover | gameclear
  levelIndex: 0,
  player: { x: 62, y: 578, r: PLAYER_R, angle: 0 },
  sneaking: false,
  hearts: 3,
  score: 0,
  levelTime: 0,
  totalTime: 0,
  levelAlerted: false,
  everAlerted: false,
  pagesGot: 0,
  ripples: [],
  toastTimer: 0,
  overlayTimer: 0,
  startedAt: 0,
  frame: 0,
};

let canvas, ctx;
let lastTs = 0;
let shotMode = null;

function $(id) { return document.getElementById(id); }

function showOverlay(html) {
  const o = $("overlay");
  o.innerHTML = html;
  o.style.display = "flex";
}
function hideOverlay() { $("overlay").style.display = "none"; }

function toast(msg, ms) {
  const t = $("toast");
  t.textContent = msg;
  t.style.opacity = "1";
  Game.toastTimer = (ms || 2200) / 1000;
}

function alarmState() {
  let worst = "calm";
  for (const g of World.guards) {
    if (g.state === "alert") return "alert";
    if (g.state === "suspicious") worst = "suspicious";
  }
  for (const c of World.cameras) if (c.suspicion > 0.6) return "alert";
  return worst;
}

function maxSuspicion() {
  let m = 0;
  for (const g of World.guards) m = Math.max(m, g.state === "alert" ? 1 : g.suspicion);
  for (const c of World.cameras) m = Math.max(m, c.suspicion);
  return m;
}

function startLevel(index, keepScore) {
  Game.levelIndex = index;
  Game.levelTime = 0;
  Game.levelAlerted = false;
  Game.hearts = 3;
  Game.ripples = [];
  if (!keepScore) { /* score persists across levels */ }
  const L = World.loadLevel(index);
  Game.player.x = L.start.x;
  Game.player.y = L.start.y;
  Game.player.angle = 0;
  Input.clear();
  updateHud();
}

function startGame() {
  Game.score = 0;
  Game.totalTime = 0;
  Game.everAlerted = false;
  startLevel(0);
  Game.screen = "intro";
  const L = World.level;
  showOverlay(
    `<div class="panel"><h1>${L.name}</h1><p>${L.subtitle}</p>` +
    `<p>Steal all <b>3 cipher pages</b>, then reach the <b>EXIT</b> unseen.</p>` +
    `<p class="hint">WASD / arrows — move &nbsp;·&nbsp; Shift / C — sneak (slow, quiet, harder to spot)<br>` +
    `Click / tap — walk there &nbsp;·&nbsp; Bushes hide you &nbsp;·&nbsp; Loud steps draw guards<br>` +
    `P — pause &nbsp;·&nbsp; R — restart level &nbsp;·&nbsp; M — mute</p>` +
    `<button data-action="play">Begin the sneak</button></div>`
  );
}

function levelClear() {
  Game.screen = "levelclear";
  const timeBonus = Math.max(0, Math.round((World.level.par - Game.levelTime) * 8));
  const ghostBonus = Game.levelAlerted ? 0 : 400;
  Game.score += timeBonus + ghostBonus;
  Game.totalTime += Game.levelTime;
  SFX.levelClear();
  const last = Game.levelIndex >= LEVELS.length - 1;
  showOverlay(
    `<div class="panel"><h1>${last ? "The ledger is yours" : "Unseen. Unheard."}</h1>` +
    `<p>Level clear — time bonus +${timeBonus}${ghostBonus ? ` · ghost bonus +${ghostBonus} (never spotted)` : " · spotted — no ghost bonus"}</p>` +
    `<p class="big">Score: ${Game.score}</p>` +
    `<button data-action="${last ? "win" : "next"}">${last ? "See the result" : "Next level"}</button></div>`
  );
  updateHud();
}

function gameClear() {
  Game.screen = "gameclear";
  const ghostAll = Game.everAlerted ? 0 : 1000;
  Game.score += ghostAll;
  showOverlay(
    `<div class="panel"><h1>GHOST OF THE ARCHIVE</h1>` +
    `<p>You stole every cipher page and were never once caught.</p>` +
    `<p>Time: ${fmtTime(Game.totalTime)}${ghostAll ? ` · flawless run bonus +${ghostAll}` : ""}</p>` +
    `<p class="big">Final score: ${Game.score}</p>` +
    `<button data-action="restart">Play again</button></div>`
  );
  updateHud();
}

function gameOver() {
  Game.screen = "gameover";
  showOverlay(
    `<div class="panel"><h1>Caught in the light</h1>` +
    `<p>Three strikes — the archive keeps its secrets this time.</p>` +
    `<p class="big">Score: ${Game.score}</p>` +
    `<button data-action="restart">Try again</button></div>`
  );
}

function playerCaught() {
  Game.hearts -= 1;
  Game.score = Math.max(0, Game.score - 150);
  SFX.caught();
  if (Game.hearts <= 0) { gameOver(); return; }
  Game.screen = "caught";
  Game.overlayTimer = 1.6;
  showOverlay(
    `<div class="panel"><h1>CAUGHT!</h1>` +
    `<p>A guard got their hands on you. −150 points.</p>` +
    `<p class="big">Hearts left: ${"♥".repeat(Game.hearts)}</p>` +
    `<p class="hint">Breaking line of sight drops a chase back to suspicion — hide in a bush.</p></div>`
  );
  updateHud();
}

function respawnAfterCaught() {
  const keepScore = true;
  startLevel(Game.levelIndex, keepScore);
  Game.screen = "playing";
  hideOverlay();
  toast("Back at the start — stay low, stay quiet.");
}

// Hooks called from input.js / guards.js.
function onKeyPress(k) {
  if (k === "m") {
    const muted = SFX.toggleMute();
    toast(muted ? "Sound off" : "Sound on");
    return;
  }
  if (Game.screen === "title" && (k === "enter" || k === " ")) { startGame(); return; }
  if (Game.screen === "intro" && (k === "enter" || k === " ")) { Game.screen = "playing"; hideOverlay(); return; }
  if (Game.screen === "levelclear" && (k === "enter" || k === " ")) {
    if (Game.levelIndex >= LEVELS.length - 1) gameClear(); else { startLevel(Game.levelIndex + 1); Game.screen = "playing"; hideOverlay(); }
    return;
  }
  if ((Game.screen === "gameover" || Game.screen === "gameclear") && (k === "enter" || k === " ")) { startGame(); return; }
  if (Game.screen === "playing") {
    if (k === "p") { Game.screen = "paused"; showOverlay(`<div class="panel"><h1>Paused</h1><p class="hint">P — resume · R — restart level · M — mute</p><button data-action="resume">Resume</button></div>`); }
    if (k === "r") { startLevel(Game.levelIndex, true); toast("Level restarted."); }
  } else if (Game.screen === "paused" && k === "p") {
    Game.screen = "playing"; hideOverlay();
  }
}
function onGuardAlert(g) {
  Game.levelAlerted = true;
  Game.everAlerted = true;
  toast("Spotted! Break line of sight!", 1600);
}
function onGuardStep(g) {
  Game.ripples.push({ x: g.x, y: g.y, age: 0 });
  if (Game.ripples.length > 14) Game.ripples.shift();
}

function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${ss < 10 ? "0" : ""}${ss}`;
}

function updateHud() {
  const L = World.level || LEVELS[0];
  $("hud-level").textContent = L.name;
  $("hud-pages").textContent = `Pages ${World.pages.filter((p) => p.taken).length}/3`;
  $("hud-hearts").textContent = "♥".repeat(Math.max(0, Game.hearts)) + "♡".repeat(Math.max(0, 3 - Game.hearts));
  $("hud-score").textContent = `Score ${Game.score}`;
  $("hud-time").textContent = fmtTime(Game.levelTime);
  const alarm = alarmState();
  const badge = $("hud-alarm");
  badge.textContent = alarm.toUpperCase();
  badge.className = "alarm " + alarm;
  $("hud-eye").style.width = `${Math.round(maxSuspicion() * 100)}%`;
  $("hud-sneak").textContent = Game.sneaking ? "SNEAKING — quiet" : "walking — noisy";
  $("hud-sneak").className = Game.sneaking ? "sneak on" : "sneak";
}

function updatePlaying(dt) {
  Game.levelTime += dt;
  const p = Game.player;
  Game.sneaking = Input.sneakHeld;
  const speed = Game.sneaking ? PLAYER_SNEAK_SPEED : PLAYER_WALK_SPEED;
  const mv = Input.moveVector(p.x, p.y);
  const moving = mv.x !== 0 || mv.y !== 0;
  if (moving) {
    p.angle = Math.atan2(mv.y, mv.x);
    World.moveCircle(p, mv.x * speed * dt, mv.y * speed * dt);
    // Footsteps: loud steps make noise guards can hear; sneaking is silent.
    p.noiseTimer = (p.noiseTimer || 0) + dt;
    if (!Game.sneaking && p.noiseTimer > 0.45) {
      p.noiseTimer = 0;
      World.emitNoise(p.x, p.y, NOISE_WALK_RADIUS);
      guardsHearNoise(p.x, p.y, NOISE_WALK_RADIUS);
      SFX.footstep(0);
    }
  }

  for (const g of World.guards) updateGuard(g, dt, p, Game.sneaking, Game.levelTime);
  for (const c of World.cameras) updateCamera(c, dt, p, Game.sneaking);
  World.updateNoises(dt);
  for (const r of Game.ripples) r.age += dt;
  Game.ripples = Game.ripples.filter((r) => r.age < 0.6);

  // Page pickups.
  for (const pg of World.pages) {
    if (!pg.taken && dist(p.x, p.y, pg.x, pg.y) < PAGE_PICKUP_R) {
      pg.taken = true;
      Game.score += 200;
      Game.pagesGot += 1;
      SFX.pickup();
      World.emitNoise(p.x, p.y, NOISE_PICKUP_RADIUS);
      guardsHearNoise(p.x, p.y, NOISE_PICKUP_RADIUS);
      if (World.allPagesTaken()) {
        World.exitOpen = true;
        SFX.exitOpen();
        toast("All pages stolen — the EXIT is open!", 2600);
      } else {
        toast(`Cipher page ${3 - World.pagesLeft()}/3 — the rustle draws guards!`, 2000);
      }
    }
  }

  // Caught? A chasing guard that touches the player ends the attempt.
  for (const g of World.guards) {
    if (g.state === "alert" && dist(p.x, p.y, g.x, g.y) < 24) {
      playerCaught();
      return;
    }
  }

  // Exit.
  if (World.exitOpen && dist(p.x, p.y, World.level.exit.x, World.level.exit.y) < EXIT_R + 8) {
    levelClear();
    return;
  }

  if (Game.toastTimer > 0) {
    Game.toastTimer -= dt;
    if (Game.toastTimer <= 0) $("toast").style.opacity = "0";
  }
  updateHud();
}

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  Game.frame += 1;
  const t = ts / 1000;
  if (Game.screen === "playing") updatePlaying(dt);
  if (Game.screen === "caught") {
    Game.overlayTimer -= dt;
    if (Game.overlayTimer <= 0) respawnAfterCaught();
  }
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawGame(ctx, Game, t);
  if (Game.frame === 3) window.__shotReady = true;
}

// Deterministic staged states of the real game, for screenshots only.
function applyShotMode(mode) {
  if (mode === "cover") {
    startLevel(0);
    Game.screen = "playing";
    const p = Game.player;
    p.x = 490; p.y = 250; p.angle = Math.PI; // inside the bush, watching the guard
    World.pages[0].taken = true;
    const g0 = World.guards[0];
    g0.x = 420; g0.y = 120; g0.angle = 0; g0.suspicion = 0.45; g0.state = "suspicious";
    g0.target = { x: 480, y: 240 };
    const g1 = World.guards[1];
    g1.x = 800; g1.y = 300; g1.angle = Math.PI / 2;
    hideOverlay();
    toast("Stay in the bush — the guard is looking for you.");
  } else if (mode === "alarm") {
    startLevel(1);
    Game.screen = "playing";
    const p = Game.player;
    p.x = 540; p.y = 300; p.angle = Math.PI; // ahead of the chasing guard, mid-escape
    World.pages[0].taken = true;
    const g0 = World.guards[0];
    g0.x = 380; g0.y = 300; g0.angle = 0; g0.state = "alert"; g0.suspicion = 1;
    g0.target = { x: p.x, y: p.y };
    const g2 = World.guards[2];
    g2.x = 560; g2.y = 200; g2.angle = Math.PI / 2; g2.state = "suspicious"; g2.suspicion = 0.6;
    World.cameras[0].suspicion = 0.7;
    hideOverlay();
    toast("Spotted! Break line of sight!");
  } else if (mode === "patrol") {
    startLevel(2);
    Game.screen = "playing";
    const p = Game.player;
    p.x = 820; p.y = 90; p.angle = Math.PI;
    Game.sneaking = true;
    Input.sneakToggle = true;
    $("btn-sneak").textContent = "Sneak: ON";
    const g0 = World.guards[0]; g0.x = 380; g0.y = 120; g0.angle = 0;
    const g1 = World.guards[1]; g1.x = 800; g1.y = 320; g1.angle = Math.PI;
    const g2 = World.guards[2]; g2.x = 520; g2.y = 480; g2.angle = -Math.PI / 2;
    const g3 = World.guards[3]; g3.x = 180; g3.y = 430; g3.angle = 0;
    World.cameras[0].t = 2.2;
    World.cameras[1].t = 4.1;
    hideOverlay();
    toast("Two cameras sweep the vault — time your crossing.");
  } else if (mode === "win") {
    startLevel(0);
    Game.screen = "playing";
    for (const pg of World.pages) pg.taken = true;
    World.exitOpen = true;
    Game.player.x = 868; Game.player.y = 78; Game.player.angle = Math.PI / 4;
    Game.score = 1450;
    levelClear();
  }
}

function init() {
  canvas = $("game");
  ctx = canvas.getContext("2d");
  Input.init(canvas);
  const params = new URLSearchParams(window.location.search);
  shotMode = params.get("shot");
  const levelParam = parseInt(params.get("level") || "0", 10);
  World.loadLevel(Number.isFinite(levelParam) ? clamp(levelParam, 0, LEVELS.length - 1) : 0);
  Game.player.x = World.level.start.x;
  Game.player.y = World.level.start.y;
  updateHud();

  $("overlay").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const a = btn.dataset.action;
    if (a === "play") { Game.screen = "playing"; hideOverlay(); }
    else if (a === "resume") { Game.screen = "playing"; hideOverlay(); }
    else if (a === "next") { startLevel(Game.levelIndex + 1); Game.screen = "playing"; hideOverlay(); }
    else if (a === "win") { gameClear(); }
    else if (a === "restart") { startGame(); }
  });
  $("btn-sneak").addEventListener("click", () => {
    Input.sneakToggle = !Input.sneakToggle;
    $("btn-sneak").textContent = Input.sneakToggle ? "Sneak: ON" : "Sneak: OFF";
  });
  $("btn-mute").addEventListener("click", () => {
    const muted = SFX.toggleMute();
    $("btn-mute").textContent = muted ? "Sound: OFF" : "Sound: ON";
  });
  $("btn-restart").addEventListener("click", () => {
    if (Game.screen === "playing" || Game.screen === "paused") { startLevel(Game.levelIndex, true); Game.screen = "playing"; hideOverlay(); toast("Level restarted."); }
  });

  if (shotMode) {
    applyShotMode(shotMode);
  } else {
    showOverlay(
      `<div class="panel"><h1>THE QUIET LEDGER</h1>` +
      `<p class="tag">A stealth game in three nights — sneak, steal, slip away unseen.</p>` +
      `<p>Steal all <b>3 cipher pages</b> in each level, then reach the <b>EXIT</b>.</p>` +
      `<p>Guards patrol with cones of vision. Bushes hide you, crates and shelves block their sight, ` +
      `and loud footsteps draw them to investigate. Break line of sight to shake a chase.</p>` +
      `<p class="hint">WASD / arrows — move · Shift / C — sneak · Click / tap — walk there<br>` +
      `P — pause · R — restart level · M — mute</p>` +
      `<button data-action="play">Start the sneak</button></div>`
    );
  }
  updateHud();
  requestAnimationFrame(frame);
}

window.addEventListener("DOMContentLoaded", init);

// Debug / verification handle: live game state for automated playtests.
window.SL = { Game, World, LEVELS, startGame, startLevel, applyShotMode };
