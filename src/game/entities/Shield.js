/**
 * Shield — Defensive arc/ring that protects the core.
 * Color interpolates cyan → emerald → crimson as integrity falls.
 */

/**
 * Draw the shield as an arc around (cx, cy) with current integrity [0..100].
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx       center x
 * @param {number} cy       center y
 * @param {number} radius   shield radius
 * @param {number} integrity  health percentage [0..100]
 */
export function drawShield(ctx, cx, cy, radius, integrity) {
  // Map integrity to angle: 100% = full circle (2π), 0% = no arc
  const angle = (integrity / 100) * Math.PI * 2;

  // Color interpolation based on integrity
  let r, g, b;
  if (integrity > 50) {
    // 100→50: cyan (0,245,255) → emerald (0,255,136)
    const t = (integrity - 50) / 50;
    r = 0;
    g = 245 + (255 - 245) * (1 - t);
    b = 255 + (136 - 255) * (1 - t);
  } else {
    // 50→0: emerald (0,255,136) → crimson (255,45,85)
    const t = integrity / 50;
    r = 0 + (255 - 0) * (1 - t);
    g = 255 + (45 - 255) * (1 - t);
    b = 136 + (85 - 136) * (1 - t);
  }

  const color = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.shadowBlur = 12;
  ctx.shadowColor = color;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + angle);
  ctx.stroke();
  ctx.restore();
}
