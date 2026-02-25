// ═══════════════════════════════════════════════════════
//  SkillSystem — Skill trees, unlocking, passive/active effects
// ═══════════════════════════════════════════════════════
import { bus, EV } from '../engine/EventBus.js';

export class SkillSystem {
  constructor(game, skillData) {
    this.game       = game;
    this.skillData  = skillData;  // from data/skills.js
    this.unlockedSkills = new Set();
    this._passives = {};
    this._activeOverrides = {};

    // Bind events
    bus.on(EV.PLAYER_LEVEL_UP, () => this._onLevelUp(), this);
  }

  canUnlock(skillId) {
    const skill = this._findSkill(skillId);
    if (!skill) return false;
    if (this.unlockedSkills.has(skillId)) return false;
    if (this.game.player.skillPoints < skill.cost) return false;
    // Check prerequisites
    if (skill.requires && !skill.requires.every(r => this.unlockedSkills.has(r))) return false;
    return true;
  }

  unlock(skillId) {
    if (!this.canUnlock(skillId)) return false;
    const skill = this._findSkill(skillId);
    if (!skill) return false;
    this.game.player.skillPoints -= skill.cost;
    this.unlockedSkills.add(skillId);
    this._applySkill(skill);
    bus.emit(EV.LOG,  `Skill unlocked: ${skill.name}`, 'xp');
    bus.emit(EV.SFX,  'levelUp', 0.5);
    bus.emit('skills:unlocked', skillId);
    return true;
  }

  _findSkill(id) {
    for (const tree of Object.values(this.skillData)) {
      for (const tier of tree.tiers) {
        const s = tier.skills.find(s => s.id === id);
        if (s) return s;
      }
    }
    return null;
  }

  _applySkill(skill) {
    const p = this.game.player;
    if (!skill.passive) return;  // Active skills handled elsewhere
    const { stat, add, mult } = skill.passive;
    if (stat === 'maxHp')     { p.maxHp += add || 0; p.hp = Math.min(p.hp + (add||0), p.maxHp); }
    if (stat === 'maxEp')     { p.maxEp += add || 0; p.ep = Math.min(p.ep + (add||0), p.maxEp); }
    if (stat === 'damage')    { p.damage = Math.round(p.damage * (mult || 1) + (add || 0)); }
    if (stat === 'speed')     { p.speed  = Math.round(p.speed  * (mult || 1) + (add || 0)); }
    if (stat === 'crit')      { p.critChance += add || 0; }
    if (stat === 'dodge')     { p.dodgeChance += add || 0; }
    if (stat === 'armor')     { p.armor += add || 0; }
    if (stat === 'hpRegen')   { p.hpRegen += add || 0; }
    if (stat === 'epRegen')   { p.epRegen += add || 0; }
    if (stat === 'abilitySlot') {
      // Unlock new ability
      const ab = skill.passive.ability;
      if (ab && !p.abilities.find(a => a.id === ab.id)) p.abilities.push(ab);
    }
  }

  has(skillId) { return this.unlockedSkills.has(skillId); }

  /** Check passives active for gameplay modifiers */
  getModifier(key) {
    let val = 0;
    for (const id of this.unlockedSkills) {
      const skill = this._findSkill(id);
      if (skill?.modifiers?.[key]) val += skill.modifiers[key];
    }
    return val;
  }

  _onLevelUp() {
    // Some skills automatically improve on level up
    const p = this.game.player;
    if (this.has('battle_hardened')) { p.maxHp += 5; p.hp = Math.min(p.hp + 5, p.maxHp); }
    if (this.has('neural_efficiency')) p.epRegen += 0.5;
  }

  /** Build skill tree UI data for rendering */
  getTreeData() {
    return Object.entries(this.skillData).map(([treeKey, tree]) => ({
      key:   treeKey,
      name:  tree.name,
      color: tree.color,
      tiers: tree.tiers.map(tier => ({
        level: tier.level,
        skills: tier.skills.map(s => ({
          ...s,
          unlocked:  this.unlockedSkills.has(s.id),
          available: this.canUnlock(s.id),
          locked:    !this.canUnlock(s.id) && !this.unlockedSkills.has(s.id),
        }))
      }))
    }));
  }
}
