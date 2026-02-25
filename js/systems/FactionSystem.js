// ═══════════════════════════════════════════════════════
//  FactionSystem — Faction relationships, rep, consequences
// ═══════════════════════════════════════════════════════
import { bus, EV } from '../engine/EventBus.js';

const FACTIONS = [
  { id: 'viper_syndicate', name: 'VIPER SYNDICATE', color: '#ff3366', desc: 'Crime lords of the Sprawl' },
  { id: 'neotek_corp',    name: 'NEOTEK CORP',     color: '#00f5ff', desc: 'Corporate megacorp' },
  { id: 'iron_skulls',    name: 'IRON SKULLS',     color: '#ff6600', desc: 'Biker gang, Iron Docks' },
  { id: 'ghost_net',      name: 'GHOST NET',       color: '#cc00ff', desc: 'Elite hackers & fixers' },
  { id: 'city_watch',     name: 'CITY WATCH',      color: '#ffee00', desc: 'Corrupt police force' },
  { id: 'underdwellers',  name: 'UNDERDWELLERS',   color: '#00ff88', desc: 'Underground resistance' },
];

// Rep tiers: -100 to +100
const TIERS = [
  { min: 80,  name: 'EXALTED',   color: '#ffee00' },
  { min: 50,  name: 'HONORED',   color: '#00ff88' },
  { min: 20,  name: 'FRIENDLY',  color: '#00f5ff' },
  { min: -10, name: 'NEUTRAL',   color: '#888888' },
  { min: -40, name: 'UNFRIENDLY',color: '#ff9900' },
  { min: -70, name: 'HOSTILE',   color: '#ff3366' },
  { min: -101,name: 'ENEMY',     color: '#ff0000' },
];

export class FactionSystem {
  constructor(game) {
    this.game     = game;
    this.rep      = {};   // factionId -> -100..100
    for (const f of FACTIONS) this.rep[f.id] = 0;

    // Rivalries / alliances
    this._rivalries = {
      viper_syndicate: ['neotek_corp', 'city_watch'],
      neotek_corp:     ['underdwellers', 'ghost_net'],
      city_watch:      ['viper_syndicate', 'iron_skulls'],
      ghost_net:       [],
      iron_skulls:     ['city_watch', 'neotek_corp'],
      underdwellers:   ['neotek_corp', 'city_watch'],
    };

    bus.on(EV.REP_CHANGE, this._onRepChange, this);
  }

  changeRep(factionId, delta) {
    if (!this.rep.hasOwnProperty(factionId)) return;
    const old = this.rep[factionId];
    this.rep[factionId] = Math.max(-100, Math.min(100, this.rep[factionId] + delta));

    // Ripple to rivals/allies
    for (const rival of (this._rivalries[factionId] || [])) {
      this.rep[rival] = Math.max(-100, Math.min(100, this.rep[rival] - delta * 0.4));
    }

    const tier = this.getTier(factionId);
    bus.emit(EV.REP_CHANGE, { factionId, old, new: this.rep[factionId], tier });

    const faction = FACTIONS.find(f => f.id === factionId);
    if (delta > 0) bus.emit(EV.LOG, `+${Math.round(delta)} rep with ${faction?.name || factionId}`, 'xp');
    else           bus.emit(EV.LOG, `${Math.round(delta)} rep with ${faction?.name || factionId}`, 'warning');

    if (this.rep[factionId] <= -70 && old > -70) bus.emit(EV.FACTION_HOSTILE, factionId);
    if (this.rep[factionId] >= 50  && old < 50)  bus.emit(EV.FACTION_ALLIED,  factionId);
  }

  _onRepChange(data) { /* hook for UI */ }

  onEnemyKill(enemy, killer) {
    if (!enemy.faction) return;
    this.changeRep(enemy.faction, -8);
    // Rival factions gain rep
    for (const rival of (this._rivalries[enemy.faction] || [])) {
      this.changeRep(rival, 3);
    }
  }

  getTier(factionId) {
    const r = this.rep[factionId] ?? 0;
    return TIERS.find(t => r >= t.min) || TIERS[TIERS.length - 1];
  }

  isHostile(factionId) {
    return (this.rep[factionId] ?? 0) <= -40;
  }

  isAllied(factionId) {
    return (this.rep[factionId] ?? 0) >= 50;
  }

  getDiscount(factionId) {
    const r = this.rep[factionId] ?? 0;
    return Math.max(0, Math.min(0.4, (r - 20) / 200));
  }

  get allFactions() { return FACTIONS; }

  getDisplayData() {
    return FACTIONS.map(f => ({
      ...f,
      rep:   this.rep[f.id],
      tier:  this.getTier(f.id),
    }));
  }

  /** Which faction the player is most aligned with */
  get primaryFaction() {
    let best = null, bestRep = -Infinity;
    for (const f of FACTIONS) {
      if (this.rep[f.id] > bestRep) { bestRep = this.rep[f.id]; best = f; }
    }
    return bestRep > 20 ? best : null;
  }
}
