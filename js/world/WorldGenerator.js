// ═══════════════════════════════════════════════════════
//  WorldGenerator — Procedural cyberpunk city generation
// ═══════════════════════════════════════════════════════
import { CONFIG, TILES, DISTRICTS } from '../config.js';
import { RNG, fractalNoise }        from '../utils.js';

export class WorldGenerator {
  constructor(seed = CONFIG.SEED) {
    this.rng  = new RNG(seed);
    this.seed = seed;
    this.W    = CONFIG.WORLD_WIDTH_TILES;
    this.H    = CONFIG.WORLD_HEIGHT_TILES;
    this.TS   = CONFIG.TILE_SIZE;
  }

  generate() {
    console.log(`[WorldGen] Generating city with seed ${this.seed}…`);
    const tiles   = new Uint8Array(this.W * this.H);
    const districtMap = new Uint8Array(this.W * this.H);
    const lightMap    = new Float32Array(this.W * this.H);
    const buildings   = [];
    const spawnPoints = [];
    const terminals   = [];
    const lootSpots   = [];

    // 1 — Base floor
    tiles.fill(TILES.FLOOR);

    // 2 — District zones (Voronoi-ish)
    const districtCentres = this._placeDistrictCentres();
    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        districtMap[y * this.W + x] = this._nearestDistrict(x, y, districtCentres);
      }
    }

    // 3 — Road network
    this._generateRoads(tiles);

    // 4 — Buildings per district
    this._generateBuildings(tiles, districtMap, buildings, terminals, lootSpots);

    // 5 — Water bodies
    this._generateWater(tiles, districtMap);

    // 6 — Props & detail
    this._addProps(tiles, districtMap);

    // 7 — Light map (neon signs, street lamps)
    this._buildLightMap(lightMap, tiles, buildings);

    // 8 — Player spawn
    spawnPoints.push(this._findClearSpot(tiles, TILES.ROAD));

    console.log(`[WorldGen] Done. Buildings: ${buildings.length}, Terminals: ${terminals.length}`);
    return { tiles, districtMap, lightMap, buildings, spawnPoints, terminals, lootSpots };
  }

  _placeDistrictCentres() {
    const centres = [];
    const margin  = Math.floor(this.W / 8);
    for (let i = 0; i < DISTRICTS.length; i++) {
      let x, y, ok;
      let tries = 0;
      do {
        ok = true;
        x = this.rng.int(margin, this.W - margin);
        y = this.rng.int(margin, this.H - margin);
        for (const c of centres) {
          if (Math.hypot(c.x - x, c.y - y) < this.W / 4) { ok = false; break; }
        }
        tries++;
      } while (!ok && tries < 100);
      centres.push({ x, y, district: i });
    }
    return centres;
  }

  _nearestDistrict(x, y, centres) {
    let best = 0, bestDist = Infinity;
    for (const c of centres) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestDist) { bestDist = d; best = c.district; }
    }
    return best;
  }

  _generateRoads(tiles) {
    // Main grid roads every N tiles
    const major = 12, minor = 6;
    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        const isHMajor = (y % major === 0);
        const isVMajor = (x % major === 0);
        const isHMinor = (y % minor === 0);
        const isVMinor = (x % minor === 0);
        if (isHMajor || isVMajor) { tiles[y * this.W + x] = TILES.ROAD; }
        else if ((isHMinor || isVMinor) && this.rng.bool(0.6)) { tiles[y * this.W + x] = TILES.SIDEWALK; }
      }
    }
  }

  _generateBuildings(tiles, districtMap, buildings, terminals, lootSpots) {
    const gridSize = 12;
    for (let gy = 1; gy < Math.floor(this.H / gridSize) - 1; gy++) {
      for (let gx = 1; gx < Math.floor(this.W / gridSize) - 1; gx++) {
        if (!this.rng.bool(CONFIG.BUILDING_DENSITY)) continue;

        const bx = gx * gridSize + this.rng.int(1,3);
        const by = gy * gridSize + this.rng.int(1,3);
        const bw = this.rng.int(3, 8);
        const bh = this.rng.int(3, 8);

        if (bx + bw >= this.W || by + bh >= this.H) continue;

        const district = districtMap[by * this.W + bx];
        const floors   = this.rng.int(1, 10);
        const hasNeon  = this.rng.bool(0.25);

        // Fill building footprint with walls + interior floor
        for (let dy = 0; dy < bh; dy++) {
          for (let dx = 0; dx < bw; dx++) {
            const isEdge = dx === 0 || dy === 0 || dx === bw-1 || dy === bh-1;
            tiles[(by+dy) * this.W + (bx+dx)] = isEdge ? TILES.WALL : TILES.FLOOR;
          }
        }

        // Door
        const doorSide = this.rng.int(0, 3);
        let doorX = bx, doorY = by;
        if (doorSide === 0) { doorX = bx + Math.floor(bw/2); doorY = by; }
        else if (doorSide === 1) { doorX = bx + bw - 1; doorY = by + Math.floor(bh/2); }
        else if (doorSide === 2) { doorX = bx + Math.floor(bw/2); doorY = by + bh - 1; }
        else { doorX = bx; doorY = by + Math.floor(bh/2); }
        tiles[doorY * this.W + doorX] = TILES.DOOR;

        // Terminal (inside)
        if (this.rng.bool(0.3) && bw > 3 && bh > 3) {
          const tx = bx + this.rng.int(1, bw-2);
          const ty = by + this.rng.int(1, bh-2);
          tiles[ty * this.W + tx] = TILES.TERMINAL;
          terminals.push({ x: (tx + 0.5) * this.TS, y: (ty + 0.5) * this.TS, hacked: false, district });
        }

        // Loot
        if (this.rng.bool(CONFIG.LOOT_SPAWN_CHANCE)) {
          const lx = bx + this.rng.int(1, bw-2);
          const ly = by + this.rng.int(1, bh-2);
          lootSpots.push({ x: (lx + 0.5) * this.TS, y: (ly + 0.5) * this.TS, taken: false });
        }

        buildings.push({
          x: bx * this.TS, y: by * this.TS,
          w: bw * this.TS, h: bh * this.TS,
          floors, district, hasNeon,
          neonColor: DISTRICTS[district].color,
          tileX: bx, tileY: by, tileW: bw, tileH: bh,
        });
      }
    }
  }

  _generateWater(tiles, districtMap) {
    // Add small water features in docks district
    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        const d = districtMap[y * this.W + x];
        if (DISTRICTS[d]?.id === 'docks') {
          const n = fractalNoise(x * 0.08, y * 0.08, 2);
          if (n < -0.3 && tiles[y * this.W + x] === TILES.FLOOR) {
            tiles[y * this.W + x] = TILES.WATER;
          }
        }
      }
    }
  }

  _addProps(tiles, districtMap) {
    for (let y = 1; y < this.H - 1; y++) {
      for (let x = 1; x < this.W - 1; x++) {
        const t = tiles[y * this.W + x];
        if (t === TILES.SIDEWALK && this.rng.bool(0.04)) {
          tiles[y * this.W + x] = TILES.NEON_SIGN;
        }
        if (t === TILES.FLOOR && this.rng.bool(0.015)) {
          tiles[y * this.W + x] = TILES.RUBBLE;
        }
      }
    }
  }

  _buildLightMap(lightMap, tiles, buildings) {
    // Point lights near terminals, neon signs, road intersections
    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        const t = tiles[y * this.W + x];
        if (t === TILES.NEON_SIGN)  lightMap[y * this.W + x] = 1.0;
        else if (t === TILES.TERMINAL) lightMap[y * this.W + x] = 0.8;
        else if (t === TILES.ROAD && (x % 12 === 6) && (y % 12 === 6)) lightMap[y * this.W + x] = 0.9;
      }
    }
  }

  _findClearSpot(tiles, preferType = TILES.FLOOR) {
    const cx = Math.floor(this.W / 2), cy = Math.floor(this.H / 2);
    for (let r = 0; r < 20; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const tx = cx + dx, ty = cy + dy;
          if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) continue;
          if (tiles[ty * this.W + tx] === preferType) {
            return { x: (tx + 0.5) * this.TS, y: (ty + 0.5) * this.TS };
          }
        }
      }
    }
    return { x: cx * this.TS, y: cy * this.TS };
  }
}
