// The Penitent: a shrouded corpse on a stake that can be hurt but never finished. Trials only (see markTested in main.js).
// It has the HP and the hide of a real foe of this minute: HP runs out and fills again, so "above 90%" and "below 25%" weapons read true.
import * as THREE from 'three';
import { shroud } from './loc/dressing.js';
import { makeRng } from '../core/rng.js';
import { SERIF } from '../ui/fonts.js';
import { makeMeter, STEP } from '../progression/meter.js';

export const HIDES = ['bare', 'armoured', 'boss'];
export const HIDE_NAME = { bare: 'Bare flesh', armoured: 'Armoured foe', boss: 'Boss' };
const fmt = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : Math.round(n).toString());

export function makeDummy(scene, mobs) {
  let g = null, m = null, gen = 0, spr = null, cv = null, tex = null, shown = '', next = 0, sway = 0; const meter = makeMeter();
  function build() {
    g = new THREE.Group(); const S = shroud(makeRng(13)), std = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
    const wood = std(0x2a1d14, 0.95), cloth = std(0x8a7a66, 0.95), rope = std(0x4a3520, 1), bone = std(0xa89a80, 0.8), blood = std(0x4a0408, 0.35);
    const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
    add(new THREE.CylinderGeometry(0.09, 0.14, 3, 7), wood, 0, 1.5, -0.27); add(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 6), wood, 0, 1.72, -0.24, 0, Math.PI / 2 + 0.05);
    add(new THREE.CylinderGeometry(0.75, 0.9, 0.12, 9), wood, 0, 0.06, -0.1); add(new THREE.CircleGeometry(1.25, 24), blood, 0, 0.02, 0.1, -Math.PI / 2);
    const body = new THREE.Group(); for (const [k, mat] of [['shroud', cloth], ['rope', rope], ['bone', bone]]) body.add(new THREE.Mesh(S[k], mat)); body.position.y = 0.18; g.add(body); g.userData.body = body;
    for (const [x, y] of [[0.1, 1.15], [-0.12, 0.85], [0.02, 1.4]]) { const n = add(new THREE.CylinderGeometry(0.018, 0.01, 0.34, 5), std(0x1a1a1c, 0.5), x, y, 0.24, Math.PI / 2 - 0.2, 0.2); n.material.metalness = 0.8; }
    cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); spr.position.y = 3.35; spr.scale.set(2.6, 1.3, 1); spr.renderOrder = 50; g.add(spr);
    scene.add(g);
  }
  function draw() {   // a small canvas, four times a second at most and only when the figures change
    const lines = [fmt(meter.dps), `BEST ${fmt(meter.best)}   ·   AVERAGE ${fmt(meter.avg)}`, `${fmt(meter.total)} IN ${meter.time.toFixed(1)} S   ·   TOP HIT ${fmt(meter.top)}`], key = lines.join('|') + m.hide;
    if (key === shown) return; shown = key;
    const c = cv.getContext('2d'); c.clearRect(0, 0, 512, 256); c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.85)';
    const put = (t, y, font, col, w) => { c.font = font; c.lineWidth = w; c.strokeText(t, 256, y); c.fillStyle = col; c.fillText(t, 256, y); };
    put(lines[0], 104, `700 92px ${SERIF}`, '#ff4634', 12); put('DAMAGE PER SECOND', 142, `600 20px ${SERIF}`, '#e3c27a', 6);
    put(lines[1], 180, `600 22px ${SERIF}`, '#efe0c8', 6); put(lines[2], 214, `600 20px ${SERIF}`, '#cbb898', 6); tex.needsUpdate = true;
  }
  const alive = () => !!m && m.active && m.gen === gen && m.dummy;
  return {
    meter, get on() { return alive(); }, get mob() { return alive() ? m : null; },
    /** hide: { id, hp, armor } */
    place(x, y, z, yaw, hide) {
      this.remove(); if (!g) build();
      m = mobs.spawnCustom({ x, y, z, yaw, radius: 0.55, height: 2.1, maxHp: hide.hp, boss: hide.id === 'boss', arm: hide.armor }); if (!m) return null;
      gen = m.gen; m.hide = hide.id; m.dummy = (d) => { meter.hit(d); sway = 1; if (m.hp <= 0) { m.hp = m.maxHp; m.torn = 0; m.flay = 0; } };
      meter.live = false; meter.total = meter.time = meter.best = meter.top = meter.dps = meter.avg = 0; shown = ''; next = 0;
      g.position.set(x, y, z); g.rotation.y = yaw; g.visible = true; draw(); return m;
    },
    remove() { if (alive()) { m.dummy = null; mobs.release(m); } m = null; if (g) g.visible = false; },
    tick(dt) {
      if (!m) return; if (!alive()) { m = null; g.visible = false; return; }
      const was = meter.live; meter.tick(dt); if (was && !meter.live) { m.hp = m.maxHp; m.torn = 0; m.flay = 0; m.bleed = 0; m.burnT = 0; }   // left alone it is whole again
      sway *= Math.exp(-dt * 6); g.userData.body.rotation.z = Math.sin(meter.time * 34) * 0.06 * sway; g.userData.body.rotation.x = -0.07 * sway;
      if ((next -= dt) <= 0) { next = STEP; draw(); }
    },
  };
}
