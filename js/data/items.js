// ═══════════════════════════════════════════════════════
//  Item Database
// ═══════════════════════════════════════════════════════

export const ITEMS = [
  // ─── Consumables ──────────────────────────────────
  { id:'medkit_s',  name:'Med-Patch',       icon:'🩹', type:'consumable', rarity:'common',   effect:'heal',   power:30, stackable:true, maxStack:5,  value:40  },
  { id:'medkit_m',  name:'Combat Stim',     icon:'💊', type:'consumable', rarity:'uncommon', effect:'heal',   power:70, stackable:true, maxStack:3,  value:120 },
  { id:'medkit_l',  name:'Neural Syringe',  icon:'💉', type:'consumable', rarity:'rare',     effect:'heal',   power:150,stackable:true, maxStack:2,  value:350 },
  { id:'energy_s',  name:'EP Cell',         icon:'🔋', type:'consumable', rarity:'common',   effect:'energy', power:30, stackable:true, maxStack:5,  value:35  },
  { id:'energy_m',  name:'Power Core',      icon:'⚡', type:'consumable', rarity:'uncommon', effect:'energy', power:60, stackable:true, maxStack:3,  value:100 },

  // ─── Weapons ──────────────────────────────────────
  { id:'pistol_10mm', name:'10mm Pistol',   icon:'🔫', type:'weapon', slot:'weapon', rarity:'common',
    damage:18, speed:500, fireRate:0.35, epCost:4, spread:0.06, projType:'bullet',
    projSize:5, color:'#ffee00', value:200, armor:0 },

  { id:'smg_viper',   name:'Viper SMG',     icon:'🔫', type:'weapon', slot:'weapon', rarity:'uncommon',
    damage:12, speed:550, fireRate:0.12, projectileCount:1, epCost:3, spread:0.1, projType:'bullet',
    projSize:4, color:'#ff9900', value:600, armor:0 },

  { id:'shotgun_sawn',name:'Sawn-Off',      icon:'🪃', type:'weapon', slot:'weapon', rarity:'uncommon',
    damage:25, speed:400, fireRate:0.8, projectileCount:6, epCost:8, spread:0.5, projType:'bullet',
    projSize:4, color:'#ff5500', range:300, value:750, armor:0 },

  { id:'rifle_plasma', name:'Plasma Rifle', icon:'⚡', type:'weapon', slot:'weapon', rarity:'rare',
    damage:45, speed:650, fireRate:0.7, epCost:12, spread:0.02, projType:'plasma',
    projSize:8, color:'#00f5ff', value:2000, armor:0 },

  { id:'sniper_rail',  name:'Rail Sniper',  icon:'🎯', type:'weapon', slot:'weapon', rarity:'epic',
    damage:120, speed:900, fireRate:1.8, epCost:18, spread:0.005, projType:'laser', pierce:2,
    projSize:6, color:'#ff00ff', range:1200, value:5000, armor:0 },

  { id:'launcher_rpg', name:'Micro-RPG',    icon:'💣', type:'weapon', slot:'weapon', rarity:'rare',
    damage:80, speed:400, fireRate:2.5, epCost:25, spread:0.03, projType:'bullet', explosive:true, explosionRadius:100,
    projSize:10, color:'#ff6600', value:3000, armor:0 },

  { id:'pistol_homing',name:'Smart Pistol', icon:'🔫', type:'weapon', slot:'weapon', rarity:'epic',
    damage:30, speed:480, fireRate:0.5, epCost:8, spread:0, projType:'plasma', homing:true,
    projSize:7, color:'#00ff88', value:4500, armor:0 },

  // ─── Armor ────────────────────────────────────────
  { id:'chest_leather', name:'Synth Jacket', icon:'🧥', type:'armor', slot:'chest', rarity:'common',
    armor:6, hpBonus:20, speedBonus:0, value:300 },
  { id:'chest_kevlar',  name:'Kevlar Vest',  icon:'🦺', type:'armor', slot:'chest', rarity:'uncommon',
    armor:14, hpBonus:40, speedBonus:-10, value:800 },
  { id:'chest_nanoweave',name:'Nanoweave',   icon:'🛡', type:'armor', slot:'chest', rarity:'rare',
    armor:22, hpBonus:60, speedBonus:0, value:2200 },
  { id:'chest_titan',   name:'TITAN PLATE',  icon:'⚙', type:'armor', slot:'chest', rarity:'legendary',
    armor:40, hpBonus:100, speedBonus:-20, value:10000 },

  { id:'head_cap',      name:'Street Cap',   icon:'🧢', type:'armor', slot:'head', rarity:'common',
    armor:2, hpBonus:5, value:80 },
  { id:'head_visor',    name:'Tac Visor',    icon:'🥽', type:'armor', slot:'head', rarity:'uncommon',
    armor:5, hpBonus:10, critBonus:0.03, value:400 },
  { id:'head_neuro',    name:'Neuro Helm',   icon:'🪖', type:'armor', slot:'head', rarity:'rare',
    armor:10, hpBonus:20, epBonus:30, value:1800 },

  { id:'boots_run',     name:'Sprint Boots', icon:'👟', type:'armor', slot:'boots', rarity:'uncommon',
    armor:2, speedBonus:30, value:350 },
  { id:'boots_combat',  name:'Combat Boots', icon:'🥾', type:'armor', slot:'boots', rarity:'rare',
    armor:6, speedBonus:15, hpBonus:15, value:900 },

  // ─── Implants ─────────────────────────────────────
  { id:'implant_subdermal', name:'Sub-Dermal Plating', icon:'🔩', type:'implant', slot:'implant1', rarity:'uncommon',
    armor:12, value:1500 },
  { id:'implant_reflex',    name:'Reflex Booster',     icon:'⚡', type:'implant', slot:'implant1', rarity:'rare',
    speedBonus:40, dodgeBonus:0.05, value:3000 },
  { id:'implant_optics',    name:'Combat Optics',      icon:'👁', type:'implant', slot:'implant2', rarity:'rare',
    critBonus:0.08, value:2500 },
  { id:'implant_nanobots',  name:'Nanobots',           icon:'🧬', type:'implant', slot:'implant2', rarity:'epic',
    hpRegen:5, value:6000 },
  { id:'implant_overclock', name:'Overclock Module',   icon:'💠', type:'implant', slot:'implant1', rarity:'legendary',
    epBonus:50, epRegen:5, damage:10, value:15000 },

  // ─── Quest items ──────────────────────────────────
  { id:'data_chip',    name:'Data Chip',      icon:'💾', type:'quest', rarity:'common',   stackable:true, maxStack:10, value:0 },
  { id:'key_card',     name:'Key Card',       icon:'🗝', type:'quest', rarity:'common',   value:0 },
  { id:'viper_signet', name:'Viper Signet',   icon:'💍', type:'quest', rarity:'uncommon', value:500 },
  { id:'neural_core',  name:'Neural Core',   icon:'🧠', type:'quest', rarity:'rare',     value:2000 },
];
