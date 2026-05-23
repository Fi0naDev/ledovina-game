export class FreezeSystem {
  constructor() {
    this.timer = 0;
    this.duration = 0.35;
  }
  trigger() { this.timer = this.duration; }
  update(dt) { if (this.timer > 0) this.timer -= dt; }
  draw(ctx, w, h) {
    if (this.timer <= 0) return;
    const a = (this.timer / this.duration) * 0.45;
    ctx.fillStyle = `rgba(122, 232, 255, ${a})`;
    ctx.fillRect(0, 0, w, h);
  }
}
