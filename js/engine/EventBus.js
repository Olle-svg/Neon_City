// ═══════════════════════════════════════════════════════
//  EventBus — Global typed event system
// ═══════════════════════════════════════════════════════
export class EventBus {
  constructor() { this._listeners = new Map(); }

  on(event, callback, context = null) {
    if (!this._listeners.has(event)) this._listeners.set(event, []);
    this._listeners.get(event).push({ callback, context });
    return () => this.off(event, callback, context);
  }

  once(event, callback, context = null) {
    const wrapper = (...args) => { callback.apply(context, args); this.off(event, wrapper, context); };
    return this.on(event, wrapper, context);
  }

  off(event, callback, context = null) {
    if (!this._listeners.has(event)) return;
    this._listeners.set(event, this._listeners.get(event).filter(
      l => l.callback !== callback || l.context !== context
    ));
  }

  emit(event, ...args) {
    if (!this._listeners.has(event)) return;
    for (const { callback, context } of [...this._listeners.get(event)]) {
      callback.apply(context, args);
    }
  }

  clear(event) { if (event) this._listeners.delete(event); else this._listeners.clear(); }
}

// Singleton global bus
export const bus = new EventBus();

// ─── Event name constants ─────────────────────────────
export const EV = {
  // Engine
  GAME_START:        'game:start',
  GAME_PAUSE:        'game:pause',
  GAME_RESUME:       'game:resume',
  GAME_OVER:         'game:over',
  GAME_WIN:          'game:win',

  // Player
  PLAYER_SPAWN:      'player:spawn',
  PLAYER_DEATH:      'player:death',
  PLAYER_LEVEL_UP:   'player:level_up',
  PLAYER_DAMAGE:     'player:damage',
  PLAYER_HEAL:       'player:heal',
  PLAYER_CREDITS:    'player:credits',
  PLAYER_XP:         'player:xp',

  // Combat
  HIT:               'combat:hit',
  KILL:              'combat:kill',
  COMBO:             'combat:combo',
  CRIT:              'combat:crit',
  MISS:              'combat:miss',
  DODGE:             'combat:dodge',

  // World
  DISTRICT_ENTER:    'world:district_enter',
  LOOT_PICKUP:       'world:loot_pickup',
  TERMINAL_INTERACT: 'world:terminal',
  DOOR_OPEN:         'world:door_open',

  // Quests
  QUEST_START:       'quest:start',
  QUEST_UPDATE:      'quest:update',
  QUEST_COMPLETE:    'quest:complete',
  QUEST_FAIL:        'quest:fail',

  // Dialogue
  DIALOGUE_START:    'dialogue:start',
  DIALOGUE_END:      'dialogue:end',
  DIALOGUE_CHOICE:   'dialogue:choice',

  // Factions
  REP_CHANGE:        'faction:rep_change',
  FACTION_HOSTILE:   'faction:hostile',
  FACTION_ALLIED:    'faction:allied',

  // UI
  UI_OPEN:           'ui:open',
  UI_CLOSE:          'ui:close',
  NOTIFICATION:      'ui:notification',
  LOG:               'ui:log',

  // Hacking
  HACK_START:        'hack:start',
  HACK_SUCCESS:      'hack:success',
  HACK_FAIL:         'hack:fail',

  // Audio
  SFX:               'audio:sfx',
  MUSIC_CHANGE:      'audio:music_change',
};
