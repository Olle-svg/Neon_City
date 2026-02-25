// ═══════════════════════════════════════════════════════
//  NEON CITY: CHRONICLES — Game Configuration
// ═══════════════════════════════════════════════════════

export const CONFIG = {
  // ── Display ──────────────────────────────────────────
  TARGET_FPS: 60,
  TILE_SIZE: 48,
  WORLD_WIDTH_TILES: 120,
  WORLD_HEIGHT_TILES: 120,

  // ── Player ───────────────────────────────────────────
  PLAYER_BASE_SPEED: 220,       // px/s
  PLAYER_DASH_SPEED: 700,
  PLAYER_DASH_DURATION: 0.18,   // seconds
  PLAYER_DASH_COOLDOWN: 1.2,
  PLAYER_INVINCIBILITY_AFTER_HIT: 0.4,
  PLAYER_BASE_HP: 100,
  PLAYER_BASE_EP: 100,
  PLAYER_HP_REGEN: 2,           // per second out of combat
  PLAYER_EP_REGEN: 8,

  // ── Combat ───────────────────────────────────────────
  MELEE_RANGE: 70,
  CRIT_CHANCE_BASE: 0.08,
  CRIT_MULTIPLIER: 2.4,
  DODGE_CHANCE_BASE: 0.05,
  COMBO_WINDOW: 0.5,            // seconds between hits to keep combo
  COMBO_MAX: 10,

  // ── World generation ─────────────────────────────────
  SEED: Math.floor(Math.random() * 999999),
  DISTRICT_COUNT: 6,
  BUILDING_DENSITY: 0.38,
  LOOT_SPAWN_CHANCE: 0.12,
  ENEMY_SPAWN_DENSITY: 0.006,   // per tile

  // ── Time ─────────────────────────────────────────────
  GAME_MINUTE_REAL_MS: 1500,    // 1 game minute = 1.5 real seconds
  SUNRISE_HOUR: 6,
  SUNSET_HOUR: 20,

  // ── Economy ──────────────────────────────────────────
  STARTING_CREDITS: 500,
  RESPAWN_CREDIT_PENALTY: 0.10, // 10%

  // ── AI ───────────────────────────────────────────────
  ENEMY_SIGHT_RANGE: 280,
  ENEMY_ATTACK_RANGE_MELEE: 60,
  ENEMY_ATTACK_RANGE_RANGED: 380,
  ENEMY_PATROL_SPEED: 80,
  ENEMY_CHASE_SPEED: 160,
  ENEMY_ALERT_DECAY: 0.7,       // per second when player unseen

  // ── Particles ────────────────────────────────────────
  MAX_PARTICLES: 1200,

  // ── Audio ────────────────────────────────────────────
  MUSIC_TRACKS: 4,
  AMBIENT_LAYERS: 3,

  // ── Progression ──────────────────────────────────────
  XP_PER_LEVEL_BASE: 100,
  XP_SCALE_FACTOR: 1.35,
  MAX_LEVEL: 30,
  SKILL_POINTS_PER_LEVEL: 2,
};

// District definitions
export const DISTRICTS = [
  { id: 'downtown',    name: 'DOWNTOWN CORE',   color: '#00f5ff', theme: 'corporate', danger: 1, music: 0 },
  { id: 'slums',       name: 'THE SPRAWL',      color: '#ff6600', theme: 'slums',     danger: 2, music: 1 },
  { id: 'techdistrict',name: 'SILICON GHETTO',  color: '#cc00ff', theme: 'tech',      danger: 2, music: 0 },
  { id: 'docks',       name: 'IRON DOCKS',      color: '#004488', theme: 'industrial',danger: 3, music: 2 },
  { id: 'uptown',      name: 'CRYSTAL HEIGHTS', color: '#ffee00', theme: 'luxury',    danger: 1, music: 3 },
  { id: 'undercity',   name: 'THE UNDERCITY',   color: '#ff0044', theme: 'dark',      danger: 4, music: 1 },
];

// Tile type IDs
export const TILES = {
  VOID: 0, FLOOR: 1, WALL: 2, ROAD: 3, SIDEWALK: 4, WATER: 5,
  DOOR: 6, STAIRS_UP: 7, STAIRS_DOWN: 8, TERMINAL: 9, VENT: 10,
  RUBBLE: 11, FENCE: 12, NEON_SIGN: 13,
};

// Colour palette for tiles
export const TILE_COLORS = {
  [TILES.VOID]:       '#000000',
  [TILES.FLOOR]:      '#0d1520',
  [TILES.WALL]:       '#1a2535',
  [TILES.ROAD]:       '#0a0f18',
  [TILES.SIDEWALK]:   '#111820',
  [TILES.WATER]:      '#001428',
  [TILES.DOOR]:       '#334466',
  [TILES.STAIRS_UP]:  '#223344',
  [TILES.STAIRS_DOWN]:'#223344',
  [TILES.TERMINAL]:   '#003344',
  [TILES.VENT]:       '#1a1a2a',
  [TILES.RUBBLE]:     '#2a1a0a',
  [TILES.FENCE]:      '#1a2030',
  [TILES.NEON_SIGN]:  '#ff00aa',
};
