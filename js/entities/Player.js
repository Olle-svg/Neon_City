// ═══════════════════════════════════════════════════════
//  Player — Full player entity with stats, abilities, progression
// ═══════════════════════════════════════════════════════
import { Entity }    from './Entity.js';
import { CONFIG }    from '../config.js';
import { bus, EV }   from '../engine/EventBus.js';
import { clamp, angle, Vec2 } from '../utils.js';

export class Player extends Entity {
  constructor(x, y, classData) {
    super(x, y, 28, 28);
    this.addTag('player');

    // Class
    this.classData = classData;
    this.className = classData.name;

    // Core stats (modified by class + level + gear)
    this.maxHp    = CONFIG.PLAYER_BASE_HP + classData.hpBonus;
    this.maxEp    = CONFIG.PLAYER_BASE_EP + classData.epBonus;  // energy points
    this.hp       = this.maxHp;
    this.ep       = this.maxEp;
    this.armor    = classData.armorBase || 0;
    this.speed    = CONFIG.PLAYER_BASE_SPEED * (classData.speedMult || 1);
    this.damage   = classData.damageBase || 15;
    this.critChance  = CONFIG.CRIT_CHANCE_BASE + (classData.critBonus || 0);
    this.dodgeChance = CONFIG.DODGE_CHANCE_BASE + (classData.dodgeBonus || 0);

    // Regen
    this.hpRegen  = CONFIG.PLAYER_HP_REGEN;
    this.epRegen  = CONFIG.PLAYER_EP_REGEN;
    this._outOfCombatTimer = 0;
    this._inCombat = false;

    // Progression
    this.level    = 1;
    this.xp       = 0;
    this.xpNext   = CONFIG.XP_PER_LEVEL_BASE;
    this.skillPoints = classData.startingSkillPoints || 3;
    this.credits  = CONFIG.STARTING_CREDITS;

    // Inventory
    this.inventory = Array(32).fill(null);
    this.equipment = {
      weapon:    null, offhand: null, head: null, chest: null,
      legs: null, hands: null, boots: null, implant1: null, implant2: null
    };

    // Hotbar abilities (Q E R 1 2 3 4)
    this.abilities   = classData.startingAbilities ? [...classData.startingAbilities] : [];
    this.cooldowns   = {};
    this.abilityCosts= {};

    // Movement
    this._dashTimer    = 0;
    this._dashCooldown = 0;
    this._dashVx = 0;
    this._dashVy = 0;
    this.isDashing = false;
    this._stepTimer = 0;

    // Combat
    this.combo       = 0;
    this._comboTimer = 0;
    this.isAttacking = false;
    this._attackTimer= 0;
    this._attackPhase= 0;

    // Stealth
    this.isHidden    = false;
    this.stealthLevel= 0;
    this.noiseLevel  = 0;

    // Status effects
    this.statusEffects = [];  // { type, duration, remaining, strength }

    // Input references (set by game)
    this.input = null;
    this.camera= null;

    // Visual
    this._animFrame  = 0;
    this._animTimer  = 0;
    this._blinkTimer = 0;   // invincibility blink
    this._deathTimer = 0;

    // Faction rep
    this.factionRep = {};

    bus.on(EV.PLAYER_XP, (amount) => this._gainXP(amount), this);
  }

  // ─── Update ──────────────────────────────────────
  update(dt, tileMap) {
    if (!this.alive) { this._deathTimer += dt; return; }

    this.invincibilityTimer = Math.max(0, this.invincibilityTimer - dt);
    this._blinkTimer += dt;

    // Regen (out of combat)
    if (!this._inCombat) {
      this._outOfCombatTimer += dt;
      if (this._outOfCombatTimer > 3) {
        this.hp = Math.min(this.maxHp, this.hp + this.hpRegen * dt);
        this.ep = Math.min(this.maxEp, this.ep + this.epRegen * dt);
      }
    } else {
      this._outOfCombatTimer = 0;
    }
    this._inCombat = false;

    // Status effects
    this._updateStatusEffects(dt);

    // Cooldowns
    for (const key of Object.keys(this.cooldowns)) {
      this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    }

    // Dash
    if (this.isDashing) {
      this._dashTimer -= dt;
      this.vx = this._dashVx;
      this.vy = this._dashVy;
      if (this._dashTimer <= 0) {
        this.isDashing = false;
        this.vx = 0; this.vy = 0;
      }
    } else {
      this._handleMovement(dt);
    }

    // Dash cooldown
    this._dashCooldown = Math.max(0, this._dashCooldown - dt);

    // Attack
    if (this.isAttacking) {
      this._attackTimer -= dt;
      if (this._attackTimer <= 0) this.isAttacking = false;
    }

    // Combo timeout
    if (this._comboTimer > 0) {
      this._comboTimer -= dt;
      if (this._comboTimer <= 0) this.combo = 0;
    }

    // Noise decay
    this.noiseLevel = Math.max(0, this.noiseLevel - dt * 2);

    // Stealth check
    if (this.isHidden && this.noiseLevel > 0.5) this.isHidden = false;

    // Footstep sound
    if (!this.isDashing && (Math.abs(this.vx) > 10 || Math.abs(this.vy) > 10)) {
      this._stepTimer += dt;
      if (this._stepTimer >= 0.35) {
        this._stepTimer = 0;
        bus.emit(EV.SFX, 'step', 0.15);
        this.noiseLevel = Math.min(1, this.noiseLevel + 0.1);
      }
    }

    // Move
    this.move(dt, tileMap);

    // Face towards mouse / movement direction
    if (this.input && this.camera) {
      this.input.updateWorldMouse(this.camera.x, this.camera.y, this.camera.zoom);
      const aim = angle(this.x, this.y, this.input.mouse.worldX, this.input.mouse.worldY);
      this.angle = aim;
    }

    // Animation
    this._updateAnim(dt);
  }

  _handleMovement(dt) {
    if (!this.input) return;
    const move = this.input.getMovement();
    const spd  = this._getEffectiveSpeed();

    // Apply slow effects
    let slowMult = 1;
    for (const e of this.statusEffects) {
      if (e.type === 'slow') slowMult *= (1 - e.strength);
    }

    this.vx = move.x * spd * slowMult;
    this.vy = move.y * spd * slowMult;

    // Dash
    if (this.input.isJustDown('Space') && this._dashCooldown <= 0 && (move.x !== 0 || move.y !== 0)) {
      this._startDash(move.x, move.y);
    }
  }

  _startDash(dx, dy) {
    if (this.ep < 15) return;  // cost
    this.isDashing      = true;
    this._dashTimer     = CONFIG.PLAYER_DASH_DURATION;
    this._dashCooldown  = CONFIG.PLAYER_DASH_COOLDOWN;
    this._dashVx        = dx * CONFIG.PLAYER_DASH_SPEED;
    this._dashVy        = dy * CONFIG.PLAYER_DASH_SPEED;
    this.invincibilityTimer = CONFIG.PLAYER_DASH_DURATION;
    this.ep             = Math.max(0, this.ep - 15);
    bus.emit(EV.SFX, 'dodge', 0.5);
  }

  _getEffectiveSpeed() {
    let spd = this.speed;
    if (this.isHidden) spd *= 0.6;
    // Equipment speed bonuses
    for (const slot of Object.values(this.equipment)) {
      if (slot?.speedBonus) spd += slot.speedBonus;
    }
    return spd;
  }

  _updateStatusEffects(dt) {
    for (let i = this.statusEffects.length - 1; i >= 0; i--) {
      const e = this.statusEffects[i];
      e.remaining -= dt;

      if (e.type === 'burn')   { this.hp = Math.max(1, this.hp - e.strength * dt); this._inCombat = true; }
      if (e.type === 'regen')  { this.hp = Math.min(this.maxHp, this.hp + e.strength * dt); }
      if (e.type === 'shield') { /* reduces next incoming damage */ }

      if (e.remaining <= 0) this.statusEffects.splice(i, 1);
    }
  }

  addStatus(type, duration, strength = 1) {
    const existing = this.statusEffects.find(e => e.type === type);
    if (existing) { existing.remaining = Math.max(existing.remaining, duration); return; }
    this.statusEffects.push({ type, duration, remaining: duration, strength });
  }

  // ─── Combat ──────────────────────────────────────
  melee(targets, particleSystem) {
    if (this.isAttacking && this._attackPhase >= 2) return;
    this._attackPhase++;
    this._attackTimer = 0.25;
    this.isAttacking  = true;
    this.combo++;
    this._comboTimer  = CONFIG.COMBO_WINDOW * 2;
    if (this.combo > CONFIG.COMBO_MAX) this.combo = 1;
    bus.emit(EV.SFX, 'hit', 0.6);
    this.noiseLevel   = Math.min(1, this.noiseLevel + 0.2);
    this._inCombat    = true;
    return this._attackPhase;
  }

  shoot(projectiles, targetX, targetY, weaponData) {
    const key = 'shoot';
    if ((this.cooldowns[key] || 0) > 0) return false;
    const epCost = weaponData.epCost || 5;
    if (this.ep < epCost) { bus.emit(EV.LOG, 'Not enough energy!', 'warning'); return false; }
    this.ep -= epCost;
    this.cooldowns[key] = weaponData.fireRate || 0.25;
    this.noiseLevel     = Math.min(1, this.noiseLevel + 0.4);
    this._inCombat      = true;
    bus.emit(EV.SFX, 'shoot', 0.4);
    return true;
  }

  useAbility(slot, targets, tileMap, particleSystem) {
    const ability = this.abilities[slot];
    if (!ability) return false;
    if ((this.cooldowns[ability.id] || 0) > 0) return false;
    if (this.ep < (ability.epCost || 0)) { bus.emit(EV.LOG, 'Not enough energy!', 'warning'); return false; }
    this.ep -= ability.epCost || 0;
    this.cooldowns[ability.id] = ability.cooldown || 5;
    ability.effect(this, targets, tileMap, particleSystem);
    bus.emit(EV.SFX, ability.sfx || 'uiClick', 0.7);
    return true;
  }

  // ─── XP / Level ──────────────────────────────────
  _gainXP(amount) {
    this.xp += amount;
    while (this.xp >= this.xpNext && this.level < CONFIG.MAX_LEVEL) {
      this.xp      -= this.xpNext;
      this.level++;
      this.xpNext   = Math.floor(CONFIG.XP_PER_LEVEL_BASE * Math.pow(CONFIG.XP_SCALE_FACTOR, this.level - 1));
      this.skillPoints += CONFIG.SKILL_POINTS_PER_LEVEL;
      this.maxHp   += 10;
      this.hp       = this.maxHp;   // full heal on level up
      this.maxEp   += 5;
      this.ep       = this.maxEp;
      bus.emit(EV.PLAYER_LEVEL_UP, this.level);
      bus.emit(EV.SFX, 'levelUp', 0.8);
      bus.emit(EV.LOG, `LEVEL UP! You are now level ${this.level}`, 'xp');
    }
  }

  gainXP(amount)      { bus.emit(EV.PLAYER_XP, amount); }
  addCredits(amount)  { this.credits += amount; bus.emit(EV.PLAYER_CREDITS, this.credits); }
  spendCredits(amount){ if (this.credits < amount) return false; this.credits -= amount; bus.emit(EV.PLAYER_CREDITS, this.credits); return true; }

  // ─── Inventory ───────────────────────────────────
  addItem(item) {
    // Try to stack
    if (item.stackable) {
      const slot = this.inventory.findIndex(s => s?.id === item.id && s.qty < s.maxStack);
      if (slot !== -1) { this.inventory[slot].qty = Math.min(this.inventory[slot].maxStack, this.inventory[slot].qty + (item.qty || 1)); return true; }
    }
    const empty = this.inventory.findIndex(s => s === null);
    if (empty === -1) return false;
    this.inventory[empty] = { ...item, qty: item.qty || 1 };
    return true;
  }

  removeItem(slot, qty = 1) {
    const item = this.inventory[slot];
    if (!item) return null;
    if (item.stackable && item.qty > qty) { item.qty -= qty; return { ...item, qty }; }
    this.inventory[slot] = null;
    return item;
  }

  equip(invSlot) {
    const item = this.inventory[invSlot];
    if (!item || !item.slot) return;
    const old = this.equipment[item.slot];
    this.equipment[item.slot] = item;
    this.inventory[invSlot]   = old;
    this._recalcStats();
  }

  _recalcStats() {
    // Reset to base
    this.armor  = this.classData.armorBase || 0;
    let atkBonus = 0, speedBonus = 0, epBonus = 0, hpBonus = 0;
    for (const item of Object.values(this.equipment)) {
      if (!item) continue;
      this.armor  += item.armor  || 0;
      atkBonus    += item.damage || 0;
      speedBonus  += item.speedBonus || 0;
      epBonus     += item.epBonus    || 0;
      hpBonus     += item.hpBonus    || 0;
    }
    this.damage = this.classData.damageBase + atkBonus;
    this.speed  = CONFIG.PLAYER_BASE_SPEED * (this.classData.speedMult || 1) + speedBonus;
    const newMaxHp = CONFIG.PLAYER_BASE_HP + this.classData.hpBonus + hpBonus + (this.level - 1) * 10;
    const newMaxEp = CONFIG.PLAYER_BASE_EP + this.classData.epBonus + epBonus + (this.level - 1) * 5;
    this.hp    = Math.min(this.hp, newMaxHp); this.maxHp = newMaxHp;
    this.ep    = Math.min(this.ep, newMaxEp); this.maxEp = newMaxEp;
  }

  takeDamage(amount, source) {
    if (this.invincibilityTimer > 0) return 0;
    this._inCombat = true;
    // Dodge
    if (Math.random() < this.dodgeChance) {
      bus.emit(EV.LOG, 'DODGED!', 'info'); bus.emit(EV.SFX, 'dodge', 0.3); return 0;
    }
    const actual = super.takeDamage(amount, source);
    if (actual > 0) {
      this.invincibilityTimer = CONFIG.PLAYER_INVINCIBILITY_AFTER_HIT;
      bus.emit(EV.PLAYER_DAMAGE, { amount: actual, source });
      bus.emit(EV.SFX, 'hit', 0.5);
      if (!this.alive) bus.emit(EV.PLAYER_DEATH, this);
    }
    return actual;
  }

  // ─── Animation ───────────────────────────────────
  _updateAnim(dt) {
    const moving = Math.abs(this.vx) > 20 || Math.abs(this.vy) > 20;
    if (moving || this.isDashing) {
      this._animTimer += dt;
      if (this._animTimer >= 0.1) { this._animTimer = 0; this._animFrame = (this._animFrame + 1) % 4; }
    } else {
      this._animFrame = 0;
    }
  }

  // ─── Draw ────────────────────────────────────────
  draw(ctx) {
    if (!this.visible) return;

    // Invincibility blink
    if (this.invincibilityTimer > 0 && Math.floor(this._blinkTimer * 10) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle + Math.PI * 0.5);  // sprite faces up by default

    const w = this.w, h = this.h;
    const classColor = this.classData.color || '#00f5ff';
    const glowAlpha  = 0.5 + 0.5 * Math.sin(Date.now() * 0.003);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, w * 0.5, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dash trail glow
    if (this.isDashing) {
      ctx.shadowColor = classColor;
      ctx.shadowBlur  = 20;
      ctx.globalAlpha = 0.4;
    }

    // Body
    ctx.shadowColor = classColor;
    ctx.shadowBlur  = 8 + glowAlpha * 4;

    // Torso
    ctx.fillStyle = classColor;
    ctx.globalAlpha = 0.9;
    this._drawPlayerBody(ctx, w, h, classColor);

    // Health indicator on body
    if (this.hpPercent < 0.5) {
      ctx.fillStyle = `rgba(255,30,60,${(1 - this.hpPercent * 2) * 0.6})`;
      ctx.beginPath(); ctx.arc(0, 0, w * 0.45, 0, Math.PI * 2); ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.restore();

    // Health bar (always above player)
    if (this.hpPercent < 1 && this.hpPercent > 0) {
      const bw = 40, bh = 4, bx = this.x - bw/2, by = this.y - h/2 - 10;
      ctx.fillStyle = '#1a0a0a';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = this.hpPercent > 0.5 ? '#44ff66' : this.hpPercent > 0.25 ? '#ffaa00' : '#ff2244';
      ctx.fillRect(bx, by, bw * this.hpPercent, bh);
    }
  }

  _drawPlayerBody(ctx, w, h, color) {
    // Legs
    const legOff = this._animFrame < 2 ? 4 : -4;
    ctx.fillStyle = '#224466';
    ctx.fillRect(-w*0.35, h*0.1, w*0.25, h*0.45 + legOff);
    ctx.fillRect(w*0.1,   h*0.1, w*0.25, h*0.45 - legOff);

    // Torso
    ctx.fillStyle = '#334466';
    ctx.fillRect(-w*0.4, -h*0.2, w*0.8, h*0.5);

    // Chest piece
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(-w*0.3, -h*0.15, w*0.6, h*0.35);

    // Head
    ctx.fillStyle = '#aacc88';
    ctx.globalAlpha = 0.95;
    ctx.beginPath(); ctx.arc(0, -h*0.35, w*0.22, 0, Math.PI*2); ctx.fill();

    // Visor
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-w*0.18, -h*0.42, w*0.36, h*0.1);

    // Arms
    ctx.fillStyle = '#334466';
    ctx.globalAlpha = 1;
    const armAngle = this._animFrame < 2 ? 0.1 : -0.1;
    ctx.save(); ctx.translate(-w*0.4, -h*0.05); ctx.rotate(-armAngle);
    ctx.fillRect(-w*0.15, 0, w*0.15, h*0.35); ctx.restore();
    ctx.save(); ctx.translate(w*0.4, -h*0.05); ctx.rotate(armAngle);
    ctx.fillRect(0, 0, w*0.15, h*0.35); ctx.restore();
  }
}
