import * as THREE from 'three';

const PAT_SPD = 2.5;
const DETECT  = 8;
const CD      = 2.2;
const P_SPD   = 6;

export class Ledovina {
  constructor(scene, x, z, waypoints) {
    this.scene = scene;
    this.wp = waypoints;
    this.wpI = 0;
    this.cd = 0;
    this.proj = [];
    this.state = 'patrol';
    this.defeated = false;
    this.defeatT = 0;
    this.justShot = false;

    this.group = this._build();
    this.group.position.set(x, 0, z);
    scene.add(this.group);

    this.glow = new THREE.PointLight(0x7ae8ff, 1.2, 10);
    this.glow.position.y = 1.5;
    this.group.add(this.glow);
  }

  get x() { return this.group.position.x; }
  get z() { return this.group.position.z; }

  /* ── 3D model from primitives ── */
  _build() {
    const g = new THREE.Group();

    // Body / sweater
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.3, 1.3, 8),
      new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.55 })
    );
    body.position.y = 0.95;
    g.add(body);

    // Head
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xa8d8ea, roughness: 0.45 })
    );
    head.position.y = 1.82;
    g.add(head);

    // Eyes
    const eyeM = new THREE.MeshStandardMaterial({ color: 0x111 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeM);
      eye.position.set(s * 0.12, 1.8, 0.27);
      g.add(eye);
    }

    // Face spots
    const spotM = new THREE.MeshStandardMaterial({ color: 0x70b8d8, transparent: true, opacity: 0.4 });
    for (const s of [-1, 1]) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), spotM);
      sp.position.set(s * 0.22, 1.83, 0.22);
      g.add(sp);
    }

    // Horns
    const hornM = new THREE.MeshStandardMaterial({ color: 0xc0d0d8 });
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.38, 6), hornM);
      h.position.set(s * 0.22, 2.18, 0);
      h.rotation.z = s * 0.35;
      g.add(h);
    }

    // Hair tentacles (6)
    this.tents = [];
    const tM = new THREE.MeshStandardMaterial({ color: 0xc8dce4, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 0.65, 4), tM);
      t.position.set(Math.cos(a) * 0.24, 2.05, Math.sin(a) * 0.24);
      t.userData = { a, i };
      g.add(t);
      this.tents.push(t);

      // crystal tip
      const tip = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.04),
        new THREE.MeshStandardMaterial({ color: 0x7ae8ff, emissive: 0x7ae8ff, emissiveIntensity: 0.6 })
      );
      tip.position.y = 0.35;
      t.add(tip);
    }

    // Ice cube icons on sweater
    const icM = new THREE.MeshStandardMaterial({ color: 0x7ae8ff, emissive: 0x7ae8ff, emissiveIntensity: 0.3 });
    for (let i = 0; i < 3; i++) {
      const ic = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), icM);
      ic.position.set(-0.08 + i * 0.08, 1.2, 0.37);
      g.add(ic);
    }

    // Flame icon
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xff4444, emissive: 0xff2222, emissiveIntensity: 0.4 })
    );
    fl.position.set(0, 0.88, 0.37);
    g.add(fl);

    // Legs / boots
    const legM = new THREE.MeshStandardMaterial({ color: 0x7a5a20 });
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.45, 6), legM);
      l.position.set(s * 0.14, 0.22, 0);
      g.add(l);
    }

    // Arms
    this.arms = [];
    const armM = new THREE.MeshStandardMaterial({ color: 0xb8d8e8, transparent: true, opacity: 0.55 });
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.72, 4), armM);
      arm.position.set(s * 0.46, 1.05, 0);
      arm.rotation.z = s * 0.5;
      arm.userData = { s };
      g.add(arm);
      this.arms.push(arm);
    }

    return g;
  }

  /* ── update ── */
  update(dt, px, pz, time) {
    if (this.defeated) {
      this.defeatT -= dt;
      if (this.defeatT > 0) {
        this.group.position.x += Math.sin(this.defeatT * 30) * 0.015;
        const s = Math.max(0.01, this.defeatT / 2);
        this.group.scale.setScalar(s);
        this.glow.intensity = s * 4;
      } else {
        this.group.visible = false;
        this.glow.intensity = 0;
      }
      this._updateProj(dt);
      return;
    }

    // animate tentacles
    for (const t of this.tents) {
      const { a, i } = t.userData;
      t.rotation.x = Math.sin(a) * 0.4 + Math.sin(time * 2 + i) * 0.2;
      t.rotation.z = Math.cos(a) * 0.4 + Math.cos(time * 1.5 + i * 0.7) * 0.15;
    }
    for (const arm of this.arms) {
      arm.rotation.z = arm.userData.s * (0.5 + Math.sin(time * 1.5) * 0.15);
    }

    this.cd -= dt;
    const dist = Math.hypot(px - this.x, pz - this.z);

    if (dist < DETECT) {
      this.state = 'attack';
      this.group.rotation.y = Math.atan2(px - this.x, pz - this.z);
      if (this.cd <= 0) { this._shoot(px, pz); this.cd = CD; }
      this.glow.intensity = 2.5 + Math.sin(time * 5) * 0.8;
    } else {
      this.state = 'patrol';
      this._patrol(dt);
      this.glow.intensity = 1.2;
    }

    this._updateProj(dt);
  }

  _patrol(dt) {
    const t = this.wp[this.wpI];
    const dx = t.x - this.x, dz = t.z - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.5) { this.wpI = (this.wpI + 1) % this.wp.length; return; }
    this.group.position.x += (dx / d) * PAT_SPD * dt;
    this.group.position.z += (dz / d) * PAT_SPD * dt;
    this.group.rotation.y = Math.atan2(dx, dz);
  }

  _shoot(tx, tz) {
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0x7ae8ff, emissive: 0x7ae8ff, emissiveIntensity: 1.2,
        transparent: true, opacity: 0.85,
      })
    );
    mesh.position.set(this.x, 1.5, this.z);
    const lt = new THREE.PointLight(0x7ae8ff, 1, 4);
    mesh.add(lt);
    this.scene.add(mesh);
    this.proj.push({ mesh, vx: (dx / d) * P_SPD, vz: (dz / d) * P_SPD, life: 5 });
    this.justShot = true;
  }

  _updateProj(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i];
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.z += p.vz * dt;
      p.life -= dt;
      if (p.life <= 0 || p.mesh.position.x < 0 || p.mesh.position.x > 24.5 ||
          p.mesh.position.z < 0 || p.mesh.position.z > 16.5) {
        this.scene.remove(p.mesh);
        this.proj.splice(i, 1);
      }
    }
  }

  hitPlayer(px, pz, pr) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i];
      if (Math.hypot(p.mesh.position.x - px, p.mesh.position.z - pz) < pr + 0.15) {
        this.scene.remove(p.mesh);
        this.proj.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  killProjInWalls(colliders) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const { x, z } = this.proj[i].mesh.position;
      for (const c of colliders) {
        if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) {
          this.scene.remove(this.proj[i].mesh);
          this.proj.splice(i, 1);
          break;
        }
      }
    }
  }

  defeat() {
    this.defeated = true;
    this.defeatT = 2.0;
    for (const p of this.proj) this.scene.remove(p.mesh);
    this.proj = [];
  }
}
