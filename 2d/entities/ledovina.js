const PATROL_SPEED = 80;
const DETECT = 200;
const COOLDOWN = 2.0;
const PROJ_SPEED = 150;

export class Ledovina {
  constructor(x, y, waypoints) {
    this.x = x; this.y = y;
    this.w = 40; this.h = 56;
    this.waypoints = waypoints;
    this.wpIdx = 0;
    this.cooldown = 0;
    this.projectiles = [];
    this.state = 'patrol';
    this.defeated = false;
    this.defeatTimer = 0;
  }

  get centerX() { return this.x + this.w / 2; }
  get centerY() { return this.y + this.h / 2; }

  update(dt, px, py) {
    if (this.defeated) { this.defeatTimer -= dt; return; }

    this.cooldown -= dt;
    const dist = Math.hypot(px - this.centerX, py - this.centerY);

    if (dist < DETECT) {
      this.state = 'attack';
      if (this.cooldown <= 0) { this._shoot(px, py); this.cooldown = COOLDOWN; }
    } else {
      this.state = 'patrol';
      this._patrol(dt);
    }

    // projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.projectiles.splice(i, 1);
    }
  }

  _patrol(dt) {
    const t = this.waypoints[this.wpIdx];
    const dx = t.x - this.centerX, dy = t.y - this.centerY;
    const d = Math.hypot(dx, dy);
    if (d < 5) { this.wpIdx = (this.wpIdx + 1) % this.waypoints.length; return; }
    this.x += (dx / d) * PATROL_SPEED * dt;
    this.y += (dy / d) * PATROL_SPEED * dt;
  }

  _shoot(tx, ty) {
    const dx = tx - this.centerX, dy = ty - this.centerY;
    const d = Math.hypot(dx, dy);
    this.projectiles.push({
      x: this.centerX, y: this.centerY,
      vx: (dx / d) * PROJ_SPEED, vy: (dy / d) * PROJ_SPEED,
      radius: 8, life: 4.0,
    });
  }

  defeat() {
    this.defeated = true;
    this.defeatTimer = 2.0;
    this.projectiles = [];
  }

  draw(ctx, time) {
    if (this.defeated && this.defeatTimer <= 0) return;

    const alpha = this.defeated ? Math.max(0, this.defeatTimer / 2) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;

    // shake on defeat
    if (this.defeated) ctx.translate(Math.sin(this.defeatTimer * 30) * 3, 0);

    const cx = this.centerX, cy = this.centerY;
    const bodyY = this.y + 18, bodyH = this.h - 18;

    // ── hair tentacles ──
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.sin(time * 2 + i) * 0.3;
      const len = 28 + Math.sin(time * 3 + i * 0.7) * 8;
      const ex = cx + Math.cos(a) * len;
      const ey = (this.y - 2) + Math.sin(a) * len * 0.5 - 10;
      ctx.strokeStyle = 'rgba(200,220,240,0.65)';
      ctx.beginPath(); ctx.moveTo(cx, this.y);
      ctx.quadraticCurveTo(cx + Math.cos(a) * len * 0.5 + Math.sin(time + i) * 5, this.y - 14, ex, ey);
      ctx.stroke();
      ctx.fillStyle = '#7ae8ff';
      ctx.beginPath(); ctx.arc(ex, ey, 3, 0, Math.PI * 2); ctx.fill();
    }

    // ── horns ──
    ctx.fillStyle = '#c0d0d8';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 10, this.y + 2);
      ctx.lineTo(cx + s * 18, this.y - 12);
      ctx.lineTo(cx + s * 13, this.y + 4);
      ctx.fill();
    }

    // ── body / sweater ──
    ctx.fillStyle = '#f0f0f0';
    ctx.beginPath();
    ctx.roundRect(this.x + 2, bodyY, this.w - 4, bodyH, 6);
    ctx.fill();

    // ice cube icons on sweater
    ctx.fillStyle = 'rgba(122,232,255,0.75)';
    for (let i = 0; i < 3; i++) ctx.fillRect(cx - 9 + i * 7, bodyY + 8, 5, 5);

    // flame symbol
    ctx.fillStyle = '#ff4444';
    ctx.beginPath();
    ctx.moveTo(cx, bodyY + 22);
    ctx.quadraticCurveTo(cx - 5, bodyY + 28, cx, bodyY + 33);
    ctx.quadraticCurveTo(cx + 5, bodyY + 28, cx, bodyY + 22);
    ctx.fill();

    // ── legs / boots ──
    ctx.fillStyle = '#7a5a20';
    ctx.fillRect(this.x + 6, this.y + this.h - 10, 12, 10);
    ctx.fillRect(this.x + this.w - 18, this.y + this.h - 10, 12, 10);

    // ── head ──
    ctx.fillStyle = '#a8d8ea';
    ctx.beginPath(); ctx.arc(cx, this.y + 10, 14, 0, Math.PI * 2); ctx.fill();

    // spots
    ctx.fillStyle = 'rgba(80,160,200,0.4)';
    ctx.beginPath(); ctx.arc(cx - 9, this.y + 13, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 9, this.y + 13, 2, 0, Math.PI * 2); ctx.fill();

    // eyes
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(cx - 5, this.y + 9, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5, this.y + 9, 4.5, 0, Math.PI * 2); ctx.fill();

    // smile
    ctx.strokeStyle = '#556';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, this.y + 15, 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();

    // ── arms / tentacles ──
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      const sx = cx + s * 19, sy = bodyY + 10;
      const ex = sx + s * 25 + Math.sin(time * 2) * 5;
      const ey = sy + 20 + Math.cos(time * 1.8 + s) * 8;
      ctx.strokeStyle = 'rgba(180,210,230,0.55)';
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + s * 15, sy - 5, ex, ey);
      ctx.stroke();
      ctx.fillStyle = '#b8d8e8';
      ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fill();
    }

    // aura in attack mode
    if (this.state === 'attack') {
      ctx.save();
      ctx.shadowColor = '#7ae8ff'; ctx.shadowBlur = 15;
      ctx.strokeStyle = 'rgba(122,232,255,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 35, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    ctx.restore(); // alpha + translate

    // ── projectiles (draw outside alpha scope) ──
    for (const p of this.projectiles) {
      ctx.save();
      ctx.shadowColor = '#7ae8ff'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#7ae8ff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}
