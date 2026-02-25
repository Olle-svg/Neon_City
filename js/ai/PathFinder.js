// ═══════════════════════════════════════════════════════
//  PathFinder — A* pathfinding on tile grid
// ═══════════════════════════════════════════════════════
import { CONFIG } from '../config.js';

const TS = CONFIG.TILE_SIZE;
const W  = CONFIG.WORLD_WIDTH_TILES;
const H  = CONFIG.WORLD_HEIGHT_TILES;

class AStarNode {
  constructor(x, y) { this.x = x; this.y = y; this.g = 0; this.h = 0; this.f = 0; this.parent = null; }
}

export class PathFinder {
  constructor(tileMap) {
    this.tileMap = tileMap;
    this._cache  = new Map();
    this._cacheMaxAge = 2.0;   // seconds
    this._cacheTime   = new Map();
  }

  /** Returns path as array of {x, y} world positions, or null */
  findPath(startWX, startWY, endWX, endWY) {
    const sx = Math.floor(startWX / TS), sy = Math.floor(startWY / TS);
    const ex = Math.floor(endWX   / TS), ey = Math.floor(endWY   / TS);
    if (sx === ex && sy === ey) return [];

    const key = `${sx},${sy}-${ex},${ey}`;
    if (this._cache.has(key)) return this._cache.get(key);

    const path = this._aStar(sx, sy, ex, ey);
    this._cache.set(key, path);
    this._cacheTime.set(key, 0);
    return path;
  }

  pruneCache(dt) {
    for (const [key, age] of this._cacheTime) {
      this._cacheTime.set(key, age + dt);
      if (age + dt > this._cacheMaxAge) {
        this._cache.delete(key);
        this._cacheTime.delete(key);
      }
    }
  }

  _aStar(sx, sy, ex, ey) {
    const open   = [];
    const closed  = new Set();
    const nodeMap = new Map();

    const h = (x, y) => Math.abs(x - ex) + Math.abs(y - ey);

    const start = new AStarNode(sx, sy);
    start.h = h(sx, sy); start.f = start.h;
    open.push(start);
    nodeMap.set(`${sx},${sy}`, start);

    let iterations = 0;
    const MAX_ITER = 400;

    while (open.length > 0 && iterations < MAX_ITER) {
      iterations++;

      // Pop lowest f
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const current = open.splice(bestIdx, 1)[0];
      const ck = `${current.x},${current.y}`;
      if (closed.has(ck)) continue;
      closed.add(ck);

      if (current.x === ex && current.y === ey) {
        return this._reconstructPath(current);
      }

      const dirs = [
        [-1,0],[1,0],[0,-1],[0,1],   // cardinal
        [-1,-1],[1,-1],[-1,1],[1,1], // diagonal (cost 1.4)
      ];
      for (const [dx, dy] of dirs) {
        const nx = current.x + dx, ny = current.y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (this.tileMap.isSolid(nx, ny)) continue;
        if (closed.has(`${nx},${ny}`)) continue;

        // Diagonal: check both cardinal neighbours are passable
        if (dx !== 0 && dy !== 0) {
          if (this.tileMap.isSolid(current.x + dx, current.y)) continue;
          if (this.tileMap.isSolid(current.x, current.y + dy)) continue;
        }

        const moveCost = dx !== 0 && dy !== 0 ? 1.414 : 1;
        const ng = current.g + moveCost;
        const nk = `${nx},${ny}`;

        if (nodeMap.has(nk)) {
          const existing = nodeMap.get(nk);
          if (ng < existing.g) {
            existing.g = ng; existing.f = ng + existing.h; existing.parent = current;
          }
          continue;
        }

        const node = new AStarNode(nx, ny);
        node.g = ng; node.h = h(nx, ny); node.f = node.g + node.h;
        node.parent = current;
        open.push(node);
        nodeMap.set(nk, node);
      }
    }
    return null; // no path
  }

  _reconstructPath(node) {
    const path = [];
    let n = node;
    while (n) {
      path.unshift({ x: (n.x + 0.5) * TS, y: (n.y + 0.5) * TS });
      n = n.parent;
    }
    return path;
  }
}

// ─── Simplified steering (no A*, for quick line-of-sight) ──
export function steerTowards(entity, tx, ty, speed, dt) {
  const dx = tx - entity.x, dy = ty - entity.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return false;
  const nx = dx / dist, ny = dy / dist;
  entity.vx = nx * speed;
  entity.vy = ny * speed;
  entity.angle = Math.atan2(dy, dx);
  return true;
}
