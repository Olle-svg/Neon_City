// ═══════════════════════════════════════════════════════
//  DialogueSystem — NPC conversation trees
// ═══════════════════════════════════════════════════════
import { bus, EV } from '../engine/EventBus.js';
import { el, show, hide } from '../utils.js';

export class DialogueSystem {
  constructor(game) {
    this.game        = game;
    this._active     = false;
    this._tree       = null;
    this._nodeKey    = null;
    this._npc        = null;
    this._typeTimer  = 0;
    this._typeIndex  = 0;
    this._fullText   = '';
    this._typeSpeed  = 0.025; // seconds per char

    this._dlgBox     = el('dialogue-box');
    this._dlgSpeaker = el('dlg-speaker');
    this._dlgText    = el('dlg-text');
    this._dlgChoices = el('dlg-choices');
  }

  start(npc, tree) {
    if (this._active) return;
    this._active   = true;
    this._npc      = npc;
    this._tree     = tree;
    this._nodeKey  = 'root';
    show('dialogue-box');
    bus.emit(EV.DIALOGUE_START, { npc, tree });
    bus.emit(EV.SFX, 'uiClick', 0.3);
    this._showNode();
  }

  _showNode() {
    const node = this._tree[this._nodeKey];
    if (!node) { this.end(); return; }

    // Speaker
    this._dlgSpeaker.textContent = this._npc?.name || 'UNKNOWN';

    // Start typing animation
    this._fullText  = this._processText(node.text);
    this._typeIndex = 0;
    this._typeTimer = 0;
    this._dlgText.textContent = '';
    this._dlgChoices.innerHTML = '';

    if (node.sfx) bus.emit(EV.SFX, node.sfx, 0.5);
  }

  _processText(text) {
    const p = this.game.player;
    return text
      .replace('{name}',    p?.className || 'Runner')
      .replace('{level}',   String(p?.level || 1))
      .replace('{credits}', String(p?.credits || 0));
  }

  update(dt) {
    if (!this._active) return;
    const node = this._tree?.[this._nodeKey];
    if (!node) return;

    // Type-writer
    if (this._typeIndex < this._fullText.length) {
      this._typeTimer += dt;
      const charsToAdd = Math.floor(this._typeTimer / this._typeSpeed);
      if (charsToAdd > 0) {
        this._typeTimer -= charsToAdd * this._typeSpeed;
        this._typeIndex = Math.min(this._typeIndex + charsToAdd, this._fullText.length);
        this._dlgText.textContent = this._fullText.slice(0, this._typeIndex);
      }
    } else if (this._dlgChoices.children.length === 0) {
      this._showChoices(node);
    }
  }

  _showChoices(node) {
    this._dlgChoices.innerHTML = '';
    const choices = node.choices || [];

    if (choices.length === 0) {
      // Auto-close or single continue
      const btn = document.createElement('button');
      btn.className = 'dlg-choice';
      btn.textContent = '[ Continue ]';
      btn.onclick = () => this.end();
      this._dlgChoices.appendChild(btn);
      return;
    }

    for (const choice of choices) {
      // Check condition
      if (choice.requires) {
        const p = this.game.player;
        if (choice.requires.level    && p.level < choice.requires.level)    continue;
        if (choice.requires.skill    && !this.game.skills?.has(choice.requires.skill)) continue;
        if (choice.requires.credits  && p.credits < choice.requires.credits) continue;
        if (choice.requires.faction  && this.game.factions?.rep[choice.requires.faction] < (choice.requires.minRep || 0)) continue;
        if (choice.requires.quest    && !this.game.quests?.isComplete(choice.requires.quest)) continue;
      }

      const btn = document.createElement('button');
      btn.className = 'dlg-choice';
      btn.textContent = choice.text;
      btn.onclick = () => this._pickChoice(choice);
      this._dlgChoices.appendChild(btn);
    }

    if (this._dlgChoices.children.length === 0) {
      const btn = document.createElement('button');
      btn.className = 'dlg-choice';
      btn.textContent = '[ Leave ]';
      btn.onclick = () => this.end();
      this._dlgChoices.appendChild(btn);
    }
  }

  _pickChoice(choice) {
    bus.emit(EV.DIALOGUE_CHOICE, { choice, npc: this._npc });
    bus.emit(EV.SFX, 'uiClick', 0.3);

    // Effects
    if (choice.effect) {
      const e = choice.effect;
      const p = this.game.player;
      if (e.credits)    p.addCredits(e.credits);
      if (e.xp)         p.gainXP(e.xp);
      if (e.rep)        this.game.factions?.changeRep(e.rep.faction, e.rep.delta);
      if (e.item)       p.addItem(e.item);
      if (e.questStart) this.game.quests?.start(e.questStart);
      if (e.questEnd)   this.game.quests?.isComplete(e.questEnd);
    }

    if (choice.next === null || choice.next === 'end') {
      this.end();
    } else if (choice.next) {
      this._nodeKey = choice.next;
      this._showNode();
    } else {
      this.end();
    }
  }

  skipToEnd() {
    if (!this._active) return;
    if (this._typeIndex < this._fullText.length) {
      this._typeIndex = this._fullText.length;
      this._dlgText.textContent = this._fullText;
      const node = this._tree?.[this._nodeKey];
      if (node) this._showChoices(node);
    }
  }

  end() {
    this._active = false;
    hide('dialogue-box');
    bus.emit(EV.DIALOGUE_END, { npc: this._npc });
  }

  get isActive() { return this._active; }
}
