// ═══════════════════════════════════════════════════════
//  Enemy type database
// ═══════════════════════════════════════════════════════

export const ENEMY_TYPES = {
  street_punk: {
    id: 'street_punk', name: 'Street Punk',
    hp: 40, armor: 0, damage: 10, speed: 140,
    sightRange: 240, attackRange: 55, attackCooldown: 1.4,
    isRanged: false, color: '#ff3366', shape: 'humanoid',
    xpValue: 15, minCredits: 5, maxCredits: 20,
    lootTable: 'common', faction: 'viper_syndicate',
  },
  gang_enforcer: {
    id: 'gang_enforcer', name: 'Gang Enforcer',
    hp: 80, armor: 4, damage: 16, speed: 120,
    sightRange: 280, attackRange: 60, attackCooldown: 1.1,
    isRanged: false, color: '#ff6600', shape: 'humanoid',
    xpValue: 30, minCredits: 15, maxCredits: 45,
    lootTable: 'uncommon', faction: 'viper_syndicate',
  },
  neotek_guard: {
    id: 'neotek_guard', name: 'NeOTek Guard',
    hp: 70, armor: 8, damage: 14, speed: 110,
    sightRange: 320, attackRange: 350, attackCooldown: 0.9,
    isRanged: true, projectileType: 'bullet', color: '#00aaff', shape: 'humanoid',
    xpValue: 28, minCredits: 20, maxCredits: 50,
    lootTable: 'uncommon', faction: 'neotek_corp',
  },
  security_drone: {
    id: 'security_drone', name: 'Security Drone',
    hp: 50, armor: 2, damage: 12, speed: 160,
    sightRange: 350, attackRange: 400, attackCooldown: 0.7,
    isRanged: true, projectileType: 'laser', color: '#00f5ff', shape: 'drone',
    xpValue: 25, minCredits: 10, maxCredits: 30,
    lootTable: 'tech', faction: 'neotek_corp',
  },
  cyber_hound: {
    id: 'cyber_hound', name: 'Cyber Hound',
    hp: 55, armor: 3, damage: 18, speed: 200,
    sightRange: 300, attackRange: 50, attackCooldown: 0.8,
    isRanged: false, color: '#ff9900', shape: 'humanoid',
    xpValue: 22, minCredits: 8, maxCredits: 25,
    lootTable: 'common', faction: 'iron_skulls',
  },
  skull_rider: {
    id: 'skull_rider', name: 'Skull Rider',
    hp: 90, armor: 5, damage: 20, speed: 170,
    sightRange: 280, attackRange: 380, attackCooldown: 1.0,
    isRanged: true, projectileType: 'bullet', color: '#ff4400', shape: 'humanoid',
    xpValue: 40, minCredits: 25, maxCredits: 60,
    lootTable: 'uncommon', faction: 'iron_skulls',
  },
  city_watch_officer: {
    id: 'city_watch_officer', name: 'City Watch Officer',
    hp: 75, armor: 10, damage: 16, speed: 130,
    sightRange: 300, attackRange: 340, attackCooldown: 1.0,
    isRanged: true, projectileType: 'bullet', color: '#ffee00', shape: 'humanoid',
    xpValue: 35, minCredits: 30, maxCredits: 70,
    lootTable: 'police', faction: 'city_watch',
  },
  ghost_net_agent: {
    id: 'ghost_net_agent', name: 'Ghost Net Agent',
    hp: 65, armor: 2, damage: 22, speed: 180,
    sightRange: 260, attackRange: 70, attackCooldown: 0.9,
    isRanged: false, color: '#cc00ff', shape: 'humanoid',
    xpValue: 45, minCredits: 40, maxCredits: 90,
    lootTable: 'rare', faction: 'ghost_net',
  },
  // Elites
  cyber_juggernaut: {
    id: 'cyber_juggernaut', name: 'CYBER JUGGERNAUT',
    hp: 300, armor: 20, damage: 35, speed: 90,
    sightRange: 320, attackRange: 80, attackCooldown: 1.5,
    isRanged: false, color: '#ff0000', shape: 'tank',
    xpValue: 120, minCredits: 100, maxCredits: 250,
    lootTable: 'elite', faction: 'neotek_corp',
  },
  // Bosses
  viper_queen: {
    id: 'viper_queen', name: 'VIPER QUEEN',
    hp: 800, armor: 15, damage: 30, speed: 130,
    sightRange: 400, attackRange: 380, attackCooldown: 0.6,
    isRanged: true, projectileType: 'plasma', color: '#ff0066', shape: 'humanoid',
    xpValue: 500, minCredits: 500, maxCredits: 1200,
    lootTable: 'boss', faction: 'viper_syndicate',
  },
  neotek_director: {
    id: 'neotek_director', name: 'NEOTEK DIRECTOR',
    hp: 1200, armor: 30, damage: 40, speed: 100,
    sightRange: 450, attackRange: 420, attackCooldown: 0.5,
    isRanged: true, projectileType: 'plasma', color: '#0088ff', shape: 'tank',
    xpValue: 800, minCredits: 800, maxCredits: 2000,
    lootTable: 'boss', faction: 'neotek_corp',
  },
};

// District enemy spawn tables
export const DISTRICT_ENEMIES = {
  downtown:     ['neotek_guard', 'security_drone', 'city_watch_officer'],
  slums:        ['street_punk', 'gang_enforcer', 'cyber_hound'],
  techdistrict: ['security_drone', 'ghost_net_agent', 'neotek_guard'],
  docks:        ['skull_rider', 'gang_enforcer', 'street_punk'],
  uptown:       ['city_watch_officer', 'neotek_guard', 'security_drone'],
  undercity:    ['street_punk', 'cyber_hound', 'gang_enforcer', 'skull_rider'],
};

// Boss locations
export const BOSS_SPAWNS = [
  { districtId: 'slums',       type: 'viper_queen',    level: 8 },
  { districtId: 'techdistrict',type: 'neotek_director', level: 10 },
];
