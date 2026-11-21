// render.js — all canvas drawing for The Quiet Ledger: floor, cover,
// vision cones, guards, cameras, the player, objectives and effects.

function drawCone(ctx, x, y, angle, range, fov, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, range, angle - fov / 2, angle + fov / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 220, 120, 0.25)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawFloor(ctx) {
  ctx.fillStyle = COLORS.floorA;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const T = 40;
  for (let ty = 0; ty < CANVAS_H / T; ty++) {
    for (let tx = 0; tx < CANVAS_W / T; tx++) {
      if ((tx + ty) % 2 === 0) {
        ctx.fillStyle = COLORS.floorB;
        ctx.fillRect(tx * T, ty * T, T, T);
      }
      // deterministic speckle from tile coords
      const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      if (h % 5 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.03)";
        ctx.fillRect(tx * T + (h % 30), ty * T + ((h >> 3) % 30), 3, 3);
      }
    }
  }
  ctx.strokeStyle = COLORS.floorLine;
  ctx.lineWidth = 1;
  for (let x = 0; x <= CANVAS_W; x += T) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke(); }
  for (let y = 0; y <= CANVAS_H; y += T) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke(); }
}

function drawRectBlock(ctx, rc, base, top) {
  ctx.fillStyle = base;
  ctx.fillRect(rc.x, rc.y, rc.w, rc.h);
  ctx.fillStyle = top;
  ctx.fillRect(rc.x, rc.y, rc.w, 6);
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(rc.x + 1, rc.y + 1, rc.w - 2, rc.h - 2);
  if (rc.kind === "crate") {
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.moveTo(rc.x, rc.y); ctx.lineTo(rc.x + rc.w, rc.y + rc.h);
    ctx.moveTo(rc.x + rc.w, rc.y); ctx.lineTo(rc.x, rc.y + rc.h);
    ctx.stroke();
  }
  if (rc.kind === "shelf") {
    ctx.fillStyle = "rgba(255, 220, 140, 0.25)";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(rc.x + 8 + i * ((rc.w - 16) / 3), rc.y + 10, (rc.w - 16) / 3 - 6, rc.h - 20);
    }
  }
}

function drawBush(ctx, rc, t) {
  ctx.fillStyle = COLORS.bush;
  ctx.beginPath();
  ctx.ellipse(rc.x + rc.w / 2, rc.y + rc.h / 2, rc.w / 2, rc.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.bushTop;
  const wob = Math.sin(t * 1.4 + rc.x) * 1.5;
  for (let i = 0; i < 5; i++) {
    const bx = rc.x + 14 + i * ((rc.w - 28) / 4);
    const by = rc.y + rc.h / 2 + Math.sin(i * 2.1) * 8 + wob;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGame(ctx, S, t) {
  const L = World.level;
  drawFloor(ctx);

  // Lamp light pools.
  for (const [lx, ly] of L.lamps) {
    const g = ctx.createRadialGradient(lx, ly, 10, lx, ly, 130);
    g.addColorStop(0, COLORS.lamp);
    g.addColorStop(1, "rgba(255,200,110,0)");
    ctx.fillStyle = g;
    ctx.fillRect(lx - 130, ly - 130, 260, 260);
  }

  // Exit door (locked grey until every page is taken).
  const ex = L.exit;
  ctx.save();
  ctx.translate(ex.x, ex.y);
  const open = World.exitOpen;
  ctx.fillStyle = open ? COLORS.exit : COLORS.exitLocked;
  ctx.beginPath();
  ctx.arc(0, 0, EXIT_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = open ? "#bfffd9" : "#8fa398";
  ctx.lineWidth = 3;
  ctx.stroke();
  if (open) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EXIT", 0, 0);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.strokeStyle = `rgba(55, 214, 122, ${0.35 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, EXIT_R + 6 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("LOCKED", 0, 0);
  }
  ctx.restore();

  // Cipher pages.
  for (const p of World.pages) {
    if (p.taken) continue;
    const bob = Math.sin(t * 3 + p.x) * 3;
    const g = ctx.createRadialGradient(p.x, p.y + bob, 2, p.x, p.y + bob, 34);
    g.addColorStop(0, "rgba(255, 215, 106, 0.5)");
    g.addColorStop(1, "rgba(255, 215, 106, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(p.x - 34, p.y + bob - 34, 68, 68);
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(0.12);
    ctx.fillStyle = "#f5e9c8";
    ctx.fillRect(-9, -12, 18, 24);
    ctx.strokeStyle = "#8a7a4a";
    ctx.lineWidth = 1;
    ctx.strokeRect(-9, -12, 18, 24);
    ctx.strokeStyle = "#5a4d2a";
    ctx.beginPath();
    ctx.moveTo(-5, -5); ctx.lineTo(5, -5);
    ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
    ctx.moveTo(-5, 5); ctx.lineTo(2, 5);
    ctx.stroke();
    ctx.restore();
  }

  // Bushes (under entities; canopy redrawn over a hidden player later).
  for (const b of L.bushes) drawBush(ctx, b, t);

  // Vision cones first (under the guards), then walls/cover over them.
  for (const cam of World.cameras) {
    const fill = cam.suspicion > 0.6 ? COLORS.coneAlert : COLORS.coneCalm;
    drawCone(ctx, cam.x, cam.y, cam.angle, cam.range, CAMERA_FOV, fill);
  }
  for (const g of World.guards) {
    const fill = g.state === "alert" ? COLORS.coneAlert
      : g.state === "suspicious" ? COLORS.coneSuspicious : COLORS.coneCalm;
    drawCone(ctx, g.x, g.y, g.angle, DETECT_RANGE, DETECT_FOV, fill);
  }

  // Solid cover and walls.
  for (const w of L.walls) drawRectBlock(ctx, w, COLORS.wall, COLORS.wallTop);
  for (const c of L.crates) drawRectBlock(ctx, c, COLORS.crate, COLORS.crateTop);
  for (const s of L.shelves) drawRectBlock(ctx, s, COLORS.shelf, COLORS.shelfTop);

  // Noise rings (footsteps / pickups the guards can hear).
  for (const n of World.noises) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 * (1 - n.r / n.maxR)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cameras.
  for (const cam of World.cameras) {
    ctx.save();
    ctx.translate(cam.x, cam.y);
    ctx.rotate(cam.angle);
    ctx.fillStyle = "#c8ccd4";
    ctx.fillRect(-4, -6, 16, 12);
    ctx.fillStyle = cam.suspicion > 0.6 ? "#ff4030" : "#ff5040";
    ctx.beginPath();
    ctx.arc(12, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#3a3f47";
    ctx.beginPath();
    ctx.arc(cam.x, cam.y, 7, 0, Math.PI * 2);
    ctx.fill();
    if (cam.suspicion > 0.05) drawSuspicionArc(ctx, cam.x, cam.y - 20, cam.suspicion);
  }

  // Guards.
  for (const g of World.guards) drawGuard(ctx, g);

  // Player.
  drawPlayer(ctx, S.player, S.sneaking, t);

  // Bush canopy over a player hiding inside one.
  for (const b of L.bushes) {
    if (pointInRect(S.player.x, S.player.y, b)) {
      ctx.fillStyle = "rgba(63, 112, 64, 0.55)";
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Click-to-move target marker.
  if (Input.moveTarget) {
    ctx.strokeStyle = "rgba(47, 212, 196, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(Input.moveTarget.x, Input.moveTarget.y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(Input.moveTarget.x - 12, Input.moveTarget.y);
    ctx.lineTo(Input.moveTarget.x + 12, Input.moveTarget.y);
    ctx.moveTo(Input.moveTarget.x, Input.moveTarget.y - 12);
    ctx.lineTo(Input.moveTarget.x, Input.moveTarget.y + 12);
    ctx.stroke();
  }

  // Footstep ripples at guard feet.
  for (const r of S.ripples) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 * (1 - r.age / 0.6)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 6 + r.age * 40, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSuspicionArc(ctx, x, y, frac) {
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = frac > 0.85 ? "#ff4030" : "#ffc233";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
}

function drawGuard(ctx, g) {
  // Body.
  ctx.fillStyle = COLORS.guardDark;
  ctx.beginPath();
  ctx.arc(g.x, g.y, g.r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.guard;
  ctx.beginPath();
  ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
  ctx.fill();
  // Facing nose + helmet brim.
  const nx = g.x + Math.cos(g.angle) * (g.r + 5);
  const ny = g.y + Math.sin(g.angle) * (g.r + 5);
  ctx.strokeStyle = "#ffd9d0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(g.x, g.y);
  ctx.lineTo(nx, ny);
  ctx.stroke();
  ctx.fillStyle = "#3a1410";
  ctx.beginPath();
  ctx.arc(g.x + Math.cos(g.angle) * 5, g.y + Math.sin(g.angle) * 5, 4, 0, Math.PI * 2);
  ctx.fill();
  // State mark.
  if (g.state === "alert") {
    ctx.fillStyle = "#ff5040";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", g.x, g.y - g.r - 8);
  } else if (g.state === "suspicious") {
    ctx.fillStyle = "#ffc233";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("?", g.x, g.y - g.r - 8);
  }
  if (g.suspicion > 0.03 && g.state !== "alert") {
    drawSuspicionArc(ctx, g.x, g.y - g.r - 22, g.suspicion);
  }
}

function drawPlayer(ctx, p, sneaking, t) {
  const bob = sneaking ? 0 : Math.sin(t * 10) * 0.8;
  ctx.fillStyle = COLORS.playerDark;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2, PLAYER_R + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.3, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  // Hood point in facing direction.
  const fx = p.x + Math.cos(p.angle) * (PLAYER_R + 3);
  const fy = p.y + Math.sin(p.angle) * (PLAYER_R + 3);
  ctx.fillStyle = "#0b3f3a";
  ctx.beginPath();
  ctx.arc(fx, fy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Sneak ring: dashed circle while sneaking (quiet, harder to spot).
  if (sneaking) {
    ctx.strokeStyle = "rgba(47, 212, 196, 0.7)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
