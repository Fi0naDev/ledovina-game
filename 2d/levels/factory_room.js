export const W = 800;
export const H = 600;

export const walls = [
  // outer
  { x: 0, y: 0, w: W, h: 40 },
  { x: 0, y: H - 40, w: W, h: 40 },
  { x: 0, y: 0, w: 40, h: H },
  { x: W - 40, y: 0, w: 40, h: H },
  // pillars
  { x: 240, y: 200, w: 60, h: 60 },
  { x: 500, y: 340, w: 60, h: 60 },
];

export const spawns = {
  player:   { x: 100, y: 100 },
  boss:     { x: 660, y: 460 },
  heatHand: { x: 180, y: 180 },
  cubes: [
    { x: 140, y: 480 },
    { x: 680, y: 100 },
    { x: 400, y: 300 },
  ],
};

export const patrol = [
  { x: 660, y: 460 },
  { x: 200, y: 460 },
  { x: 400, y: 200 },
];

export function drawRoom(ctx) {
  // floor
  ctx.fillStyle = '#12122a';
  ctx.fillRect(0, 0, W, H);

  // grid
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // walls
  for (const w of walls) {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = 'rgba(122,232,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
  }
}
