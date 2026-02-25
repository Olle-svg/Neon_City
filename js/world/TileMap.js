// ═══════════════════════════════════════════════════════
//  TileMap — Tile data, collision, rendering
// ═══════════════════════════════════════════════════════
import { CONFIG, TILES, TILE_COLORS, DISTRICTS } from '../config.js';
import { rgba } from '../utils.js';

// Which tiles block movement
const SOLID_TILES = new Set([TILES.WALL, TILES.WATER, TILES.FENCE]);
// Which tiles are interactive
const INTERACTIVE_TILES = new Set([TILES.DOOR, TILES.TERMINAL, TILES.VENT, TILES.STAIRS_UP, TILES.STAIRS_DOWN]);

export class TileMap {
  constructor(worldData) {
    this.W    = CONFIG.WORLD_WIDTH_TILES;
    this.H    = CONFIG.WORLD_HEIGHT_TILES;
    this.TS   = CONFIG.TILE_SIZE;
    this.tiles      = worldData.tiles;
    this.districtMap= worldData.districtMap;
    this.lightMap   = worldData.lightMap;
    this.buildings  = worldData.buildings;
    this.terminals  = worldData.terminals;
    this.lootSpots  = worldData.lootSpots;
    this.spawnPoints= worldData.spawnPoints;

    // Pre-build neon accents list for buildings
    this._neonAccents = this.buildings.filter(b => b.hasNeon);

    // Water animation offset
    this._waterOffset = 0;
  }

  update(dt) {
    this._waterOffset += dt * 0.5;
  }

  // ─── Collision queries ───────────────────────────
  isSolid(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return true;
    return SOLID_TILES.has(this.tiles[ty * this.W + tx]);
  }

  isInteractive(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return false;
    return INTERACTIVE_TILES.has(this.tiles[ty * this.W + tx]);
  }

  getTileAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return TILES.VOID;
    return this.tiles[ty * this.W + tx];
  }

  /** World-coords version */
  isSolidWorld(wx, wy) {
    return this.isSolid(Math.floor(wx / this.TS), Math.floor(wy / this.TS));
  }

  /** AABB vs tilemap collision — returns {x, y} push vector */
  resolveAABB(x, y, w, h) {
    let px = 0, py = 0;
    const margin = 2;
    const x1 = Math.floor((x - w/2 + margin) / this.TS);
    const x2 = Math.floor((x + w/2 - margin) / this.TS);
    const y1 = Math.floor((y - h/2 + margin) / this.TS);
    const y2 = Math.floor((y + h/2 - margin) / this.TS);

    for (let ty = y1; ty <= y2; ty++) {
      for (let tx = x1; tx <= x2; tx++) {
        if (!this.isSolid(tx, ty)) continue;
        const tw = this.TS, th = this.TS;
        const tlx = tx * this.TS, tly = ty * this.TS;
        const overlapX = (x + w/2) - tlx > 0 && tlx + tw - (x - w/2) > 0
          ? Math.min((x + w/2) - tlx, tlx + tw - (x - w/2)) : 0;
        const overlapY = (y + h/2) - tly > 0 && tly + th - (y - h/2) > 0
          ? Math.min((y + h/2) - tly, tly + th - (y - h/2)) : 0;
        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) px += x < tlx + tw/2 ? -overlapX : overlapX;
          else                     py += y < tly + th/2 ? -overlapY : overlapY;
        }
      }
    }
    return { x: px, y: py };
  }

  // ─── Rendering ────────────────────────────────────
  draw(ctx, cam, sw, sh, ambientLight, time) {
    cam.apply(ctx, sw, sh);

    const viewX = cam.x - sw * 0.5 / cam.zoom;
    const viewY = cam.y - sh * 0.5 / cam.zoom;
    const viewW = sw / cam.zoom;
    const viewH = sh / cam.zoom;

    const tx1 = Math.max(0,        Math.floor(viewX / this.TS) - 1);
    const ty1 = Math.max(0,        Math.floor(viewY / this.TS) - 1);
    const tx2 = Math.min(this.W-1, Math.ceil((viewX + viewW) / this.TS) + 1);
    const ty2 = Math.min(this.H-1, Math.ceil((viewY + viewH) / this.TS) + 1);

    for (let y = ty1; y <= ty2; y++) {
      for (let x = tx1; x <= tx2; x++) {
        const t     = this.tiles[y * this.W + x];
        const d     = this.districtMap[y * this.W + x];
        const light = Math.min(1, this.lightMap[y * this.W + x] + ambientLight);
        const px    = x * this.TS, py = y * this.TS;

        this._drawTile(ctx, t, px, py, d, light, time);
      }
    }

    // Building facades
    this._drawBuildings(ctx, cam, sw, sh, ambientLight, time);

    cam.restore(ctx);
  }

  _drawTile(ctx, t, px, py, districtIdx, light, time) {
    const TS = this.TS;
    let baseColor = TILE_COLORS[t] || '#000';

    // Special tile effects
    if (t === TILES.WATER) {
      const wave = Math.sin(this._waterOffset + px * 0.01) * 0.05 + 0.95;
      ctx.fillStyle = rgba('#001428', wave);
      ctx.fillRect(px, py, TS, TS);
      // Reflective shimmer
      ctx.fillStyle = rgba('#003060', 0.4 * Math.abs(Math.sin(this._waterOffset * 2 + px * 0.02)));
      ctx.fillRect(px + TS*0.1, py + TS*0.3, TS*0.8, TS*0.1);
      return;
    }

    if (t === TILES.NEON_SIGN) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 3 + px);
      ctx.fillStyle = baseColor;
      ctx.fillRect(px, py, TS, TS);
      const distColor = DISTRICTS[districtIdx]?.color || '#ff00aa';
      ctx.fillStyle = rgba(distColor, pulse * 0.7);
      ctx.fillRect(px + 4, py + 4, TS - 8, TS - 8);
      return;
    }

    if (t === TILES.TERMINAL) {
      ctx.fillStyle = '#001a2a';
      ctx.fillRect(px, py, TS, TS);
      ctx.fillStyle = rgba('#00f5ff', 0.6 + 0.3 * Math.sin(time * 2));
      ctx.fillRect(px + TS*0.2, py + TS*0.2, TS*0.6, TS*0.6);
      return;
    }

    if (t === TILES.ROAD) {
      ctx.fillStyle = TILE_COLORS[t];
      ctx.fillRect(px, py, TS, TS);
      // Road markings
      if (Math.floor(px / TS) % 12 === 6) {
        ctx.fillStyle = rgba('#ffee00', 0.15);
        ctx.fillRect(px + TS * 0.45, py, TS * 0.1, TS);
      }
      return;
    }

    // Standard tile with light modulation
    ctx.fillStyle = baseColor;
    ctx.fillRect(px, py, TS, TS);

    // Slight ambient overlay for darkness
    if (light < 1) {
      ctx.fillStyle = rgba('#000008', (1 - light) * 0.7);
      ctx.fillRect(px, py, TS, TS);
    }

    // District tint on walls
    if (t === TILES.WALL && districtIdx < DISTRICTS.length) {
      ctx.fillStyle = rgba(DISTRICTS[districtIdx].color, 0.04);
      ctx.fillRect(px, py, TS, TS);
    }
  }

  _drawBuildings(ctx, cam, sw, sh, ambientLight, time) {
    for (const b of this.buildings) {
      if (!cam.isVisible(b.x, b.y, b.w, b.h, sw, sh)) continue;

      // Roof / top
      const floors = Math.min(b.floors, 10);
      const roofH  = floors * 6;

      // Roof highlight
      ctx.fillStyle = rgba(b.hasNeon ? b.neonColor : '#334455', 0.15);
      ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);

      // Neon building accent
      if (b.hasNeon) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 1.5 + b.x * 0.001);
        ctx.strokeStyle = rgba(b.neonColor, 0.7 * pulse);
        ctx.lineWidth   = 2;
        ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
        // Neon sign text placeholder
        ctx.fillStyle = rgba(b.neonColor, 0.6 * pulse);
        ctx.font = '8px monospace';
        ctx.fillText('▮', b.x + b.w * 0.5 - 4, b.y + 14);
      }

      // Windows on tall buildings
      if (floors >= 3) {
        const winW = 5, winH = 6, cols = Math.floor((b.w - 8) / 10), rows = Math.floor((b.h - 8) / 10);
        for (let row = 0; row < Math.min(rows, floors); row++) {
          for (let col = 0; col < cols; col++) {
            const wx = b.x + 4 + col * 10;
            const wy = b.y + 4 + row * 10;
            // Some windows lit, some dark
            const lit = (b.tileX + b.tileY + row + col) % 5 !== 0;
            if (lit) {
              const flicker = 0.6 + 0.4 * Math.sin(time * 0.5 + (col + row + b.tileX) * 1.3);
              ctx.fillStyle = rgba('#ffeeaa', flicker * Math.min(ambientLight + 0.3, 0.9));
              ctx.fillRect(wx, wy, winW, winH);
            }
          }
        }
      }
    }
  }

  /** Draw minimap representation */
  drawMinimap(ctx, mapW, mapH) {
    const sx = mapW / this.W, sy = mapH / this.H;
    ctx.clearRect(0, 0, mapW, mapH);
    ctx.fillStyle = '#010508';
    ctx.fillRect(0, 0, mapW, mapH);

    for (const b of this.buildings) {
      ctx.fillStyle = DISTRICTS[b.district]?.color + '55' || '#334';
      ctx.fillRect(b.tileX * sx, b.tileY * sy, b.tileW * sx, b.tileH * sy);
    }
    // Roads
    for (let y = 0; y < this.H; y += 12) {
      ctx.fillStyle = '#0a1520';
      ctx.fillRect(0, y * sy, mapW, 2 * sy);
    }
    for (let x = 0; x < this.W; x += 12) {
      ctx.fillStyle = '#0a1520';
      ctx.fillRect(x * sx, 0, 2 * sx, mapH);
    }
  }
}
