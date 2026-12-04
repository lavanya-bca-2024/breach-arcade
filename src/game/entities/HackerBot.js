/**
 * HackerBot — Enemy entity spawned from PII clues.
 * Moves toward core, fires projectiles at interval.
 */

export class HackerBot {
  /**
   * @param {string} id           unique identifier
   * @param {{category: string, value: string}} clue  source PII clue
   * @param {number} startX
   * @param {number} startY
   * @param {number} speed        pixels per second
   * @param {number} hp           hit points
   * @param {number} fireInterval  ms between projectile fires
   */
  constructor(id, clue, startX, startY, speed, hp, fireInterval) {
    this.id = id;
    this.clue = clue;
    this.x = startX;
    this.y = startY;
    this.speed = speed;
    this.hp = hp;
    this.maxHp = hp;
    this.fireInterval = fireInterval;
    this.lastFired = 0;

    // Derive label and color from category
    this.label = this._labelForCategory(clue.category);
    this.color = this._colorForCategory(clue.category);
  }

  _labelForCategory(cat) {
    const map = {
      email: 'Phisher',
      name: 'Identity Thief',
      birth_year: 'Age-Guesser',
      age: 'Age-Guesser',
      location: 'GeoStalker',
      institution: 'Credential Harvester',
      pet: 'Password Cracker',
      hobby: 'Social Engineer',
      phone: 'SIM Swapper',
    };
    return map[cat] || 'Hacker Bot';
  }

  _colorForCategory(cat) {
    // Higher threat categories = more crimson, lower = more yellow/orange
    const highThreat = new Set(['email', 'name', 'phone', 'institution']);
    return highThreat.has(cat) ? '#ff2d55' : '#ffaa00';
  }

  /**
   * Move toward (cx, cy) at this.speed pixels per second.
   * @param {number} cx   core x
   * @param {number} cy   core y
   * @param {number} dt   delta time in seconds
   */
  move(cx, cy, dt) {
    const dx = cx - this.x;
    const dy = cy - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 1) {
      this.x += (dx / dist) * this.speed * dt;
      this.y += (dy / dist) * this.speed * dt;
    }
  }

  /**
   * Check if enough time has elapsed to fire another projectile.
   * @param {number} now  current timestamp (ms)
   * @returns {boolean}
   */
  shouldFire(now) {
    if (now - this.lastFired >= this.fireInterval) {
      this.lastFired = now;
      return true;
    }
    return false;
  }

  /**
   * Render the bot on canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    ctx.save();

    // Draw bot body (simple 16x16 square with glow)
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;
    ctx.fillRect(this.x - 8, this.y - 8, 16, 16);

    // Draw label above bot
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.fillText(this.label, this.x, this.y - 14);

    // HP bar below bot
    const hpRatio = this.hp / this.maxHp;
    const barWidth = 20;
    const barHeight = 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(this.x - barWidth / 2, this.y + 12, barWidth, barHeight);
    ctx.fillStyle = hpRatio > 0.5 ? '#00ff88' : '#ffaa00';
    ctx.fillRect(this.x - barWidth / 2, this.y + 12, barWidth * hpRatio, barHeight);

    ctx.restore();
  }
}

/**
 * Derive speed and fireInterval from clue severity.
 * Email/name/phone = higher threat → faster speed, more frequent firing.
 *
 * @param {{category: string}} clue
 * @returns {{ speed: number, fireInterval: number }}
 */
export function deriveStats(clue) {
  const highThreat = new Set(['email', 'name', 'phone', 'institution']);
  if (highThreat.has(clue.category)) {
    return { speed: 60, fireInterval: 1500 }; // 60 px/s, fire every 1.5s
  }
  return { speed: 40, fireInterval: 2500 }; // 40 px/s, fire every 2.5s
}
