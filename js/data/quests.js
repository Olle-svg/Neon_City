// ═══════════════════════════════════════════════════════
//  Quest Database
// ═══════════════════════════════════════════════════════

export const QUESTS = [
  // ─── Intro chain ─────────────────────────────────
  {
    id:   'intro_01',
    name: 'Welcome to the Sprawl',
    type: 'story',
    description: 'You woke up broke with a bounty on your head. Start by eliminating some local gangers.',
    objectives: [
      { type: 'kill', enemyType: 'street_punk', required: 3, current: 0, description: 'Eliminate Street Punks' },
    ],
    reward: { xp: 100, credits: 200 },
    nextQuest: 'intro_02',
  },
  {
    id:   'intro_02',
    name: 'Digital Footprint',
    type: 'story',
    description: 'A contact says the Vipers have data on you. Hack a terminal to find out what they know.',
    objectives: [
      { type: 'hack', required: 1, current: 0, description: 'Hack a terminal' },
    ],
    reward: { xp: 150, credits: 350, item: { id: 'smg_viper', name: 'Viper SMG', icon: '🔫', type: 'weapon', slot: 'weapon', rarity: 'uncommon', damage: 12, speed: 550, fireRate: 0.12, epCost: 3, spread: 0.1, projType: 'bullet', projSize: 4, color: '#ff9900', value: 600 } },
    nextQuest: 'intro_03',
  },
  {
    id:   'intro_03',
    name: 'Reach the Iron Docks',
    type: 'story',
    description: 'Your contact is hiding in the Iron Docks. Get there and establish trust.',
    objectives: [
      { type: 'reach', districtId: 'docks', required: 1, current: 0, description: 'Reach Iron Docks district' },
      { type: 'kill', enemyType: 'skull_rider', required: 2, current: 0, description: 'Eliminate Skull Riders' },
    ],
    reward: { xp: 250, credits: 600, skillPoints: 1 },
    nextQuest: 'main_01',
  },

  // ─── Main story ───────────────────────────────────
  {
    id:   'main_01',
    name: 'Enemy of My Enemy',
    type: 'story',
    description: 'NeOTek has a server vault with data worth millions. Clear their guards and hack it.',
    objectives: [
      { type: 'kill', enemyType: 'neotek_guard', required: 8, current: 0, description: 'Eliminate NeOTek Guards' },
      { type: 'hack', required: 2, current: 0, description: 'Hack NeOTek terminals' },
    ],
    reward: { xp: 400, credits: 1500, skillPoints: 1 },
    nextQuest: 'main_02',
  },
  {
    id:   'main_02',
    name: 'Snake Hunt',
    type: 'story',
    description: 'The Viper Queen has surfaced. Take her down to consolidate power in the Sprawl.',
    objectives: [
      { type: 'kill', enemyType: 'viper_queen', required: 1, current: 0, description: 'Defeat the Viper Queen' },
    ],
    reward: { xp: 800, credits: 3000, skillPoints: 2 },
    nextQuest: 'main_03',
  },
  {
    id:   'main_03',
    name: 'Corporate Reckoning',
    type: 'story',
    description: 'NeOTek\'s Director is the one who placed the bounty on you. End this.',
    objectives: [
      { type: 'kill', enemyType: 'neotek_director', required: 1, current: 0, description: 'Defeat NeOTek Director' },
    ],
    reward: { xp: 2000, credits: 10000, skillPoints: 3 },
    nextQuest: null,
  },

  // ─── Side quests ──────────────────────────────────
  {
    id:   'side_bounty_01',
    name: 'Ganger Cull',
    type: 'bounty',
    description: 'The residents of the Sprawl need the streets cleared of gang activity.',
    objectives: [
      { type: 'kill', enemyType: 'gang_enforcer', required: 5, current: 0, description: 'Eliminate Gang Enforcers' },
    ],
    reward: { xp: 200, credits: 500 },
    nextQuest: null,
  },
  {
    id:   'side_bounty_02',
    name: 'Drone Dismantler',
    type: 'bounty',
    description: 'NeOTek security drones are terrorising civilians. Destroy them.',
    objectives: [
      { type: 'kill', enemyType: 'security_drone', required: 6, current: 0, description: 'Destroy Security Drones' },
    ],
    reward: { xp: 250, credits: 700 },
    nextQuest: null,
  },
  {
    id:   'side_hacker_01',
    name: 'Ghost in the Machine',
    type: 'hacking',
    description: 'Ghost Net wants data from multiple NeOTek terminals. Prove your skills.',
    objectives: [
      { type: 'hack', required: 3, current: 0, description: 'Hack 3 terminals' },
    ],
    reward: { xp: 300, credits: 800, skillPoints: 1 },
    nextQuest: null,
  },
  {
    id:   'side_patrol_01',
    name: 'City Watch Menace',
    type: 'elimination',
    description: 'The Watch has been shaking down everyone. Time to push back.',
    objectives: [
      { type: 'kill', enemyType: 'city_watch_officer', required: 4, current: 0, description: 'Eliminate City Watch Officers' },
    ],
    reward: { xp: 220, credits: 600 },
    nextQuest: null,
  },
  {
    id:   'side_elite_01',
    name: 'Juggernaut Protocol',
    type: 'elimination',
    description: 'A Cyber Juggernaut is tearing through the Docks. One runner versus one machine.',
    objectives: [
      { type: 'kill', enemyType: 'cyber_juggernaut', required: 1, current: 0, description: 'Destroy the Cyber Juggernaut' },
    ],
    reward: { xp: 600, credits: 2000, skillPoints: 1 },
    nextQuest: null,
  },
];
