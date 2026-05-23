import * as THREE from 'three';

const THAW_T = 2.0;
const THAW_R = 2.5;

export class IceCube {
  constructor(scene, x, z) {
    this.scene = scene;
    this.thawed = false;
    this.thawP = 0;
    this.cx = x; this.cz = z;

    this.mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.8, 0.8),
      new THREE.MeshStandardMaterial({
        color: 0x7ae8ff, emissive: 0x7ae8ff, emissiveIntensity: 0.35,
        transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.35,
      })
    );
    this.mesh.position.set(x, 0.5, z);
    this.mesh.castShadow = true;
    scene.add(this.mesh);

    // inner highlight cube
    this.inner = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.35, 0.35),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 })
    );
    this.mesh.add(this.inner);

    this.light = new THREE.PointLight(0x7ae8ff, 0.7, 6);
    this.light.position.set(x, 1.2, z);
    scene.add(this.light);
  }

  canThaw(px, pz, has) {
    if (this.thawed || !has) return false;
    return Math.hypot(px - this.cx, pz - this.cz) < THAW_R;
  }

  updateThaw(dt, active) {
    if (this.thawed) return;
    if (active) {
      this.thawP += dt / THAW_T;
      if (this.thawP >= 1) {
        this.thawP = 1;
        this.thawed = true;
        this.mesh.material.opacity = 0.1;
        this.mesh.material.emissiveIntensity = 0;
        this.mesh.scale.set(1.2, 0.15, 1.2);
        this.mesh.position.y = 0.08;
        this.inner.visible = false;
        this.light.intensity = 0.1;
      }
    } else {
      this.thawP = Math.max(0, this.thawP - dt * 0.3);
    }
    if (!this.thawed) {
      this.mesh.material.emissiveIntensity = 0.35 * (1 - this.thawP * 0.6);
      this.mesh.material.opacity = 0.72 * (1 - this.thawP * 0.4);
    }
  }

  update(time) {
    if (this.thawed) return;
    this.mesh.rotation.y = time * 0.6;
    this.mesh.position.y = 0.5 + Math.sin(time * 2 + this.cx) * 0.06;
    this.light.intensity = 0.7 + Math.sin(time * 3 + this.cz) * 0.2;
  }
}

export class HeatHand {
  constructor(scene, x, z) {
    this.scene = scene;
    this.taken = false;
    this.hx = x; this.hz = z;

    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xff6b35, emissive: 0xff6b35, emissiveIntensity: 0.9,
      })
    );
    this.mesh.position.set(x, 0.7, z);
    scene.add(this.mesh);

    this.light = new THREE.PointLight(0xff6b35, 2, 7);
    this.light.position.set(x, 1.2, z);
    scene.add(this.light);
  }

  check(px, pz) {
    if (this.taken) return false;
    if (Math.hypot(px - this.hx, pz - this.hz) < 1.3) {
      this.taken = true;
      this.mesh.visible = false;
      this.light.intensity = 0;
      return true;
    }
    return false;
  }

  update(time) {
    if (this.taken) return;
    this.mesh.position.y = 0.7 + Math.sin(time * 3) * 0.12;
    this.mesh.rotation.y = time * 2.5;
    this.light.intensity = 2 + Math.sin(time * 4) * 0.5;
  }
}
