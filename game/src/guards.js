// guards.js — guard patrol / suspicion / chase AI and sweeping cameras.
// States: calm (patrol) -> suspicious (investigate a point) -> alert
// (chase the player). Breaking line of sight lets the player recover:
// the guard drops back to suspicious, then calm. Detection fills faster
// up close, slower when the player sneaks, and never through cover.

function createGuard(def, id) {
  return {
    id,
    x: def.path[0][0],
    y: def.path[0][1],
    r: GUARD_R,
    path: def.path,
    wp: 1,
    speed: def.speed,
    chaseSpeed: def.speed + 42,
    angle: 0,
    state: "calm", // calm | suspicious | alert
    suspicion: 0,  // 0..1, fills while the guard sees the player
    target: null,  // {x, y} investigate point
    loseTimer: 0,  // seconds since last seen while alert
    waitTimer: 0,  // pause at investigate point
    stepTimer: 0,  // footstep pacing
    seenPlayer: false,
  };
}

function createCamera(def, id) {
  return {
    id,
    x: def.x, y: def.y,
    baseAngle: def.baseAngle,
    sweep: def.sweep,
    range: def.range,
    speed: def.speed,
    t: Math.random() * 6,
    angle: def.baseAngle,
    suspicion: 0,
    seenPlayer: false,
  };
}

// Can this watcher see the player right now? Returns 0..1 visibility.
function watcherSees(watcher, range, fov, player, sneaking) {
  const d = dist(watcher.x, watcher.y, player.x, player.y);
  if (d > range) return 0;
  const ang = angleTo(watcher.x, watcher.y, player.x, player.y);
  if (Math.abs(angleDiff(ang, watcher.angle)) > fov / 2) return 0;
  if (!World.hasLineOfSight(watcher.x, watcher.y, player.x, player.y)) return 0;
  const hidden = World.playerHidden(player);
  if (hidden && d > 55) return 0;
  let vis = 1 - (d / range) * 0.55;
  if (sneaking) vis *= 0.45;
  if (hidden) vis *= 0.4;
  return clamp(vis, 0.08, 1);
}

function updateGuard(g, dt, player, sneaking, now) {
  const vis = watcherSees(g, DETECT_RANGE, DETECT_FOV, player, sneaking);
  g.seenPlayer = vis > 0;
  const prevState = g.state;

  if (g.state === "alert") {
    if (vis > 0) {
      g.loseTimer = 0;
      g.target = { x: player.x, y: player.y };
    } else {
      g.loseTimer += dt;
      if (g.loseTimer > 3.5) {
        g.state = "suspicious";
        g.suspicion = 0.55;
        g.loseTimer = 0;
      }
    }
  } else if (vis > 0) {
    // Detection fills ~0.55/s at point blank, slower at range / sneaking.
    g.suspicion += dt * 0.55 * (0.35 + vis);
    if (g.suspicion >= 1) {
      g.state = "alert";
      g.suspicion = 1;
      g.loseTimer = 0;
      SFX.alert();
      if (typeof onGuardAlert === "function") onGuardAlert(g);
    } else if (g.suspicion > 0.35 && g.state === "calm") {
      g.state = "suspicious";
      g.target = { x: player.x, y: player.y };
      SFX.suspicious();
    }
  } else {
    g.suspicion = Math.max(0, g.suspicion - dt * 0.30);
    if (g.state === "suspicious" && g.suspicion <= 0.05 && !g.target) {
      g.state = "calm";
    }
  }

  // --- movement by state
  if (g.state === "alert") {
    moveToward(g, g.target || { x: player.x, y: player.y }, g.chaseSpeed, dt);
    g.angle = angleTo(g.x, g.y, player.x, player.y);
  } else if (g.state === "suspicious" && g.target) {
    const d = dist(g.x, g.y, g.target.x, g.target.y);
    if (d > 10) {
      moveToward(g, g.target, g.speed * 1.25, dt);
      g.angle = angleTo(g.x, g.y, g.target.x, g.target.y);
    } else {
      g.waitTimer += dt;
      // Keep eyes on the spot first; only sweep around after a good look.
      if (g.waitTimer < 1.0) {
        g.angle = angleTo(g.x, g.y, g.target.x, g.target.y);
      } else {
        g.angle += dt * 1.2; // look around while investigating
      }
      if (g.waitTimer > 2.2) {
        g.target = null;
        g.waitTimer = 0;
        if (g.suspicion <= 0.05) g.state = "calm";
      }
    }
  } else {
    // Patrol: walk the loop, pausing briefly at each waypoint.
    const wp = g.path[g.wp];
    const d = dist(g.x, g.y, wp[0], wp[1]);
    if (d < 8) {
      g.wp = (g.wp + 1) % g.path.length;
      g.waitTimer = 0;
    } else {
      moveToward(g, { x: wp[0], y: wp[1] }, g.speed, dt);
      g.angle = angleTo(g.x, g.y, wp[0], wp[1]);
    }
  }

  // Footsteps: a soft tick + ripple so the player hears where a guard is.
  g.stepTimer -= dt;
  if (g.stepTimer <= 0) {
    const moving = g.state !== "suspicious" || g.target;
    if (moving) {
      const pd = dist(g.x, g.y, player.x, player.y);
      if (pd < 420) SFX.footstep(pd);
      g.stepTimer = g.state === "alert" ? 0.34 : 0.52;
      if (typeof onGuardStep === "function") onGuardStep(g);
    } else {
      g.stepTimer = 0.2;
    }
  }
  return prevState !== g.state ? g.state : null;
}

function moveToward(g, target, speed, dt) {
  const d = dist(g.x, g.y, target.x, target.y);
  if (d < 1) return;
  const dx = ((target.x - g.x) / d) * speed * dt;
  const dy = ((target.y - g.y) / d) * speed * dt;
  World.moveCircle(g, dx, dy);
}

function updateCamera(cam, dt, player, sneaking) {
  cam.t += dt;
  cam.angle = cam.baseAngle + Math.sin(cam.t * cam.speed) * cam.sweep;
  const vis = watcherSees(cam, cam.range, CAMERA_FOV, player, sneaking);
  cam.seenPlayer = vis > 0;
  if (vis > 0) {
    cam.suspicion += dt * 0.8 * (0.35 + vis);
    if (cam.suspicion >= 1) {
      cam.suspicion = 1;
      // A camera that locks on radios the nearest guard to the player.
      const guards = World.guards;
      let best = null, bestD = 1e9;
      for (const g of guards) {
        const d = dist(g.x, g.y, player.x, player.y);
        if (d < bestD) { bestD = d; best = g; }
      }
      if (best && best.state !== "alert") {
        best.state = "alert";
        best.target = { x: player.x, y: player.y };
        best.loseTimer = 0;
        SFX.alert();
        if (typeof onGuardAlert === "function") onGuardAlert(best);
      }
    }
  } else {
    cam.suspicion = Math.max(0, cam.suspicion - dt * 0.25);
  }
}

// A noise ring draws nearby calm/suspicious guards to investigate it.
function guardsHearNoise(x, y, radius) {
  for (const g of World.guards) {
    if (g.state === "alert") continue;
    if (dist(g.x, g.y, x, y) < radius) {
      g.state = "suspicious";
      g.target = { x, y };
      g.suspicion = Math.max(g.suspicion, 0.4);
      g.waitTimer = 0;
    }
  }
}
