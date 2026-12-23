// Arriving somewhere new: the eye drifts over the place and comes down into your head.
import * as THREE from 'three';
import { rayBlocked } from '../world/collision.js';
import { SERIF, BOOK } from './fonts.js';
import grin from '../assets/faces/mask_grin.webp';
export const ARRIVE_T = 7.4;
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10), clear = (w, a, b) => { const d = b.clone().sub(a), L = d.length(); d.divideScalar(L || 1); return rayBlocked(w, a.x, a.y, a.z, d.x, d.y, d.z, L + 0.8) >= L + 0.79; };
/** A curve from somewhere high with a view of the heart of the place down to the eye, touching nothing solid. */
export function planFlight(world, eye, yaw) {
  const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = new THREE.Vector3(-f.z, 0, f.x), E = new THREE.Vector3(eye.x, eye.y, eye.z);
  let best = null;
  for (const up of [9, 7, 5.5, 4]) for (const fw of [16, 10, 22, 5]) for (const sd of [10, -10, 5, -5, 0]) {
    const A = E.clone().addScaledVector(f, fw).addScaledVector(r, sd); A.y += up;
    if (Math.abs(A.x) > (world.half ?? 60) - 6 || Math.abs(A.z) > (world.half ?? 60) - 6) continue;
    const B = E.clone().addScaledVector(f, fw * 0.25).addScaledVector(r, -sd * 0.35); B.y += up * 0.75; const c = new THREE.QuadraticBezierCurve3(A, B, E), P = c.getPoints(8); let ok = true;
    for (let i = 0; i < 8 && ok; i++) ok = clear(world, P[i], P[i + 1]) && (i > 6 || (clear(world, P[i], P[i].clone().addScaledVector(r, 1.4)) && clear(world, P[i], P[i].clone().addScaledVector(r, -1.4))));
    if (ok) { best = c; break; }
    if (best) break;
  }
  return best ?? new THREE.QuadraticBezierCurve3(E.clone().add(new THREE.Vector3(0, 2.4, 0)).addScaledVector(f, 1), E.clone().add(new THREE.Vector3(0, 1.6, 0)), E);
}
const CSS = `#arr{position:fixed;inset:0;z-index:11;pointer-events:none;opacity:0;transition:opacity .5s}#arr.on{opacity:1}
#arr::before,#arr::after{content:'';position:absolute;left:0;right:0;height:11vh;background:#000}#arr::before{top:0}#arr::after{bottom:0}
#arr .c{position:absolute;left:6vw;bottom:16vh;max-width:min(720px,72vw);text-shadow:0 0 10px #000,0 2px 0 #000}
#arr .n{font:700 clamp(24px,6.4vh,58px)/1.05 ${SERIF};letter-spacing:.09em;color:#f3e6d0}#arr .s{font:italic 500 clamp(13px,2.7vh,22px)/1.3 ${BOOK};color:#d0303c;margin:1vh 0 1.4vh}
#arr p{font:500 clamp(12px,2.3vh,19px)/1.4 ${BOOK};color:#d9cbb4;margin:.4vh 0}#arr p.m{display:flex;align-items:center;gap:12px;margin-top:1.6vh;font-style:italic;font-size:clamp(14px,2.9vh,24px);color:#ff5a5a;text-shadow:0 0 14px rgba(200,0,24,.7),0 2px 0 #000}#arr p.m img{height:clamp(40px,9vh,76px);filter:drop-shadow(0 0 8px rgba(200,0,24,.6))}#arr .c>*{opacity:0}#arr.on .c>*{animation:arrIn .9s ease-out both}@keyframes arrIn{0%{opacity:0;transform:translateX(-14px)}100%{opacity:1;transform:none}}
#arr .k{position:absolute;right:4vw;bottom:4vh;z-index:1;font:600 10px/1 ${SERIF};letter-spacing:.24em;color:#8a6f5c}
body.arriving #hud,body.arriving #partner{opacity:0!important}`;
export function makeArrival(root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'arr'; root.appendChild(el); let t = -1, hold = null, curve = null, look0 = null, yaw = 0;
  const p = new THREE.Vector3(), l = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), end = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  return {
    get on() { return t >= 0; },
    start(world, eye, y, L, skip) {
      yaw = y; curve = planFlight(world, eye, y); t = 0; look0 = new THREE.Vector3(0, 5, 0); const A = curve.v0; if (Math.hypot(A.x, A.z) < 9) look0.set(A.x - Math.sin(y) * 26, 5, A.z - Math.cos(y) * 26);
      el.innerHTML = `<div class="c"><div class="n"></div><div class="s" style="animation-delay:.5s"></div>${(L.story ?? []).map((s, i) => `<p style="animation-delay:${1 + i * 1.1}s"></p>`).join('')}${L.mask ? `<p class="m" style="animation-delay:${1.6 + (L.story ?? []).length * 1.1}s"><img src="${grin}" alt=""><span></span></p>` : ''}</div><div class="k"></div>`;
      el.querySelector('.n').textContent = L.name; el.querySelector('.s').textContent = L.subtitle ?? ''; if (L.mask) el.querySelector('.m span').textContent = L.mask; el.querySelectorAll('p:not(.m)').forEach((x, i) => { x.textContent = L.story[i]; }); el.querySelector('.k').textContent = skip; el.classList.add('on'); document.body.classList.add('arriving');
    },
    tick(dt, skip) { if (t < 0) return false; if (hold !== null) { t = hold; return true; } t += dt; if (t > ARRIVE_T - 0.7 || skip) el.classList.remove('on'); if (t >= ARRIVE_T || (skip && t > 0.5)) this.stop(); return t >= 0; },
    at(x) { hold = x; },   // tests: hold it at this second
    stop() { t = -1; el.classList.remove('on'); document.body.classList.remove('arriving'); },
    /** After the rig has set the camera: carry it along the curve. At the end it is exactly where the rig put it. */
    apply(cam) {
      if (t < 0) return; const k = ease(Math.min(1, t / ARRIVE_T) ** 0.85); end.copy(cam.quaternion); l.copy(cam.position);
      curve.getPoint(k, p); p.lerp(l, k * k); m.lookAt(p, look0, UP); q.setFromRotationMatrix(m); cam.position.copy(p); cam.quaternion.copy(q).slerp(end, ease(Math.max(0, (k - 0.25) / 0.75)));
    },
  };
}
