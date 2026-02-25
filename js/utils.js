// ═══════════════════════════════════════════════════════
//  NEON CITY: CHRONICLES — Utility Library
// ═══════════════════════════════════════════════════════

// ─── Seeded RNG (Mulberry32) ──────────────────────────
export class RNG {
  constructor(seed = 12345) { this.seed = seed >>> 0; }
  next() {
    this.seed += 0x6D2B79F5;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  float(lo = 0, hi = 1) { return lo + this.next() * (hi - lo); }
  bool(p = 0.5) { return this.next() < p; }
  pick(arr) { return arr[this.int(0, arr.length - 1)]; }
  shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

// ─── Math helpers ─────────────────────────────────────
export const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export const lerp  = (a, b, t)   => a + (b - a) * t;
export const lerpAngle = (a, b, t) => {
  let diff = ((b - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return a + diff * t;
};
export const dist  = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const angle = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
export const normAngle = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
export const degToRad = (d) => d * Math.PI / 180;
export const radToDeg = (r) => r * 180 / Math.PI;

// ─── Vector2 ──────────────────────────────────────────
export class Vec2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  add(v)  { return new Vec2(this.x + v.x, this.y + v.y); }
  sub(v)  { return new Vec2(this.x - v.x, this.y - v.y); }
  scale(s){ return new Vec2(this.x * s, this.y * s); }
  dot(v)  { return this.x * v.x + this.y * v.y; }
  len()   { return Math.hypot(this.x, this.y); }
  norm()  { const l = this.len(); return l ? new Vec2(this.x/l, this.y/l) : new Vec2(); }
  clone() { return new Vec2(this.x, this.y); }
  set(x,y){ this.x = x; this.y = y; return this; }
  static fromAngle(a, l = 1) { return new Vec2(Math.cos(a) * l, Math.sin(a) * l); }
}

// ─── Rect collision ───────────────────────────────────
export const rectOverlap = (ax, ay, aw, ah, bx, by, bw, bh) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export const circleOverlap = (ax, ay, ar, bx, by, br) =>
  dist(ax, ay, bx, by) < ar + br;

// ─── Colour utilities ─────────────────────────────────
export const hexToRgb = (hex) => {
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);
  return { r, g, b };
};
export const rgbToHex = (r, g, b) =>
  '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2,'0')).join('');

export const lerpColor = (c1, c2, t) => {
  const a = hexToRgb(c1), b = hexToRgb(c2);
  return rgbToHex(lerp(a.r, b.r, t), lerp(a.g, b.g, t), lerp(a.b, b.b, t));
};

export const rgba = (hex, alpha) => {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
};

// ─── DOM helpers ──────────────────────────────────────
export const el    = (id)    => document.getElementById(id);
export const show  = (id)    => el(id).classList.remove('hidden');
export const hide  = (id)    => el(id).classList.add('hidden');
export const toggle= (id)    => el(id).classList.toggle('hidden');
export const setText = (id, v) => { const e = el(id); if (e) e.textContent = v; };
export const setWidth = (id, pct) => { const e = el(id); if (e) e.style.width = pct + '%'; };

// ─── Format helpers ───────────────────────────────────
export const formatCredits = (n) => n.toLocaleString('en-US');
export const formatTime = (h, m) => `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;

// ─── Deep clone ───────────────────────────────────────
export const clone = (obj) => JSON.parse(JSON.stringify(obj));

// ─── Random helpers (non-seeded) ─────────────────────
export const rand  = (lo, hi) => lo + Math.random() * (hi - lo);
export const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
export const randPick = (arr) => arr[randInt(0, arr.length - 1)];
export const chance = (p) => Math.random() < p;

// ─── Easing ───────────────────────────────────────────
export const ease = {
  outCubic:  (t) => 1 - Math.pow(1 - t, 3),
  inCubic:   (t) => t * t * t,
  outBounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1/d1)         return n1*t*t;
    if (t < 2/d1)         return n1*(t -= 1.5/d1)*t + 0.75;
    if (t < 2.5/d1)       return n1*(t -= 2.25/d1)*t + 0.9375;
    return n1*(t -= 2.625/d1)*t + 0.984375;
  },
  inOutQuad: (t) => t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2,
};

// ─── Noise (simple gradient noise 2D) ─────────────────
const _p = (() => {
  const arr = Array.from({length: 256}, (_,i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return [...arr, ...arr];
})();
const _fade = t => t*t*t*(t*(t*6-15)+10);
const _grad2d = (h, x, y) => { const v = h & 3; const a = v < 2 ? x : y; const b = v < 2 ? y : x; return (v & 1 ? -a : a) + (v & 2 ? -b : b); };

export const noise2d = (x, y) => {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
  x -= Math.floor(x); y -= Math.floor(y);
  const u = _fade(x), v = _fade(y);
  const a = _p[X]+Y, b = _p[X+1]+Y;
  return lerp(
    lerp(_grad2d(_p[a],   x,   y), _grad2d(_p[b],   x-1, y),   u),
    lerp(_grad2d(_p[a+1], x,   y-1), _grad2d(_p[b+1], x-1, y-1), u),
    v
  );
};

export const fractalNoise = (x, y, octaves = 4, lacunarity = 2, gain = 0.5) => {
  let val = 0, amp = 0.5, freq = 1, max = 0;
  for (let i = 0; i < octaves; i++) {
    val += noise2d(x * freq, y * freq) * amp;
    max += amp;
    freq *= lacunarity;
    amp  *= gain;
  }
  return val / max;
};

// ─── Timer util ───────────────────────────────────────
export class Timer {
  constructor(duration) { this.duration = duration; this.elapsed = 0; this.done = false; }
  update(dt) { if (this.done) return true; this.elapsed += dt; if (this.elapsed >= this.duration) { this.done = true; return true; } return false; }
  get progress() { return clamp(this.elapsed / this.duration, 0, 1); }
  reset() { this.elapsed = 0; this.done = false; }
}

// ─── Object pool ──────────────────────────────────────
export class Pool {
  constructor(factory, reset, size = 64) {
    this._factory = factory;
    this._reset   = reset;
    this._pool    = Array.from({ length: size }, factory);
  }
  get() {
    return this._pool.length > 0 ? this._pool.pop() : this._factory();
  }
  release(obj) {
    this._reset(obj);
    this._pool.push(obj);
  }
}
