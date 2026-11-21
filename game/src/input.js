// input.js — keyboard, mouse click-to-move and touch controls.
// WASD / arrows to move, Shift (hold) or C to sneak, P pause,
// R restart level, M mute. Clicking / tapping sets a move target.

const Input = {
  keys: {},
  moveTarget: null, // {x, y} in canvas coords, or null
  sneakToggle: false,
  init(canvas) {
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "c" && !e.repeat) this.sneakToggle = !this.sneakToggle;
      this.keys[k] = true;
      if (typeof onKeyPress === "function") onKeyPress(k, e);
    });
    window.addEventListener("keyup", (e) => { this.keys[e.key.toLowerCase()] = false; });
    window.addEventListener("blur", () => { this.keys = {}; });

    const setTarget = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      const x = (clientX - r.left) * (CANVAS_W / r.width);
      const y = (clientY - r.top) * (CANVAS_H / r.height);
      this.moveTarget = { x: clamp(x, 20, CANVAS_W - 20), y: clamp(y, 20, CANVAS_H - 20) };
    };
    canvas.addEventListener("mousedown", (e) => setTarget(e.clientX, e.clientY));
    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      const t = e.touches[0];
      setTarget(t.clientX, t.clientY);
    }, { passive: false });
  },
  get sneakHeld() { return !!(this.keys["shift"] || this.sneakToggle); },
  // Normalized movement vector from keys, or from the click target.
  moveVector(px, py) {
    let x = 0, y = 0;
    if (this.keys["w"] || this.keys["arrowup"]) y -= 1;
    if (this.keys["s"] || this.keys["arrowdown"]) y += 1;
    if (this.keys["a"] || this.keys["arrowleft"]) x -= 1;
    if (this.keys["d"] || this.keys["arrowright"]) x += 1;
    if (x !== 0 || y !== 0) {
      this.moveTarget = null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len, fromKeys: true };
    }
    if (this.moveTarget) {
      const dx = this.moveTarget.x - px, dy = this.moveTarget.y - py;
      const d = Math.hypot(dx, dy);
      if (d < 8) { this.moveTarget = null; return { x: 0, y: 0, fromKeys: false }; }
      return { x: dx / d, y: dy / d, fromKeys: false };
    }
    return { x: 0, y: 0, fromKeys: false };
  },
  clear() { this.keys = {}; this.moveTarget = null; },
};
