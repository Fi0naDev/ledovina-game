import * as THREE from 'three';

export const RW = 24, RD = 16, RH = 5;

export const PILLARS = [
  { x: 8, z: 5, w: 2, d: 2 },
  { x: 16, z: 11, w: 2, d: 2 },
];

export const spawns = {
  player:   { x: 2,  z: 2 },
  boss:     { x: 20, z: 13 },
  heatHand: { x: 5,  z: 5 },
  cubes: [
    { x: 4,  z: 13 },
    { x: 20, z: 3  },
    { x: 12, z: 8  },
  ],
  patrol: [
    { x: 20, z: 13 },
    { x: 5,  z: 13 },
    { x: 12, z: 4  },
  ],
};

/* ── grid floor texture ── */
function floorTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#12122a';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.045)';
  g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const p = (i / 4) * 128;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 128); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(128, p); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 4);
  return t;
}

/* ── build room ── */
export function createRoom(scene) {
  const colliders = [];

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(RW, RD),
    new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.85 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(RW / 2, 0, RD / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  // Ceiling
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(RW, RD),
    new THREE.MeshStandardMaterial({ color: 0x08081a })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(RW / 2, RH, RD / 2);
  scene.add(ceil);

  // Walls
  const wm = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.9 });
  const wd = [
    { w: RW, d: 0.4, x: RW / 2, z: -0.2 },
    { w: RW, d: 0.4, x: RW / 2, z: RD + 0.2 },
    { w: 0.4, d: RD + 0.4, x: -0.2, z: RD / 2 },
    { w: 0.4, d: RD + 0.4, x: RW + 0.2, z: RD / 2 },
  ];
  for (const w of wd) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, RH, w.d), wm);
    m.position.set(w.x, RH / 2, w.z);
    m.receiveShadow = true;
    scene.add(m);
  }

  // Pillars
  const pm = new THREE.MeshStandardMaterial({ color: 0x1e1e38, roughness: 0.8 });
  for (const p of PILLARS) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(p.w, RH, p.d), pm);
    m.position.set(p.x, RH / 2, p.z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    colliders.push({
      minX: p.x - p.w / 2, maxX: p.x + p.w / 2,
      minZ: p.z - p.d / 2, maxZ: p.z + p.d / 2,
    });
  }

  // Ambient (very dim)
  scene.add(new THREE.AmbientLight(0x223344, 0.15));

  // Subtle ceiling light
  const ceil_light = new THREE.PointLight(0x334466, 0.3, 20);
  ceil_light.position.set(RW / 2, RH - 0.2, RD / 2);
  scene.add(ceil_light);

  // Fog
  scene.fog = new THREE.FogExp2(0x080818, 0.055);

  // Dust particles
  const dustCount = 180;
  const pos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    pos[i * 3]     = Math.random() * RW;
    pos[i * 3 + 1] = Math.random() * RH;
    pos[i * 3 + 2] = Math.random() * RD;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0x7ae8ff, size: 0.04, transparent: true, opacity: 0.2,
  }));
  scene.add(dust);

  return { colliders, dust };
}
