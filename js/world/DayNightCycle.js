// ═══════════════════════════════════════════════════════
//  DayNightCycle — Time of day, weather, ambience
// ═══════════════════════════════════════════════════════
import { CONFIG }       from '../config.js';
import { lerp, lerpColor, rgba } from '../utils.js';
import { bus, EV }      from '../engine/EventBus.js';

const WEATHER_TYPES = ['clear', 'rain', 'fog', 'storm'];

export class DayNightCycle {
  constructor() {
    this.hour    = 0;    // 0–23.999…
    this.minute  = 0;    // 0–59
    this.day     = 1;
    this._elapsedMs = 0;

    this.weather = 'rain';
    this._weatherTimer = 0;
    this._nextWeatherChange = 300; // seconds

    this.rainIntensity = 0.6;
    this.fogDensity    = 0.0;
    this.stormIntensity= 0.0;
  }

  update(dt) {
    this._elapsedMs += dt * 1000;
    if (this._elapsedMs >= CONFIG.GAME_MINUTE_REAL_MS) {
      this._elapsedMs -= CONFIG.GAME_MINUTE_REAL_MS;
      this.minute++;
      if (this.minute >= 60) {
        this.minute = 0;
        this.hour++;
        if (this.hour >= 24) { this.hour = 0; this.day++; }
      }
    }

    // Weather
    this._weatherTimer += dt;
    if (this._weatherTimer >= this._nextWeatherChange) {
      this._weatherTimer = 0;
      this._nextWeatherChange = 180 + Math.random() * 300;
      const prev = this.weather;
      this.weather = WEATHER_TYPES[Math.floor(Math.random() * WEATHER_TYPES.length)];
      if (this.weather !== prev) bus.emit(EV.NOTIFICATION, `Weather: ${this.weather.toUpperCase()}`);
    }

    // Interpolate weather intensities
    const target = {
      rain:  this.weather === 'rain'  ? 0.7  : this.weather === 'storm' ? 1.0 : 0.0,
      fog:   this.weather === 'fog'   ? 0.6  : this.weather === 'storm' ? 0.3 : 0.0,
      storm: this.weather === 'storm' ? 1.0  : 0.0,
    };
    this.rainIntensity  = lerp(this.rainIntensity,  target.rain,  dt * 0.5);
    this.fogDensity     = lerp(this.fogDensity,     target.fog,   dt * 0.3);
    this.stormIntensity = lerp(this.stormIntensity, target.storm, dt * 0.4);
  }

  /** 0 = midnight, 0.5 = noon, 1 = midnight */
  get normalizedTime() { return ((this.hour + this.minute / 60) % 24) / 24; }

  get isDay()   { return this.hour >= CONFIG.SUNRISE_HOUR && this.hour < CONFIG.SUNSET_HOUR; }
  get isNight() { return !this.isDay; }

  /** Sky overlay colour */
  get skyColor() {
    const t = this.normalizedTime;
    if      (t < 0.1)  return lerpColor('#0a0520', '#1a0a30', t / 0.1);
    else if (t < 0.25) return lerpColor('#1a0a30', '#2a1520', (t - 0.1) / 0.15);
    else if (t < 0.42) return lerpColor('#2a1520', '#0a0f1a', (t - 0.25) / 0.17);
    else if (t < 0.58) return lerpColor('#0a0f1a', '#0a0f1a', 0.5);
    else if (t < 0.7)  return lerpColor('#0a0f1a', '#2a1520', (t - 0.58) / 0.12);
    else if (t < 0.85) return lerpColor('#2a1520', '#1a0a30', (t - 0.7)  / 0.15);
    else               return lerpColor('#1a0a30', '#0a0520', (t - 0.85) / 0.15);
  }

  /** Ambient light level (0 = dark, 1 = full light) */
  get ambientLight() {
    const h = this.hour + this.minute / 60;
    if      (h < 5)  return 0.15;
    else if (h < 7)  return lerp(0.15, 0.5,  (h - 5) / 2);
    else if (h < 10) return lerp(0.5,  0.85, (h - 7) / 3);
    else if (h < 18) return 0.85;
    else if (h < 20) return lerp(0.85, 0.5,  (h - 18) / 2);
    else if (h < 22) return lerp(0.5,  0.2,  (h - 20) / 2);
    else             return 0.2;
  }

  /** Fog overlay rgba string */
  get fogColor() { return rgba('#404060', this.fogDensity * 0.6); }

  get timeString() {
    const h = String(this.hour).padStart(2,'0');
    const m = String(this.minute).padStart(2,'0');
    return `${h}:${m}`;
  }

  get weatherString() {
    const icons = { clear: '☀', rain: '🌧', fog: '🌫', storm: '⛈' };
    return `${icons[this.weather] || ''} ${this.weather.toUpperCase()}`;
  }
}
