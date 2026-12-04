/**
 * Projectile — Bullets fired by HackerBots toward the shield/core.
 * Simple 4px neon crimson circles moving in a straight line.
 */

export class Projectile {
  /**
   * @param {string} id  unique identifier
   * @param {number} x   start x
   * @param {number} y   start y
   * @param {number} vx  velocity x (px/s)
   * @param {number} vy  velocity y (px/s)
   * @param {number} damage  damage to shield on impact
   */
  constructor(id, x, y, vx, vy, damage) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
  }

  /**
   * Move the projectile based on velocity and delta time.
   * @param {number} dt  delta time in seconds
   */
  move(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  /**
   * Render the projectile on canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ff2d55';
    ctx.shadowBlur = 6;
    ctx.shadowColor = '#ff2d55';
    ctx.fill();
    ctx.restore();
  }
}
