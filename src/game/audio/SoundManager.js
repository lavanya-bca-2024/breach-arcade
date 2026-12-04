/**
 * SoundManager — Procedural audio via Web Audio API.
 * All sounds are synthesized inline — no audio files required.
 */

export class SoundManager {
  constructor() {
    this._ctx = null;
    this._enabled = false;
  }

  /** Enable audio. Creates AudioContext on first call (must follow user gesture). */
  enable() {
    this._enabled = true;
    if (!this._ctx) {
      try {
        this._ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      } catch {
        this._enabled = false;
      }
    } else if (this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }
  }

  disable() {
    this._enabled = false;
    if (this._ctx && this._ctx.state === 'running') {
      this._ctx.suspend().catch(() => {});
    }
  }

  /** Resume context if suspended (after user interaction). */
  _resume() {
    if (this._ctx && this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }
  }

  /**
   * Play a short beep at given frequency for given duration.
   * @private
   */
  _beep(frequency, duration, type = 'square', gain = 0.3) {
    if (!this._enabled || !this._ctx) return;
    this._resume();
    const osc = this._ctx.createOscillator();
    const vol = this._ctx.createGain();
    osc.connect(vol);
    vol.connect(this._ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, this._ctx.currentTime);
    vol.gain.setValueAtTime(gain, this._ctx.currentTime);
    vol.gain.exponentialRampToValueAtTime(0.0001, this._ctx.currentTime + duration);
    osc.start(this._ctx.currentTime);
    osc.stop(this._ctx.currentTime + duration);
  }

  /** Hacker bot spawn sound: rising high-pitch blip */
  playSpawn() {
    this._beep(880, 0.12, 'sawtooth', 0.25);
  }

  /** Projectile impact on shield: low thud */
  playImpact() {
    this._beep(220, 0.1, 'triangle', 0.4);
  }

  /** Shield breach / game over: descending alarm */
  playBreach() {
    if (!this._enabled || !this._ctx) return;
    this._resume();
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 1.0);
    vol.gain.setValueAtTime(0.5, ctx.currentTime);
    vol.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.0);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 1.0);
  }
}
