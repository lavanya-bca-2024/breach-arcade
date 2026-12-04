/**
 * GameLoop — Main game orchestrator.
 * Manages entities, collision detection, and render loop.
 */

import { drawCore } from './entities/Core.js';
import { drawShield } from './entities/Shield.js';
import { Projectile } from './entities/Projectile.js';

export class GameLoop {
  /**
   * @param {Object} config
   * @param {HTMLCanvasElement} config.canvas
   * @param {CanvasRenderingContext2D} config.ctx
   * @param {Array<HackerBot>} config.bots
   * @param {SoundManager} config.soundManager
   */
  constructor({ canvas, ctx, bots, soundManager }) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.bots = bots;
    this.soundManager = soundManager;

    this.coreX = canvas.width / 2;
    this.coreY = canvas.height / 2;
    this.shieldRadius = 60;
    this.shieldIntegrity = 100;

    this.projectiles = [];
    this.projectileIdCounter = 0;

    this.state = 'paused'; // 'running' | 'paused' | 'breach'
    this.wave = 1;
    this.score = 0;
    this.startTime = 0;
    this.elapsedSeconds = 0;

    this._lastTimestamp = 0;
    this._animFrameId = null;
    this._boundTick = this._tick.bind(this);
  }

  /** Start or resume the game loop. */
  start() {
    if (this.state === 'breach') return; // Can't start if breached
    this.state = 'running';
    if (this.startTime === 0) this.startTime = performance.now();
    this._lastTimestamp = performance.now();
    this._animFrameId = requestAnimationFrame(this._boundTick);
  }

  /** Pause the game loop. */
  pause() {
    this.state = 'paused';
    if (this._animFrameId !== null) {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
  }

  /** Resume from paused state. */
  resume() {
    if (this.state === 'paused') {
      this.start();
    }
  }

  /** Reset the game to a new state with new bots. */
  reset(newBots) {
    this.pause();
    this.bots = newBots;
    this.projectiles = [];
    this.projectileIdCounter = 0;
    this.shieldIntegrity = 100;
    this.state = 'paused';
    this.wave = 1;
    this.score = 0;
    this.startTime = 0;
    this.elapsedSeconds = 0;
    this._lastTimestamp = 0;
    this._draw(performance.now());
  }

  /** Stop and clean up. */
  stop() {
    this.pause();
  }

  /** Get current game state snapshot. */
  getState() {
    return {
      wave: this.wave,
      botsRemaining: this.bots.length,
      shieldIntegrity: this.shieldIntegrity,
      elapsedSeconds: this.elapsedSeconds,
      state: this.state,
      score: this.score,
    };
  }

  /** Main loop tick. */
  _tick(timestamp) {
    if (this.state !== 'running') return;

    const dt = (timestamp - this._lastTimestamp) / 1000; // seconds
    this._lastTimestamp = timestamp;

    this._update(dt, timestamp);
    this._draw(timestamp);

    if (this.state === 'running') {
      this._animFrameId = requestAnimationFrame(this._boundTick);
    }
  }

  _update(dt, now) {
    // Update elapsed time
    if (this.startTime > 0) {
      this.elapsedSeconds = Math.floor((now - this.startTime) / 1000);
    }

    // Move bots toward core
    for (const bot of this.bots) {
      bot.move(this.coreX, this.coreY, dt);

      // Check if bot reached core (collision distance < shieldRadius)
      const dx = this.coreX - bot.x;
      const dy = this.coreY - bot.y;
      const distToCore = Math.sqrt(dx * dx + dy * dy);
      if (distToCore < this.shieldRadius + 8) {
        // Bot breached shield → damage shield
        this.shieldIntegrity -= 5;
        this.soundManager.playImpact();
        // Remove bot
        const idx = this.bots.indexOf(bot);
        if (idx >= 0) this.bots.splice(idx, 1);
      }

      // Fire projectiles
      if (bot.shouldFire(now)) {
        this._spawnProjectile(bot);
      }
    }

    // Move projectiles
    for (const proj of this.projectiles) {
      proj.move(dt);
    }

    // Remove off-screen projectiles
    this.projectiles = this.projectiles.filter((p) => {
      return (
        p.x >= -20 &&
        p.x <= this.canvas.width + 20 &&
        p.y >= -20 &&
        p.y <= this.canvas.height + 20
      );
    });

    // Projectile-shield collision
    for (const proj of this.projectiles) {
      const dx = this.coreX - proj.x;
      const dy = this.coreY - proj.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= this.shieldRadius) {
        // Hit shield
        this.shieldIntegrity -= proj.damage;
        this.soundManager.playImpact();
        const idx = this.projectiles.indexOf(proj);
        if (idx >= 0) this.projectiles.splice(idx, 1);
      }
    }

    // Clamp integrity floor at 0 (never display negative)
    if (this.shieldIntegrity < 0) this.shieldIntegrity = 0;

    // Check breach condition
    if (this.shieldIntegrity <= 0) {
      this.state = 'breach';
      this.soundManager.playBreach();
      this.pause();
    }

    // Check wave cleared (all bots destroyed)
    if (this.bots.length === 0 && this.state === 'running') {
      // Wave cleared logic (can pause or trigger new wave)
      this.pause();
    }
  }

  _draw(timestamp) {
    const ctx = this.ctx;

    // Clear canvas
    ctx.fillStyle = '#0a0e17';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw core
    drawCore(ctx, this.coreX, this.coreY, timestamp);

    // Draw shield
    drawShield(ctx, this.coreX, this.coreY, this.shieldRadius, this.shieldIntegrity);

    // Draw bots
    for (const bot of this.bots) {
      bot.draw(ctx);
    }

    // Draw projectiles
    for (const proj of this.projectiles) {
      proj.draw(ctx);
    }

    // HUD overlay
    this._drawHUD();
  }

  _drawHUD() {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '14px monospace';
    ctx.fillStyle = '#00f5ff';
    ctx.textAlign = 'left';
    const hud = `Wave ${this.wave} | Bots: ${this.bots.length} | Shield: ${Math.max(0, Math.round(
      this.shieldIntegrity
    ))}% | Time: ${this._formatTime(this.elapsedSeconds)}`;
    ctx.fillText(hud, 10, 20);

    if (this.state === 'breach') {
      ctx.font = '32px monospace';
      ctx.fillStyle = '#ff2d55';
      ctx.textAlign = 'center';
      ctx.fillText('BREACH DETECTED', this.canvas.width / 2, this.canvas.height / 2);
    } else if (this.state === 'paused' && this.bots.length === 0 && this.shieldIntegrity > 0) {
      ctx.font = '24px monospace';
      ctx.fillStyle = '#00ff88';
      ctx.textAlign = 'center';
      ctx.fillText('WAVE CLEARED', this.canvas.width / 2, this.canvas.height / 2);
    }

    ctx.restore();
  }

  _formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  _spawnProjectile(bot) {
    const dx = this.coreX - bot.x;
    const dy = this.coreY - bot.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1) return;

    const speed = 120; // pixels per second
    const vx = (dx / dist) * speed;
    const vy = (dy / dist) * speed;
    const damage = 2;

    const proj = new Projectile(
      `proj_${this.projectileIdCounter++}`,
      bot.x,
      bot.y,
      vx,
      vy,
      damage
    );
    this.projectiles.push(proj);
    this.soundManager.playSpawn();
  }
}
