// ═══════════════════════════════════════════════════════
//  Camera — Smooth follow camera with screen shake
// ═══════════════════════════════════════════════════════
import { lerp, clamp } from '../utils.js';
import { CONFIG }      from '../config.js';

export class Camera {
  constructor() {
    this.x         = 0;   // world centre x
    this.y         = 0;
    this.targetX   = 0;
    this.targetY   = 0;
    this.zoom      = 1;
    this.targetZoom= 1;

    // shake
    this._shakeX = 0;
    this._shakeY = 0;
    this._shakeIntensity = 0;
    this._shakeDuration  = 0;
    this._shakeElapsed   = 0;

    // bounds
    this.minX = 0; this.maxX = CONFIG.WORLD_WIDTH_TILES  * CONFIG.TILE_SIZE;
    this.minY = 0; this.maxY = CONFIG.WORLD_HEIGHT_TILES * CONFIG.TILE_SIZE;
  }

  follow(entity) {
    this.targetX = entity.x;
    this.targetY = entity.y;
  }

  shake(intensity = 8, duration = 0.3) {
    this._shakeIntensity = intensity;
    this._shakeDuration  = duration;
    this._shakeElapsed   = 0;
  }

  zoomTo(z, speed = 2) { this.targetZoom = clamp(z, 0.5, 2); }

  update(dt) {
    // Smooth follow
    const spd = 6;
    this.x = lerp(this.x, this.targetX, clamp(spd * dt, 0, 1));
    this.y = lerp(this.y, this.targetY, clamp(spd * dt, 0, 1));

    // Smooth zoom
    this.zoom = lerp(this.zoom, this.targetZoom, clamp(4 * dt, 0, 1));

    // Clamp to world
    const hw = window.innerWidth  * 0.5 / this.zoom;
    const hh = window.innerHeight * 0.5 / this.zoom;
    this.x = clamp(this.x, this.minX + hw, this.maxX - hw);
    this.y = clamp(this.y, this.minY + hh, this.maxY - hh);

    // Shake
    if (this._shakeElapsed < this._shakeDuration) {
      this._shakeElapsed += dt;
      const progress = this._shakeElapsed / this._shakeDuration;
      const magnitude = this._shakeIntensity * (1 - progress);
      this._shakeX = (Math.random() * 2 - 1) * magnitude;
      this._shakeY = (Math.random() * 2 - 1) * magnitude;
    } else {
      this._shakeX = 0; this._shakeY = 0;
    }
  }

  /** Apply camera transform to a canvas context */
  apply(ctx, sw, sh) {
    ctx.save();
    ctx.translate(sw * 0.5 + this._shakeX, sh * 0.5 + this._shakeY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }

  restore(ctx) { ctx.restore(); }

  /** Convert screen coords to world coords */
  screenToWorld(sx, sy, sw, sh) {
    return {
      x: (sx - sw * 0.5) / this.zoom + this.x,
      y: (sy - sh * 0.5) / this.zoom + this.y,
    };
  }

  /** Convert world coords to screen coords */
  worldToScreen(wx, wy, sw, sh) {
    return {
      x: (wx - this.x) * this.zoom + sw * 0.5 + this._shakeX,
      y: (wy - this.y) * this.zoom + sh * 0.5 + this._shakeY,
    };
  }

  /** Visibility test — is world rect visible? */
  isVisible(wx, wy, ww = 0, wh = 0, sw, sh, margin = 100) {
    const sx = (wx - this.x) * this.zoom + sw * 0.5;
    const sy = (wy - this.y) * this.zoom + sh * 0.5;
    const sw2 = ww * this.zoom;
    const sh2 = wh * this.zoom;
    return sx + sw2 + margin > 0 && sx - margin < sw && sy + sh2 + margin > 0 && sy - margin < sh;
  }
}
