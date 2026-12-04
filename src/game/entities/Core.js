/**
 * Core — The player's digital shield core rendered at the canvas center.
 * Draws concentric neon-cyan circles with a pulsing glow.
 */

/**
 * Draw the core at (cx, cy) with a pulse based on timestamp.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx   center x
 * @param {number} cy   center y
 * @param {number} timestamp  performance.now() or Date.now() ms value
 */
export function drawCore(ctx, cx, cy, timestamp) {
  const alpha = 0.4 + 0.3 * Math.sin(timestamp / 600);

  ctx.save();

  // Outer glow ring
  const grd = ctx.createRadialGradient(cx, cy, 4, cx, cy, 32);
  grd.addColorStop(0, `rgba(0, 245, 255, ${alpha})`);
  grd.addColorStop(1, 'rgba(0, 245, 255, 0)');
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.fillStyle = grd;
  ctx.fill();

  // Middle ring
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(0, 245, 255, ${0.6 + 0.3 * Math.sin(timestamp / 400)})`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner filled circle
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(0, 245, 255, ${0.9 + 0.1 * Math.sin(timestamp / 200)})`;
  ctx.fill();

  ctx.restore();
}
