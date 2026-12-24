// The tenth box: what the hunter is dressed in (seen by the partner, and on your own sleeves) and what the vigil is read through (the interface).
// Pure data and dice, like skins.js. Nothing here changes a number of the fight.
export const CLOTH = { cost: 60, pity: 60, refund: { thread: 20, rite: 60, last: 120 } };
export const GRADE = {
  thread: { n: 'Threadbare', c: '#b9ab92', w: 90 },
  rite: { n: 'Ceremonial', c: '#e0a83c', w: 8.5 },
  last: { n: 'Last Rites', c: '#e8e2da', w: 1.5 },
};
export const GRADES = ['thread', 'rite', 'last'];
// kind 'coat': art = relief of a place (vmSkin.js); lo/mid/hi = hollows, cloth, raised thread; glow = light in the hollows; shut = the coat is closed over the chest;
// on = what is worn over it (coatLook.js). kind 'face': the interface, drawn by ui/hudSkins.js.
const coat = (id, r, name, text, o) => ({ id: `c.${id}`, kind: 'coat', r, name, text, scale: 5, cut: [0.35, 0.75], ...o }), face = (id, r, name, text, o) => ({ id: `f.${id}`, kind: 'face', r, name, text, ...o });
export const WARDROBE = Object.fromEntries([
  coat('ash', 'thread', 'Ash Wednesday', 'Everyone who wore it was forgiven afterwards.', { art: 'cathedral', lo: 0x0c0a0a, mid: 0x4a4644, hi: 0x6e6862 }),
  coat('moss', 'thread', 'Nine Days in the Ground', 'It was buried with its owner. Only one of them stayed.', { art: 'hangedwood', lo: 0x0a0c08, mid: 0x2c3424, hi: 0x5a5a3c }),
  coat('butcher', 'thread', 'Apron of the Eighth Hour', 'It was white. Nobody remembers the day.', { art: 'cloister', lo: 0x2a0406, mid: 0x6a5a4a, hi: 0x8a7c68, blood: 1, shut: 1 }),
  coat('plague', 'thread', 'Doctor, at Last', 'He came when there was nothing left to treat.', { art: 'ossuary', lo: 0x0a0a0c, mid: 0x36343e, hi: 0x5c5866, shut: 1, on: ['beak'] }),
  coat('widow', 'thread', 'Second Mourning', 'The first one was for practice.', { art: 'throne', lo: 0x08060a, mid: 0x282034, hi: 0x4a3f58, on: ['veil'] }),
  coat('rope', 'thread', 'Unclaimed', 'The knots are his own work.', { art: 'hangedwood', lo: 0x120c08, mid: 0x3e3022, hi: 0x6a563a, on: ['ropes'] }),
  coat('sexton', 'rite', 'The Sexton', 'He digs for whoever comes next. He has started on yours.', { art: 'monastery', lo: 0x100a06, mid: 0x3a312c, hi: 0x9a7638, metal: 1, shut: 1, on: ['candles', 'bells'] }),
  coat('tithe', 'rite', 'Tithe Collector', 'Every tenth head, as agreed. He carries the receipts.', { art: 'ossuary', lo: 0x0c0806, mid: 0x2a221a, hi: 0x7a6a4c, shut: 1, on: ['skulls', 'jawmask'] }),
  coat('murder', 'rite', 'A Murder of One', 'They followed the coat home. They think it is still him.', { art: 'coven', lo: 0x050506, mid: 0x20202a, hi: 0x3c3c4e, on: ['crows', 'mantle'] }),
  coat('saint', 'rite', 'Nailed Saint', 'The nails were the easy part.', { art: 'monastery', lo: 0x2a0606, mid: 0x5a4c38, hi: 0xb08a44, metal: 1, blood: 1, on: ['halo'] }),
  coat('morning', 'last', 'What the Morning Left', 'The angel was taken off it. Not all of it came away.', { art: 'coven', lo: 0x1a0204, mid: 0x1e181a, hi: 0x4a3230, glow: 0xb01010, shut: 1, on: ['wings', 'halo', 'blind'] }),
  coat('forest', 'last', 'The One the Tree Kept', 'It grew through the coat, and then through the reason for wearing it.', { art: 'hangedwood', lo: 0x140402, mid: 0x261e16, hi: 0x5a4630, glow: 0xb83410, shut: 1, on: ['antlers', 'ribs', 'deadface'] }),
  // the interface: main = numbers and titles, trim = edges, soft = small print; blood = the health vessel, top to bottom; mark = the drawing at the corners and under the names
  face('chalk', 'thread', 'Chalk on Slate', 'He counted the days here. He lost count, and went on counting.', { main: '#e8e4da', trim: '#8a867c', soft: '#a09c92', hot: '#d8d4ca', blood: ['#f0ece2', '#c8c4ba', '#8e8a82', '#4a4844', '#26251f'], mark: 'tally' }),
  face('verdigris', 'thread', 'Verdigris', 'The bell was green before anybody rang it.', { main: '#d4e2cf', trim: '#5f8a72', soft: '#7f9a86', hot: '#8ad0a8', blood: ['#a8e8c0', '#4a9a70', '#2a6a4c', '#123a28', '#071c14'], mark: 'ivy' }),
  face('candle', 'thread', 'Tallow', 'It smells of what it was made of.', { main: '#f4e2b8', trim: '#a8813c', soft: '#b89a68', hot: '#ffb84a', blood: ['#ffd98a', '#d8902c', '#9a5810', '#4a2606', '#241002'], mark: 'drip' }),
  face('bruise', 'thread', 'Four Days Old', 'Yellow comes last. Yellow is good news.', { main: '#dcd2e4', trim: '#7a5f94', soft: '#978aa6', hot: '#b48ae0', blood: ['#c8a0f0', '#7c48b0', '#4c2478', '#26103e', '#12081e'], mark: 'veins' }),
  face('drowned', 'thread', 'Lung Water', 'Read it slowly. You have time now.', { main: '#d2e0e6', trim: '#527888', soft: '#7c98a4', hot: '#80c4d8', blood: ['#a0dcec', '#3c86a0', '#1e566c', '#0c2c3a', '#05161e'], mark: 'ripple' }),
  face('missal', 'rite', 'The Red Missal', 'Every capital letter in it was somebody.', { main: '#f6e4bc', trim: '#c89a3c', soft: '#c0a070', hot: '#ff5a40', blood: ['#ff6a50', '#c81c18', '#8a0a10', '#460408', '#200204'], mark: 'missal', gild: 1 }),
  face('bonework', 'rite', 'Bonework', 'Set by hand. You can tell which one.', { main: '#ece0c6', trim: '#a8987a', soft: '#a09378', hot: '#e8c890', blood: ['#e8d8b8', '#a88a5c', '#6e2a1c', '#38100c', '#1a0605'], mark: 'bones', gild: 1 }),
  face('thorn', 'rite', 'Crown of the Condemned', 'It fits everyone. That is what is wrong with it.', { main: '#e8dcd0', trim: '#6e5444', soft: '#94806e', hot: '#e04a30', blood: ['#e84a38', '#a01818', '#640a10', '#320408', '#180204'], mark: 'thorns', gild: 1 }),
  face('watcher', 'last', 'It Reads You Back', 'You have been looking at it for hours. It has been counting too.', { main: '#f0e2d2', trim: '#8a1c18', soft: '#a8887a', hot: '#ff3a2a', blood: ['#ff4a3a', '#b80c14', '#70040c', '#300206', '#140103'], mark: 'eyes', gild: 1, alive: 1 }),
  face('onemore', 'last', 'One More', 'The numbers were scratched in from the other side.', { main: '#e6e0d2', trim: '#d8b46a', soft: '#a8a08e', hot: '#ffcf70', blood: ['#fff0c0', '#d8a83c', '#8a5c10', '#3a2404', '#181002'], mark: 'madness', gild: 1, alive: 1 }),
].map((s) => [s.id, s]));
export const wardOf = (kind) => Object.values(WARDROBE).filter((s) => s.kind === kind);
export const clothOdds = () => Object.fromEntries(GRADES.map((g) => [g, GRADE[g].w]));
/** One pull. w.ward = owned ids, w.wardN = pulls since the last Last Rites. A double falls only when that grade holds nothing new; it gives coins back. */
export function openWardrobe(w, rnd = Math.random) {
  if (w.coins < CLOTH.cost) return null; w.coins -= CLOTH.cost; w.wardN = (w.wardN ?? 0) + 1; let r = rnd() * 100, g = 'thread'; for (const k of GRADES) if ((r -= GRADE[k].w) < 0) { g = k; break; }
  const pity = w.wardN >= CLOTH.pity && g !== 'last'; if (pity) g = 'last'; if (g === 'last') w.wardN = 0;
  const all = Object.values(WARDROBE).filter((s) => s.r === g), fresh = all.filter((s) => !w.ward.includes(s.id)), L = fresh.length ? fresh : all, s = L[Math.min(L.length - 1, Math.floor(rnd() * L.length))], refund = fresh.length ? 0 : CLOTH.refund[g];
  if (fresh.length) w.ward.push(s.id); w.coins += refund; return { id: s.id, r: g, fresh: !!fresh.length, refund, pity };
}
export const wornCoat = (w) => (w.ward.includes(w.dress.coat) ? w.dress.coat : null), wornFace = (w) => (w.ward.includes(w.dress.face) ? w.dress.face : null);
// over the wire: 0 = the old coat
const COATS = Object.keys(WARDROBE).filter((k) => WARDROBE[k].kind === 'coat');
export const coatByte = (id) => COATS.indexOf(id) + 1, coatOf = (n) => COATS[n - 1] ?? null;
