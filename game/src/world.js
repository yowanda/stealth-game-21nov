// world.js — level state: loading, collision, line of sight, hiding spots
// and the noise system. Walls, crates and shelves block movement and sight;
// bushes block sight and hide the player, but never block movement.

const World = {
  levelIndex: 0,
  level: null,
  solids: [],   // walls + crates + shelves (block move + sight)
  sightBlockers: [], // solids + bushes (block sight)
  walls: [],
  pages: [],    // {x, y, taken}
  guards: [],
  cameras: [],
  noises: [],   // expanding rings {x, y, r, maxR}
  exitOpen: false,

  loadLevel(index) {
    this.levelIndex = index;
    this.level = LEVELS[index];
    const L = this.level;
    this.walls = L.walls.map((r) => ({ ...r }));
    this.solids = [...L.walls, ...L.crates, ...L.shelves].map((r) => ({ ...r }));
    this.sightBlockers = [...this.solids, ...L.bushes.map((r) => ({ ...r }))];
    this.pages = L.pages.map((p) => ({ x: p.x, y: p.y, taken: false }));
    this.exitOpen = false;
    this.noises = [];
    this.guards = L.guards.map((g, i) => createGuard(g, i));
    this.cameras = L.cameras.map((c, i) => createCamera(c, i));
    return L;
  },

  // Move a circle with axis-separated collision against solids + bounds.
  moveCircle(e, dx, dy) {
    const r = e.r;
    let nx = e.x + dx;
    if (!this.hitsSolid(nx, e.y, r)) e.x = nx;
    let ny = e.y + dy;
    if (!this.hitsSolid(e.x, ny, r)) e.y = ny;
    e.x = clamp(e.x, 16 + r, CANVAS_W - 16 - r);
    e.y = clamp(e.y, 16 + r, CANVAS_H - 16 - r);
  },
  hitsSolid(x, y, r) {
    if (x < 16 + r || x > CANVAS_W - 16 - r || y < 16 + r || y > CANVAS_H - 16 - r) return true;
    for (const rc of this.solids) if (circleHitsRect(x, y, r, rc)) return true;
    return false;
  },
  // True when nothing between (x1,y1) and (x2,y2) blocks sight.
  hasLineOfSight(x1, y1, x2, y2) {
    return !segmentBlocked(x1, y1, x2, y2, this.sightBlockers);
  },
  playerHidden(player) {
    for (const b of this.level.bushes) if (pointInRect(player.x, player.y, b)) return true;
    return false;
  },
  pagesLeft() { return this.pages.filter((p) => !p.taken).length; },
  allPagesTaken() { return this.pagesLeft() === 0; },
  emitNoise(x, y, maxR) {
    this.noises.push({ x, y, r: 12, maxR });
  },
  updateNoises(dt) {
    for (const n of this.noises) n.r += dt * 260;
    this.noises = this.noises.filter((n) => n.r < n.maxR);
  },
};
