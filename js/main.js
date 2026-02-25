// ═══════════════════════════════════════════════════════
//  NEON CITY: CHRONICLES — Main Entry Point
//  The game loop, system orchestration, and initialisation
// ═══════════════════════════════════════════════════════

import { CONFIG, DISTRICTS } from './config.js';
import { el, show, hide, clamp, rand, randInt, randPick, chance } from './utils.js';
import { bus, EV }           from './engine/EventBus.js';
import { InputManager }      from './engine/InputManager.js';
import { AudioEngine }       from './engine/AudioEngine.js';
import { ParticleSystem }    from './engine/ParticleSystem.js';
import { Renderer }          from './engine/Renderer.js';
import { SaveSystem }        from './engine/SaveSystem.js';
import { Camera }            from './world/Camera.js';
import { DayNightCycle }     from './world/DayNightCycle.js';
import { WorldGenerator }    from './world/WorldGenerator.js';
import { TileMap }           from './world/TileMap.js';
import { Player }            from './entities/Player.js';
import { Enemy }             from './entities/Enemy.js';
import { PathFinder }        from './ai/PathFinder.js';
import { CombatSystem }      from './systems/CombatSystem.js';
import { SkillSystem }       from './systems/SkillSystem.js';
import { InventorySystem }   from './systems/InventorySystem.js';
import { QuestSystem }       from './systems/QuestSystem.js';
import { FactionSystem }     from './systems/FactionSystem.js';
import { HackingSystem }     from './systems/HackingSystem.js';
import { HUD }               from './ui/HUD.js';
import { DialogueSystem }    from './ui/DialogueSystem.js';
import { MenuSystem }        from './ui/MenuSystem.js';
import { CLASSES }           from './data/classes.js';
import { ENEMY_TYPES, DISTRICT_ENEMIES, BOSS_SPAWNS } from './data/enemies.js';
import { ITEMS }             from './data/items.js';
import { SKILL_TREES }       from './data/skills.js';
import { QUESTS }            from './data/quests.js';
import { DIALOGUE_TREES }    from './data/dialogue.js';

// ═══════════════════════════════════════════════════════
class NeonCityGame {
  constructor() {
    // Core subsystems
    this.input     = new InputManager();
    this.audio     = new AudioEngine();
    this.particles = new ParticleSystem();
    this.renderer  = new Renderer();
    this.camera    = new Camera();
    this.dayNight  = new DayNightCycle();
    this.save      = new SaveSystem(this);

    // Data refs
    this.itemData  = ITEMS;

    // Runtime state
    this._running  = false;
    this._paused   = false;
    this._lastTime = 0;
    this._accumulator = 0;
    this.worldSeed = CONFIG.SEED;

    // Stats
    this._stats = { kills: 0, time: 0, distance: 0 };
    this._shakeEnabled = true;
    this._autoSaveTimer = 0;
    this._rainTimer = 0;
    this._prevPlayerX = 0;
    this._prevPlayerY = 0;

    // Entities
    this.player    = null;
    this.enemies   = [];
    this.npcs      = [];

    // World
    this.tileMap   = null;
    this.currentDistrict = DISTRICTS[0];
    this._interactionTarget = null;

    // Systems (created after world gen)
    this.combat    = null;
    this.skills    = null;
    this.inventory = null;
    this.quests    = null;
    this.factions  = null;
    this.hacking   = null;
    this.hud       = null;
    this.dialogue  = null;
    this.menus     = null;
    this.pathFinder= null;

    this._bindGlobalEvents();
  }

  // ─── Initialisation ──────────────────────────────
  async init() {
    this._showLoading('Booting systems…', 10);
    await this._sleep(200);
    this._showLoading('Loading world data…', 30);
    await this._sleep(200);
    this.menus = new MenuSystem(this);
    this._showLoading('Calibrating neural interface…', 55);
    await this._sleep(300);
    this._showLoading('Synchronising faction data…', 75);
    await this._sleep(200);
    this._showLoading('Initialising audio…', 90);
    await this._sleep(100);
    this._showLoading('READY', 100);
    await this._sleep(300);
    this.menus.showMainMenu();
  }

  _showLoading(text, pct) {
    el('loading-bar').style.width = pct + '%';
    el('loading-text').textContent = text;
  }

  _sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  // ─── New game ─────────────────────────────────────
  async startNewGame(classData) {
    hide('char-select');
    show('loading-screen');
    el('loading-bar').style.width = '0%';

    this._showLoading('Generating city…', 20);
    await this._sleep(100);

    // Generate world
    const gen  = new WorldGenerator(this.worldSeed);
    const data = gen.generate();
    this.tileMap = new TileMap(data);
    this.pathFinder = new PathFinder(this.tileMap);

    this._showLoading('Deploying runner…', 50);
    await this._sleep(100);

    // Create player
    const spawn = this.tileMap.spawnPoints[0] || { x: 2880, y: 2880 };
    this.player = new Player(spawn.x, spawn.y, classData);
    this.player.input  = this.input;
    this.player.camera = this.camera;
    this._prevPlayerX  = spawn.x;
    this._prevPlayerY  = spawn.y;

    // Camera
    this.camera.x = spawn.x;
    this.camera.y = spawn.y;
    this.camera.minX = 0; this.camera.maxX = this.tileMap.W * CONFIG.TILE_SIZE;
    this.camera.minY = 0; this.camera.maxY = this.tileMap.H * CONFIG.TILE_SIZE;

    this._showLoading('Spawning hostiles…', 70);
    await this._sleep(100);

    // Systems
    this.combat    = new CombatSystem(this);
    this.skills    = new SkillSystem(this, SKILL_TREES);
    this.inventory = new InventorySystem(this);
    this.quests    = new QuestSystem(this, QUESTS);
    this.factions  = new FactionSystem(this);
    this.hacking   = new HackingSystem(this);
    this.hud       = new HUD(this);
    this.dialogue  = new DialogueSystem(this);

    // Give starting gear
    this._giveStartingGear(classData);

    // Spawn initial enemies
    this._spawnEnemies();

    // Start intro quest
    this.quests.start('intro_01');
    this.quests.start('side_bounty_01');

    this._showLoading('LINK ESTABLISHED', 100);
    await this._sleep(400);

    hide('loading-screen');
    show('game-container');
    this.audio.init();
    this._running = true;
    this._lastTime = performance.now();
    requestAnimationFrame((t) => this._gameLoop(t));

    bus.emit(EV.GAME_START, { player: this.player });
    bus.emit(EV.NOTIFICATION, `Welcome to Neon City, ${classData.name}`);
    bus.emit(EV.LOG, 'Neural link established. Stay alive.', 'info');
  }

  _giveStartingGear(classData) {
    const p = this.player;
    p.addItem({ ...ITEMS.find(i => i.id === 'pistol_10mm'), qty: 1 });
    p.addItem({ ...ITEMS.find(i => i.id === 'medkit_s'), qty: 3 });
    p.addItem({ ...ITEMS.find(i => i.id === 'energy_s'), qty: 2 });

    if (classData.id === 'heavy_enforcer') {
      p.addItem({ ...ITEMS.find(i => i.id === 'chest_kevlar'), qty: 1 });
    } else if (classData.id === 'ghost_operative') {
      p.addItem({ ...ITEMS.find(i => i.id === 'boots_run'), qty: 1 });
    } else {
      p.addItem({ ...ITEMS.find(i => i.id === 'chest_leather'), qty: 1 });
    }

    // Auto-equip weapon and chest
    const wslot = p.inventory.findIndex(i => i?.type === 'weapon');
    if (wslot !== -1) p.equip(wslot);
    const cslot = p.inventory.findIndex(i => i?.slot === 'chest');
    if (cslot !== -1) p.equip(cslot);
  }

  _spawnEnemies() {
    this.enemies = [];
    const TS = CONFIG.TILE_SIZE;
    const spawnDensity = CONFIG.ENEMY_SPAWN_DENSITY;

    for (let i = 0; i < DISTRICTS.length; i++) {
      const district  = DISTRICTS[i];
      const enemyPool = DISTRICT_ENEMIES[district.id] || ['street_punk'];
      const count     = Math.floor(80 + i * 15);

      for (let j = 0; j < count; j++) {
        // Find a tile in this district
        let placed = false;
        for (let tries = 0; tries < 50 && !placed; tries++) {
          const tx = randInt(5, this.tileMap.W - 5);
          const ty = randInt(5, this.tileMap.H - 5);
          const di = this.tileMap.districtMap[ty * this.tileMap.W + tx];
          if (di !== i) continue;
          if (this.tileMap.isSolid(tx, ty)) continue;

          const wx = (tx + 0.5) * TS, wy = (ty + 0.5) * TS;
          const typeId = randPick(enemyPool);
          const type   = ENEMY_TYPES[typeId];
          if (!type) continue;

          const level = randInt(Math.max(1, district.danger), district.danger + 2);
          const enemy = new Enemy(wx, wy, type, level);
          enemy.faction = type.faction;

          // Set patrol points
          const pts = [];
          for (let p = 0; p < 3; p++) {
            const px = (tx + randInt(-5,5) + 0.5) * TS;
            const py = (ty + randInt(-5,5) + 0.5) * TS;
            if (!this.tileMap.isSolidWorld(px, py)) pts.push({ x: px, y: py });
          }
          if (pts.length > 0) enemy.setPatrolPoints(pts);

          this.enemies.push(enemy);
          placed = true;
        }
      }
    }

    // Boss spawns
    for (const bs of BOSS_SPAWNS) {
      const distIdx = DISTRICTS.findIndex(d => d.id === bs.districtId);
      if (distIdx < 0) continue;
      for (let tries = 0; tries < 100; tries++) {
        const tx = randInt(5, this.tileMap.W - 5);
        const ty = randInt(5, this.tileMap.H - 5);
        const di = this.tileMap.districtMap[ty * this.tileMap.W + tx];
        if (di !== distIdx) continue;
        if (this.tileMap.isSolid(tx, ty)) continue;
        const type  = ENEMY_TYPES[bs.type];
        if (!type) break;
        const boss = new Enemy((tx + 0.5) * TS, (ty + 0.5) * TS, type, bs.level);
        boss.faction = type.faction;
        this.enemies.push(boss);
        break;
      }
    }

    console.log(`[Game] Spawned ${this.enemies.length} enemies`);
  }

  // ─── Main game loop ───────────────────────────────
  _gameLoop(timestamp) {
    if (!this._running) return;
    requestAnimationFrame((t) => this._gameLoop(t));

    const raw_dt = Math.min((timestamp - this._lastTime) / 1000, 0.05);
    this._lastTime = timestamp;

    if (this._paused) {
      this.input.update();
      return;
    }

    const dt = raw_dt;
    this._update(dt);
    this._draw(timestamp * 0.001);
  }

  _update(dt) {
    const p = this.player;
    this._stats.time += dt;

    // ── Input handling ───────────────────────────
    // Pause
    if (this.input.isJustDown('Escape')) {
      if (this.dialogue.isActive) {
        this.dialogue.end();
      } else if (this.inventory?.isOpen) {
        this.inventory.closeInventory();
      } else {
        this._paused ? this.resume() : this.pause();
      }
    }

    // Ability hotkeys
    if (!this._paused && !this.dialogue.isActive && !this.hacking.active) {
      this._handleAbilityInput(p);
      // Inventory
      if (this.input.isJustDown('KeyI') || this.input.isJustDown('Tab')) {
        this.inventory?.isOpen ? this.inventory.closeInventory() : this.inventory?.openInventory();
      }
      // Skill tree
      if (this.input.isJustDown('KeyP')) this.menus?.openSkillTree();
      // Map
      if (this.input.isJustDown('KeyM')) this.menus?.openMap();
      // Interact
      if (this.input.isJustDown('KeyF')) this._tryInteract();
      // Melee attack
      if (this.input.isJustDown('MouseLeft') || this.input.isJustDown('KeyZ')) {
        if (!this.inventory?.isOpen) this.combat.processPlayerMelee(p);
      }
      // Ranged attack
      if (this.input.mouse.left && !this.inventory?.isOpen && !this.dialogue.isActive) {
        this.input.updateWorldMouse(this.camera.x, this.camera.y, this.camera.zoom);
        this.combat.processPlayerShoot(p, this.input.mouse.worldX, this.input.mouse.worldY);
      }
      // Quick-use medkit
      if (this.input.isJustDown('KeyH')) this._quickUseMedkit(p);
    }

    if (this._paused) { this.input.update(); return; }

    // ── Systems update ───────────────────────────
    p.update(dt, this.tileMap);
    this.camera.follow(p);
    this.camera.update(dt);
    this.input.updateWorldMouse(this.camera.x, this.camera.y, this.camera.zoom);
    this.input.update();

    this.dayNight.update(dt);
    this.tileMap.update(dt);

    // Enemies
    const sw = this.renderer.sw, sh = this.renderer.sh;
    for (const e of this.enemies) {
      if (!e.alive && e._deathTimer > 2) continue;
      if (!this.camera.isVisible(e.x - 30, e.y - 30, 60, 60, sw, sh, 200)) continue;
      if (e.alive) e.update(dt, p, this.tileMap, this.pathFinder, this.combat.projectiles);
    }

    // Combat system
    this.combat.update(dt);

    // Pathfinder cache cleanup
    this.pathFinder.pruneCache(dt);

    // Inventory pickups
    this.inventory?.update(dt, p);

    // Hacking
    this.hacking.update(dt);

    // Dialogue
    this.dialogue.update(dt);

    // Rain particles
    if (this.dayNight.rainIntensity > 0.1) {
      this._rainTimer += dt;
      if (this._rainTimer > 0.05) {
        this._rainTimer = 0;
        this.particles.rain(this.camera.x, this.camera.y, sw, sh, Math.floor(this.dayNight.rainIntensity * 12));
      }
    }

    // Neon trails for dashing player
    if (p.isDashing) {
      const col = p.classData.color || '#00f5ff';
      const rgb = col === '#ff3366' ? [255,50,100] : col === '#00f5ff' ? [0,200,255] : col === '#ff9900' ? [255,150,0] : [200,0,255];
      this.particles.neonTrail(p.x, p.y, ...rgb, 5);
    }

    // Particles
    this.particles.update(dt);

    // Stats tracking
    const dx = p.x - this._prevPlayerX, dy = p.y - this._prevPlayerY;
    this._stats.distance += Math.hypot(dx, dy) / 48;
    this._prevPlayerX = p.x; this._prevPlayerY = p.y;

    // Kill count
    const prevAlive = this.enemies.filter(e => e.alive).length;

    // District detection
    const tx = Math.floor(p.x / CONFIG.TILE_SIZE);
    const ty = Math.floor(p.y / CONFIG.TILE_SIZE);
    if (tx >= 0 && ty >= 0 && tx < this.tileMap.W && ty < this.tileMap.H) {
      const di = this.tileMap.districtMap[ty * this.tileMap.W + tx];
      if (DISTRICTS[di] && DISTRICTS[di].id !== this.currentDistrict?.id) {
        this.currentDistrict = DISTRICTS[di];
        bus.emit(EV.DISTRICT_ENTER, this.currentDistrict);
        bus.emit(EV.LOG, `Entering: ${this.currentDistrict.name}`, 'info');
      }
    }

    // HUD update
    this.hud.update(dt);
    if (Math.random() < 0.1) this.hud.updateMinimap(); // throttle

    // Auto-save
    this._autoSaveTimer += dt;
    if (this._autoSaveTimer >= 60) {
      this._autoSaveTimer = 0;
      this.save.save();
    }

    // Game over check
    if (!p.alive && p._deathTimer > 1.5) {
      this._triggerGameOver();
    }

    // Remove dead enemies after timeout
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (!this.enemies[i].alive && this.enemies[i]._deathTimer > 3) {
        this.enemies.splice(i, 1);
      }
    }

    // Respawn enemies when count drops low
    if (this.enemies.filter(e => e.alive).length < 30) {
      this._spawnEnemyWave();
    }
  }

  _handleAbilityInput(p) {
    const keys = ['Digit1','Digit2','Digit3','Digit4','KeyQ','KeyE','KeyR'];
    for (let i = 0; i < keys.length; i++) {
      if (this.input.isJustDown(keys[i])) {
        p.useAbility(i, this.enemies.filter(e => e.alive), this.tileMap, this.particles);
      }
    }
  }

  _tryInteract() {
    const p   = this.player;
    const range = 80;

    // Check terminals
    for (const term of this.tileMap.terminals) {
      if (Math.hypot(p.x - term.x, p.y - term.y) < range) {
        if (!term.hacked) {
          term.difficulty = 1 + Math.floor(Math.random() * 3);
          this.hacking.start(term);
          return;
        } else {
          bus.emit(EV.LOG, 'Terminal already accessed.', 'info');
          return;
        }
      }
    }

    // Check loot spots
    for (const loot of this.tileMap.lootSpots) {
      if (!loot.taken && Math.hypot(p.x - loot.x, p.y - loot.y) < range) {
        loot.taken = true;
        bus.emit('world:item_spawn', { x: loot.x, y: loot.y, type: 'random' });
        this.particles.pickup(loot.x, loot.y);
        bus.emit(EV.SFX, 'pickup', 0.5);
        return;
      }
    }
  }

  _quickUseMedkit(p) {
    for (let i = 0; i < p.inventory.length; i++) {
      const item = p.inventory[i];
      if (item?.effect === 'heal') {
        p.heal(item.power);
        p.removeItem(i, 1);
        bus.emit(EV.LOG, `Used ${item.name}: +${item.power} HP`, 'heal');
        bus.emit(EV.SFX, 'heal', 0.5);
        this.particles.pickup(p.x, p.y);
        return;
      }
    }
    bus.emit(EV.LOG, 'No medkits!', 'warning');
  }

  _spawnEnemyWave() {
    const count = randInt(8, 15);
    const p     = this.player;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const dist  = rand(800, 1400);
      const wx    = p.x + Math.cos(angle) * dist;
      const wy    = p.y + Math.sin(angle) * dist;
      const tx    = Math.floor(wx / CONFIG.TILE_SIZE);
      const ty    = Math.floor(wy / CONFIG.TILE_SIZE);
      if (tx < 0 || ty < 0 || tx >= this.tileMap.W || ty >= this.tileMap.H) continue;
      if (this.tileMap.isSolid(tx, ty)) continue;

      const di     = this.tileMap.districtMap[ty * this.tileMap.W + tx];
      const district = DISTRICTS[di];
      if (!district) continue;
      const pool   = DISTRICT_ENEMIES[district.id] || ['street_punk'];
      const typeId = randPick(pool);
      const type   = ENEMY_TYPES[typeId];
      if (!type) continue;

      const level = clamp(this.player.level + randInt(-1, 2), 1, 10);
      const enemy = new Enemy(wx, wy, type, level);
      enemy.faction = type.faction;
      this.enemies.push(enemy);
    }
  }

  // ─── Draw ─────────────────────────────────────────
  _draw(time) {
    const { renderer: R, camera: cam, tileMap, player: p, dayNight: dn } = this;
    const sw = R.sw, sh = R.sh;

    // BG layer
    R.drawBackground(dn.skyColor, dn.ambientLight, time);

    // World layer
    R.clearWorld();
    const ctx = R.worldCtx;

    tileMap.draw(ctx, cam, sw, sh, dn.ambientLight, time);

    cam.apply(ctx, sw, sh);

    // Loot world items
    this.inventory?.drawWorldItems(ctx);

    // Enemies
    for (const e of this.enemies) {
      if (!cam.isVisible(e.x - 30, e.y - 30, 60, 60, sw, sh)) continue;
      e.draw(ctx);
    }

    // Projectiles
    for (const proj of this.combat.projectiles) {
      if (!cam.isVisible(proj.x - 20, proj.y - 20, 40, 40, sw, sh)) continue;
      proj.draw(ctx);
    }

    // Player
    p.draw(ctx);

    cam.restore(ctx);

    // FX layer
    R.clearFX();

    // Particles
    this.particles.draw(R.fxCtx, cam.x, cam.y, sw, sh);

    // Post processing
    R.drawBloom();
    R.drawWeather(dn, cam);

    // UI layer
    R.clearUI();
    this.hud.drawCanvas(R.uiCtx, sw, sh, 0.016);
    this.combat.drawDamageNumbers(R.uiCtx, cam, sw, sh);

    // Interaction prompt
    this._drawInteractionPrompt(R.uiCtx, cam, sw, sh);
  }

  _drawInteractionPrompt(ctx, cam, sw, sh) {
    const p     = this.player;
    const range = 80;
    let label   = null;
    let wx = 0, wy = 0;

    for (const term of this.tileMap.terminals) {
      if (!term.hacked && Math.hypot(p.x - term.x, p.y - term.y) < range) {
        label = '[F] HACK TERMINAL'; wx = term.x; wy = term.y; break;
      }
    }
    for (const loot of this.tileMap.lootSpots) {
      if (!loot.taken && Math.hypot(p.x - loot.x, p.y - loot.y) < range) {
        label = '[F] LOOT'; wx = loot.x; wy = loot.y; break;
      }
    }

    if (!label) return;
    const sp = cam.worldToScreen(wx, wy - 30, sw, sh);
    ctx.save();
    ctx.font      = '0.75rem monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00f5ff';
    ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 8;
    ctx.fillText(label, sp.x, sp.y);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // ─── Pause / Resume ───────────────────────────────
  pause()  { this._paused = true;  this.menus?.openPause(); bus.emit(EV.GAME_PAUSE); }
  resume() { this._paused = false; this.menus?.closePause(); bus.emit(EV.GAME_RESUME); }

  stop() {
    this._running = false;
    this.particles.clear();
    this.enemies  = [];
    this.combat && (this.combat.projectiles = []);
  }

  respawnPlayer() {
    const p     = this.player;
    const penaltyCost = Math.floor(p.credits * CONFIG.RESPAWN_CREDIT_PENALTY);
    p.credits  -= penaltyCost;
    p.hp        = p.maxHp;
    p.ep        = p.maxEp;
    p.alive     = true;
    p._deathTimer = 0;
    const spawn = this.tileMap.spawnPoints[0] || { x: 2880, y: 2880 };
    p.x = spawn.x; p.y = spawn.y;
    this.camera.x = spawn.x; this.camera.y = spawn.y;
    hide('game-over');
    bus.emit(EV.LOG, `Respawned. Lost ¢${penaltyCost}.`, 'warning');
  }

  loadSave() {
    const data = this.save.load();
    if (!data) { bus.emit(EV.LOG, 'No save found.', 'warning'); return; }
    const cls = CLASSES.find(c => c.id === data.player.className) || CLASSES[0];
    this.startNewGame(cls).then(() => {
      this.save.applyLoad(data);
      bus.emit(EV.NOTIFICATION, 'SAVE LOADED');
    });
  }

  _triggerGameOver() {
    this._running = false;
    const p = this.player;
    this.menus?.showGameOver({
      level:    p.level,
      credits:  p.credits,
      kills:    this._stats.kills,
      distance: this._stats.distance,
      time:     this._stats.time,
    });
  }

  // ─── Event bindings ───────────────────────────────
  _bindGlobalEvents() {
    bus.on(EV.KILL, () => this._stats.kills++, this);
    bus.on(EV.SFX,  (sfx, vol, pitch) => this.audio.play(sfx, vol, pitch), this);
    bus.on(EV.PLAYER_DAMAGE, ({ amount }) => {
      if (this._shakeEnabled) this.camera.shake(Math.min(amount * 0.3, 8), 0.15);
    }, this);
    bus.on(EV.PLAYER_DEATH, () => {
      this.camera.shake(12, 0.5);
      bus.emit(EV.LOG, 'YOU HAVE BEEN FLATLINED', 'warning');
    }, this);

    // Listen for world item spawns from loot drops
    bus.on('world:alarm_triggered', ({ x, y }) => {
      for (let i = 0; i < 5; i++) {
        const a = rand(0, Math.PI * 2), d = rand(100, 300);
        const wx = (x || this.camera.x) + Math.cos(a) * d;
        const wy = (y || this.camera.y) + Math.sin(a) * d;
        const tx = Math.floor(wx / CONFIG.TILE_SIZE);
        const ty = Math.floor(wy / CONFIG.TILE_SIZE);
        if (tx < 0 || ty < 0 || tx >= this.tileMap.W || ty >= this.tileMap.H) continue;
        if (this.tileMap.isSolid(tx, ty)) continue;
        const pool = DISTRICT_ENEMIES[this.currentDistrict.id] || ['street_punk'];
        const type = ENEMY_TYPES[randPick(pool)];
        if (!type) continue;
        const e = new Enemy(wx, wy, type, this.player.level);
        this.enemies.push(e);
      }
    }, this);
  }
}

// ─── Bootstrap ────────────────────────────────────────
window.addEventListener('DOMContentLoaded', async () => {
  const game = new NeonCityGame();
  window._game = game; // debug access
  await game.init();
});
