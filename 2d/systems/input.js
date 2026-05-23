export class InputSystem {
  constructor() {
    this.keys = {};
    this.direction = { x: 0, y: 0 };
    this.actionHeld = false;
    this.touchDir = { x: 0, y: 0 };
    this.touchAction = false;

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    this._initMobile();
  }

  _initMobile() {
    const dirs = {
      'btn-up':    { x:  0, y: -1 },
      'btn-down':  { x:  0, y:  1 },
      'btn-left':  { x: -1, y:  0 },
      'btn-right': { x:  1, y:  0 },
    };
    for (const [id, d] of Object.entries(dirs)) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchDir = { ...d }; });
      el.addEventListener('touchend',   (e) => { e.preventDefault(); this.touchDir = { x: 0, y: 0 }; });
    }
    const act = document.getElementById('btn-action');
    if (act) {
      act.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchAction = true; });
      act.addEventListener('touchend',   (e) => { e.preventDefault(); this.touchAction = false; });
    }
  }

  update() {
    let dx = 0, dy = 0;
    if (this.keys['ArrowLeft']  || this.keys['KeyA']) dx -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;
    if (this.keys['ArrowUp']    || this.keys['KeyW']) dy -= 1;
    if (this.keys['ArrowDown']  || this.keys['KeyS']) dy += 1;

    if (this.touchDir.x !== 0 || this.touchDir.y !== 0) {
      dx = this.touchDir.x;
      dy = this.touchDir.y;
    }

    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }

    this.direction.x = dx;
    this.direction.y = dy;
    this.actionHeld = !!(this.keys['Space'] || this.keys['KeyE'] || this.touchAction);
  }
}
