// ═══════════════════════════════════════════════════════
//  Skill Trees — Three branches for all classes
// ═══════════════════════════════════════════════════════

export const SKILL_TREES = {

  // ── COMBAT TREE ──────────────────────────────────
  combat: {
    name:  'COMBAT',
    color: '#ff3366',
    tiers: [
      {
        level: 1,
        skills: [
          {
            id: 'iron_fists', name: 'Iron Fists', icon: '👊', cost: 1,
            description: '+20% melee damage',
            passive: { stat: 'damage', add: 5 },
            modifiers: { meleeDamage: 0.2 },
          },
          {
            id: 'battle_hardened', name: 'Battle Hardened', icon: '🛡', cost: 1,
            description: '+15 max HP, HP bonus on level up',
            passive: { stat: 'maxHp', add: 15 },
          },
          {
            id: 'quick_draw', name: 'Quick Draw', icon: '🔫', cost: 1,
            description: '-20% weapon fire rate cooldown',
            modifiers: { fireCooldownMult: -0.2 },
          },
        ]
      },
      {
        level: 3,
        skills: [
          {
            id: 'blade_mastery', name: 'Blade Mastery', icon: '⚔', cost: 2,
            requires: ['iron_fists'],
            description: '+15% melee damage, +8% crit chance',
            passive: { stat: 'damage', add: 8 },
            modifiers: { meleeDamage: 0.15, critChance: 0.08 },
          },
          {
            id: 'armor_plating', name: 'Armor Plating', icon: '🦺', cost: 2,
            requires: ['battle_hardened'],
            description: '+10 armor, +30 max HP',
            passive: { stat: 'armor', add: 10 },
          },
          {
            id: 'gunslinger', name: 'Gunslinger', icon: '🎯', cost: 2,
            requires: ['quick_draw'],
            description: '+25% ranged damage, double projectile speed',
            modifiers: { rangedDamage: 0.25, projSpeedMult: 1.25 },
          },
        ]
      },
      {
        level: 6,
        skills: [
          {
            id: 'berserker', name: 'Berserker', icon: '💢', cost: 3,
            requires: ['blade_mastery'],
            description: 'Damage scales with missing HP (up to +80%)',
            modifiers: { berserkScaling: true },
          },
          {
            id: 'war_machine', name: 'War Machine', icon: '⚙', cost: 3,
            requires: ['armor_plating', 'gunslinger'],
            description: '+20 armor, +20% all damage, +50 HP',
            passive: { stat: 'armor', add: 20 },
            modifiers: { allDamage: 0.2 },
          },
        ]
      },
    ]
  },

  // ── TECH TREE ─────────────────────────────────────
  tech: {
    name:  'TECH',
    color: '#00f5ff',
    tiers: [
      {
        level: 1,
        skills: [
          {
            id: 'overclock', name: 'Overclock', icon: '⚡', cost: 1,
            description: '+20 max EP, +3 EP regen/s',
            passive: { stat: 'maxEp', add: 20 },
          },
          {
            id: 'fast_hack', name: 'Fast Hack', icon: '💻', cost: 1,
            description: 'Hacking timeout +15s, 10% cheaper hack sequences',
            modifiers: { hackTimeout: 15, hackDiscount: 0.1 },
          },
          {
            id: 'drone_affinity', name: 'Drone Affinity', icon: '🚁', cost: 1,
            description: '+15% damage vs drones, disable drones on melee',
            modifiers: { vsDroneDamage: 0.15 },
          },
        ]
      },
      {
        level: 3,
        skills: [
          {
            id: 'neural_efficiency', name: 'Neural Efficiency', icon: '🧠', cost: 2,
            requires: ['overclock'],
            description: '+30 max EP, +5 EP regen — level up bonus',
            passive: { stat: 'maxEp', add: 30 },
          },
          {
            id: 'zero_day', name: 'Zero Day', icon: '🔓', cost: 2,
            requires: ['fast_hack'],
            description: 'Hacked terminals give double rewards',
            modifiers: { hackRewardMult: 2 },
          },
          {
            id: 'emp_blast', name: 'EMP Blast', icon: '💥', cost: 2,
            requires: ['drone_affinity'],
            description: 'New ability: EMP — stuns all electronic enemies in 200px radius',
            passive: {
              stat: 'abilitySlot',
              ability: {
                id: 'emp_blast', name: 'EMP BLAST', icon: '💥', epCost: 30, cooldown: 14, sfx: 'explosion',
                effect: (player, targets, tileMap, particles) => {
                  for (const t of targets || []) {
                    if (!t.alive || player.distanceTo(t) > 200) continue;
                    t.addStatus?.('stun', 3, 1);
                    t._hitFlash = 1;
                  }
                  particles?.electricArc(player.x, player.y, 25);
                }
              }
            },
          },
        ]
      },
      {
        level: 6,
        skills: [
          {
            id: 'godmode_protocol', name: 'GOD MODE', icon: '👾', cost: 4,
            requires: ['neural_efficiency', 'zero_day'],
            description: 'Abilities cost 40% less EP; cooldowns reduced by 30%',
            modifiers: { abilityCostMult: -0.4, abilityCooldownMult: -0.3 },
          },
        ]
      }
    ]
  },

  // ── NEURAL TREE ───────────────────────────────────
  neural: {
    name:  'NEURAL',
    color: '#cc00ff',
    tiers: [
      {
        level: 1,
        skills: [
          {
            id: 'shadow_walk', name: 'Shadow Walk', icon: '👻', cost: 1,
            description: 'Moving slowly auto-triggers stealth after 2s of no noise',
            modifiers: { autoStealth: true },
          },
          {
            id: 'predator_sight', name: 'Predator Sight', icon: '👁', cost: 1,
            description: '+40px sight range, see enemy sight cones on minimap',
            modifiers: { sightBonus: 40, minimapEnemyCones: true },
          },
          {
            id: 'nano_regen', name: 'Nano Regen', icon: '🧬', cost: 1,
            description: '+4 HP regen/s out of combat',
            passive: { stat: 'hpRegen', add: 4 },
          },
        ]
      },
      {
        level: 3,
        skills: [
          {
            id: 'phantom', name: 'Phantom', icon: '🌑', cost: 2,
            requires: ['shadow_walk'],
            description: 'First hit from stealth deals 350% damage',
            modifiers: { stealthFirstHitMult: 3.5 },
          },
          {
            id: 'sixth_sense', name: 'Sixth Sense', icon: '🔮', cost: 2,
            requires: ['predator_sight'],
            description: 'Brief warning before being hit (0.3s immunity flash)',
            modifiers: { sixthSense: true },
          },
          {
            id: 'blood_rush', name: 'Blood Rush', icon: '❤', cost: 2,
            requires: ['nano_regen'],
            description: 'Killing an enemy restores 20% HP',
            modifiers: { killHealPct: 0.2 },
          },
        ]
      },
      {
        level: 6,
        skills: [
          {
            id: 'apex_predator', name: 'APEX PREDATOR', icon: '💀', cost: 4,
            requires: ['phantom', 'blood_rush'],
            description: 'All kills have 40% chance to not trigger combat; +50% crit multiplier',
            modifiers: { silentKillChance: 0.4, critMultBonus: 0.5 },
          },
        ]
      }
    ]
  },
};
