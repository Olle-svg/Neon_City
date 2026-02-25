// ═══════════════════════════════════════════════════════
//  InputManager — Keyboard, mouse, gamepad handling
// ═══════════════════════════════════════════════════════
export class InputManager {
  constructor() {
    this.keys    = new Map();  // key -> { down, justDown, justUp }
    this.mouse   = { x: 0, y: 0, worldX: 0, worldY: 0, left: false, right: false, middle: false, wheel: 0, justLeft: false, justRight: false };
    this.gamepad = null;
    this._prevKeys = new Map();
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (!this.keys.has(e.code) || !this.keys.get(e.code).down) {
        this.keys.set(e.code, { down: true, justDown: true, justUp: false });
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.set(e.code, { down: false, justDown: false, justUp: true });
    });

    // Mouse move
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    // Mouse buttons
    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.mouse.left = true;   this.mouse.justLeft  = true; }
      if (e.button === 1) { this.mouse.middle = true; }
      if (e.button === 2) { this.mouse.right = true;  this.mouse.justRight = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left   = false;
      if (e.button === 1) this.mouse.middle = false;
      if (e.button === 2) this.mouse.right  = false;
    });

    // Mouse wheel
    window.addEventListener('wheel', (e) => { this.mouse.wheel = e.deltaY; }, { passive: true });

    // Prevent context menu
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    // Gamepad
    window.addEventListener('gamepadconnected',    (e) => { this.gamepad = e.gamepad; });
    window.addEventListener('gamepaddisconnected', ()  => { this.gamepad = null; });
  }

  /** Call at start of each frame to clear "just" flags */
  update() {
    for (const [code, state] of this.keys) {
      if (state.justDown) state.justDown = false;
      if (state.justUp)   { this.keys.delete(code); }
    }
    this.mouse.justLeft  = false;
    this.mouse.justRight = false;
    this.mouse.wheel     = 0;
  }

  isDown(code)      { return this.keys.get(code)?.down    ?? false; }
  isJustDown(code)  { return this.keys.get(code)?.justDown ?? false; }
  isJustUp(code)    { return this.keys.get(code)?.justUp   ?? false; }

  // WASD + arrow keys movement vector (normalized)
  getMovement() {
    let x = 0, y = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft'))  x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyW') || this.isDown('ArrowUp'))    y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown'))  y += 1;

    // Gamepad left stick
    if (this.gamepad) {
      const gp = navigator.getGamepads()[this.gamepad.index];
      if (gp) { x += gp.axes[0]; y += gp.axes[1]; }
    }

    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  /** Set world coordinates from camera transform */
  updateWorldMouse(camX, camY, scale = 1) {
    this.mouse.worldX = (this.mouse.x - window.innerWidth  * 0.5) / scale + camX;
    this.mouse.worldY = (this.mouse.y - window.innerHeight * 0.5) / scale + camY;
  }
}
