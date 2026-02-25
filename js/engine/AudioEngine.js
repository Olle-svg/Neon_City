// ═══════════════════════════════════════════════════════
//  AudioEngine — Procedural music + SFX via Web Audio API
// ═══════════════════════════════════════════════════════
export class AudioEngine {
  constructor() {
    this.ctx     = null;
    this.master  = null;
    this.musicGain = null;
    this.sfxGain   = null;
    this.enabled = true;
    this._musicNodes = [];
    this._trackIndex = -1;
    this._initialized = false;
  }

  init() {
    if (this._initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master    = this.ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.6; this.musicGain.connect(this.master);
      this.sfxGain   = this.ctx.createGain(); this.sfxGain.gain.value = 0.8;   this.sfxGain.connect(this.master);
      this._initialized = true;
      this.playAmbient();
    } catch(e) { console.warn('AudioEngine init failed:', e); this.enabled = false; }
  }

  _ensureContext() { if (this.ctx?.state === 'suspended') this.ctx.resume(); }

  // ─── Procedural music ─────────────────────────────
  playAmbient() {
    if (!this.enabled || !this._initialized) return;
    this._ensureContext();
    this._stopMusic();
    this._buildCyberpunkTrack();
  }

  _buildCyberpunkTrack() {
    const ctx = this.ctx, t = ctx.currentTime;
    const bpm = 90, beat = 60 / bpm;

    // Bass drone
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sawtooth';
    bassOsc.frequency.value = 55;
    bassGain.gain.setValueAtTime(0, t);
    bassGain.gain.linearRampToValueAtTime(0.18, t + 2);
    bassOsc.connect(bassGain); bassGain.connect(this.musicGain);
    bassOsc.start(t); this._musicNodes.push(bassOsc, bassGain);

    // Arpeggio sequence
    const notes = [110, 130.81, 146.83, 164.81, 174.61, 196, 220];
    const arpGain = ctx.createGain(); arpGain.gain.value = 0.07;
    const arpFilter = ctx.createBiquadFilter();
    arpFilter.type = 'bandpass'; arpFilter.frequency.value = 800; arpFilter.Q.value = 4;
    arpGain.connect(arpFilter); arpFilter.connect(this.musicGain);
    this._musicNodes.push(arpGain, arpFilter);

    const scheduleArp = () => {
      if (!this.enabled) return;
      const now = ctx.currentTime;
      for (let i = 0; i < 8; i++) {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = notes[i % notes.length] * (Math.random() > 0.85 ? 2 : 1);
        const env = ctx.createGain();
        const st = now + i * beat * 0.5;
        env.gain.setValueAtTime(0, st);
        env.gain.linearRampToValueAtTime(1, st + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, st + beat * 0.45);
        osc.connect(env); env.connect(arpGain);
        osc.start(st); osc.stop(st + beat * 0.5);
      }
      this._arpTimeout = setTimeout(scheduleArp, beat * 0.5 * 8 * 1000 * 0.9);
    };
    scheduleArp();

    // Atmospheric pad
    const padFreqs = [55, 82.41, 110];
    padFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = i * 7;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.05, t + 4 + i);
      osc.connect(gain); gain.connect(this.musicGain);
      osc.start(t); this._musicNodes.push(osc, gain);
    });

    // Sub kick (noise burst every beat)
    this._kickInterval = setInterval(() => this._playKick(), beat * 1000);
  }

  _playKick() {
    if (!this.enabled) return;
    const ctx = this.ctx; const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain); gain.connect(this.musicGain);
    osc.start(t); osc.stop(t + 0.2);
  }

  _stopMusic() {
    clearInterval(this._kickInterval);
    clearTimeout(this._arpTimeout);
    for (const n of this._musicNodes) { try { n.disconnect(); if (n.stop) n.stop(); } catch(e) {} }
    this._musicNodes = [];
  }

  // ─── SFX synthesis ────────────────────────────────
  play(sfx, volume = 1, pitch = 1) {
    if (!this.enabled || !this._initialized) return;
    this._ensureContext();
    const generators = {
      hit:       () => this._noise(0.12, 0.08, 800,  'bandpass', 8),
      hitHeavy:  () => this._noise(0.20, 0.15, 200,  'lowpass',  2),
      shoot:     () => this._noise(0.08, 0.06, 2000, 'highpass', 1),
      explosion: () => this._noise(0.5,  0.4,  100,  'lowpass',  1, 0.8),
      crit:      () => this._tone(880, 0.1, 'square', 0.12),
      miss:      () => this._tone(200, 0.08, 'sine',  0.15, -2),
      dodge:     () => this._tone(660, 0.06, 'sine',  0.1, 1),
      heal:      () => this._tone(528, 0.2,  'sine',  0.3, 2),
      levelUp:   () => this._fanfare(),
      pickup:    () => this._tone(880, 0.1,  'sine',  0.2, 3),
      alert:     () => this._alert(),
      hack:      () => this._hackSfx(),
      door:      () => this._tone(180, 0.15, 'sawtooth', 0.2, -1),
      step:      () => this._noise(0.04, 0.03, 1500, 'bandpass', 20),
      uiClick:   () => this._tone(440, 0.05, 'square', 0.06, 1),
      uiHover:   () => this._tone(660, 0.03, 'sine',   0.04, 1),
    };
    if (generators[sfx]) generators[sfx]();
  }

  _noise(attack, decay, freq, filterType, Q = 2, dur = null) {
    const ctx = this.ctx; const t = ctx.currentTime;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = filterType; filter.frequency.value = freq; filter.Q.value = Q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.3, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, t + attack + decay);
    src.connect(filter); filter.connect(gain); gain.connect(this.sfxGain);
    src.start(t); src.stop(t + attack + decay + 0.05);
  }

  _tone(freq, attack, type, decay, detune = 0) {
    const ctx = this.ctx; const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq; osc.detune.value = detune * 100;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.2, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, t + attack + decay);
    osc.connect(gain); gain.connect(this.sfxGain);
    osc.start(t); osc.stop(t + attack + decay + 0.05);
  }

  _fanfare() {
    const ctx = this.ctx; const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = f;
      const st = t + i * 0.1;
      gain.gain.setValueAtTime(0, st); gain.gain.linearRampToValueAtTime(0.25, st + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.4);
      osc.connect(gain); gain.connect(this.sfxGain);
      osc.start(st); osc.stop(st + 0.5);
    });
  }

  _alert() {
    const ctx = this.ctx; const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square'; osc.frequency.value = 880;
    osc.frequency.setValueAtTime(880, t); osc.frequency.setValueAtTime(660, t + 0.1);
    osc.frequency.setValueAtTime(880, t + 0.2); osc.frequency.setValueAtTime(660, t + 0.3);
    gain.gain.setValueAtTime(0.1, t); gain.gain.setValueAtTime(0.1, t + 0.35);
    gain.gain.linearRampToValueAtTime(0, t + 0.45);
    osc.connect(gain); gain.connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.5);
  }

  _hackSfx() {
    const ctx = this.ctx; const t = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 200 + Math.random() * 2000;
      const st = t + i * 0.05;
      gain.gain.setValueAtTime(0.08, st); gain.gain.exponentialRampToValueAtTime(0.001, st + 0.04);
      osc.connect(gain); gain.connect(this.sfxGain);
      osc.start(st); osc.stop(st + 0.05);
    }
  }

  // ─── Settings ─────────────────────────────────────
  setMasterVolume(v) { if (this.master) this.master.gain.value = v; }
  setMusicVolume(v)  { if (this.musicGain) this.musicGain.gain.value = v; }
  setSFXVolume(v)    { if (this.sfxGain) this.sfxGain.gain.value = v; }

  dispose() { this._stopMusic(); if (this.ctx) this.ctx.close(); }
}
