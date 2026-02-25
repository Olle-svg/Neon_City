// ═══════════════════════════════════════════════════════
//  SaveSystem — LocalStorage persistence
// ═══════════════════════════════════════════════════════
import { bus, EV } from './EventBus.js';

const SAVE_KEY = 'neonCity_save';

export class SaveSystem {
  constructor(game) { this.game = game; }

  save() {
    const p = this.game.player;
    const data = {
      version:    '1.0',
      timestamp:  Date.now(),
      seed:       this.game.worldSeed,
      player: {
        x: p.x, y: p.y,
        level: p.level, xp: p.xp, skillPoints: p.skillPoints,
        hp: p.hp, ep: p.ep,
        maxHp: p.maxHp, maxEp: p.maxEp,
        credits:   p.credits,
        inventory: p.inventory,
        equipment: p.equipment,
        className: p.className,
      },
      quests: {
        active:    this.game.quests?.activeQuests.map(q => ({ id: q.id, objectives: q.objectives })),
        completed: [...(this.game.quests?.completedQuests || [])],
      },
      factions:   { ...this.game.factions?.rep },
      skills:     [...(this.game.skills?.unlockedSkills || [])],
      stats: {
        kills:    this.game._stats.kills,
        time:     this.game._stats.time,
        distance: this.game._stats.distance,
      },
      world: {
        terminals: this.game.tileMap?.terminals.map(t => ({ x: t.x, y: t.y, hacked: t.hacked })),
      }
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      bus.emit(EV.NOTIFICATION, 'GAME SAVED');
      return true;
    } catch(e) {
      bus.emit(EV.LOG, 'Save failed!', 'warning');
      return false;
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch(e) {
      return null;
    }
  }

  hasSave() { return !!localStorage.getItem(SAVE_KEY); }

  deleteSave() { localStorage.removeItem(SAVE_KEY); }

  applyLoad(data) {
    if (!data || data.version !== '1.0') return false;
    const p = this.game.player;
    Object.assign(p, data.player);
    if (data.factions)   Object.assign(this.game.factions.rep, data.factions);
    if (data.skills)     data.skills.forEach(id => this.game.skills.unlockedSkills.add(id));
    if (data.quests?.completed) data.quests.completed.forEach(id => this.game.quests.completedQuests.add(id));
    if (data.stats)      Object.assign(this.game._stats, data.stats);
    return true;
  }
}
