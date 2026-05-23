import { InputSystem }   from './systems/input.js';
import { FreezeSystem }  from './systems/freeze.js';
import { circleRectOverlap } from './systems/collision.js';
import { Player }        from './entities/player.js';
import { Ledovina }      from './entities/ledovina.js';
import { IceCube }       from './entities/icecube.js';
import { W, H, walls, spawns, patrol, drawRoom } from './levels/factory_room.js';

/* ── roundRect polyfill ── */
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = typeof r === 'number' ? r : 0;
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    this.closePath();
    return this;
  };
}

/* ── canvas ── */
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

function resize() {
  const r = W / H;
  let cw = window.innerWidth, ch = window.innerHeight * 0.88;
  if (cw / ch > r) cw = ch * r; else ch = cw / r;
  canvas.style.width  = cw + 'px';
  canvas.style.height = ch + 'px';
}
window.addEventListener('resize', resize);
resize();

/* ── systems ── */
const input  = new InputSystem();
const freeze = new FreezeSystem();

/* ── state ── */
let state = 'title';
let player, boss, cubes, heat, thawed, time = 0;

function init() {
  player = new Player(spawns.player.x, spawns.player.y);
  boss   = new Ledovina(spawns.boss.x, spawns.boss.y, patrol);
  cubes  = spawns.cubes.map(s => new IceCube(s.x, s.y));
  heat   = { x: spawns.heatHand.x, y: spawns.heatHand.y, w: 24, h: 24, taken: false };
  thawed = 0;
}

/* ──────────── drawing helpers ──────────── */

function btn(ctx, x, y, w, h, label, r = 8) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.strokeStyle = '#7ae8ff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
  ctx.font = '20px Nunito, sans-serif';
  ctx.fillStyle = '#7ae8ff';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  ctx.textAlign = 'left';
  return { x, y, w, h };
}

/* title */
function drawTitle() {
  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0, 0, W, H);

  // particles
  for (let i = 0; i < 25; i++) {
    const px = (Math.sin(time * 0.4 + i * 1.3) * 0.5 + 0.5) * W;
    const py = (Math.cos(time * 0.25 + i * 0.9) * 0.5 + 0.5) * H;
    ctx.fillStyle = `rgba(122,232,255,${0.2 + Math.sin(time * 2 + i) * 0.15})`;
    ctx.beginPath();
    ctx.arc(px, py, 2 + Math.sin(time + i) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';

  // title
  ctx.save();
  ctx.shadowColor = '#7ae8ff'; ctx.shadowBlur = 25;
  ctx.font = '64px Creepster, cursive';
  ctx.fillStyle = '#7ae8ff';
  ctx.fillText('LEDOVINA', W / 2, H / 2 - 50);
  ctx.restore();

  ctx.font = '16px Nunito, sans-serif';
  ctx.fillStyle = '#6688aa';
  ctx.fillText('Fan Prototype · Chapter 6 Concept', W / 2, H / 2 - 12);

  btn(ctx, W / 2 - 80, H / 2 + 20, 160, 44, '▶  START');

  ctx.font = '11px Nunito, sans-serif';
  ctx.fillStyle = '#445';
  ctx.fillText('Character by Vladimir, age 9', W / 2, H - 28);
  ctx.textAlign = 'left';
}

const titleBtn = { x: W / 2 - 80, y: H / 2 + 20, w: 160, h: 44 };

/* HUD */
function drawHUD() {
  for (let i = 0; i < player.maxHp; i++) {
    ctx.font = '20px sans-serif';
    ctx.fillText(i < player.hp ? '❤️' : '🖤', 50 + i * 26, 55);
  }
  thawed = cubes.filter(c => c.thawed).length;
  ctx.font = '16px Nunito, sans-serif';
  ctx.fillStyle = '#7ae8ff';
  ctx.textAlign = 'right';
  ctx.fillText(`❄ ${thawed}/3`, W - 50, 58);
  ctx.textAlign = 'left';

  if (player.hasHeatHand) {
    ctx.font = '22px sans-serif';
    ctx.fillText('🔥', W - 68, H - 50);
  }
}

/* heat hand pickup */
function drawHeat() {
  if (heat.taken) return;
  const pulse = Math.sin(time * 4) * 0.2 + 0.8;
  const cx = heat.x + heat.w / 2, cy = heat.y + heat.h / 2;
  ctx.save();
  ctx.shadowColor = '#ff6b35'; ctx.shadowBlur = 15 * pulse;
  ctx.fillStyle = '#ff6b35';
  ctx.beginPath(); ctx.arc(cx, cy, 12 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffcc00';
  ctx.beginPath(); ctx.arc(cx, cy, 5 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* heat ray beam */
function drawRay(target) {
  if (!target) return;
  const grad = ctx.createLinearGradient(player.centerX, player.centerY, target.centerX, target.centerY);
  grad.addColorStop(0, 'rgba(255,107,53,0.8)');
  grad.addColorStop(1, 'rgba(255,200,0,0.3)');
  ctx.save();
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4 + Math.sin(time * 12) * 1.5;
  ctx.shadowColor = '#ff6b35'; ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(player.centerX, player.centerY);
  ctx.lineTo(target.centerX, target.centerY);
  ctx.stroke();
  ctx.restore();
}

/* game over */
function drawGameOver() {
  ctx.fillStyle = 'rgba(80,160,220,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#7ae8ff'; ctx.shadowBlur = 15;
  ctx.font = '44px Creepster, cursive';
  ctx.fillStyle = '#fff';
  ctx.fillText("YOU'VE BEEN FROZEN", W / 2, H / 2 - 30);
  ctx.restore();
  btn(ctx, W / 2 - 70, H / 2 + 10, 140, 42, '↺  RETRY');
  ctx.textAlign = 'left';
}
const goBtn = { x: W / 2 - 70, y: H / 2 + 10, w: 140, h: 42 };

/* victory */
function drawVictory() {
  ctx.fillStyle = `rgba(255,140,50,${0.5 + Math.sin(time * 2) * 0.1})`;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#ff6b35'; ctx.shadowBlur = 15;
  ctx.font = '52px Creepster, cursive';
  ctx.fillStyle = '#fff';
  ctx.fillText('ESCAPED!', W / 2, H / 2 - 40);
  ctx.restore();
  ctx.font = '20px Nunito, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Nice idea, Vladimir! 🧊', W / 2, H / 2 + 5);
  btn(ctx, W / 2 - 80, H / 2 + 30, 160, 42, '▶  PLAY AGAIN');
  ctx.textAlign = 'left';
}
const vicBtn = { x: W / 2 - 80, y: H / 2 + 30, w: 160, h: 42 };

/* ── click / tap ── */
function hitBtn(mx, my, b) {
  return mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h;
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  const my = (e.clientY - rect.top)  * (H / rect.height);

  if (state === 'title'    && hitBtn(mx, my, titleBtn)) { init(); state = 'playing'; }
  if (state === 'gameover'  && hitBtn(mx, my, goBtn))    { init(); state = 'playing'; }
  if (state === 'victory'   && hitBtn(mx, my, vicBtn))   { state = 'title'; }
});

/* ──────────── main loop ──────────── */
let last = 0;

function loop(ts) {
  const dt = Math.min((ts - last) / 1000, 0.05);
  last = ts;
  time += dt;
  input.update();

  if (state === 'title') {
    drawTitle();
  }

  else if (state === 'playing') {
    /* ── update ── */
    player.update(dt, input, walls);
    boss.update(dt, player.centerX, player.centerY);
    freeze.update(dt);

    // heat hand pickup
    if (!heat.taken &&
        player.x < heat.x + heat.w && player.x + player.w > heat.x &&
        player.y < heat.y + heat.h && player.y + player.h > heat.y) {
      heat.taken = true;
      player.hasHeatHand = true;
    }

    // thawing
    let rayTarget = null;
    for (const c of cubes) {
      const can = c.canThaw(player.centerX, player.centerY, player.hasHeatHand);
      const act = can && input.actionHeld;
      c.updateThaw(dt, act);
      if (act) rayTarget = c;
    }

    // projectile → player
    for (let i = boss.projectiles.length - 1; i >= 0; i--) {
      const p = boss.projectiles[i];
      if (circleRectOverlap(p.x, p.y, p.radius, player.x, player.y, player.w, player.h)) {
        if (player.hit()) freeze.trigger();
        boss.projectiles.splice(i, 1);
        if (player.hp <= 0) state = 'gameover';
        continue;
      }
      // projectile → wall
      for (const w of walls) {
        if (circleRectOverlap(p.x, p.y, p.radius, w.x, w.y, w.w, w.h)) {
          boss.projectiles.splice(i, 1); break;
        }
      }
    }

    // victory check
    thawed = cubes.filter(c => c.thawed).length;
    if (thawed >= 3 && !boss.defeated) {
      boss.defeat();
      player.invulnTimer = 999;
    }
    if (boss.defeated && boss.defeatTimer <= 0) state = 'victory';

    /* ── draw ── */
    drawRoom(ctx);
    drawHeat();
    for (const c of cubes) c.draw(ctx, time);

    // thaw prompt
    for (const c of cubes) {
      if (!c.thawed && c.canThaw(player.centerX, player.centerY, player.hasHeatHand) && c.thawProgress === 0) {
        ctx.font = '12px Nunito, sans-serif';
        ctx.fillStyle = '#ff6b35';
        ctx.textAlign = 'center';
        ctx.fillText('Hold [SPACE]', c.centerX, c.y - 20);
        ctx.textAlign = 'left';
      }
    }

    drawRay(rayTarget);
    player.draw(ctx, time);
    boss.draw(ctx, time);
    freeze.draw(ctx, W, H);
    drawHUD();
  }

  else if (state === 'gameover') {
    drawRoom(ctx);
    for (const c of cubes) c.draw(ctx, time);
    player.draw(ctx, time);
    boss.draw(ctx, time);
    drawGameOver();
  }

  else if (state === 'victory') {
    drawRoom(ctx);
    for (const c of cubes) c.draw(ctx, time);
    drawVictory();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
