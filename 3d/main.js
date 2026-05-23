import * as THREE from 'three';
import { Player }             from './player.js';
import { Ledovina }           from './boss.js';
import { createRoom, spawns, RW, RD } from './world.js';
import { IceCube, HeatHand }  from './objects.js';
import * as SFX from './sound.js';

/* ── renderer ── */
const scene    = new THREE.Scene();
scene.background = new THREE.Color(0x080818);
const camera   = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 50);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ── DOM ── */
const $      = id => document.getElementById(id);
const blocker   = $('blocker');
const hud       = $('hud');
const hearts    = $('hearts');
const counter   = $('counter');
const heatIcon  = $('heat-icon');
const thawHint  = $('thaw-prompt');
const thawBar   = $('thaw-bar');
const thawFill  = $('thaw-fill');
const frostEl   = $('frost');
const pauseEl   = $('pause');
const goScreen  = $('go-screen');
const vicScreen = $('vic-screen');

const hide = el => el.classList.add('hidden');
const show = el => el.classList.remove('hidden');

/* ── state ── */
let state = 'title';
let player, boss, cubes, heat, colliders, dust;
let time = 0;
let prevThawed = 0, wasBossAttack = false;

const BOUNDS = { minX: 0.2, maxX: RW - 0.2, minZ: 0.2, maxZ: RD - 0.2 };

function init() {
  // clear scene
  while (scene.children.length) scene.remove(scene.children[0]);
  scene.fog = null;

  const room = createRoom(scene);
  colliders = room.colliders;
  dust = room.dust;

  player = new Player(camera, renderer.domElement, colliders, BOUNDS);
  player.reset(spawns.player.x, spawns.player.z);
  scene.add(player.flash);
  scene.add(player.flashTgt);

  boss  = new Ledovina(scene, spawns.boss.x, spawns.boss.z, spawns.patrol);
  cubes = spawns.cubes.map(s => new IceCube(scene, s.x, s.z));
  heat  = new HeatHand(scene, spawns.heatHand.x, spawns.heatHand.z);
}

/* ── HUD ── */
function refreshHUD() {
  let h = '';
  for (let i = 0; i < player.maxHp; i++) h += i < player.hp ? '❤️ ' : '🖤 ';
  hearts.textContent = h;
  counter.textContent = `❄ ${cubes.filter(c => c.thawed).length}/3`;
  heatIcon.classList.toggle('hidden', !player.hasHeatHand);
}

function frost() {
  frostEl.classList.remove('flash');
  void frostEl.offsetWidth;
  frostEl.classList.add('flash');
}

/* ── transitions ── */
$('start-btn').onclick = () => {
  SFX.resume();
  init(); state = 'playing';
  hide(blocker); show(hud);
  SFX.startMusic(); SFX.initThaw();
  prevThawed = 0; wasBossAttack = false;
  player.lock();
};

$('retry-btn').onclick = () => {
  SFX.resume();
  hide(goScreen); init(); state = 'playing';
  show(hud); SFX.startMusic(); SFX.initThaw();
  prevThawed = 0; wasBossAttack = false;
  player.lock();
};

$('again-btn').onclick = () => {
  hide(vicScreen); show(blocker); hide(hud);
  state = 'title';
};

// pause on pointer unlock
document.addEventListener('pointerlockchange', () => {
  if (state === 'playing') {
    if (document.pointerLockElement) hide(pauseEl);
    else show(pauseEl);
  }
});

// re-lock
renderer.domElement.addEventListener('click', () => {
  if (state === 'playing' && player && !player.isLocked) player.lock();
});

/* ── loop ── */
let last = 0;

function loop(ts) {
  const dt = Math.min((ts - last) / 1000, 0.05);
  last = ts;
  time += dt;

  if (state === 'playing') {
    player.update(dt);
    boss.update(dt, player.x, player.z, time);
    heat.update(time);
    for (const c of cubes) c.update(time);

    // dust drift
    if (dust) dust.rotation.y += dt * 0.015;

    // footsteps
    if (player.isMoving) SFX.footstep();

    // boss sound triggers
    if (boss.justShot) { SFX.iceShot(); boss.justShot = false; }
    if (boss.state === 'attack' && !wasBossAttack) SFX.bossAlert();
    wasBossAttack = boss.state === 'attack';

    // heat hand pickup
    if (heat.check(player.x, player.z)) { player.hasHeatHand = true; SFX.pickup(); }

    // thaw
    let thawing = false, thawProg = 0;
    for (const c of cubes) {
      const can = c.canThaw(player.x, player.z, player.hasHeatHand);
      const act = can && player.actionHeld;
      c.updateThaw(dt, act);
      if (can && !c.thawed) {
        show(thawHint); show(thawBar);
        thawFill.style.width = (c.thawP * 100) + '%';
        thawing = true; thawProg = c.thawP;
      }
    }
    SFX.setThaw(thawing, thawProg);
    if (!thawing) { hide(thawHint); hide(thawBar); }

    // cube complete sound
    const curThawed = cubes.filter(c => c.thawed).length;
    if (curThawed > prevThawed) SFX.cubeComplete();
    prevThawed = curThawed;

    // projectile → player
    if (boss.hitPlayer(player.x, player.z, 0.4)) {
      if (player.hit()) { frost(); SFX.playerHit(); }
      if (player.hp <= 0) {
        state = 'gameover'; hide(hud); hide(pauseEl);
        SFX.setThaw(false); SFX.gameOverSound();
        player.unlock(); show(goScreen);
      }
    }
    boss.killProjInWalls(colliders);

    // victory
    if (curThawed >= 3 && !boss.defeated) { boss.defeat(); player.invuln = 999; }
    if (boss.defeated && boss.defeatT <= 0) {
      state = 'victory'; hide(hud); hide(pauseEl);
      SFX.setThaw(false); SFX.victorySound();
      player.unlock(); show(vicScreen);
    }

    refreshHUD();
  }

  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
