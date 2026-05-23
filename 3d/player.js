import * as THREE from 'three';

const SPEED = 5;
const RAD = 0.4;
const EYE = 1.6;

export class Player {
  constructor(camera, el, colliders, bounds) {
    this.cam = camera;
    this.el = el;
    this.colliders = colliders;
    this.bounds = bounds;            // { minX, maxX, minZ, maxZ }
    this.hp = 3;
    this.maxHp = 3;
    this.hasHeatHand = false;
    this.invuln = 0;
    this.isLocked = false;
    this.keys = {};
    this.actionHeld = false;
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.bobT = 0;

    // Flashlight
    this.flash = new THREE.SpotLight(0xffeedd, 2.5, 18, Math.PI / 5, 0.4, 1);
    this.flashTgt = new THREE.Object3D();
    this.flash.target = this.flashTgt;
    this.flash.castShadow = true;

    this._bind();
  }

  _bind() {
    document.addEventListener('mousemove', e => {
      if (!this.isLocked) return;
      this.euler.setFromQuaternion(this.cam.quaternion);
      this.euler.y -= e.movementX * 0.002;
      this.euler.x -= e.movementY * 0.002;
      this.euler.x = Math.max(-1.4, Math.min(1.4, this.euler.x));
      this.cam.quaternion.setFromEuler(this.euler);
    });
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (e.code === 'Space') e.preventDefault();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.el;
    });
  }

  lock()   { this.el.requestPointerLock(); }
  unlock() { document.exitPointerLock(); }

  get x() { return this.cam.position.x; }
  get z() { return this.cam.position.z; }
  get isMoving() {
    return this.isLocked && !!(this.keys['KeyW'] || this.keys['KeyS'] ||
      this.keys['KeyA'] || this.keys['KeyD'] || this.keys['ArrowUp'] ||
      this.keys['ArrowDown'] || this.keys['ArrowLeft'] || this.keys['ArrowRight']);
  }

  reset(x, z) {
    this.cam.position.set(x, EYE, z);
    this.euler.set(0, 0, 0);
    this.cam.quaternion.setFromEuler(this.euler);
    this.hp = this.maxHp;
    this.hasHeatHand = false;
    this.invuln = 0;
    this.bobT = 0;
  }

  hit() {
    if (this.invuln > 0) return false;
    this.hp--;
    this.invuln = 1.0;
    return true;
  }

  update(dt) {
    if (!this.isLocked) return;
    if (this.invuln > 0) this.invuln -= dt;
    this.actionHeld = !!(this.keys['Space'] || this.keys['KeyE']);

    // direction vectors
    const fwd = new THREE.Vector3();
    this.cam.getWorldDirection(fwd);
    fwd.y = 0; fwd.normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();

    let dx = 0, dz = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp'])    { dx += fwd.x;   dz += fwd.z; }
    if (this.keys['KeyS'] || this.keys['ArrowDown'])  { dx -= fwd.x;   dz -= fwd.z; }
    if (this.keys['KeyA'] || this.keys['ArrowLeft'])  { dx -= right.x; dz -= right.z; }
    if (this.keys['KeyD'] || this.keys['ArrowRight']) { dx += right.x; dz += right.z; }

    const len = Math.hypot(dx, dz);
    if (len > 0) { dx /= len; dz /= len; }

    let nx = this.x + dx * SPEED * dt;
    let nz = this.z + dz * SPEED * dt;

    // room bounds
    const b = this.bounds;
    nx = Math.max(b.minX + RAD, Math.min(b.maxX - RAD, nx));
    nz = Math.max(b.minZ + RAD, Math.min(b.maxZ - RAD, nz));

    // pillar collision
    for (const c of this.colliders) {
      if (nx + RAD > c.minX && nx - RAD < c.maxX &&
          nz + RAD > c.minZ && nz - RAD < c.maxZ) {
        const ol = (nx + RAD) - c.minX;
        const or_ = c.maxX - (nx - RAD);
        const ot = (nz + RAD) - c.minZ;
        const ob = c.maxZ - (nz - RAD);
        const m = Math.min(ol, or_, ot, ob);
        if      (m === ol)  nx = c.minX - RAD;
        else if (m === or_) nx = c.maxX + RAD;
        else if (m === ot)  nz = c.minZ - RAD;
        else                nz = c.maxZ + RAD;
      }
    }

    this.cam.position.x = nx;
    this.cam.position.z = nz;

    // head bob
    const moving = len > 0;
    if (moving) {
      this.bobT += dt * 9;
      this.cam.position.y = EYE + Math.sin(this.bobT) * 0.04;
    } else {
      this.bobT = 0;
      this.cam.position.y = EYE;
    }

    // flashlight follow
    this.flash.position.copy(this.cam.position);
    const dir = new THREE.Vector3();
    this.cam.getWorldDirection(dir);
    this.flashTgt.position.copy(this.cam.position).add(dir.multiplyScalar(5));
  }
}
