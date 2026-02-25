// ═══════════════════════════════════════════════════════
//  Entity — Base class for all game entities
// ═══════════════════════════════════════════════════════
import { CONFIG } from '../config.js';

let _nextId = 1;

export class Entity {
  constructor(x, y, w = 32, h = 32) {
    this.id       = _nextId++;
    this.x        = x;
    this.y        = y;
    this.w        = w;
    this.h        = h;
    this.vx       = 0;
    this.vy       = 0;
    this.angle    = 0;   // facing direction (radians)
    this.alive    = true;
    this.visible  = true;

    // Stats
    this.hp       = 100;
    this.maxHp    = 100;

    // Tags for filtering
    this.tags     = new Set();

    // Timers
    this.invincibilityTimer = 0;

    // Component storage
    this._components = new Map();
  }

  get isDead() { return !this.alive || this.hp <= 0; }

  addTag(tag)    { this.tags.add(tag); return this; }
  hasTag(tag)    { return this.tags.has(tag); }
  removeTag(tag) { this.tags.delete(tag); }

  addComponent(name, component) { this._components.set(name, component); return this; }
  getComponent(name)            { return this._components.get(name); }
  hasComponent(name)            { return this._components.has(name); }

  /** Apply velocity and tile collision */
  move(dt, tileMap) {
    if (!tileMap) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      return;
    }

    // Step X then Y for better corner resolution
    this.x += this.vx * dt;
    const cx = tileMap.resolveAABB(this.x, this.y, this.w, this.h);
    if (cx.x !== 0) { this.x += cx.x; this.vx = 0; }

    this.y += this.vy * dt;
    const cy = tileMap.resolveAABB(this.x, this.y, this.w, this.h);
    if (cy.y !== 0) { this.y += cy.y; this.vy = 0; }
  }

  /** Take damage. Returns actual damage dealt. */
  takeDamage(amount, source = null) {
    if (this.invincibilityTimer > 0) return 0;
    const actual = Math.max(0, amount - (this.armor || 0));
    this.hp = Math.max(0, this.hp - actual);
    if (this.hp <= 0) this.alive = false;
    return actual;
  }

  heal(amount) {
    const actual = Math.min(amount, this.maxHp - this.hp);
    this.hp += actual;
    return actual;
  }

  get hpPercent() { return this.maxHp > 0 ? this.hp / this.maxHp : 0; }

  /** Approximate bounding box for frustum culling */
  get bounds() { return { x: this.x - this.w/2, y: this.y - this.h/2, w: this.w, h: this.h }; }

  distanceTo(other) { return Math.hypot(other.x - this.x, other.y - this.y); }
  angleTo(other)    { return Math.atan2(other.y - this.y, other.x - this.x); }

  update(dt) {}
  draw(ctx)  {}
}

// ─── Projectile ───────────────────────────────────────
export class Projectile extends Entity {
  constructor(x, y, vx, vy, damage, owner, opts = {}) {
    super(x, y, opts.w || 8, opts.h || 8);
    this.vx        = vx;
    this.vy        = vy;
    this.damage    = damage;
    this.owner     = owner;
    this.speed     = opts.speed    || 600;
    this.lifetime  = opts.lifetime || 1.5;
    this.elapsed   = 0;
    this.color     = opts.color    || '#ffee00';
    this.trail     = opts.trail    || [];
    this.trailMax  = opts.trailMax || 6;
    this.pierce    = opts.pierce   || 0;
    this.pierceCount = 0;
    this.explosive = opts.explosive || false;
    this.homing    = opts.homing   || false;
    this.homingTarget = null;
    this.type      = opts.type     || 'bullet';
    this.addTag('projectile');
  }

  update(dt, tileMap, entities) {
    this.elapsed += dt;
    if (this.elapsed >= this.lifetime) { this.alive = false; return; }

    // Homing
    if (this.homing && this.homingTarget && this.homingTarget.alive) {
      const tx = this.homingTarget.x, ty = this.homingTarget.y;
      const da = Math.atan2(ty - this.y, tx - this.x);
      const current = Math.atan2(this.vy, this.vx);
      const diff = ((da - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const turn = Math.min(Math.abs(diff), 4 * dt) * Math.sign(diff);
      const newAngle = current + turn;
      const spd = Math.hypot(this.vx, this.vy);
      this.vx = Math.cos(newAngle) * spd;
      this.vy = Math.sin(newAngle) * spd;
    }

    // Trail
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > this.trailMax) this.trail.pop();

    // Move
    const oldX = this.x, oldY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Tile collision
    if (tileMap && tileMap.isSolidWorld(this.x, this.y)) {
      this.alive = false;
      if (this.explosive) { /* handled in combat system */ }
      return;
    }

    this.angle = Math.atan2(this.vy, this.vx);
  }

  draw(ctx) {
    if (!this.visible) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Trail
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const t = 1 - i / this.trail.length;
      ctx.globalAlpha = t * 0.5;
      ctx.fillStyle   = this.color;
      const s = (this.w * 0.4) * t;
      ctx.beginPath();
      ctx.arc(this.trail[i].x - this.x, this.trail[i].y - this.y, s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Projectile body
    if (this.type === 'bullet') {
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur  = 8;
      ctx.fillRect(-this.w, -this.h * 0.3, this.w * 2, this.h * 0.6);
    } else if (this.type === 'plasma') {
      const grd = ctx.createRadialGradient(0,0,0, 0,0, this.w * 1.5);
      grd.addColorStop(0, 'white');
      grd.addColorStop(0.4, this.color);
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(0, 0, this.w * 1.5, 0, Math.PI*2); ctx.fill();
    } else if (this.type === 'laser') {
      ctx.strokeStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur  = 12;
      ctx.lineWidth   = 3;
      ctx.beginPath(); ctx.moveTo(-this.w * 3, 0); ctx.lineTo(this.w, 0); ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }
}
