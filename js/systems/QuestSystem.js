// ═══════════════════════════════════════════════════════
//  QuestSystem — Quest tracking, objectives, rewards
// ═══════════════════════════════════════════════════════
import { bus, EV } from '../engine/EventBus.js';
import { clone }   from '../utils.js';

export class QuestSystem {
  constructor(game, questData) {
    this.game        = game;
    this.questData   = questData;
    this.activeQuests    = [];
    this.completedQuests = new Set();
    this.failedQuests    = new Set();
    this._killCounts  = {};   // enemyType -> count
    this._hackedCount = 0;

    bus.on(EV.KILL,               this._onKill,   this);
    bus.on(EV.HACK_SUCCESS,       this._onHack,   this);
    bus.on('world:item_pickup',   this._onPickup, this);
    bus.on(EV.DISTRICT_ENTER,     this._onDistrict, this);
  }

  start(questId) {
    if (this.activeQuests.find(q => q.id === questId)) return false;
    if (this.completedQuests.has(questId)) return false;
    const template = this.questData.find(q => q.id === questId);
    if (!template) return false;
    const quest = clone(template);
    quest._startTime = Date.now();
    this.activeQuests.push(quest);
    bus.emit(EV.QUEST_START,   quest);
    bus.emit(EV.LOG,           `Quest started: ${quest.name}`, 'xp');
    bus.emit(EV.NOTIFICATION,  `NEW QUEST: ${quest.name.toUpperCase()}`);
    return true;
  }

  _onKill({ victim }) {
    const type = victim.type?.id;
    if (!type) return;
    this._killCounts[type] = (this._killCounts[type] || 0) + 1;
    this._checkObjectives({ type: 'kill', enemyType: type, count: this._killCounts[type] });
  }

  _onHack() {
    this._hackedCount++;
    this._checkObjectives({ type: 'hack', count: this._hackedCount });
  }

  _onPickup({ item }) {
    if (!item) return;
    this._checkObjectives({ type: 'collect', itemId: item.id, qty: item.qty || 1 });
  }

  _onDistrict(district) {
    this._checkObjectives({ type: 'reach', districtId: district.id });
  }

  _checkObjectives(event) {
    for (let i = this.activeQuests.length - 1; i >= 0; i--) {
      const quest = this.activeQuests[i];
      let changed = false;

      for (const obj of quest.objectives) {
        if (obj.completed) continue;

        if (this._matchObjective(obj, event)) {
          if (obj.type === 'kill' || obj.type === 'collect' || obj.type === 'hack') {
            obj.current = (obj.current || 0) + (event.count !== undefined ? 1 : 1);
            if (obj.current >= obj.required) {
              obj.completed = true;
              bus.emit(EV.LOG, `Objective: ${obj.description} — DONE`, 'xp');
            } else {
              bus.emit(EV.LOG, `Objective: ${obj.description} ${obj.current}/${obj.required}`, 'info');
            }
          } else {
            obj.completed = true;
            bus.emit(EV.LOG, `Objective: ${obj.description} — DONE`, 'xp');
          }
          changed = true;
        }
      }

      if (changed) {
        bus.emit(EV.QUEST_UPDATE, quest);
        if (quest.objectives.every(o => o.completed)) this._complete(quest, i);
      }
    }
  }

  _matchObjective(obj, event) {
    if (obj.type !== event.type) return false;
    if (obj.type === 'kill'    && obj.enemyType && obj.enemyType !== event.enemyType) return false;
    if (obj.type === 'collect' && obj.itemId    && obj.itemId    !== event.itemId)    return false;
    if (obj.type === 'reach'   && obj.districtId && obj.districtId !== event.districtId) return false;
    return true;
  }

  _complete(quest, idx) {
    this.activeQuests.splice(idx, 1);
    this.completedQuests.add(quest.id);
    bus.emit(EV.QUEST_COMPLETE, quest);
    bus.emit(EV.LOG, `QUEST COMPLETE: ${quest.name}`, 'xp');
    bus.emit(EV.NOTIFICATION, `QUEST COMPLETE: ${quest.name.toUpperCase()}`);
    bus.emit(EV.SFX, 'levelUp', 0.6);

    const p = this.game.player;
    if (quest.reward.xp)      { p.gainXP(quest.reward.xp);          bus.emit(EV.LOG, `+${quest.reward.xp} XP`, 'xp'); }
    if (quest.reward.credits) { p.addCredits(quest.reward.credits); bus.emit(EV.LOG, `+¢${quest.reward.credits}`, 'xp'); }
    if (quest.reward.item)    { p.addItem(quest.reward.item); }
    if (quest.reward.skillPoints) { p.skillPoints += quest.reward.skillPoints; bus.emit(EV.LOG, `+${quest.reward.skillPoints} skill points`, 'xp'); }

    // Chain next quest
    if (quest.nextQuest) setTimeout(() => this.start(quest.nextQuest), 2000);
  }

  fail(questId, reason = '') {
    const idx = this.activeQuests.findIndex(q => q.id === questId);
    if (idx === -1) return;
    const quest = this.activeQuests.splice(idx, 1)[0];
    this.failedQuests.add(questId);
    bus.emit(EV.QUEST_FAIL, quest);
    bus.emit(EV.LOG, `Quest failed: ${quest.name}${reason ? ' — ' + reason : ''}`, 'warning');
  }

  onEnemyKill(enemy) {
    bus.emit(EV.KILL, { victim: enemy });
  }

  getActiveQuestDisplay() {
    return this.activeQuests.slice(0, 3).map(q => ({
      name: q.name,
      objective: q.objectives.find(o => !o.completed)?.description || 'All objectives complete',
      progress: q.objectives.filter(o => o.completed).length + '/' + q.objectives.length,
    }));
  }

  isComplete(questId) { return this.completedQuests.has(questId); }
  isActive(questId)   { return !!this.activeQuests.find(q => q.id === questId); }
}
