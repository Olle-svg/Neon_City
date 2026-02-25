// ═══════════════════════════════════════════════════════
//  HUD — Heads-Up Display DOM updates + canvas overlays
// ═══════════════════════════════════════════════════════
import { el, setText, setWidth, formatCredits, formatTime } from '../utils.js';
import { bus, EV } from '../engine/EventBus.js';
import { CONFIG }  from '../config.js';

const LOG_MAX = 8;
const NOTIF_DURATION = 3; // seconds

export class HUD {
  constructor(game) {
    this.game   = game;
    this._logs  = [];
    this._notifs= [];
    this._logContainer   = el('combat-log');
    this._notifContainer = el('notifications');
    this._questContainer = el('quest-tracker');

    bus.on(EV.LOG,          (msg, type) => this.addLog(msg, type),   this);
    bus.on(EV.NOTIFICATION, (msg)        => this.addNotif(msg),       this);
    bus.on(EV.PLAYER_LEVEL_UP, (lvl)    => this.showLevelUp(lvl),    this);
  }

  update(dt) {
    const p = this.game.player;
    if (!p) return;

    // Stat bars
    setWidth('bar-hp', p.hpPercent * 100);
    setWidth('bar-ep', p.maxEp > 0 ? (p.ep / p.maxEp) * 100 : 0);
    const xpPct = p.xpNext > 0 ? (p.xp / p.xpNext) * 100 : 0;
    setWidth('bar-xp', xpPct);

    setText('val-hp', Math.ceil(p.hp));
    setText('val-ep', Math.ceil(p.ep));
    setText('val-xp', Math.ceil(p.xp));
    setText('val-credits', formatCredits(p.credits));
    setText('val-level', p.level);

    // Clock & district
    const cycle = this.game.dayNight;
    if (cycle) {
      setText('hud-clock',   cycle.timeString);
      setText('hud-weather', cycle.weatherString);
    }

    const district = this.game.currentDistrict;
    if (district) setText('hud-district', district.name);

    const faction = this.game.factions?.primaryFaction;
    setText('hud-faction', faction ? `▮ ${faction.name}` : '');

    // Cooldowns
    this._updateHotbar(p, dt);

    // Notification fade
    for (let i = this._notifs.length - 1; i >= 0; i--) {
      this._notifs[i].remaining -= dt;
      if (this._notifs[i].remaining <= 0) {
        this._notifs[i].el.remove();
        this._notifs.splice(i, 1);
      }
    }

    // Quests
    this._updateQuestTracker();
  }

  _updateHotbar(p, dt) {
    const slots = [
      { key: '1', ab: p.abilities[0] },
      { key: '2', ab: p.abilities[1] },
      { key: '3', ab: p.abilities[2] },
      { key: '4', ab: p.abilities[3] },
      { key: 'q', ab: p.abilities[4] },
      { key: 'e', ab: p.abilities[5] },
      { key: 'r', ab: p.abilities[6] },
    ];
    for (const { key, ab } of slots) {
      const iconEl = el(`sicon-${key}`);
      const cdEl   = el(`scd-${key}`);
      if (!iconEl || !cdEl) continue;
      if (ab) {
        iconEl.textContent = ab.icon || '?';
        const cd = p.cooldowns[ab.id] || 0;
        const maxCd = ab.cooldown || 1;
        if (cd > 0) {
          cdEl.classList.add('active');
          cdEl.textContent = Math.ceil(cd);
          const slotEl = el(`slot-${key}`);
          if (slotEl) slotEl.style.opacity = '0.5';
        } else {
          cdEl.classList.remove('active');
          cdEl.textContent = '';
          const slotEl = el(`slot-${key}`);
          if (slotEl) slotEl.style.opacity = '1';
        }
      } else {
        iconEl.textContent = '';
        cdEl.textContent   = '';
        cdEl.classList.remove('active');
      }
    }
  }

  _updateQuestTracker() {
    if (!this.game.quests) return;
    const quests = this.game.quests.getActiveQuestDisplay();
    this._questContainer.innerHTML = '';
    for (const q of quests) {
      const div = document.createElement('div');
      div.className = 'quest-entry';
      div.innerHTML = `<div class="quest-name">▶ ${q.name}</div><div class="quest-obj">${q.objective} (${q.progress})</div>`;
      this._questContainer.appendChild(div);
    }
  }

  addLog(msg, type = 'info') {
    const div = document.createElement('div');
    div.className = `log-entry ${type}`;
    div.textContent = msg;
    this._logContainer.appendChild(div);
    this._logs.push(div);
    if (this._logs.length > LOG_MAX) {
      const old = this._logs.shift();
      old.remove();
    }
    // Remove after animation
    setTimeout(() => { if (div.parentNode) div.remove(); }, 4200);
  }

  addNotif(msg) {
    const div = document.createElement('div');
    div.className = 'notif';
    div.textContent = msg;
    this._notifContainer.appendChild(div);
    this._notifs.push({ el: div, remaining: NOTIF_DURATION });
    setTimeout(() => { div.style.animation = 'notif-out 0.5s ease forwards'; }, (NOTIF_DURATION - 0.5) * 1000);
    setTimeout(() => { if (div.parentNode) div.remove(); }, NOTIF_DURATION * 1000);
  }

  showLevelUp(level) {
    const p = this.game.player;
    this.addNotif(`⬆ LEVEL UP! You are now Level ${level}`);
    if (this.game.particles) this.game.particles.levelUp(p.x, p.y);
  }

  // ─── Canvas HUD overlay (drawn onto canvas-ui) ────
  drawCanvas(ctx, sw, sh, dt) {
    const p = this.game.player;
    if (!p) return;

    // Crosshair
    this._drawCrosshair(ctx, sw, sh);

    // Low HP vignette
    if (p.hpPercent < 0.3) {
      const alpha = (0.3 - p.hpPercent) / 0.3 * 0.5 * (0.7 + 0.3 * Math.sin(Date.now() * 0.005));
      ctx.fillStyle = `rgba(180, 0, 0, ${alpha})`;
      ctx.fillRect(0, 0, sw, sh);
    }

    // Stealth indicator
    if (p.isHidden) {
      ctx.fillStyle = 'rgba(0, 200, 100, 0.12)';
      ctx.fillRect(0, 0, sw, sh);
      ctx.fillStyle = 'rgba(0, 255, 100, 0.8)';
      ctx.font = '0.8rem monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▸ STEALTH ◂', sw * 0.5, sh * 0.6);
    }

    // Dash indicator
    if (p.isDashing) {
      ctx.fillStyle = `rgba(0, 180, 255, ${0.3 * (1 - p._dashTimer / CONFIG.PLAYER_DASH_DURATION)})`;
      ctx.fillRect(0, 0, sw, sh);
    }
  }

  _drawCrosshair(ctx, sw, sh) {
    const cx = this.game.input?.mouse.x || sw * 0.5;
    const cy = this.game.input?.mouse.y || sh * 0.5;
    const s  = 10, gap = 4;

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.8)';
    ctx.lineWidth   = 1;
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur  = 6;

    ctx.beginPath();
    ctx.moveTo(cx - s - gap, cy); ctx.lineTo(cx - gap, cy);
    ctx.moveTo(cx + gap, cy);     ctx.lineTo(cx + s + gap, cy);
    ctx.moveTo(cx, cy - s - gap); ctx.lineTo(cx, cy - gap);
    ctx.moveTo(cx, cy + gap);     ctx.lineTo(cx, cy + s + gap);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // ─── Minimap ──────────────────────────────────────
  updateMinimap() {
    const canvas = el('minimap-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const p = this.game.player;

    // Draw tilemap thumbnail
    this.game.tileMap?.drawMinimap(ctx, w, h);

    // Enemies
    const tileW = this.game.tileMap.W * CONFIG.TILE_SIZE;
    const tileH = this.game.tileMap.H * CONFIG.TILE_SIZE;
    const sx = w / tileW, sy = h / tileH;

    for (const e of (this.game.enemies || [])) {
      if (!e.alive) continue;
      ctx.fillStyle = e.boss ? '#ff00ff' : '#ff3366';
      ctx.beginPath(); ctx.arc(e.x * sx, e.y * sy, 2, 0, Math.PI*2); ctx.fill();
    }

    // Player
    ctx.fillStyle = '#00f5ff';
    ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(p.x * sx, p.y * sy, 3, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;

    // FOV cone
    const px = p.x * sx, py = p.y * sy;
    ctx.strokeStyle = 'rgba(0,245,255,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 20, p.angle - 0.5, p.angle + 0.5);
    ctx.closePath(); ctx.stroke();
  }
}
