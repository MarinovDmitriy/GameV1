// The screen as a controller. Left thumb: a stick that stands wherever the thumb lands. Right thumb: the look, from anywhere, the buttons included
// (so a held trigger still aims). The skill seals and the weapon plaques of the HUD are themselves the buttons; only the ones it lacks are drawn here.
// The layer lives only while the vigil runs: menus, cards and chests are touched directly. Nothing is measured per frame, only when a finger lands.
export const TOUCH = { look: 0.0052, dead: 0.14, stick: 0.115, side: 0.42, top: 0.2, slop: 1.12 };
// centre from the right and the bottom edge, size: all in vh
export const PLACE = { fire: [25, 27, 24], jump: [45.5, 14, 15], act: [47.5, 32.5, 15], dash: [9.5, 12, 15], wave: [37, 49, 14], sande: [19, 52.5, 15.5], relic: [27.5, 68, 13], inv: [70, 91.5, 11], pause: [57, 91.5, 11] };
const NAMES = { fire: 'ATTACK', jump: 'JUMP', act: 'RELOAD / USE', dash: 'DASH', wave: 'WAVE', sande: 'ULT', relic: 'RELIC / SKILL', inv: 'INVENTORY', pause: 'PAUSE' }, SIZE = [8, 36];
/** The hunter's own arrangement over ours, whatever nonsense was saved: { a: opacity, p: { name: [right, bottom, size] } } */
export function layoutOf(own) {
  const p = {}; for (const k in PLACE) { const q = own?.p?.[k]; p[k] = Array.isArray(q) && q.length === 3 && q.every(Number.isFinite) ? [q[0], q[1], Math.max(SIZE[0], Math.min(SIZE[1], q[2]))] : [...PLACE[k]]; }
  return { a: Number.isFinite(own?.a) ? Math.max(0.15, Math.min(1, own.a)) : 0.75, p };
}
// never off the screen, whatever screen the arrangement was made on
const at = ([r, b, s]) => { const f = (v) => +v.toFixed(2); return `left:auto;top:auto;right:calc(clamp(0px,${f(r - s / 2)}vh,100vw - ${f(s)}vh) + env(safe-area-inset-right));bottom:${f(Math.max(0, Math.min(100 - s, b - s / 2)))}vh;width:${f(s)}vh;height:${f(s)}vh`; };
const layoutCss = (L) => Object.entries(L.p).map(([k, v]) => `${PLACE[k] && 'fire jump act pause'.includes(k) ? `#tc .${k}` : `body.touch #hud #sk-${k}`},#tce .${k}{${at(v)}}`).join('') + `#tc .b,body.touch #hud .sk{opacity:${L.a}}#tce .b{opacity:${L.a}}#tc .st{opacity:${(L.a * 0.4).toFixed(2)}}`;
const CSS = `#tc{position:absolute;inset:0;display:none;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#tc.on{display:block}
#tc .b{position:absolute;border-radius:50%;color:#dccbb0;background:radial-gradient(circle at 50% 38%,#2a1c1ecc,#0b0708cc 70%);box-shadow:0 0 0 1px #000,0 0 0 2.5px #5b4430,0 0 0 3.5px #000;pointer-events:none}
#tc .b u,#tce .b u{position:absolute;inset:9%;background:center/contain no-repeat}#tc .fire u,#tce .fire u{inset:5%}#tc .fire{box-shadow:0 0 0 1px #000,0 0 0 3px #7a1620,0 0 0 4.5px #000}
#tc .b.dn{opacity:1!important;transform:scale(.9);box-shadow:0 0 0 1px #000,0 0 0 3px #a81424,0 0 0 4.5px #000}#tc .act .u{display:none}#tc .act.use{opacity:1!important;box-shadow:0 0 0 1px #000,0 0 0 3px #c79a4e,0 0 0 4.5px #000}#tc .act.use .u{display:block}#tc .act.use .l{display:none}
#tc .st{position:absolute;left:0;top:0;width:23vh;height:23vh;margin:-11.5vh 0 0 -11.5vh;border-radius:50%;background:radial-gradient(circle,transparent 58%,#0b070899 60%);box-shadow:0 0 0 1px #000,0 0 0 2px #6b5238;transform:translate(19vh,calc(100vh - 25vh))}#tc .st.dn{opacity:.75!important}
#tc .st i{position:absolute;left:50%;top:50%;width:9.5vh;height:9.5vh;margin:-4.75vh;border-radius:50%;background:radial-gradient(circle at 50% 35%,#4a2a28,#120a0b 72%);box-shadow:0 0 0 1px #000,0 0 0 2.5px #7d6038}
@media (orientation:portrait){#tc::after{content:'TURN THE PHONE';position:absolute;left:0;right:0;top:44%;text-align:center;font:700 22px Georgia,serif;letter-spacing:.2em;color:#e8dcc4;text-shadow:0 0 8px #000}}
body.touch #hud .dock{left:0;right:0;top:0;bottom:0;transform:none;display:block}
body.touch #hud .slots{position:absolute;left:50%;bottom:10px;transform:translateX(-50%)}
body.touch #hud .skills{display:contents}body.touch #hud .sk .key{display:none}
body.touch #hud .sk{position:absolute}body.touch #hud .sk.dn{opacity:1!important;transform:scale(.9)}
#tce{position:absolute;inset:0;display:none;z-index:30;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;background:rgba(8,3,5,.72);font-family:Georgia,serif}#tce.on{display:block}
#tce .b{position:absolute;border-radius:50%;background:radial-gradient(circle at 50% 38%,#2a1c1e,#0b0708 70%);box-shadow:0 0 0 1px #000,0 0 0 2.5px #5b4430,0 0 0 3.5px #000;color:#e9dccb}#tce .b.sel{opacity:1;box-shadow:0 0 0 1px #000,0 0 0 3px #c01024,0 0 0 4.5px #000,0 0 14px 4px rgba(150,8,22,.6)}#tce .b span{position:absolute;inset:14%;display:flex;align-items:center;justify-content:center;font-size:24px}#tce .b span svg{width:100%;height:100%}
#tce .bar{position:absolute;left:3vw;top:50%;transform:translateY(-50%);width:min(37vw,330px);padding:3vh 2vw;background:linear-gradient(180deg,#1a0e10,#0a0506);box-shadow:0 0 0 1px #000,0 0 0 2px #5b4430,0 0 0 3px #000;color:#cdb898;text-align:center;letter-spacing:.12em}#tce .bar h3{margin:0 0 1vh;font-size:clamp(13px,4.4vh,20px);color:#f0dfc4;font-weight:700}#tce .bar p{margin:0 0 2vh;font-size:clamp(9px,2.7vh,12px);letter-spacing:.04em;color:#9a8468}
#tce .row{display:flex;align-items:center;justify-content:space-between;margin:1.4vh 0;font-size:clamp(10px,3vh,14px)}#tce .bt{min-width:44px;padding:clamp(7px,2.2vh,13px) 8px;text-align:center;font-weight:700;color:#e8d4b4;background:#241416;box-shadow:inset 0 0 0 1px #6a4c36;cursor:pointer}#tce .bt:active{background:#5c0c16}#tce .two{display:flex;gap:10px;margin-top:2.2vh}#tce .two .bt{flex:1;font-size:clamp(10px,3vh,14px)}`;

/** What the thumb asks for: [right, forward], length 0..1. */
export function stickOf(dx, dy, R, dead = TOUCH.dead) {
  const L = Math.hypot(dx, dy), k = L / R; if (k <= dead) return [0, 0]; const m = Math.min(1, (k - dead) / (0.92 - dead)); return [dx / L * m, -dy / L * m];
}
/** The button under a finger: the nearest one whose circle (a little larger than drawn) holds the point. L: [name, cx, cy, r]. */
export function hitOf(L, x, y, slop = TOUCH.slop) { let best = null, bd = 1; for (const [n, cx, cy, r] of L) { const d = Math.hypot(x - cx, y - cy) / (r * slop); if (d < bd) { bd = d; best = n; } } return best; }
/** Presses that survive until somebody has seen them: a tap shorter than one step still counts. */
export function makePresses() {
  const held = new Set(), fresh = new Set();
  return { down(n) { held.add(n); fresh.add(n); }, up(n) { held.delete(n); }, clear() { held.clear(); fresh.clear(); }, edge: (n) => fresh.has(n), on: (n) => held.has(n) || fresh.has(n), any: () => fresh.size > 0, seen() { fresh.clear(); } };
}

/** art: name → picture. own(): the saved arrangement, keep(l): save it. */
export function makeTouch(root, art = {}, defs = '', own = () => null, keep = () => {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const pic = (k) => `<u style="background-image:url(${art[k]})"></u>`, lay = document.createElement('style'); document.head.appendChild(lay); let now = layoutOf(own()); const settle = () => { lay.textContent = layoutCss(now); }; settle();
  const el = document.createElement('div'); el.id = 'tc'; el.innerHTML = `<div class="st"><i></i></div><div class="b fire">${pic('fire')}</div><div class="b jump">${pic('jump')}</div><div class="b act"><span class="l">${pic('load')}</span><span class="u">${pic('use')}</span></div><div class="b pause">${pic('pause')}</div>`;
  root.appendChild(el);
  const $ = (q) => el.querySelector(q), base = $('.st'), knob = $('.st i'), P = makePresses(), fingers = new Map();
  const NODES = { fire: $('.fire'), jump: $('.jump'), act: $('.act'), pause: $('.pause') }, seal = (q) => document.querySelector(`#hud ${q}`);
  let on = false, body = false, use = false, dx = 0, dy = 0, move = [0, 0];
  const node = (n) => (NODES[n] ??= n.startsWith('slot') ? seal(`.sl[data-s="${n[4]}"]`) : seal(`#sk-${n}`));
  function under(x, y) {
    for (const n of ['slot1', 'slot2']) { const r = node(n)?.getBoundingClientRect(); if (r?.width && x >= r.left && x <= r.right && y >= r.top - 6) return n; }
    const L = []; for (const n of ['fire', 'jump', 'act', 'pause', 'dash', 'wave', 'sande', 'relic', 'inv']) { const r = node(n)?.getBoundingClientRect(); if (r?.width) L.push([n, r.left + r.width / 2, r.top + r.height / 2, r.width / 2]); } return hitOf(L, x, y);
  }
  const rest = () => { move = [0, 0]; base.classList.remove('dn'); base.style.transform = ''; knob.style.transform = ''; };
  const stick = (f) => {
    const R = innerHeight * TOUCH.stick; let x = f.x - f.x0, y = f.y - f.y0; const L = Math.hypot(x, y);
    if (L > R) { f.x0 += x * (1 - R / L); f.y0 += y * (1 - R / L); x *= R / L; y *= R / L; }   // the stick follows a thumb that wandered off
    move = stickOf(x, y, R); base.style.transform = `translate(${f.x0.toFixed(1)}px,${f.y0.toFixed(1)}px)`; knob.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* a finger already gone */ }
    const x = e.clientX, y = e.clientY, n = under(x, y), f = { x, y, x0: x, y0: y, n, stick: false };
    if (!n && x < innerWidth * TOUCH.side && y > innerHeight * TOUCH.top && ![...fingers.values()].some((q) => q.stick)) { f.stick = true; base.classList.add('dn'); stick(f); }
    P.down(n ?? 'tap'); if (n && !n.startsWith('slot')) node(n).classList.add('dn'); fingers.set(e.pointerId, f);
  });
  el.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; if (!f.stick) { dx += e.clientX - f.x; dy += e.clientY - f.y; } f.x = e.clientX; f.y = e.clientY; if (f.stick) stick(f); });
  const end = (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.stick) rest(); const n = f.n ?? 'tap'; if (![...fingers.values()].some((q) => (q.n ?? 'tap') === n)) { P.up(n); if (f.n) node(f.n).classList.remove('dn'); } };
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, end);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  const drop = () => { for (const f of fingers.values()) if (f.n) node(f.n)?.classList.remove('dn'); fingers.clear(); P.clear(); dx = dy = 0; rest(); };
  addEventListener('blur', drop);
  const look = (s) => [dx * TOUCH.look * s * 400 / Math.max(320, innerHeight), dy * TOUCH.look * s * 400 / Math.max(320, innerHeight)];   // the same sweep of the thumb on any screen
  // ---- the arrangement: every seal is dragged to its place; size for the chosen one (or for all of them), one opacity for everything
  const ed = document.createElement('div'); ed.id = 'tce'; root.appendChild(ed); let sel = null, shut = null, drag = null;
  const label = () => { ed.querySelector('h3').textContent = sel ? NAMES[sel] : 'ALL BUTTONS'; ed.querySelector('.sz').textContent = `SIZE ${sel ? Math.round(now.p[sel][2] / PLACE[sel][2] * 100) + '%' : ''}`; ed.querySelector('.op').textContent = `OPACITY ${Math.round(now.a * 100)}%`; ed.querySelectorAll('.b').forEach((n) => n.classList.toggle('sel', n.dataset.b === sel)); };
  const act = (w) => {
    if (w === 's+' || w === 's-') { for (const k of sel ? [sel] : Object.keys(PLACE)) now.p[k][2] = Math.max(SIZE[0], Math.min(SIZE[1], now.p[k][2] * (w === 's+' ? 1.08 : 1 / 1.08))); } else if (w === 'o+' || w === 'o-') now.a = Math.max(0.15, Math.min(1, +(now.a + (w === 'o+' ? 0.05 : -0.05)).toFixed(2)));
    else if (w === 'reset') { now = layoutOf(null); sel = null; } else if (w === 'done') { ed.classList.remove('on'); keep(now); shut?.(); return; }
    settle(); label();
  };
  ed.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); if (e.target.closest('.bar')) return; e.preventDefault(); const n = e.target.closest('.b'); sel = n?.dataset.b ?? null; label(); if (!n) return;
    ed.setPointerCapture(e.pointerId); const r = n.getBoundingClientRect(); drag = { id: e.pointerId, x: r.left + r.width / 2 - e.clientX, y: r.top + r.height / 2 - e.clientY };
  });
  ed.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return; const h = innerHeight / 100, half = now.p[sel][2] / 2; now.p[sel][0] = Math.max(half, Math.min(innerWidth / h - half, (innerWidth - e.clientX - drag.x) / h)); now.p[sel][1] = Math.max(half, Math.min(100 - half, (innerHeight - e.clientY - drag.y) / h)); settle();
  });
  for (const k of ['pointerup', 'pointercancel']) ed.addEventListener(k, (e) => { if (drag?.id === e.pointerId) drag = null; });
  ed.addEventListener('click', (e) => { e.stopPropagation(); const w = e.target.closest('[data-w]')?.dataset.w; if (w) act(w); });
  return {
    get editing() { return ed.classList.contains('on'); },
    /** Opens the arrangement; done() once it is closed and saved. */
    edit(done) {
      now = layoutOf(own()); settle(); shut = done; sel = null; const ico = (k) => (k === 'act' ? pic('load') : art[k] ? pic(k) : `<span>${(seal(`#sk-${k} .lbl`)?.innerHTML ?? '').replaceAll('#hg', '#te')}</span>`);
      ed.innerHTML = defs.replaceAll('id="hg', 'id="te').replaceAll('#hg', '#te') + Object.keys(PLACE).map((k) => `<div class="b ${k}" data-b="${k}">${ico(k)}</div>`).join('') + `<div class="bar"><h3></h3><p>Drag a button where you want it.<br>Tap one to size it alone, tap the dark to size them all.</p><div class="row"><div class="bt" data-w="s-">−</div><span class="sz"></span><div class="bt" data-w="s+">+</div></div><div class="row"><div class="bt" data-w="o-">−</div><span class="op"></span><div class="bt" data-w="o+">+</div></div><div class="two"><div class="bt" data-w="reset">RESET</div><div class="bt" data-w="done">DONE</div></div></div>`;
      label(); ed.classList.add('on');
    },
    close() { if (ed.classList.contains('on')) act('done'); },
    /** mode: the screen is the controller; live: the vigil runs and nothing lies over it. */
    show(mode, live) { if (mode !== body) { body = mode; document.body.classList.toggle('touch', mode); } const v = mode && live; if (v !== on) { on = v; el.classList.toggle('on', v); if (!v) drop(); } },
    /** Something here answers to the hand: the loader's button becomes the hand. */
    offer(v) { if (v !== use) { use = v; NODES.act.classList.toggle('use', v); } },
    pending: look,
    read(s, slot) {
      s.move = [move[0], move[1]]; s.look = look(s.sensitivity); dx = dy = 0; if (!on) { P.seen(); s.fire = s.jumpHeld = s.use = false; return; }
      s.fire = P.on('fire'); s.jump = P.edge('jump'); s.jumpHeld = P.on('jump'); s.dash = P.edge('dash'); s.wave = P.edge('wave'); s.sande = P.edge('sande'); s.relic = P.edge('relic'); s.inventory = P.edge('inv'); s.pause = P.edge('pause');
      s.interact = P.edge('act'); s.use = P.on('act'); s.confirm = P.any();   // any touch passes a cutscene
      for (const n of [1, 2]) if (P.edge(`slot${n}`)) { if (n === slot) s.look2 = true; else s.slot = n; }   // the plaque of what is already in the hand: look at it
      P.seen();
    },
  };
}
