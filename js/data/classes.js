// ═══════════════════════════════════════════════════════
//  Classes — Playable character class definitions
// ═══════════════════════════════════════════════════════
import { CONFIG } from '../config.js';

export const CLASSES = [
  {
    id:    'street_samurai',
    name:  'STREET SAMURAI',
    role:  'Warrior',
    icon:  '⚔',
    color: '#ff3366',
    lore:  'Chrome-edged blades and reinforced tendons. You are the perfect weapon. Fast, brutal, and terrifyingly precise. Corporate kill teams fear your name.',

    hpBonus:    50,
    epBonus:    20,
    armorBase:  8,
    damageBase: 22,
    speedMult:  1.1,
    critBonus:  0.05,
    dodgeBonus: 0.04,
    startingSkillPoints: 3,

    startingAbilities: [
      {
        id:       'blade_storm',
        name:     'BLADE STORM',
        icon:     '🌀',
        epCost:   25,
        cooldown: 6,
        sfx:      'hit',
        description: 'Spin-attack dealing 180% damage to all nearby enemies',
        effect: (player, targets, tileMap, particles) => {
          if (!targets) return;
          for (const e of targets) {
            if (!e.alive) continue;
            if (player.distanceTo(e) > 100) continue;
            const dmg = Math.round(player.damage * 1.8);
            e.takeDamage(dmg, player);
            particles?.hitSpark(e.x, e.y, 12);
          }
          particles?.explosion(player.x, player.y, 0.8);
        }
      },
      {
        id:       'adrenaline_rush',
        name:     'ADRENALINE',
        icon:     '💉',
        epCost:   30,
        cooldown: 12,
        sfx:      'heal',
        description: 'Burst of speed and regeneration for 5 seconds',
        effect: (player) => {
          player.addStatus('regen', 5, 15);
          player.addStatus('haste', 5, 0.4);
        }
      },
      {
        id:       'counter_strike',
        name:     'COUNTER',
        icon:     '🛡',
        epCost:   20,
        cooldown: 8,
        sfx:      'dodge',
        description: 'Parry — next melee hit is reflected',
        effect: (player) => { player.addStatus('parry', 2, 1); }
      },
    ]
  },
  {
    id:    'netrunner',
    name:  'NETRUNNER',
    role:  'Hacker',
    icon:  '💻',
    color: '#00f5ff',
    lore:  'The city is just data. You see the code behind the neon, the exploits in the concrete. Every terminal is a weapon, every node a potential ally.',

    hpBonus:    0,
    epBonus:    80,
    armorBase:  2,
    damageBase: 14,
    speedMult:  0.95,
    critBonus:  0.02,
    dodgeBonus: 0.06,
    startingSkillPoints: 4,

    startingAbilities: [
      {
        id:       'ice_pick',
        name:     'ICE PICK',
        icon:     '🔓',
        epCost:   15,
        cooldown: 3,
        sfx:      'hack',
        description: 'Disable nearest enemy\'s cybernetics for 3s (stun)',
        effect: (player, targets) => {
          if (!targets || !targets.length) return;
          let nearest = null, bestDist = Infinity;
          for (const t of targets) {
            if (!t.alive) continue;
            const d = player.distanceTo(t);
            if (d < bestDist && d < 350) { bestDist = d; nearest = t; }
          }
          if (nearest) { nearest.addStatus?.('stun', 3, 1); nearest._hitFlash = 1; }
        }
      },
      {
        id:       'system_crash',
        name:     'SYS CRASH',
        icon:     '💥',
        epCost:   40,
        cooldown: 15,
        sfx:      'explosion',
        description: 'Overload all electronic enemies in range (area stun + damage)',
        effect: (player, targets, tileMap, particles) => {
          if (!targets) return;
          for (const t of targets) {
            if (!t.alive) continue;
            if (player.distanceTo(t) > 250) continue;
            t.takeDamage(Math.round(player.damage * 2.5), player);
            t.addStatus?.('stun', 2, 1);
          }
          particles?.electricArc(player.x, player.y, 20);
        }
      },
      {
        id:       'ghost_protocol',
        name:     'GHOST',
        icon:     '👻',
        epCost:   25,
        cooldown: 10,
        sfx:      'dodge',
        description: 'Enter stealth mode for 6 seconds',
        effect: (player) => { player.isHidden = true; player.addStatus('stealth', 6, 1); }
      },
    ]
  },
  {
    id:    'heavy_enforcer',
    name:  'HEAVY ENFORCER',
    role:  'Tank',
    icon:  '🛡',
    color: '#ff9900',
    lore:  'You are a walking fortress. Augmented skeleton, sub-dermal plating, and enough firepower to level a city block. You don\'t dodge — you endure.',

    hpBonus:    120,
    epBonus:    10,
    armorBase:  20,
    damageBase: 18,
    speedMult:  0.8,
    critBonus:  0.02,
    dodgeBonus: 0.02,
    startingSkillPoints: 2,

    startingAbilities: [
      {
        id:       'fortress_mode',
        name:     'FORTRESS',
        icon:     '🏰',
        epCost:   30,
        cooldown: 20,
        sfx:      'hit',
        description: 'Become immune to damage for 3 seconds',
        effect: (player) => { player.invincibilityTimer = 3; player.addStatus('shield', 3, 1); }
      },
      {
        id:       'ground_pound',
        name:     'GROUND POUND',
        icon:     '👊',
        epCost:   35,
        cooldown: 8,
        sfx:      'explosion',
        description: 'Slam the ground, knocking back and damaging nearby enemies',
        effect: (player, targets, tileMap, particles) => {
          if (!targets) return;
          for (const t of targets) {
            if (!t.alive || player.distanceTo(t) > 150) continue;
            t.takeDamage(Math.round(player.damage * 2), player);
            const ang = Math.atan2(t.y - player.y, t.x - player.x);
            t.vx = Math.cos(ang) * 300; t.vy = Math.sin(ang) * 300;
          }
          particles?.explosion(player.x, player.y, 1.5);
        }
      },
      {
        id:       'berserker_rage',
        name:     'BERSERK',
        icon:     '💢',
        epCost:   20,
        cooldown: 15,
        sfx:      'hit',
        description: 'Low HP triggers massive damage boost (scales inversely with HP)',
        effect: (player) => {
          const mult = 1 + (1 - player.hpPercent) * 2;
          player.addStatus('berserk', 8, mult);
        }
      },
    ]
  },
  {
    id:    'ghost_operative',
    name:  'GHOST OPERATIVE',
    role:  'Assassin',
    icon:  '🕶',
    color: '#cc00ff',
    lore:  'Silence is your weapon. You were trained by Ghost Net — the most feared spy network in the undercity. They think they killed you. They were wrong.',

    hpBonus:    -10,
    epBonus:    40,
    armorBase:  3,
    damageBase: 20,
    speedMult:  1.2,
    critBonus:  0.15,
    dodgeBonus: 0.12,
    startingSkillPoints: 3,

    startingAbilities: [
      {
        id:       'shadow_step',
        name:     'SHADOW STEP',
        icon:     '🌑',
        epCost:   20,
        cooldown: 5,
        sfx:      'dodge',
        description: 'Teleport behind nearest enemy + deal 200% crit damage',
        effect: (player, targets, tileMap, particles) => {
          if (!targets?.length) return;
          let nearest = null, bestDist = 400;
          for (const t of targets) {
            if (!t.alive) continue;
            const d = player.distanceTo(t);
            if (d < bestDist) { bestDist = d; nearest = t; }
          }
          if (!nearest) return;
          const ang = Math.atan2(nearest.y - player.x, nearest.x - player.x);
          player.x = nearest.x - Math.cos(ang) * 35;
          player.y = nearest.y - Math.sin(ang) * 35;
          nearest.takeDamage(Math.round(player.damage * 3), player);
          particles?.neonTrail(player.x, player.y, 180, 0, 255);
        }
      },
      {
        id:       'smoke_bomb',
        name:     'SMOKE BOMB',
        icon:     '💨',
        epCost:   15,
        cooldown: 8,
        sfx:      'dodge',
        description: 'Deploy smoke cover — enemies lose sight for 5s',
        effect: (player, targets, tileMap, particles) => {
          player.isHidden = true;
          for (const t of targets || []) { if (player.distanceTo(t) < 200) t.alertLevel = Math.max(0, t.alertLevel - 1.5); }
          particles?.smoke(player.x, player.y, 20);
        }
      },
      {
        id:       'execute',
        name:     'EXECUTE',
        icon:     '☠',
        epCost:   30,
        cooldown: 12,
        sfx:      'crit',
        description: 'Instant kill any enemy below 25% HP',
        effect: (player, targets) => {
          if (!targets) return;
          let nearest = null, bestDist = 120;
          for (const t of targets) {
            if (!t.alive || t.hpPercent > 0.25) continue;
            const d = player.distanceTo(t);
            if (d < bestDist) { bestDist = d; nearest = t; }
          }
          if (nearest) { nearest.hp = 0; nearest.alive = false; }
        }
      },
    ]
  },
];
