// ═══════════════════════════════════════════════════════
//  MenuSystem — Main menu, char select, settings, skill tree
// ═══════════════════════════════════════════════════════
import { el, show, hide, setText } from '../utils.js';
import { bus, EV }  from '../engine/EventBus.js';
import { CLASSES }  from '../data/classes.js';

export class MenuSystem {
  constructor(game) {
    this.game = game;
    this._selectedClass = 0;
    this._skillTreeOpen = false;

    this._bindMenuButtons();
  }

  _bindMenuButtons() {
    // Main menu
    el('btn-new-game')?.addEventListener('click', () => this.showCharSelect());
    el('btn-settings')?.addEventListener('click', () => this.showSettings());
    el('btn-credits')?.addEventListener('click',  () => this.showCredits());

    el('btn-settings-back')?.addEventListener('click', () => { hide('settings-screen'); show('main-menu'); });
    el('btn-credits-back')?.addEventListener('click',  () => { hide('credits-screen');  show('main-menu'); });

    // Char select
    el('btn-class-back')?.addEventListener('click', () => { hide('char-select'); show('main-menu'); });
    el('btn-start-run')?.addEventListener('click',  () => this.startGame());

    // In-game
    el('btn-resume')?.addEventListener('click',     () => this.game.resume());
    el('btn-quit-game')?.addEventListener('click',  () => this.returnToMainMenu());

    // Game over
    el('btn-respawn')?.addEventListener('click',    () => this.game.respawnPlayer());
    el('btn-main-menu-go')?.addEventListener('click',() => this.returnToMainMenu());

    // Settings sliders
    el('set-master-vol')?.addEventListener('input', (e) => this.game.audio?.setMasterVolume(e.target.value / 100));
    el('set-music-vol')?.addEventListener('input',  (e) => this.game.audio?.setMusicVolume(e.target.value / 100));
    el('set-sfx-vol')?.addEventListener('input',    (e) => this.game.audio?.setSFXVolume(e.target.value / 100));
    el('set-particles')?.addEventListener('change', (e) => { if (this.game.particles) this.game.particles.enabled = e.target.checked; });
    el('set-shake')?.addEventListener('change', (e) => { this.game._shakeEnabled = e.target.checked; });
    el('set-scanlines')?.addEventListener('change', (e) => {
      document.querySelectorAll('.scanlines').forEach(s => s.style.display = e.target.checked ? '' : 'none');
    });
  }

  showMainMenu() {
    hide('loading-screen'); hide('char-select'); hide('game-container');
    hide('settings-screen'); hide('credits-screen'); hide('game-over');
    show('main-menu');
    // Enable continue if save exists
    const hasSave = localStorage.getItem('neonCity_save');
    if (hasSave) el('btn-continue').disabled = false;
    el('btn-continue')?.addEventListener('click', () => this.game.loadSave(), { once: true });
  }

  showCharSelect() {
    hide('main-menu'); show('char-select');
    this._buildClassCards();
    this._selectClass(0);
  }

  _buildClassCards() {
    const container = el('class-cards');
    if (!container) return;
    container.innerHTML = '';
    for (let i = 0; i < CLASSES.length; i++) {
      const cls = CLASSES[i];
      const card = document.createElement('div');
      card.className = 'class-card' + (i === this._selectedClass ? ' selected' : '');
      card.innerHTML = `
        <div class="class-card-icon">${cls.icon}</div>
        <div class="class-card-name">${cls.name}</div>
        <div class="class-card-role">${cls.role}</div>
      `;
      card.addEventListener('click', () => this._selectClass(i));
      container.appendChild(card);
    }
  }

  _selectClass(idx) {
    this._selectedClass = idx;
    const cls = CLASSES[idx];
    setText('class-name', cls.name);
    el('class-lore').textContent = cls.lore;
    el('class-stats').innerHTML = `
      <span>HP ${cls.hpBonus + 100}</span>
      <span>DMG ${cls.damageBase}</span>
      <span>SPD ${Math.round(220 * (cls.speedMult || 1))}</span>
      <span>ARMOR ${cls.armorBase || 0}</span>
    `;
    // Update card selection
    document.querySelectorAll('.class-card').forEach((c, i) => {
      c.classList.toggle('selected', i === idx);
    });
    bus.emit(EV.SFX, 'uiHover', 0.3);
  }

  startGame() {
    const cls = CLASSES[this._selectedClass];
    this.game.startNewGame(cls);
  }

  showSettings() {
    hide('main-menu'); show('settings-screen');
  }

  showCredits() {
    hide('main-menu'); show('credits-screen');
  }

  returnToMainMenu() {
    this.game.stop();
    hide('game-container'); hide('game-over');
    this.showMainMenu();
  }

  showGameOver(stats) {
    const statsEl = el('go-stats');
    if (statsEl) {
      statsEl.innerHTML = `
        Level ${stats.level} &nbsp;|&nbsp; ¢${stats.credits.toLocaleString()}<br/>
        Kills: ${stats.kills} &nbsp;|&nbsp; Distance: ${Math.round(stats.distance)}m<br/>
        Time played: ${Math.floor(stats.time / 60)}m ${Math.round(stats.time % 60)}s
      `;
    }
    show('game-over');
  }

  showWin() {
    const titleEl = el('go-title');
    if (titleEl) { titleEl.textContent = 'VICTORY'; titleEl.style.color = '#00f5ff'; }
    show('game-over');
  }

  // ─── In-game overlays ─────────────────────────────
  openPause()     { show('overlay-pause'); }
  closePause()    { hide('overlay-pause'); }

  openSkillTree() {
    if (this._skillTreeOpen) { hide('overlay-skills'); this._skillTreeOpen = false; return; }
    this._skillTreeOpen = true;
    this._renderSkillTree();
    show('overlay-skills');
    bus.emit(EV.UI_OPEN, 'skills');
  }

  _renderSkillTree() {
    const overlay = el('overlay-skills');
    overlay.innerHTML = '';
    overlay.style.cssText = `
      display:flex; flex-direction:column; align-items:center; gap:20px;
      padding:40px; background:rgba(5,8,18,0.97); overflow-y:auto;
    `;

    const title = document.createElement('div');
    title.textContent = `— SKILL TREE — (${this.game.player.skillPoints} points available)`;
    title.style.cssText = 'font-size:1.2rem; color:#00f5ff; letter-spacing:0.3em; font-family:monospace;';
    overlay.appendChild(title);

    const trees = this.game.skills?.getTreeData() || [];
    const wrap  = document.createElement('div');
    wrap.style.cssText = 'display:flex; gap:40px; justify-content:center; flex-wrap:wrap;';

    for (const tree of trees) {
      const col = document.createElement('div');
      col.style.cssText = 'display:flex; flex-direction:column; gap:20px; min-width:220px;';

      const treeTitle = document.createElement('div');
      treeTitle.textContent = tree.name;
      treeTitle.style.cssText = `text-align:center; font-family:monospace; color:${tree.color}; letter-spacing:0.2em; font-size:0.9rem; text-shadow:0 0 8px ${tree.color};`;
      col.appendChild(treeTitle);

      for (const tier of tree.tiers) {
        const tierRow = document.createElement('div');
        tierRow.style.cssText = 'display:flex; gap:10px; justify-content:center; flex-wrap:wrap;';

        const tierLabel = document.createElement('div');
        tierLabel.style.cssText = 'width:100%; text-align:center; font-size:0.55rem; color:#444; letter-spacing:0.15em; font-family:monospace;';
        tierLabel.textContent = `TIER ${tier.level}`;
        tierRow.appendChild(tierLabel);

        for (const skill of tier.skills) {
          const node = document.createElement('div');
          node.className = `skill-node ${skill.unlocked ? 'unlocked' : skill.available ? 'available' : 'locked'}`;
          node.style.borderColor = skill.unlocked ? tree.color : skill.available ? '#ffee00' : '#222';
          if (skill.unlocked) node.style.boxShadow = `0 0 10px ${tree.color}55`;
          node.innerHTML = `
            <span>${skill.icon || '?'}</span>
            <span class="skill-node-label">${skill.name}</span>
          `;
          node.title = `${skill.name}: ${skill.description}\nCost: ${skill.cost} SP`;
          if (skill.available) {
            node.style.cursor = 'pointer';
            node.addEventListener('click', () => {
              if (this.game.skills?.unlock(skill.id)) this._renderSkillTree();
            });
          }
          tierRow.appendChild(node);
        }
        col.appendChild(tierRow);
      }
      wrap.appendChild(col);
    }
    overlay.appendChild(wrap);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'menu-btn btn-back';
    closeBtn.textContent = '[ CLOSE ]';
    closeBtn.onclick = () => { hide('overlay-skills'); this._skillTreeOpen = false; };
    overlay.appendChild(closeBtn);
  }

  openMap() {
    show('overlay-map');
    this._renderWorldMap();
    bus.emit(EV.UI_OPEN, 'map');
  }

  _renderWorldMap() {
    const overlay = el('overlay-map');
    overlay.innerHTML = '';
    overlay.style.cssText = 'display:flex; flex-direction:column; align-items:center; justify-content:center; gap:20px; background:rgba(5,8,18,0.97); font-family:monospace;';

    const title = document.createElement('div');
    title.textContent = '— NEON CITY MAP —';
    title.style.cssText = 'color:#00f5ff; letter-spacing:0.4em; font-size:1.1rem;';
    overlay.appendChild(title);

    const canvas = document.createElement('canvas');
    canvas.width = 600; canvas.height = 600;
    canvas.style.cssText = 'border:1px solid #00f5ff44;';
    overlay.appendChild(canvas);

    this.game.tileMap?.drawMinimap(canvas.getContext('2d'), 600, 600);

    // Districts overlay
    const ctx = canvas.getContext('2d');
    // (already drawn in drawMinimap)

    const closeBtn = document.createElement('button');
    closeBtn.className = 'menu-btn btn-back';
    closeBtn.textContent = '[ CLOSE ]';
    closeBtn.onclick = () => hide('overlay-map');
    overlay.appendChild(closeBtn);
  }
}
