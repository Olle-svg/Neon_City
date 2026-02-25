// ═══════════════════════════════════════════════════════
//  HackingSystem — Matrix puzzle mini-game
// ═══════════════════════════════════════════════════════
import { bus, EV } from '../engine/EventBus.js';
import { el, show, hide } from '../utils.js';

const HEX = ['BD','1C','55','7A','FF','E9','1F','55','2C','7F','AB','03'];
const SEQUENCES = [
  ['BD','1C'],      // Tier 1
  ['1C','55','1C'], // Tier 2
  ['FF','E9','1F','55'], // Tier 3
];

export class HackingSystem {
  constructor(game) {
    this.game      = game;
    this.active    = false;
    this._terminal = null;
    this._grid     = [];
    this._gridSize = 5;
    this._sequences= [];
    this._buffer   = [];    // current input buffer
    this._bufferMax= 6;
    this._completed= [];    // which sequences completed
    this._timeout  = 30;
    this._timeLeft = 30;
    this._phase    = 'col'; // col or row
    this._lockedRow= -1;
    this._lockedCol= -1;

    this._boundClick = this._onCellClick.bind(this);
  }

  start(terminal) {
    if (this.active) return;
    this.active    = true;
    this._terminal = terminal;
    this._buildGrid();
    this._buildSequences();
    this._buffer   = [];
    this._completed= [];
    this._timeLeft = this._timeout;
    this._phase    = 'col';
    this._lockedRow= 0;
    this._lockedCol= -1;
    bus.emit(EV.HACK_START, terminal);
    bus.emit(EV.SFX, 'hack', 0.5);
    this._renderOverlay();
    show('overlay-hacking');
    bus.emit(EV.UI_OPEN, 'hacking');
  }

  _buildGrid() {
    this._grid = [];
    for (let r = 0; r < this._gridSize; r++) {
      const row = [];
      for (let c = 0; c < this._gridSize; c++) {
        row.push(HEX[Math.floor(Math.random() * HEX.length)]);
      }
      this._grid.push(row);
    }
  }

  _buildSequences() {
    // Pick 2-3 random sequences based on terminal difficulty
    const diff = this._terminal?.difficulty || 1;
    const count = Math.min(diff + 1, 3);
    this._sequences = [];
    for (let i = 0; i < count; i++) {
      const seq = [...SEQUENCES[Math.min(i, SEQUENCES.length - 1)]];
      // Inject actual grid values
      this._sequences.push({
        required: seq,
        description: ['DATAMINE_V1', 'BREACH_UPLOAD', 'ROOT_ACCESS'][i] || 'EXPLOIT',
        progress: 0,
      });
    }
  }

  _renderOverlay() {
    const overlay = el('overlay-hacking');
    overlay.innerHTML = '';
    overlay.style.cssText = `
      display:flex; flex-direction:column; align-items:center;
      justify-content:center; gap:20px; background:rgba(5,8,18,0.97);
      color:#00f5ff; font-family:monospace;
    `;

    const title = document.createElement('div');
    title.textContent = '— NEURAL INTRUSION PROTOCOL —';
    title.style.cssText = 'font-size:1.2rem; letter-spacing:0.3em; color:#00f5ff; text-shadow:0 0 10px #00f5ff;';
    overlay.appendChild(title);

    // Timer
    const timerEl = document.createElement('div');
    timerEl.id = 'hack-timer';
    timerEl.textContent = `⏱ ${Math.ceil(this._timeLeft)}s`;
    timerEl.style.cssText = 'font-size:1rem; color:#ff6600;';
    overlay.appendChild(timerEl);

    // Sequences
    const seqWrap = document.createElement('div');
    seqWrap.style.cssText = 'display:flex; gap:30px; margin-bottom:10px;';
    for (let i = 0; i < this._sequences.length; i++) {
      const seq = this._sequences[i];
      const seqEl = document.createElement('div');
      seqEl.id = `hack-seq-${i}`;
      seqEl.style.cssText = 'text-align:center;';
      seqEl.innerHTML = `
        <div style="font-size:0.6rem;color:#888;letter-spacing:0.2em;">${seq.description}</div>
        <div style="font-size:0.8rem;color:${this._completed.includes(i) ? '#00ff88' : '#00f5ff'};">
          ${seq.required.join(' ')}
        </div>
      `;
      seqWrap.appendChild(seqEl);
    }
    overlay.appendChild(seqWrap);

    // Buffer
    const bufEl = document.createElement('div');
    bufEl.id = 'hack-buffer';
    bufEl.style.cssText = 'display:flex; gap:6px; margin-bottom:10px;';
    for (let i = 0; i < this._bufferMax; i++) {
      const cell = document.createElement('div');
      cell.style.cssText = `
        width:40px; height:40px; border:1px solid #1a3050;
        display:flex; align-items:center; justify-content:center;
        font-size:0.7rem; color:#00f5ff;
      `;
      cell.textContent = this._buffer[i] || '_';
      bufEl.appendChild(cell);
    }
    overlay.appendChild(bufEl);

    // Grid
    const gridEl = document.createElement('div');
    gridEl.id    = 'hack-grid';
    gridEl.style.cssText = `display:grid; grid-template-columns:repeat(${this._gridSize},48px); gap:4px;`;
    for (let r = 0; r < this._gridSize; r++) {
      for (let c = 0; c < this._gridSize; c++) {
        const cell = document.createElement('div');
        cell.className = 'hack-cell';
        cell.dataset.r = r; cell.dataset.c = c;
        cell.textContent = this._grid[r][c];
        const isHighlighted = this._phase === 'col' ? r === this._lockedRow : c === this._lockedCol;
        if (isHighlighted) { cell.style.borderColor = '#00f5ff'; cell.style.background = 'rgba(0,245,255,0.08)'; }
        cell.addEventListener('click', this._boundClick);
        gridEl.appendChild(cell);
      }
    }
    overlay.appendChild(gridEl);

    // Abort button
    const abort = document.createElement('button');
    abort.textContent = '[ ABORT HACK ]';
    abort.className = 'menu-btn';
    abort.style.borderColor = '#ff0044'; abort.style.color = '#ff0044';
    abort.addEventListener('click', () => this.abort());
    overlay.appendChild(abort);
  }

  _onCellClick(e) {
    const r = parseInt(e.currentTarget.dataset.r);
    const c = parseInt(e.currentTarget.dataset.c);

    // Check valid selection
    if (this._phase === 'col' && r !== this._lockedRow) return;
    if (this._phase === 'row' && c !== this._lockedCol) return;
    if (this._buffer.length >= this._bufferMax) return;

    const val = this._grid[r][c];
    this._buffer.push(val);
    this._lockedRow = r;
    this._lockedCol = c;
    this._phase = this._phase === 'col' ? 'row' : 'col';

    bus.emit(EV.SFX, 'uiClick', 0.3);
    this._checkSequences();
    this._renderOverlay();

    if (this._completed.length === this._sequences.length) {
      setTimeout(() => this._succeed(), 400);
    }
  }

  _checkSequences() {
    for (let i = 0; i < this._sequences.length; i++) {
      if (this._completed.includes(i)) continue;
      const req = this._sequences[i].required;
      const buf = this._buffer.join(',');
      const seqStr = req.join(',');
      if (buf.includes(seqStr)) this._completed.push(i);
    }
  }

  update(dt) {
    if (!this.active) return;
    this._timeLeft -= dt;
    const timerEl = el('hack-timer');
    if (timerEl) timerEl.textContent = `⏱ ${Math.ceil(this._timeLeft)}s`;
    if (this._timeLeft <= 0) this._fail();
  }

  _succeed() {
    this.active = false;
    hide('overlay-hacking');
    bus.emit(EV.HACK_SUCCESS, this._terminal);
    bus.emit(EV.LOG, 'HACK SUCCESSFUL — system breached!', 'xp');
    bus.emit(EV.SFX, 'pickup', 0.7);
    if (this._terminal) {
      this._terminal.hacked = true;
      this._applyHackRewards();
    }
  }

  _fail() {
    this.active = false;
    hide('overlay-hacking');
    bus.emit(EV.HACK_FAIL, this._terminal);
    bus.emit(EV.LOG, 'HACK FAILED — security alert!', 'warning');
    bus.emit(EV.SFX, 'alert', 0.6);
    // Spawn extra enemies
    bus.emit('world:alarm_triggered', { x: this._terminal?.x, y: this._terminal?.y });
  }

  abort() {
    this.active = false;
    hide('overlay-hacking');
    bus.emit(EV.LOG, 'Hack aborted', 'info');
  }

  _applyHackRewards() {
    const p = this.game.player;
    const xp = 50 * this._sequences.length;
    p.gainXP(xp);
    p.addCredits(100 * this._completed.length);
    bus.emit(EV.LOG, `+${xp} XP from hack`, 'xp');
    // Quest progress
    bus.emit(EV.HACK_SUCCESS, { count: 1 });
  }
}
