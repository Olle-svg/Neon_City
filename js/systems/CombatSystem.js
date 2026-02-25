// ═══════════════════════════════════════════════════════
//  CombatSystem — Hit detection, damage, projectiles, loot
// ═══════════════════════════════════════════════════════
import { Projectile }   from '../entities/Entity.js';
import { CONFIG }       from '../config.js';
import { bus, EV }      from '../engine/EventBus.js';
import { circleOverlap, rectOverlap, rand, randPick, chance } from '../utils.js';

export class CombatSystem {
  constructor(game) {
    this.game       = game;
    this.projectiles= [];
    this._dmgNumbers= [];   // { x, y, value, crit, elapsed, type }
  }

  // ─── Player melee ────────────────────────────────
  processPlayerMelee(player) {
    const phase   = player.melee(null, this.game.particles);
    if (!phase) return;

    const arc     = Math.PI * 0.8;
    const range   = CONFIG.MELEE_RANGE + (player.combo > 3 ? 20 : 0);
    const comboMult = 1 + (player.combo - 1) * 0.12;
    let   hitAny  = false;

    for (const enemy of this.game.enemies) {
      if (!enemy.alive) continue;
      const d = player.distanceTo(enemy);
      if (d > range) continue;
      const a     = Math.atan2(enemy.y - player.y, enemy.x - player.x);
      const diff  = Math.abs(((a - player.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff > arc * 0.5) continue;

      const isCrit  = chance(player.critChance);
      let   damage  = player.damage * comboMult;
      if (isCrit) damage *= CONFIG.CRIT_MULTIPLIER;
      damage = Math.round(damage * (0.85 + Math.random() * 0.3));

      const actual = enemy.takeDamage(damage, player);
      if (actual > 0) {
        hitAny = true;
        this._spawnDmgNumber(enemy.x, enemy.y, actual, isCrit);
        this.game.particles.hitSpark(enemy.x, enemy.y);
        if (isCrit) { this.game.particles.explosion(enemy.x, enemy.y, 0.4); bus.emit(EV.SFX, 'crit', 0.6); }
        bus.emit(EV.HIT, { attacker: player, target: enemy, damage: actual, crit: isCrit });
        bus.emit(EV.LOG, `Hit ${enemy.type.name} for ${actual}${isCrit ? ' CRIT!' : ''}`, isCrit ? 'warning' : 'damage');

        if (!enemy.alive) this._handleKill(enemy, player);
      }
    }

    if (hitAny) this.game.camera.shake(isCrit ? 5 : 2, 0.1);
  }

  // ─── Player shoot ────────────────────────────────
  processPlayerShoot(player, targetX, targetY) {
    const weapon = player.equipment.weapon;
    if (!weapon) {
      // Fist gun / default
      return this._fireProjectile(player, targetX, targetY, {
        damage: Math.round(player.damage * 0.8), speed: 600, color: '#00f5ff',
        type: 'bullet', fireRate: 0.3, epCost: 3,
      });
    }
    return this._fireProjectile(player, targetX, targetY, weapon);
  }

  _fireProjectile(shooter, tx, ty, weaponData) {
    if (!shooter.shoot(this.projectiles, tx, ty, weaponData)) return false;

    const angle = Math.atan2(ty - shooter.y, tx - shooter.x);
    const spd   = weaponData.speed || 600;
    const spread = weaponData.spread || 0;
    const count  = weaponData.projectileCount || 1;

    for (let i = 0; i < count; i++) {
      const a  = angle + (Math.random() - 0.5) * spread + (i - (count-1)/2) * (spread * 0.5);
      const proj = new Projectile(
        shooter.x, shooter.y,
        Math.cos(a) * spd, Math.sin(a) * spd,
        weaponData.damage, shooter,
        {
          color:     weaponData.color    || '#ffee00',
          type:      weaponData.projType || 'bullet',
          lifetime:  weaponData.range    ? weaponData.range / spd : 1.2,
          pierce:    weaponData.pierce   || 0,
          explosive: weaponData.explosive|| false,
          homing:    weaponData.homing   || false,
          w: weaponData.projSize || 6, h: weaponData.projSize || 6,
        }
      );
      proj.addTag('player_projectile');
      if (proj.homing) proj.homingTarget = this._nearestEnemy(shooter);
      this.projectiles.push(proj);
    }

    // Muzzle flash
    this.game.particles.muzzleFlash(shooter.x + Math.cos(angle)*20, shooter.y + Math.sin(angle)*20, angle);
    return true;
  }

  _nearestEnemy(from) {
    let best = null, bestDist = Infinity;
    for (const e of this.game.enemies) {
      if (!e.alive) continue;
      const d = from.distanceTo(e);
      if (d < bestDist) { bestDist = d; best = e; }
    }
    return best;
  }

  // ─── Update projectiles ──────────────────────────
  update(dt) {
    const tileMap = this.game.tileMap;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.update(dt, tileMap, this.game.enemies);

      if (!proj.alive) {
        if (proj.explosive) {
          this._handleExplosion(proj);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      // Player projectile vs enemies
      if (proj.hasTag('player_projectile')) {
        for (const enemy of this.game.enemies) {
          if (!enemy.alive) continue;
          if (!circleOverlap(proj.x, proj.y, proj.w, enemy.x, enemy.y, enemy.w * 0.45)) continue;

          const isCrit = chance(this.game.player.critChance);
          let dmg = proj.damage * (isCrit ? CONFIG.CRIT_MULTIPLIER : 1);
          dmg = Math.round(dmg * (0.85 + Math.random() * 0.3));
          const actual = enemy.takeDamage(dmg, this.game.player);
          if (actual > 0) {
            this._spawnDmgNumber(enemy.x, enemy.y, actual, isCrit);
            this.game.particles.hitSpark(proj.x, proj.y, 6);
            if (isCrit) this.game.particles.explosion(proj.x, proj.y, 0.3);
            bus.emit(EV.HIT, { attacker: this.game.player, target: enemy, damage: actual, crit: isCrit });
            if (!enemy.alive) this._handleKill(enemy, this.game.player);
          }
          if (proj.pierce <= proj.pierceCount) { proj.alive = false; break; }
          proj.pierceCount++;
        }
      }

      // Enemy projectile vs player
      if (proj.hasTag('enemy_projectile')) {
        const p = this.game.player;
        if (!p.alive) continue;
        if (circleOverlap(proj.x, proj.y, proj.w, p.x, p.y, p.w * 0.45)) {
          const actual = p.takeDamage(proj.damage, proj.owner);
          if (actual > 0) {
            this._spawnDmgNumber(p.x, p.y, actual, false, 'player');
            this.game.particles.blood(p.x, p.y, 6);
            this.game.camera.shake(4, 0.15);
          }
          proj.alive = false;
        }
      }
    }

    // Update damage numbers
    for (let i = this._dmgNumbers.length - 1; i >= 0; i--) {
      this._dmgNumbers[i].elapsed += dt;
      this._dmgNumbers[i].y -= 40 * dt;
      if (this._dmgNumbers[i].elapsed > 0.9) this._dmgNumbers.splice(i, 1);
    }
  }

  _handleExplosion(proj) {
    const radius = proj.explosionRadius || 80;
    this.game.particles.explosion(proj.x, proj.y, radius / 60);
    this.game.camera.shake(8, 0.3);
    bus.emit(EV.SFX, 'explosion', 0.8);
    const targets = proj.hasTag('player_projectile') ? this.game.enemies : [this.game.player];
    for (const t of targets) {
      if (!t.alive) continue;
      const d = t.distanceTo ? t.distanceTo({ x: proj.x, y: proj.y }) : Math.hypot(t.x - proj.x, t.y - proj.y);
      if (d < radius) {
        const falloff = 1 - d / radius;
        const dmg = Math.round(proj.damage * 1.5 * falloff);
        t.takeDamage(dmg, proj.owner);
        if (t.alive === false && t.hasTag?.('enemy')) this._handleKill(t, proj.owner);
      }
    }
  }

  _handleKill(enemy, killer) {
    this.game.particles.explosion(enemy.x, enemy.y, 0.6);
    bus.emit(EV.SFX, 'explosion', 0.4);
    bus.emit(EV.KILL, { killer, victim: enemy });
    bus.emit(EV.LOG, `${enemy.type.name} eliminated`, 'info');

    // XP reward
    const player = this.game.player;
    const xp = enemy.xpValue;
    player.gainXP(xp);
    bus.emit(EV.LOG, `+${xp} XP`, 'xp');

    // Credit drop (chance)
    if (chance(0.6)) {
      const credits = enemy.creditDrop;
      player.addCredits(credits);
      bus.emit(EV.LOG, `+¢${credits}`, 'xp');
    }

    // Loot drop
    this._dropLoot(enemy);

    // Quest check
    this.game.quests?.onEnemyKill(enemy);
    this.game.factions?.onEnemyKill(enemy, killer);
  }

  _dropLoot(enemy) {
    if (!chance(0.25)) return;
    // Simple item spawn (handled by world system)
    bus.emit('world:item_spawn', {
      x: enemy.x + (Math.random() - 0.5) * 20,
      y: enemy.y + (Math.random() - 0.5) * 20,
      type: 'random',
    });
  }

  _spawnDmgNumber(x, y, value, crit = false, forWho = 'enemy') {
    this._dmgNumbers.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y - 20,
      value, crit, elapsed: 0, forWho,
    });
  }

  drawDamageNumbers(ctx, cam, sw, sh) {
    for (const d of this._dmgNumbers) {
      const { x: sx, y: sy } = cam.worldToScreen(d.x, d.y, sw, sh);
      const alpha = 1 - d.elapsed / 0.9;
      const scale = d.crit ? 1.4 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font        = `bold ${Math.round(14 * scale)}px monospace`;
      ctx.textAlign   = 'center';
      ctx.fillStyle   = d.crit ? '#ffee00' : d.forWho === 'player' ? '#ff3366' : '#ffffff';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur  = d.crit ? 12 : 6;
      ctx.fillText(d.crit ? `CRIT ${d.value}!` : String(d.value), sx, sy);
      ctx.shadowBlur  = 0;
      ctx.restore();
    }
  }
}
