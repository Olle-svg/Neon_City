// ═══════════════════════════════════════════════════════
//  ParticleSystem — High-performance particle effects
// ═══════════════════════════════════════════════════════
import { CONFIG } from '../config.js';
import { clamp, rand, randInt } from '../utils.js';

const MAX = CONFIG.MAX_PARTICLES;

// Flat typed arrays for cache efficiency
const px    = new Float32Array(MAX);
const py    = new Float32Array(MAX);
const pvx   = new Float32Array(MAX);
const pvy   = new Float32Array(MAX);
const plife = new Float32Array(MAX);  // remaining life (seconds)
const pmaxl = new Float32Array(MAX);  // max life
const psize = new Float32Array(MAX);
const palpha= new Float32Array(MAX);
const pr    = new Uint8Array(MAX);
const pg    = new Uint8Array(MAX);
const pb    = new Uint8Array(MAX);
const pgrav = new Float32Array(MAX);  // gravity multiplier
const ptype = new Uint8Array(MAX);    // 0=circle 1=spark 2=glow

let count = 0;

export class ParticleSystem {
  constructor() { this.enabled = true; }

  _spawn(x, y, vx, vy, life, size, r, g, b, alpha, grav, type) {
    if (!this.enabled || count >= MAX) return;
    const i = count++;
    px[i] = x; py[i] = y; pvx[i] = vx; pvy[i] = vy;
    plife[i] = life; pmaxl[i] = life; psize[i] = size;
    palpha[i] = alpha; pr[i] = r; pg[i] = g; pb[i] = b;
    pgrav[i] = grav; ptype[i] = type;
  }

  update(dt) {
    const GRAVITY = 320;
    for (let i = count - 1; i >= 0; i--) {
      plife[i] -= dt;
      if (plife[i] <= 0) {
        // swap with last
        const last = count - 1;
        px[i] = px[last]; py[i] = py[last]; pvx[i] = pvx[last]; pvy[i] = pvy[last];
        plife[i] = plife[last]; pmaxl[i] = pmaxl[last]; psize[i] = psize[last];
        palpha[i] = palpha[last]; pr[i] = pr[last]; pg[i] = pg[last]; pb[i] = pb[last];
        pgrav[i] = pgrav[last]; ptype[i] = ptype[last];
        count--;
        continue;
      }
      pvx[i] *= (1 - dt * 1.5);
      pvy[i] += GRAVITY * pgrav[i] * dt;
      px[i]  += pvx[i] * dt;
      py[i]  += pvy[i] * dt;
    }
  }

  draw(ctx, camX, camY, sw, sh) {
    ctx.save();
    ctx.translate(sw * 0.5 - camX, sh * 0.5 - camY);

    for (let i = 0; i < count; i++) {
      const life  = plife[i] / pmaxl[i];
      const alpha = palpha[i] * life;
      const size  = psize[i] * (ptype[i] === 2 ? 1 : clamp(life * 2, 0, 1));

      ctx.globalAlpha = alpha;
      ctx.fillStyle   = `rgb(${pr[i]},${pg[i]},${pb[i]})`;

      if (ptype[i] === 0) {
        ctx.beginPath();
        ctx.arc(px[i], py[i], size, 0, Math.PI * 2);
        ctx.fill();
      } else if (ptype[i] === 1) {
        // spark — elongated
        ctx.save();
        ctx.translate(px[i], py[i]);
        ctx.rotate(Math.atan2(pvy[i], pvx[i]));
        ctx.fillRect(-size * 3, -size * 0.4, size * 3, size * 0.8);
        ctx.restore();
      } else {
        // glow circle
        const grd = ctx.createRadialGradient(px[i], py[i], 0, px[i], py[i], size);
        grd.addColorStop(0, `rgba(${pr[i]},${pg[i]},${pb[i]},${alpha})`);
        grd.addColorStop(1, `rgba(${pr[i]},${pg[i]},${pb[i]},0)`);
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(px[i], py[i], size, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ─── Preset emitters ──────────────────────────────
  blood(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(60, 220);
      this._spawn(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed,
        rand(0.3, 0.8), rand(2,5), 220, 20, 40, rand(0.7,1), 0.8, 0);
    }
  }

  explosion(x, y, scale = 1) {
    // Shockwave sparks
    for (let i = 0; i < 30 * scale; i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(100, 500) * scale;
      this._spawn(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed,
        rand(0.2, 0.6), rand(2,6)*scale, 255, 120, 20, 1, 0.3, 1);
    }
    // Smoke
    for (let i = 0; i < 15 * scale; i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(20, 80) * scale;
      this._spawn(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed,
        rand(0.8, 1.5), rand(8,20)*scale, 80, 60, 50, rand(0.3,0.6), -0.1, 2);
    }
    // Core flash
    for (let i = 0; i < 8 * scale; i++) {
      this._spawn(x, y, rand(-30,30)*scale, rand(-30,30)*scale,
        rand(0.1, 0.2), rand(12,30)*scale, 255, 200, 50, 0.9, 0, 2);
    }
  }

  muzzleFlash(x, y, angle) {
    for (let i = 0; i < 8; i++) {
      const a = angle + rand(-0.3, 0.3), speed = rand(150, 400);
      this._spawn(x, y, Math.cos(a)*speed, Math.sin(a)*speed,
        rand(0.05, 0.12), rand(2,5), 255, 200, 50, 1, 0.1, 1);
    }
  }

  hitSpark(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(80, 300);
      this._spawn(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed,
        rand(0.1, 0.3), rand(1,4), 255, 220, 50, 1, 0.2, 1);
    }
  }

  neonTrail(x, y, r, g, b, count = 4) {
    for (let i = 0; i < count; i++) {
      this._spawn(x + rand(-4,4), y + rand(-4,4),
        rand(-20,20), rand(-20,20), rand(0.1,0.3), rand(3,8), r, g, b, rand(0.4,0.8), 0, 2);
    }
  }

  smoke(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this._spawn(x + rand(-10,10), y,
        rand(-30, 30), rand(-80, -30),
        rand(0.8, 2.0), rand(6, 18), 60, 60, 80, rand(0.1,0.3), -0.05, 2);
    }
  }

  rain(camX, camY, sw, sh, count = 20) {
    for (let i = 0; i < count; i++) {
      const rx = camX + rand(-sw * 0.6, sw * 0.6);
      const ry = camY - sh * 0.5;
      this._spawn(rx, ry, rand(-20,20), rand(400,700), rand(0.4,0.9), rand(1,2), 60,140,200, rand(0.2,0.5), 0, 1);
    }
  }

  pickup(x, y) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      this._spawn(x, y, Math.cos(angle) * 80, Math.sin(angle) * 80,
        0.6, 4, 0, 255, 180, 1, 0, 2);
    }
  }

  levelUp(x, y) {
    for (let i = 0; i < 40; i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(80, 300);
      const r = randInt(0, 255), g = randInt(100, 255), b = randInt(150, 255);
      this._spawn(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed,
        rand(0.5, 1.5), rand(3, 8), r, g, b, 1, -0.2, 2);
    }
  }

  footstep(x, y) {
    for (let i = 0; i < 3; i++) {
      this._spawn(x + rand(-6,6), y + rand(-6,6),
        rand(-15,15), rand(-15,15), rand(0.2,0.4), rand(2,4), 30, 50, 80, 0.4, 0, 0);
    }
  }

  electricArc(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(50, 200);
      this._spawn(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed,
        rand(0.1, 0.3), rand(1,3), 50, 200, 255, 1, 0, 1);
    }
  }

  get activeCount() { return count; }
  clear() { count = 0; }
}
