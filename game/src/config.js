// config.js — constants, level layouts and small math helpers for The Quiet Ledger.
// A top-down stealth game: sneak past guards and cameras, steal the cipher
// pages, and slip out through the exit unseen.

const CANVAS_W = 960;
const CANVAS_H = 640;

const PLAYER_R = 13;
const GUARD_R = 14;
const PLAYER_WALK_SPEED = 150;
const PLAYER_SNEAK_SPEED = 72;
const PAGE_PICKUP_R = 26;
const EXIT_R = 30;

const DETECT_RANGE = 178;
const DETECT_FOV = 1.31; // ~75 degrees, radians
const CAMERA_RANGE = 205;
const CAMERA_FOV = 0.9;
const NOISE_WALK_RADIUS = 115;
const NOISE_PICKUP_RADIUS = 170;

const COLORS = {
  floorA: "#2b2620",
  floorB: "#26211c",
  floorLine: "#332d26",
  wall: "#4a4238",
  wallTop: "#6b5f4e",
  crate: "#7a5a34",
  crateTop: "#9c7442",
  shelf: "#5d4a68",
  shelfTop: "#7d6891",
  bush: "#2f5230",
  bushTop: "#3f7040",
  page: "#ffd76a",
  exit: "#37d67a",
  exitLocked: "#5a6b60",
  player: "#2fd4c4",
  playerDark: "#0e7d72",
  guard: "#e0533d",
  guardDark: "#8f2a1c",
  coneCalm: "rgba(255, 214, 90, 0.20)",
  coneSuspicious: "rgba(255, 150, 40, 0.30)",
  coneAlert: "rgba(255, 60, 40, 0.34)",
  lamp: "rgba(255, 200, 110, 0.10)",
};

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

// rect: {x, y, w, h, kind} kind: wall | crate | shelf | bush
// walls, crates and shelves block movement and sight; bushes block sight
// and hide the player, but the player can move through them.
function rectsBlockSight(rects) { return rects; }
function circleHitsRect(cx, cy, r, rc) {
  const nx = clamp(cx, rc.x, rc.x + rc.w);
  const ny = clamp(cy, rc.y, rc.y + rc.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}
function pointInRect(px, py, rc) {
  return px >= rc.x && px <= rc.x + rc.w && py >= rc.y && py <= rc.y + rc.h;
}
// Segment (x1,y1)-(x2,y2) blocked by any rect in list? Slab test.
function segmentBlocked(x1, y1, x2, y2, rects) {
  for (const rc of rects) {
    const dx = x2 - x1, dy = y2 - y1;
    let tmin = 0, tmax = 1, ok = true;
    const slabs = [
      [dx, x1 - rc.x, x1 - (rc.x + rc.w)],
      [dy, y1 - rc.y, y1 - (rc.y + rc.h)],
    ];
    // slab method per axis
    const axes = [
      { d: dx, lo: rc.x - x1, hi: rc.x + rc.w - x1 },
      { d: dy, lo: rc.y - y1, hi: rc.y + rc.h - y1 },
    ];
    for (const ax of axes) {
      if (Math.abs(ax.d) < 1e-9) {
        if (ax.lo > 0 || ax.hi < 0) { ok = false; break; }
      } else {
        let t1 = ax.lo / ax.d, t2 = ax.hi / ax.d;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) { ok = false; break; }
      }
    }
    if (ok && tmax >= 0 && tmin <= 1) return true;
  }
  return false;
}

// ---------------------------------------------------------------- levels
// Each level: name, subtitle, walls, crates, shelves, bushes, pages,
// exit {x,y}, start {x,y}, guards [{path:[[x,y]..], speed}], cameras
// [{x,y,baseAngle,sweep,range,speed}], lamps [[x,y]], par seconds.
const LEVELS = [
  {
    name: "Level 1 — The Quiet Archive",
    subtitle: "Two guards on a slow round. Learn their rhythm.",
    par: 75,
    start: { x: 62, y: 578 },
    exit: { x: 898, y: 62 },
    pages: [{ x: 120, y: 560 }, { x: 480, y: 120 }, { x: 820, y: 300 }],
    walls: [
      { x: 320, y: 16, w: 20, h: 240, kind: "wall" },
      { x: 320, y: 320, w: 320, h: 20, kind: "wall" },
      { x: 640, y: 320, w: 20, h: 288, kind: "wall" },
    ],
    crates: [
      { x: 420, y: 120, w: 60, h: 60, kind: "crate" },
      { x: 700, y: 180, w: 60, h: 60, kind: "crate" },
      { x: 180, y: 420, w: 70, h: 50, kind: "crate" },
      { x: 520, y: 460, w: 60, h: 60, kind: "crate" },
    ],
    shelves: [
      { x: 120, y: 300, w: 120, h: 36, kind: "shelf" },
      { x: 700, y: 300, w: 140, h: 36, kind: "shelf" },
    ],
    bushes: [
      { x: 150, y: 150, w: 90, h: 70, kind: "bush" },
      { x: 760, y: 420, w: 100, h: 70, kind: "bush" },
      { x: 450, y: 220, w: 80, h: 60, kind: "bush" },
    ],
    lamps: [[480, 320], [200, 480], [760, 120]],
    guards: [
      { path: [[200, 120], [560, 120], [560, 260], [200, 260]], speed: 55 },
      { path: [[700, 480], [880, 480], [880, 200], [700, 200]], speed: 55 },
    ],
    cameras: [],
  },
  {
    name: "Level 2 — The Ember Gallery",
    subtitle: "Three guards, and a camera sweeping the hall.",
    par: 95,
    start: { x: 62, y: 62 },
    exit: { x: 898, y: 578 },
    pages: [{ x: 880, y: 90 }, { x: 90, y: 580 }, { x: 480, y: 560 }],
    walls: [
      { x: 240, y: 16, w: 20, h: 344, kind: "wall" },
      { x: 240, y: 200, w: 320, h: 20, kind: "wall" },
      { x: 600, y: 280, w: 20, h: 344, kind: "wall" },
      { x: 360, y: 440, w: 360, h: 20, kind: "wall" },
    ],
    crates: [
      { x: 350, y: 90, w: 60, h: 60, kind: "crate" },
      { x: 760, y: 120, w: 60, h: 60, kind: "crate" },
      { x: 120, y: 480, w: 70, h: 50, kind: "crate" },
      { x: 560, y: 540, w: 60, h: 60, kind: "crate" },
      { x: 820, y: 480, w: 60, h: 60, kind: "crate" },
    ],
    shelves: [
      { x: 300, y: 480, w: 140, h: 36, kind: "shelf" },
      { x: 700, y: 220, w: 120, h: 36, kind: "shelf" },
    ],
    bushes: [
      { x: 100, y: 120, w: 90, h: 70, kind: "bush" },
      { x: 680, y: 300, w: 90, h: 60, kind: "bush" },
      { x: 420, y: 380, w: 90, h: 60, kind: "bush" },
    ],
    lamps: [[480, 320], [820, 320], [150, 560]],
    guards: [
      { path: [[150, 300], [500, 300], [500, 520], [150, 520]], speed: 62 },
      { path: [[700, 100], [900, 100], [900, 340], [700, 340]], speed: 62 },
      { path: [[400, 150], [400, 380], [560, 380], [560, 150]], speed: 62 },
    ],
    cameras: [
      { x: 480, y: 22, baseAngle: Math.PI / 2, sweep: 0.9, range: 205, speed: 0.55 },
    ],
  },
  {
    name: "Level 3 — The Vault of Whispers",
    subtitle: "Four guards, two cameras, no room for a loud step.",
    par: 120,
    start: { x: 898, y: 62 },
    exit: { x: 62, y: 578 },
    pages: [{ x: 880, y: 580 }, { x: 90, y: 90 }, { x: 480, y: 320 }, { x: 700, y: 90 }],
    walls: [
      { x: 300, y: 16, w: 20, h: 224, kind: "wall" },
      { x: 300, y: 360, w: 20, h: 264, kind: "wall" },
      { x: 480, y: 300, w: 464, h: 20, kind: "wall" },
      { x: 560, y: 160, w: 380, h: 20, kind: "wall" },
    ],
    crates: [
      { x: 420, y: 90, w: 60, h: 60, kind: "crate" },
      { x: 760, y: 420, w: 60, h: 60, kind: "crate" },
      { x: 120, y: 420, w: 70, h: 50, kind: "crate" },
      { x: 560, y: 480, w: 60, h: 60, kind: "crate" },
      { x: 840, y: 220, w: 60, h: 60, kind: "crate" },
    ],
    shelves: [
      { x: 140, y: 240, w: 130, h: 36, kind: "shelf" },
      { x: 660, y: 380, w: 140, h: 36, kind: "shelf" },
    ],
    bushes: [
      { x: 100, y: 500, w: 90, h: 70, kind: "bush" },
      { x: 400, y: 200, w: 90, h: 60, kind: "bush" },
      { x: 620, y: 220, w: 90, h: 60, kind: "bush" },
      { x: 820, y: 500, w: 90, h: 60, kind: "bush" },
    ],
    lamps: [[480, 320], [200, 120], [760, 520]],
    guards: [
      { path: [[150, 120], [520, 120], [520, 260], [150, 260]], speed: 70 },
      { path: [[700, 240], [900, 240], [900, 420], [700, 420]], speed: 70 },
      { path: [[400, 380], [400, 560], [700, 560], [700, 380]], speed: 70 },
      { path: [[120, 320], [260, 320], [260, 540], [120, 540]], speed: 70 },
    ],
    cameras: [
      { x: 22, y: 320, baseAngle: 0, sweep: 0.8, range: 205, speed: 0.6 },
      { x: 938, y: 320, baseAngle: Math.PI, sweep: 0.8, range: 205, speed: 0.6 },
    ],
  },
];
