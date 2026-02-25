// ═══════════════════════════════════════════════════════
//  InventorySystem — Item management and UI rendering
// ═══════════════════════════════════════════════════════
import { bus, EV } from '../engine/EventBus.js';
import { el, show, hide } from '../utils.js';

const RARITY_COLORS = { common: '#888888', uncommon: '#00ff88', rare: '#00aaff', epic: '#cc00ff', legendary: '#ff8800' };

export class InventorySystem {
  constructor(game) {
    this.game   = game;
    this._open  = false;
    this._selectedSlot = -1;
    this._tooltip = null;

    // World item pickups
    this._worldItems = [];

    bus.on('world:item_spawn', this._spawnWorldItem, this);
  }

  _spawnWorldItem({ x, y, type, item }) {
    const resolved = item || this._randomItem(type);
    if (!resolved) return;
    this._worldItems.push({ x, y, item: resolved, bobOffset: Math.random() * Math.PI * 2, alive: true });
  }

  _randomItem(type) {
    const items = this.game.itemData;
    if (!items) return null;
    const pool  = type === 'random' ? items : items.filter(i => i.type === type);
    if (!pool.length) return null;
    const roll  = Math.random();
    // Weighted rarity
    const r = roll < 0.05 ? 'legendary' : roll < 0.12 ? 'epic' : roll < 0.28 ? 'rare' : roll < 0.52 ? 'uncommon' : 'common';
    const rarityPool = pool.filter(i => i.rarity === r);
    const finalPool  = rarityPool.length ? rarityPool : pool;
    return { ...finalPool[Math.floor(Math.random() * finalPool.length)], qty: 1 };
  }

  update(dt, player) {
    const pickupRange = 36;
    for (let i = this._worldItems.length - 1; i >= 0; i--) {
      const wi = this._worldItems[i];
      if (!wi.alive) { this._worldItems.splice(i, 1); continue; }
      wi.bobOffset += dt * 2;
      const d = Math.hypot(player.x - wi.x, player.y - wi.y);
      if (d < pickupRange) {
        if (player.addItem(wi.item)) {
          wi.alive = false;
          bus.emit(EV.LOG, `Picked up: ${wi.item.name}`, 'xp');
          bus.emit(EV.SFX, 'pickup', 0.4);
          this.game.particles.pickup(wi.x, wi.y);
          bus.emit('world:item_pickup', { item: wi.item });
        }
      }
    }
  }

  drawWorldItems(ctx) {
    const now = Date.now() * 0.001;
    for (const wi of this._worldItems) {
      if (!wi.alive) continue;
      const bob = Math.sin(wi.bobOffset + now) * 4;
      const col = RARITY_COLORS[wi.item.rarity] || '#ffffff';

      // Glow
      ctx.save();
      ctx.translate(wi.x, wi.y + bob);
      const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
      grd.addColorStop(0, col + 'aa'); grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();

      // Icon
      ctx.font = '18px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = col; ctx.shadowBlur = 10;
      ctx.fillStyle = '#fff';
      ctx.fillText(wi.item.icon || '?', 0, 0);
      ctx.shadowBlur = 0;

      // Rarity bar
      ctx.fillStyle = col;
      ctx.fillRect(-10, 14, 20, 3);
      ctx.restore();
    }
  }

  openInventory() {
    this._open = true;
    this._renderInventoryUI();
    show('overlay-inventory');
    bus.emit(EV.UI_OPEN, 'inventory');
  }

  closeInventory() {
    this._open = false;
    hide('overlay-inventory');
    bus.emit(EV.UI_CLOSE, 'inventory');
  }

  _renderInventoryUI() {
    const overlay = el('overlay-inventory');
    const p       = this.game.player;
    overlay.innerHTML = '';
    overlay.style.cssText = `
      display:flex; gap:30px; align-items:flex-start; justify-content:center;
      padding:40px; font-family:monospace; background:rgba(5,8,18,0.97);
    `;

    // Left: equipment slots
    const eqPanel = document.createElement('div');
    eqPanel.style.cssText = 'display:flex; flex-direction:column; gap:8px; min-width:180px;';
    const eqTitle = document.createElement('div');
    eqTitle.textContent = '— EQUIPPED —';
    eqTitle.style.cssText = 'color:#00f5ff; letter-spacing:0.3em; font-size:0.75rem; text-align:center;';
    eqPanel.appendChild(eqTitle);

    const slotNames = ['weapon','offhand','head','chest','legs','hands','boots','implant1','implant2'];
    for (const slotKey of slotNames) {
      const item = p.equipment[slotKey];
      const row  = document.createElement('div');
      row.style.cssText = 'display:flex; align-items:center; gap:8px; border:1px solid #1a3050; padding:6px 8px; cursor:pointer; transition:all 0.15s;';
      row.onmouseover = () => row.style.borderColor = '#00f5ff';
      row.onmouseout  = () => row.style.borderColor = '#1a3050';
      row.innerHTML = `
        <span style="font-size:1.2rem;">${item ? item.icon : '⬜'}</span>
        <div>
          <div style="font-size:0.65rem;color:#888;letter-spacing:0.1em;">${slotKey.toUpperCase()}</div>
          <div style="font-size:0.75rem;color:${item ? RARITY_COLORS[item.rarity]||'#fff' : '#444'};">
            ${item ? item.name : '—'}
          </div>
        </div>
      `;
      eqPanel.appendChild(row);
    }
    overlay.appendChild(eqPanel);

    // Center: inventory grid
    const invPanel = document.createElement('div');
    invPanel.style.cssText = 'display:flex; flex-direction:column; gap:8px;';
    const invTitle = document.createElement('div');
    invTitle.textContent = '— INVENTORY —';
    invTitle.style.cssText = 'color:#00f5ff; letter-spacing:0.3em; font-size:0.75rem; text-align:center;';
    invPanel.appendChild(invTitle);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid; grid-template-columns:repeat(8,56px); gap:4px;';
    for (let i = 0; i < 32; i++) {
      const item = p.inventory[i];
      const cell = document.createElement('div');
      cell.style.cssText = `
        width:56px; height:56px; border:1px solid ${this._selectedSlot === i ? '#00f5ff' : '#1a3050'};
        background:#060d18; display:flex; align-items:center; justify-content:center;
        cursor:pointer; position:relative; transition:all 0.15s; font-size:1.4rem;
      `;
      if (item) {
        cell.textContent = item.icon || '?';
        const rarBar = document.createElement('div');
        rarBar.style.cssText = `position:absolute; top:0; left:0; width:100%; height:2px; background:${RARITY_COLORS[item.rarity]||'#888'};`;
        cell.appendChild(rarBar);
        if (item.qty > 1) {
          const qty = document.createElement('div');
          qty.style.cssText = 'position:absolute; bottom:2px; right:4px; font-size:0.55rem; color:#ffee00;';
          qty.textContent = item.qty;
          cell.appendChild(qty);
        }
      }
      cell.onmouseover = () => { cell.style.borderColor = '#00f5ff'; this._showTooltip(item, cell); };
      cell.onmouseout  = () => { cell.style.borderColor = this._selectedSlot === i ? '#00f5ff' : '#1a3050'; this._hideTooltip(); };
      cell.onclick     = () => this._onInvCellClick(i);
      grid.appendChild(cell);
    }
    invPanel.appendChild(grid);
    overlay.appendChild(invPanel);

    // Right: stats
    const statsPanel = document.createElement('div');
    statsPanel.style.cssText = 'display:flex; flex-direction:column; gap:6px; min-width:160px;';
    const statsTitle = document.createElement('div');
    statsTitle.textContent = '— STATS —';
    statsTitle.style.cssText = 'color:#00f5ff; letter-spacing:0.3em; font-size:0.75rem; text-align:center;';
    statsPanel.appendChild(statsTitle);

    const stats = [
      ['HP', `${Math.round(p.hp)}/${p.maxHp}`, '#ff3366'],
      ['EP', `${Math.round(p.ep)}/${p.maxEp}`, '#00aaff'],
      ['DMG', p.damage, '#ffee00'],
      ['ARMOR', p.armor, '#00ff88'],
      ['SPD', Math.round(p.speed), '#00f5ff'],
      ['CRIT', `${Math.round(p.critChance*100)}%`, '#ff9900'],
      ['DODGE', `${Math.round(p.dodgeChance*100)}%`, '#cc00ff'],
    ];
    for (const [label, value, color] of stats) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; justify-content:space-between; font-size:0.75rem; padding:4px 8px; border-bottom:1px solid #0a1020;';
      row.innerHTML = `<span style="color:#888;">${label}</span><span style="color:${color};">${value}</span>`;
      statsPanel.appendChild(row);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'menu-btn btn-back';
    closeBtn.style.marginTop = '16px';
    closeBtn.textContent = '[ CLOSE ]';
    closeBtn.onclick = () => this.closeInventory();
    statsPanel.appendChild(closeBtn);
    overlay.appendChild(statsPanel);
  }

  _onInvCellClick(slot) {
    const p    = this.game.player;
    const item = p.inventory[slot];
    if (!item) { this._selectedSlot = -1; return; }

    if (item.slot) {
      p.equip(slot);
      bus.emit(EV.SFX, 'uiClick', 0.4);
      bus.emit(EV.LOG, `Equipped: ${item.name}`, 'info');
    } else if (item.type === 'consumable') {
      this._useConsumable(item, slot);
    }
    this._renderInventoryUI();
  }

  _useConsumable(item, slot) {
    const p = this.game.player;
    if (item.effect === 'heal') {
      p.heal(item.power);
      bus.emit(EV.LOG, `Used ${item.name} — restored ${item.power} HP`, 'heal');
      bus.emit(EV.SFX, 'heal', 0.6);
    } else if (item.effect === 'energy') {
      p.ep = Math.min(p.maxEp, p.ep + item.power);
      bus.emit(EV.LOG, `Used ${item.name} — restored ${item.power} EP`, 'info');
    }
    p.removeItem(slot, 1);
  }

  _showTooltip(item, el) {
    if (!item) return;
    // Simple console for now — full tooltip rendered in HUD
  }

  _hideTooltip() {}

  get isOpen() { return this._open; }
}
