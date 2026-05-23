import { resolveWalls } from '../systems/collision.js';

const SPEED = 180;
const SIZE = 28;

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = SIZE;
    this.h = SIZE;
    this.hp = 3;
    this.maxHp = 3;
    this.hasHeatHand = false;
    this.speed = SPEED;
    this.facing = { x: 0, y: 1 };
    this.invulnTimer = 0;
  }

  get centerX() { return this.x + this.w / 2; }
  get centerY() { return this.y + this.h / 2; }

  update(dt, input, walls) {
    if (this.invulnTimer > 0) this.invulnTimer -= dt;

    const dx = input.direction.x * this.speed * dt;
    const dy = input.direction.y * this.speed * dt;

    if (input.direction.x !== 0 || input.direction.y !== 0) {
      this.facing.x = input.direction.x;
      this.facing.y = input.direction.y;
    }

    this.x += dx;
    this.y += dy;
    resolveWalls(this, walls);
  }

  hit() {
    if (this.invulnTimer > 0) return false;
    this.hp--;
    this.invulnTimer = 1.0;
    return true;
  }

  draw(ctx, time) {
    if (this.invulnTimer > 0 && Math.sin(time * 20) > 0) return;

    const cx = this.centerX;

    // legs
    ctx.fillStyle = '#445566';
    ctx.fillRect(this.x + 4, this.y + 18, 8, 10);
    ctx.fillRect(this.x + 16, this.y + 18, 8, 10);

    // body
    ctx.fillStyle = '#667788';
    ctx.fillRect(this.x + 3, this.y + 10, 22, 12);

    // head
    ctx.fillStyle = '#ffe0bd';
    ctx.beginPath();
    ctx.arc(cx, this.y + 8, 8, 0, Math.PI * 2);
    ctx.fill();

    // hard hat
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(cx - 9, this.y - 1, 18, 5);
    ctx.fillRect(cx - 7, this.y - 3, 14, 4);

    // eyes
    ctx.fillStyle = '#333';
    ctx.fillRect(cx - 4, this.y + 6, 2, 2);
    ctx.fillRect(cx + 2, this.y + 6, 2, 2);

    // heat hand glow
    if (this.hasHeatHand) {
      const hx = cx + this.facing.x * 14;
      const hy = this.centerY + this.facing.y * 10;
      ctx.save();
      ctx.shadowColor = '#ff6b35';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
