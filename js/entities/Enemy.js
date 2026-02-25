// ═══════════════════════════════════════════════════════
//  Enemy — AI-driven enemy entities
// ═══════════════════════════════════════════════════════
import { Entity, Projectile } from './Entity.js';
import { steerTowards }       from '../ai/PathFinder.js';
import { CONFIG }             from '../config.js';
import { bus, EV }            from '../engine/EventBus.js';
import { dist, clamp, rand, randInt } from '../utils.js';

// AI states
const STATE = { IDLE: 0, PATROL: 1, ALERT: 2, CHASE: 3, ATTACK: 4, SEARCH: 5, FLEE: 6, DEAD: 7 };

export class Enemy extends Entity {
  constructor(x, y, type, level = 1) {
    super(x, y, 26, 26);
    this.addTag('enemy');
    this.type  = type;
    this.level = level;

    this._applyType(type, level);

    this.state    = STATE.PATROL;
    this.alertLevel = 0;          // 0=unaware, 1=alert, 2=chasing
    this._stateTimer  = 0;
    this._attackTimer = 0;

    // Patrol
    this._patrolPoints = [];
    this._patrolIdx    = 0;
    this._waitTimer    = 0;

    // Path
    this._path      = null;
    this._pathIdx   = 0;
    this._pathTimer = 0;

    // Last known player position
    this._lastSeenX = 0;
    this._lastSeenY = 0;
    this._searchTimer = 0;

    // Visual
    this._hitFlash    = 0;
    this._animFrame   = 0;
    this._animTimer   = 0;
    this._deathTimer  = 0;

    // Drops
    this.xpValue = this.type.xpValue * level;
    this.creditDrop = randInt(this.type.minCredits, this.type.maxCredits) * level;

    // Loot table reference (resolved in combat system)
    this.lootTable = this.type.lootTable || 'generic';
  }

  _applyType(type, level) {
    const scale = 1 + (level - 1) * 0.15;
    this.maxHp    = Math.round(type.hp    * scale);
    this.hp       = this.maxHp;
    this.armor    = Math.round((type.armor || 0) * scale);
    this.damage   = Math.round(type.damage * scale);
    this.speed    = type.speed;
    this.sightRange  = type.sightRange  || CONFIG.ENEMY_SIGHT_RANGE;
    this.attackRange = type.attackRange || CONFIG.ENEMY_ATTACK_RANGE_MELEE;
    this.attackCooldown = type.attackCooldown || 1.2;
    this.isRanged    = type.isRanged || false;
    this.isMelee     = !this.isRanged;
    this.projectileType = type.projectileType || 'bullet';
    this.color       = type.color || '#ff3366';
    this.icon        = type.icon  || '☠';
    this.elite       = level >= 5;
    this.boss        = level >= 8;
  }

  setPatrolPoints(points) {
    this._patrolPoints = points;
    this._patrolIdx    = 0;
  }

  // ─── Update ──────────────────────────────────────
  update(dt, player, tileMap, pathFinder, projectiles) {
    if (!this.alive) {
      this._deathTimer += dt;
      return;
    }

    this._hitFlash  = Math.max(0, this._hitFlash - dt * 5);
    this._stateTimer += dt;

    const distToPlayer = this.distanceTo(player);
    const canSeePlayer = this._hasLineOfSight(player, tileMap);

    // Alert update
    if (canSeePlayer && distToPlayer < this.sightRange) {
      this.alertLevel = Math.min(2, this.alertLevel + dt * 3);
      this._lastSeenX = player.x;
      this._lastSeenY = player.y;
    } else {
      this.alertLevel = Math.max(0, this.alertLevel - CONFIG.ENEMY_ALERT_DECAY * dt);
    }

    // Stealth check: player hidden means harder to detect
    if (player.isHidden) this.alertLevel *= 0.5;

    // State machine
    this._updateState(dt, player, distToPlayer, canSeePlayer, tileMap, pathFinder, projectiles);
    this._updateAnim(dt);
    this.invincibilityTimer = Math.max(0, this.invincibilityTimer - dt);
    this._attackTimer       = Math.max(0, this._attackTimer - dt);
    this.move(dt, tileMap);
  }

  _updateState(dt, player, distToPlayer, canSeePlayer, tileMap, pathFinder, projectiles) {
    switch (this.state) {
      case STATE.IDLE:
        this.vx = 0; this.vy = 0;
        if (this.alertLevel > 0.5) this._transition(STATE.ALERT);
        if (this._stateTimer > 3) this._transition(STATE.PATROL);
        break;

      case STATE.PATROL:
        if (this.alertLevel > 0.8) { this._transition(STATE.ALERT); break; }
        this._doPatrol(dt, tileMap, pathFinder);
        break;

      case STATE.ALERT:
        this.vx = 0; this.vy = 0;
        if (this.alertLevel >= 1.8) this._transition(STATE.CHASE);
        if (this.alertLevel < 0.3)  this._transition(STATE.PATROL);
        break;

      case STATE.CHASE:
        if (this.alertLevel < 0.5) { this._transition(STATE.SEARCH); break; }
        if (distToPlayer <= this.attackRange * 1.1) { this._transition(STATE.ATTACK); break; }
        this._doChase(dt, player, tileMap, pathFinder);
        break;

      case STATE.ATTACK:
        this.vx = 0; this.vy = 0;
        if (!canSeePlayer || distToPlayer > this.attackRange * 1.5) { this._transition(STATE.CHASE); break; }
        this._doAttack(dt, player, projectiles);
        // Keep facing player
        this.angle = Math.atan2(player.y - this.y, player.x - this.x);
        break;

      case STATE.SEARCH:
        this._searchTimer += dt;
        steerTowards(this, this._lastSeenX, this._lastSeenY, this.speed * 0.7, dt);
        if (distToPlayer < this.sightRange * 0.5 && canSeePlayer) { this._transition(STATE.CHASE); break; }
        if (this._searchTimer > 5 || dist(this.x, this.y, this._lastSeenX, this._lastSeenY) < 30) {
          this._transition(STATE.PATROL);
        }
        break;

      case STATE.FLEE:
        if (this.hpPercent > 0.3) { this._transition(STATE.CHASE); break; }
        steerTowards(this, this.x + (this.x - player.x), this.y + (this.y - player.y), this.speed * 1.3, dt);
        break;

      case STATE.DEAD:
        this.vx = 0; this.vy = 0;
        break;
    }
  }

  _transition(newState) {
    this.state = newState;
    this._stateTimer = 0;
    this.vx = 0; this.vy = 0;
    if (newState === STATE.SEARCH) this._searchTimer = 0;
    if (newState === STATE.ALERT)  bus.emit(EV.SFX, 'alert', 0.3);
  }

  _doPatrol(dt, tileMap, pathFinder) {
    if (this._patrolPoints.length === 0) {
      this.vx = 0; this.vy = 0; return;
    }
    const target = this._patrolPoints[this._patrolIdx];
    const d = dist(this.x, this.y, target.x, target.y);
    if (d < 20) {
      this._patrolIdx = (this._patrolIdx + 1) % this._patrolPoints.length;
      this._waitTimer = rand(1, 3);
    }
    if (this._waitTimer > 0) { this._waitTimer -= dt; this.vx = 0; this.vy = 0; return; }
    steerTowards(this, target.x, target.y, CONFIG.ENEMY_PATROL_SPEED, dt);
  }

  _doChase(dt, player, tileMap, pathFinder) {
    this._pathTimer += dt;
    if (this._pathTimer >= 0.5 || !this._path) {
      this._pathTimer = 0;
      this._path = pathFinder.findPath(this.x, this.y, player.x, player.y);
      this._pathIdx = 1;
    }
    if (this._path && this._pathIdx < this._path.length) {
      const wp = this._path[this._pathIdx];
      if (dist(this.x, this.y, wp.x, wp.y) < 20) this._pathIdx++;
      steerTowards(this, wp.x, wp.y, CONFIG.ENEMY_CHASE_SPEED, dt);
    } else {
      steerTowards(this, player.x, player.y, CONFIG.ENEMY_CHASE_SPEED, dt);
    }
  }

  _doAttack(dt, player, projectiles) {
    if (this._attackTimer > 0) return;
    this._attackTimer = this.attackCooldown;

    if (this.isRanged) {
      const ang  = Math.atan2(player.y - this.y, player.x - this.x);
      const spd  = 450;
      const inaccuracy = (this.elite ? 0.05 : 0.15);
      const a    = ang + (Math.random() - 0.5) * inaccuracy;
      const proj = new Projectile(this.x, this.y, Math.cos(a)*spd, Math.sin(a)*spd, this.damage, this, {
        color: this.color, type: this.projectileType, lifetime: 1.5,
      });
      proj.addTag('enemy_projectile');
      projectiles.push(proj);
      bus.emit(EV.SFX, 'shoot', 0.2);
    } else {
      // Melee — direct damage to player
      const distToPlayer = this.distanceTo(player);
      if (distToPlayer <= this.attackRange * 1.2) {
        player.takeDamage(this.damage, this);
        bus.emit(EV.SFX, 'hit', 0.4);
      }
    }
  }

  _hasLineOfSight(target, tileMap) {
    const steps = 20;
    for (let i = 1; i < steps; i++) {
      const t  = i / steps;
      const wx = this.x + (target.x - this.x) * t;
      const wy = this.y + (target.y - this.y) * t;
      if (tileMap.isSolidWorld(wx, wy)) return false;
    }
    return true;
  }

  _updateAnim(dt) {
    const moving = Math.abs(this.vx) > 5 || Math.abs(this.vy) > 5;
    if (moving) {
      this._animTimer += dt;
      if (this._animTimer >= 0.12) { this._animTimer = 0; this._animFrame = (this._animFrame + 1) % 4; }
    }
  }

  takeDamage(amount, source) {
    if (this.invincibilityTimer > 0) return 0;
    const actual = super.takeDamage(amount, source);
    if (actual > 0) {
      this._hitFlash = 1;
      this.invincibilityTimer = 0.1;
      // Low HP -> flee
      if (this.hpPercent < 0.2 && Math.random() < 0.3) this._transition(STATE.FLEE);
      // Aggro on damage
      if (this.state === STATE.IDLE || this.state === STATE.PATROL) {
        this.alertLevel = 2;
        this._lastSeenX = source?.x || this.x;
        this._lastSeenY = source?.y || this.y;
        this._transition(STATE.CHASE);
      }
    }
    return actual;
  }

  // ─── Draw ────────────────────────────────────────
  draw(ctx) {
    if (!this.visible) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (!this.alive) {
      ctx.globalAlpha = Math.max(0, 1 - this._deathTimer * 2);
      ctx.fillStyle = '#440011';
      ctx.beginPath(); ctx.arc(0, 0, this.w * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore(); return;
    }

    const flash = this._hitFlash;
    const color = this.elite ? '#ff6600' : this.boss ? '#ff0099' : this.color;

    // Alert indicator
    if (this.alertLevel > 0.5 && this.alertLevel < 1.5) {
      ctx.fillStyle = `rgba(255,200,0,${(this.alertLevel - 0.5)})`;
      ctx.font = '14px monospace';
      ctx.fillText('!', -4, -this.h * 0.7);
    } else if (this.alertLevel >= 1.5) {
      ctx.fillStyle = 'rgba(255,30,60,1)';
      ctx.font = '14px monospace';
      ctx.fillText('!!', -7, -this.h * 0.7);
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 5, this.w*0.45, this.h*0.18, 0, 0, Math.PI*2); ctx.fill();

    // Body
    ctx.save();
    ctx.rotate(this.angle + Math.PI * 0.5);
    ctx.shadowColor = flash > 0 ? '#ffffff' : color;
    ctx.shadowBlur  = flash > 0 ? 20 : 6;

    // Type-specific drawing
    this._drawBody(ctx, color);

    ctx.shadowBlur = 0;
    ctx.restore();

    // HP bar
    if (this.hpPercent < 1) {
      const bw = 32, bh = 3, bx = -bw/2, by = -this.h * 0.6 - 6;
      ctx.fillStyle = '#330000';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = this.hpPercent > 0.5 ? '#44ff44' : '#ff4422';
      ctx.fillRect(bx, by, bw * this.hpPercent, bh);
    }

    // Boss crown
    if (this.boss) {
      ctx.fillStyle = '#ffee00';
      ctx.font = '18px serif';
      ctx.fillText('♛', -9, -this.h * 0.8);
    }

    ctx.restore();
  }

  _drawBody(ctx, color) {
    const w = this.w, h = this.h;

    if (this.type.shape === 'drone') {
      // Hexagonal drone
      ctx.fillStyle = '#223344';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = w * 0.4;
        if (i === 0) ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r);
        else ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(0, 0, w*0.15, 0, Math.PI*2); ctx.fill();
    } else if (this.type.shape === 'tank') {
      // Heavy tank body
      ctx.fillStyle = '#334';
      ctx.fillRect(-w*0.5, -h*0.6, w, h*1.2);
      ctx.fillStyle = color;
      ctx.fillRect(-w*0.35, -h*0.4, w*0.7, h*0.8);
      ctx.fillRect(-w*0.1, -h*0.8, w*0.2, h*0.3);  // gun
    } else {
      // Humanoid (default)
      const af = this._animFrame;
      ctx.fillStyle = '#1a2030';
      ctx.fillRect(-w*0.3, h*0.1, w*0.22, h*0.4 + (af < 2 ? 3 : -3));
      ctx.fillRect(w*0.08,  h*0.1, w*0.22, h*0.4 - (af < 2 ? 3 : -3));
      ctx.fillStyle = '#2a3040';
      ctx.fillRect(-w*0.4, -h*0.15, w*0.8, h*0.45);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(-w*0.3, -h*0.1, w*0.6, h*0.3);
      ctx.globalAlpha = 1;
      // Head
      ctx.fillStyle = '#556677';
      ctx.beginPath(); ctx.arc(0, -h*0.35, w*0.22, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(-w*0.16, -h*0.4, w*0.32, h*0.08);  // visor
      ctx.globalAlpha = 1;
    }
  }

  get isAlerted() { return this.alertLevel >= 1; }
}
