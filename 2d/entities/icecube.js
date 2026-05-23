const SIZE = 36;
const THAW_TIME = 2.0;
const THAW_RANGE = 55;

export class IceCube {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.w = SIZE; this.h = SIZE;
    this.thawed = false;
    this.thawProgress = 0;
    this.phase = Math.random() * Math.PI * 2;
  }

  get centerX() { return this.x + this.w / 2; }
  get centerY() { return this.y + this.h / 2; }

  canThaw(px, py, hasHeat) {
    if (this.thawed || !hasHeat) return false;
    return Math.hypot(px - this.centerX, py - this.centerY) < THAW_RANGE;
  }

  updateThaw(dt, active) {
    if (this.thawed) return;
    if (active) {
      this.thawProgress += dt / THAW_TIME;
      if (this.thawProgress >= 1) { this.thawProgress = 1; this.thawed = true; }
    } else {
      this.thawProgress = Math.max(0, this.thawProgress - dt * 0.3);
    }
  }

  draw(ctx, time) {
    if (this.thawed) {
      ctx.fillStyle = 'rgba(122,232,255,0.15)';
      ctx.beginPath();
      ctx.ellipse(this.centerX, this.centerY + 12, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const s = Math.sin(time * 3 + this.phase) * 0.15 + 0.85;

    // glow
    ctx.save();
    ctx.shadowColor = '#7ae8ff';
    ctx.shadowBlur = 12 * s;

    // cube body
    ctx.fillStyle = `rgba(122,232,255,${0.7 * s})`;
    ctx.fillRect(this.x, this.y, this.w, this.h);

    // highlight
    ctx.fillStyle = `rgba(255,255,255,${0.3 * s})`;
    ctx.fillRect(this.x + 6, this.y + 6, 12, 12);

    // frost cross
    ctx.strokeStyle = `rgba(255,255,255,${0.4 * s})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x + 8, this.centerY);
    ctx.lineTo(this.x + this.w - 8, this.centerY);
    ctx.moveTo(this.centerX, this.y + 8);
    ctx.lineTo(this.centerX, this.y + this.h - 8);
    ctx.stroke();
    ctx.restore();

    // progress bar
    if (this.thawProgress > 0) {
      const bw = this.w + 10, bh = 6;
      const bx = this.x - 5, by = this.y - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#ff6b35';
      ctx.fillRect(bx, by, bw * this.thawProgress, bh);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }
}
