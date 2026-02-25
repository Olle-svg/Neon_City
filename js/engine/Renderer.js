// ═══════════════════════════════════════════════════════
//  Renderer — Multi-layer canvas pipeline with effects
// ═══════════════════════════════════════════════════════
import { CONFIG } from '../config.js';

export class Renderer {
  constructor() {
    this.bgCanvas    = document.getElementById('canvas-bg');
    this.worldCanvas = document.getElementById('canvas-world');
    this.fxCanvas    = document.getElementById('canvas-fx');
    this.uiCanvas    = document.getElementById('canvas-ui');

    this.bgCtx    = this.bgCanvas.getContext('2d');
    this.worldCtx = this.worldCanvas.getContext('2d');
    this.fxCtx    = this.fxCanvas.getContext('2d');
    this.uiCtx    = this.uiCanvas.getContext('2d');

    this.sw = 0;
    this.sh = 0;
    this._screenShakeSettings = true;
    this._scanlines = true;
    this._bloomIntensity = 0.8;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.sw = window.innerWidth;
    this.sh = window.innerHeight;
    for (const c of [this.bgCanvas, this.worldCanvas, this.fxCanvas, this.uiCanvas]) {
      c.width  = this.sw;
      c.height = this.sh;
    }
  }

  // ─── Background layer ─────────────────────────────
  drawBackground(skyColor, ambientLight, time) {
    const ctx = this.bgCtx;
    const sw = this.sw, sh = this.sh;
    ctx.clearRect(0, 0, sw, sh);

    // Sky gradient
    const grd = ctx.createLinearGradient(0, 0, 0, sh);
    grd.addColorStop(0, skyColor);
    grd.addColorStop(1, '#020510');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, sw, sh);

    // Distant city silhouette (parallax bg)
    ctx.fillStyle = 'rgba(10,15,30,0.9)';
    this._drawCitySilhouette(ctx, sw, sh, time);

    // Stars (at night)
    if (ambientLight < 0.5) {
      const starAlpha = (0.5 - ambientLight) * 2;
      ctx.fillStyle = `rgba(200,220,255,${starAlpha * 0.8})`;
      // Static star field (could cache offscreen)
      ctx.save();
      for (let i = 0; i < 80; i++) {
        const sx = ((i * 137 + 31) % sw);
        const sy = ((i * 97  + 17) % (sh * 0.6));
        const r  = i % 7 === 0 ? 1.5 : 0.8;
        ctx.globalAlpha = starAlpha * (0.5 + 0.5 * Math.sin(time * (0.2 + i * 0.01)));
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawCitySilhouette(ctx, sw, sh, time) {
    const buildings = [
      { x: 0,       w: 60,  h: 200 },
      { x: 50,      w: 40,  h: 280 },
      { x: 120,     w: 100, h: 160 },
      { x: 200,     w: 55,  h: 340 },
      { x: 240,     w: 30,  h: 260 },
      { x: 320,     w: 80,  h: 200 },
      { x: 380,     w: 60,  h: 310 },
      { x: 430,     w: 120, h: 180 },
      { x: 540,     w: 50,  h: 380 },
      { x: 600,     w: 90,  h: 220 },
      { x: 700,     w: 70,  h: 290 },
      { x: 770,     w: 40,  h: 260 },
      { x: 820,     w: 110, h: 190 },
      { x: 900,     w: 60,  h: 350 },
      { x: 950,     w: 80,  h: 240 },
      { x: 1050,    w: 55,  h: 310 },
      { x: 1120,    w: 100, h: 200 },
      { x: 1220,    w: 45,  h: 270 },
      { x: 1300,    w: 200, h: 150 },
      { x: 1450,    w: 70,  h: 330 },
      { x: 1500,    w: 50,  h: 260 },
      { x: 1580,    w: 90,  h: 190 },
      { x: 1700,    w: 120, h: 280 },
      { x: 1800,    w: 60,  h: 210 },
      { x: 1900,    w: 100, h: 300 },
    ];

    for (const b of buildings) {
      const by = sh - b.h;
      ctx.fillStyle = 'rgba(8,12,28,0.95)';
      ctx.fillRect(b.x, by, b.w, b.h);

      // Windows
      const cols = Math.floor(b.w / 10);
      const rows = Math.floor(b.h / 12);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((b.x + b.w * 10 + r * 7 + c * 13) % 4 !== 0) {
            const pulse = Math.sin(time * 0.3 + c * r * 0.1) > 0.5;
            ctx.fillStyle = pulse ? 'rgba(255,220,130,0.3)' : 'rgba(80,100,150,0.2)';
            ctx.fillRect(b.x + 2 + c * 10, by + 3 + r * 12, 6, 7);
          }
        }
      }

      // Antenna
      if (b.h > 250) {
        ctx.fillStyle = 'rgba(20,30,60,0.95)';
        ctx.fillRect(b.x + b.w * 0.45, by - 30, 4, 30);
        ctx.fillStyle = `rgba(255,50,80,${0.7 + 0.3 * Math.sin(time * 2 + b.x)})`;
        ctx.beginPath(); ctx.arc(b.x + b.w * 0.45 + 2, by - 32, 3, 0, Math.PI*2); ctx.fill();
      }
    }
  }

  // ─── World layer ─────────────────────────────────
  clearWorld() {
    this.worldCtx.clearRect(0, 0, this.sw, this.sh);
  }

  // ─── FX layer ────────────────────────────────────
  clearFX() {
    this.fxCtx.clearRect(0, 0, this.sw, this.sh);
  }

  // Draw weather effects
  drawWeather(cycle, cam) {
    if (!cycle) return;
    const ctx = this.fxCtx;

    // Rain
    if (cycle.rainIntensity > 0.05) {
      const count = Math.floor(cycle.rainIntensity * 80);
      ctx.strokeStyle = `rgba(100,160,220,${cycle.rainIntensity * 0.3})`;
      ctx.lineWidth   = 0.8;
      ctx.save();
      for (let i = 0; i < count; i++) {
        const x = Math.random() * this.sw;
        const y = Math.random() * this.sh;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 16);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Fog
    if (cycle.fogDensity > 0.05) {
      ctx.fillStyle = cycle.fogColor;
      ctx.fillRect(0, 0, this.sw, this.sh);
    }

    // Storm lightning flash
    if (cycle.stormIntensity > 0.5 && Math.random() < 0.002) {
      ctx.fillStyle = 'rgba(200,220,255,0.15)';
      ctx.fillRect(0, 0, this.sw, this.sh);
    }
  }

  // ─── UI layer ────────────────────────────────────
  clearUI() {
    this.uiCtx.clearRect(0, 0, this.sw, this.sh);
  }

  // Post-process bloom pass (simple glow approximation)
  drawBloom() {
    if (!this._bloomIntensity) return;
    // Compositing trick: draw the world canvas on itself with screen blend
    const ctx = this.fxCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.08 * this._bloomIntensity;
    ctx.filter      = 'blur(6px)';
    ctx.drawImage(this.worldCanvas, 0, 0);
    ctx.filter      = 'none';
    ctx.restore();
  }

  // Chromatic aberration on hit
  drawChromaticAberration(intensity) {
    if (!intensity) return;
    const ctx = this.fxCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = intensity * 0.3;
    ctx.drawImage(this.worldCanvas, -intensity * 2, 0);
    ctx.restore();
  }

  get width()  { return this.sw; }
  get height() { return this.sh; }
}
