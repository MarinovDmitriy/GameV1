// How every room of the hall is made to the touch: the frame of its buttons, its arrows, the marks you walk along, the shape of its tags and the machine that runs them.
// All of it is drawn here as small vector pictures. PLACES names the machine: reelUi.js knows how each of them moves.
const uri = (vb, body, wh = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' ${wh} viewBox='${vb}'>${body}</svg>`)}")`;
const S = (d, w = 2.4) => `<path d='${d}' fill='none' stroke='#000' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round'/>`, F = (d) => `<path d='${d}' fill-rule='evenodd'/>`;

// A button: nine slices of 60 x 60. corner = the upper left one, edge = the 20 px of the upper side that repeat. $ = the line colour, # = the body
function frame(T, body, ink) {
  const paint = (s) => s.replaceAll('$', ink).replaceAll('@', body), c = paint(T.corner), e = paint(T.edge), W = T.in ?? 5;
  return uri('0 0 60 60', `<rect x='${W}' y='${W}' width='${60 - 2 * W}' height='${60 - 2 * W}' fill='${body}'/>${[0, 90, 180, 270].map((a) => `<g transform='rotate(${a} 30 30)'><svg x='20' y='0' width='20' height='18' viewBox='20 0 20 18'>${e}</svg></g>`).join('')}${[[1, 1, 0, 0], [-1, 1, 60, 0], [1, -1, 0, 60], [-1, -1, 60, 60]].map(([x, y, a, b]) => `<g transform='translate(${a} ${b}) scale(${x} ${y})'><svg width='20' height='20' viewBox='0 0 20 20'>${c}</svg></g>`).join('')}`, "width='60' height='60'");
}
const L = (d, w = 1.5) => `<path d='${d}' fill='none' stroke='$' stroke-width='${w}' stroke-linecap='round'/>`, B = (d) => `<path d='${d}' fill='$'/>`, E = (d) => `<path d='${d}' fill='@' stroke='$' stroke-width='1.4'/>`;

export const THEME = {
  // the iron box: bolted plates; toe tags on a wire, a meat hook
  iron: { c: '#b0a58f', body: '#1b1a18', go: '#a89c82', reel: 'row', ptr: 'top',
    corner: E('M5 14V9l4-4h6l3 3v10H9z') + L('M18 6h2M18 9h2M6 18v2M9 18v2', 1.1) + B('M13 9.4a3 3 0 1 0 .1 0z'), edge: B('M20 5.500h20v1.200H20zM20 8.400h20v1.200H20z'),
    dot: F('M8 1h8l5 8-4 14H7L3 9z'), arrow: F('M3 24 27 5l3 5-15 14 15 14-3 5zM36 9a4 4 0 1 0 .1 0zM36 31a4 4 0 1 0 .1 0z'),
    tag: 'polygon(0 13%,9% 0,91% 0,100% 13%,100% 100%,0 100%)' },
  // the offertory: a cusped arch, wax; cards come up out of the crypt between two candles
  monastery: { c: '#d0a058', body: '#1c1610', go: '#a58d68', reel: 'col', ptr: 'sides',
    corner: L('M5 20V12c5 0 7-2 7-7h8') + B('M5 5l5 1-4 4z'), edge: L('M20 5q5 6 10 0q5 6 10 0'),
    dot: F('M12 0c4 5 5 6 5 9a5 5 0 0 1-10 0c0-4 4-5 5-9zM8 15h8l1 9H7z'), arrow: F('M2 24c10-9 14-3 20-10 2 5 0 7 5 7h13v6H27c-5 0-3 2-5 7-6-7-10-1-20-10zM30 11h3v26h-3z'),
    tag: 'polygon(0 34%,4% 20%,13% 11%,26% 7%,38% 6%,50% 0,62% 6%,74% 7%,87% 11%,96% 20%,100% 34%,100% 100%,0 100%)' },
  // the tithe: bones for a frame; a drum of niches, two fingers
  ossuary: { c: '#a9b79a', body: '#14150f', go: '#b3ae90', reel: 'barrel', ptr: 'sides', in: 7,
    corner: E('M20 6H12c-1-4-7-4-7 0-4 1-4 7 1 7v7h4v-9c0-1 1-2 2-2h8z'), edge: L('M20 6h20M20 9.4h20', 1.2),
    dot: F('M12 1a10 10 0 0 0-10 10c0 4 2 5 3 8v4h4v-3h2v3h2v-3h2v3h4v-4c1-3 3-4 3-8A10 10 0 0 0 12 1zM8 9a3 3 0 1 1-.1 0zM16 9a3 3 0 1 1-.1 0z'), arrow: S('M8 24 31 7M8 24l23 17', 6) + F('M4 19a5 5 0 1 0 .1 0zM30 1a5 5 0 1 0 .1 0zM36 5a5 5 0 1 0 .1 0zM30 37a5 5 0 1 0 .1 0zM36 33a5 5 0 1 0 .1 0z'),
    tag: 'polygon(0 100%,0 30%,5% 15%,16% 5%,32% 0,68% 0,84% 5%,95% 15%,100% 30%,100% 100%)' },
  // the reliquary: leaded glass; the rose window turns
  cathedral: { c: '#e0793c', body: '#1c0d08', go: '#a88062', reel: 'wheel', ptr: 'top',
    corner: L('M5 20V5h15M5 5l12 12M5 13h8V5'), edge: L('M20 5h20') + B('M27 5l3-5 3 5z'),
    dot: F('M12 0c6 5 8 9 8 13v11H4V13C4 9 6 5 12 0zM10.700 7v14H7v-8c0-2 1-4 3.700-6zM13.300 7c2.700 2 3.700 4 3.700 6v8h-3.700z'), arrow: F('M2 24C14 9 27 5 40 5v5C29 11 19 15 10 24c9 9 19 13 30 14v5C27 43 14 39 2 24zM17 24c7-6 14-8 21-9v7H26v4h12v7c-7-1-14-3-21-9z'),
    tag: 'polygon(14% 0,86% 0,100% 16%,100% 84%,86% 100%,14% 100%,0 84%,0 16%)' },
  // the frozen star: splinters; cards rise to you from under the ice
  cloister: { c: '#93c4e0', body: '#0c1319', go: '#8fa5b0', reel: 'deep', ptr: 'top',
    corner: E('M0 4l17 3 3-2-2 6-9 1-2 9-2-3z') + L('M9 9l7 7', 1), edge: L('M20 5l7 1 5-2 8 1'),
    dot: F('M12 0l2.400 8L22 5l-6 7 6 7-7.600-3L12 24l-2.400-8L2 19l6-7-6-7 7.600 3z'), arrow: F('M2 24 33 3 17 21zM2 24l31 21-16-18zM20 24l22-5-8 5 8 5z'),
    tag: 'polygon(6% 4%,38% 0,71% 3%,97% 0,100% 34%,96% 70%,100% 96%,64% 100%,29% 97%,2% 100%,0 60%,4% 30%)' },
  // the hollow oak: thorns; whatever hangs here hangs on ropes of its own
  hangedwood: { c: '#b7a452', body: '#14120a', go: '#999069', reel: 'sway', ptr: 'top',
    corner: L('M2 20C6 13 4 8 5 2M0 6c6 1 12-3 20-1M5 12l5 3M12 4l3 5', 1.6), edge: L('M20 5c6-2 12 3 20 0M29 5l3-5', 1.6),
    dot: S('M12 0v9M12 9a6.500 7 0 1 0 .1 0M9 5h6M9 8h6', 2.6), arrow: S('M40 6C28 12 18 14 6 24c12 8 22 12 34 19M24 14l-2-9M17 18l-9-5M23 33l-5 9M31 10l7 4M31 38l8-3', 3.4),
    tag: 'polygon(0 6%,8% 1%,20% 6%,34% 0,49% 5%,63% 1%,78% 6%,92% 0,100% 7%,98% 48%,100% 93%,88% 100%,76% 95%,60% 100%,45% 95%,30% 100%,14% 95%,2% 100%,1% 50%)' },
  // the crucible: ingots; a chain hoist that moves tooth by tooth
  foundry: { c: '#e2873a', body: '#19120d', go: '#a98360', reel: 'hoist', ptr: 'sides',
    corner: E('M4 20V10l6-6h10v5h-8l-3 3v8z') + B('M15 13.500a2 2 0 1 0 .1 0z'), edge: E('M20 4h6l2-3h4l2 3h6v4H20z'),
    dot: F('M12 0c6 9 8 12 8 16a8 8 0 0 1-16 0C4 12 6 9 12 0zM8 15c0 3 1 5 4 5-2-2-2-4-2-6z'), arrow: F('M2 24 20 6h9L14 24l15 18h-9zM21 24 33 9h8L30 24l11 15h-8z'),
    tag: 'polygon(10% 0,90% 0,96% 8%,100% 92%,94% 100%,6% 100%,0 92%,4% 8%)' },
  // the verdict: nailed paper; pages are turned over one by one
  throne: { c: '#b8483c', body: '#180d0b', go: '#a08674', reel: 'flip', ptr: 'top',
    corner: L('M5 20V5h15M9 20V9h11', 1.3) + B('M5 5l9 5-1 3-3 1z'), edge: L('M20 5h20M20 9h20', 1.1),
    dot: F('M1 21V5l6 7 5-11 5 11 6-7v16z'), arrow: F('M1 24 31 19V8h8v32h-8V29z'),
    tag: 'polygon(0 0,86% 0,100% 12%,100% 95%,91% 100%,80% 96%,66% 100%,51% 96%,37% 100%,23% 96%,11% 100%,0 95%)' },
  // the last dressing: drapery; the stage turns
  coven: { c: '#a884d0', body: '#140e1a', go: '#93869f', reel: 'drum', ptr: 'sides',
    corner: L('M5 20c0-8 7-15 15-15M5 13c4 0 8-4 8-8') + B('M7 5a2 2 0 1 0 .1 0z'), edge: L('M20 5q10 9 20 0M20 5h20', 1.3),
    dot: F('M12 0c6 0 9 4 9 9 0 7-5 11-9 15-4-4-9-8-9-15 0-5 3-9 9-9zM5.500 9c2-2 4-1 5 1-2 2-4 1-5-1zM18.500 9c-2-2-4-1-5 1 2 2 4 1 5-1zM12 14c-2 0-2 5 0 5s2-5 0-5z'), arrow: F('M34 2C6 8 6 40 34 46 16 38 16 10 34 2zM40 11C24 15 24 33 40 37 32 30 32 18 40 11z'),
    tag: 'polygon(0 0,12% 4%,25% 0,37% 4%,50% 0,63% 4%,75% 0,88% 4%,100% 0,100% 42%,94% 50%,100% 58%,100% 100%,0 100%,0 58%,6% 50%,0 42%)' },
  // the vestry: stitches; coats pushed along a rail
  vestry: { c: '#c8aa70', body: '#17120b', go: '#a89876', reel: 'rail', ptr: 'top',
    corner: L('M6 20V6h14M10 20v-4M16 10h4M10 10l4 4', 1.5), edge: L('M20 6h20', 1) + L('M23 10h6M33 10h5', 1.6),
    dot: S('M9 5a3 3 0 1 1 4 3c-1 .5-1 1-1 3L2 19h20L12 11', 2.6), arrow: S('M4 24h32M36 24a4 3 0 1 0 6 0a4 3 0 1 0-6 0M40 22C44 8 28 4 24 12s8 10 6 20-14 8-14 2', 2.4) + F('M1 24l10-3v6z'),
    tag: 'polygon(0 22%,14% 9%,36% 5%,42% 0,58% 0,64% 5%,86% 9%,100% 22%,100% 100%,0 100%)' },
  // the butcher's table: brown paper tied with string; a chain with hooks, and what is on them
  shambles: { c: '#cf9189', body: '#1b1312', go: '#b59d8f', reel: 'hooks', ptr: 'top',
    corner: L('M5 20V5h15M5 5l9 9M8 20c0-7 5-12 12-12', 1.2) + E('M7 10c-3-4 2-7 5-3 4-3 7 2 3 5 1 4-5 5-5 1-4 1-5-2-3-3z') + L('M11 9l-6-7M12 9l1-8', 1.4), edge: L('M20 5h20', 1.2) + L('M20 8.200q5 1.600 10 0t10 0', 1),
    dot: S('M12 1v8M12 9c8 1 9 13 0 13-6 0-8-6-4-9', 2.8) + F('M6 14l4-6 1 7z'), arrow: F('M0 19l5-2 4 .5 7-1 5 .6 3-3.6c0-3 1-5.500 3-6.500 1.600.6 1.500 3 1.200 5l5-.8 3-3 4 1.500 3-1.500-1 4 2 2-2 3 2 3-2.500 3 2 4-2.500 2 .8 4-4-1-3 2.500-5 .6-3 5.500-1.800 7-2.400-1 .6-7-1.600-1.500-2 8-2.600-.8 1-8-1.600-1.500-3 5.500-2-1.400 2.200-7-1.200-4-8-.4-4 .6zM18 18.500l.4 2.500M10 18l.4 2.300M25 21l8 1.500-8 .6zM25 26l9 0-8.600 2zM37 15l-2 5 1.400 0zM39 24l-2.600 3 1.400.6z'),
    tag: 'polygon(0 0,100% 0,100% 100%,0 100%)' },
};

// What points at the one that is yours. top: hangs over it; sides: one on the left, mirrored on the right. Coloured by hand, they are few
const P = (vb, body) => `<svg class="ptr" preserveAspectRatio="${vb === '0 0 26 300' ? 'none' : 'xMidYMid'}" viewBox="${vb}">${body}</svg>`, p = (d, f, s = '#1a1410', w = 1.4) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`, l = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
export const POINTER = {
  iron: P('0 0 26 300', p('M9 0h8l1 232c0 14 5 18 5 29 0 14-6 22-12 22-5 0-9-4-9-10l5 2c1 3 3 3 5 2 4-2 5-8 4-15-1-9-6-14-6-29z', '#cfc4ac', '#3a342a') + l('M12 4l1 226', '#8a7f68', 1.6)),
  monastery: P('0 0 40 150', p('M8 52c-3 30-1 70-3 96h30c-2-30 1-64-2-94z', '#b9a67e', '#2c2212') + p('M8 52c0 14-6 18-4 34 2 8 6 4 6-4l2-22M33 56c1 20 5 24 3 44-1 7-6 6-6-2l-1-30', '#d2c096', '#2c2212', 1) + l('M20 52V42', '#1a1008', 2.4) + p('M20 4c8 14 11 20 11 27a11 11 0 0 1-22 0C9 22 17 18 20 4z', '#e08a2c', '#6a2a08') + p('M20 20c4 7 5 9 5 13a5 5 0 0 1-10 0c0-5 4-6 5-13z', '#ffd890', 'none')),
  ossuary: P('0 0 120 44', p('M0 14h26c4-6 10-5 12 0 2 4 1 12-1 15-3 5-8 4-11-1H0z', '#a59a78', '#26200f') + p('M40 14c4-3 9 0 12 2h18c4-5 9-4 11 0 2 4 1 9-1 12-3 4-7 3-10-1H52c-4 3-8 5-12 2-3-4-3-11 0-15z', '#b8ac88', '#26200f') + p('M83 15c4-2 7 0 10 2 9 0 17 2 26 6-9 4-17 5-26 5-3 2-6 3-10 1-3-3-3-11 0-14z', '#c8bc98', '#26200f')),
  cathedral: P('0 0 44 150', p('M17 0h10v66l9 8-9 5-5 70-5-70-9-5 9-8z', '#4a3a30', '#120a06') + p('M22 60c9 12 12 18 12 25a12 12 0 0 1-24 0c0-9 9-12 12-25z', '#e0641c', '#3a1206') + p('M22 76c5 7 6 10 6 13a6 6 0 0 1-12 0c0-5 5-7 6-13z', '#ffc070', 'none')),
  cloister: P('0 0 50 150', p('M4 0h42l-6 34-5 14-3 40-8 60-7-58-4-40-6-14z', '#6d8fa4', '#0c1820') + p('M12 0h14l-2 60 1 80-6-56-3-42z', '#b4d0de', 'none') + l('M33 4l-4 48', '#d8ecf6', 1.4)),
  hangedwood: P('0 0 110 150', p('M50 0h9l2 96h-13z', '#5a452c', '#140e06') + p('M46 70c-14-6-26-6-40-14 2 26 0 42-3 62 16-10 30-14 44-15z', '#7e8078', '#14140f') + p('M6 56c2 26 0 42-3 62 6-5 9-6 12-8 1-18 1-30 0-49z', '#b8bcb0', 'none') + l('M48 78h13M48 84h13M48 90h13', '#a08a54', 3) + p('M10 112c2 6 1 10-1 14-3-4-3-9 1-14z', '#6a1410', 'none')),
  foundry: P('0 0 120 80', p('M0 34h58l22-24h28l-20 18v24l20 18H80L58 46H0z', '#5a4a3c', '#120c08') + p('M108 10l-20 18v24l20 18 8-10-14-12V32l14-12z', '#c8621c', '#2a1006') + `<circle cx="62" cy="40" r="8" fill="#8a7460" stroke="#120c08" stroke-width="2"/>`),
  throne: P('0 0 40 150', p('M4 6l9-6h15l8 6-2 10H7z', '#6a5a4c', '#140c08') + p('M14 16h12l-3 100-3 34-3-34z', '#8a7868', '#140c08') + l('M17 20l1 92', '#c0ae98', 1.4) + p('M20 110c5 10 6 16 0 24-6-8-5-14 0-24z', '#8a1a14', 'none')),
  coven: P('0 0 110 240', p('M0 0h104c-6 20 2 40-14 76-12 28-40 40-52 64 16 30 22 66 24 100H0z', '#38194a', '#0c0612') + l('M18 0c0 60-4 90-8 130M44 0c0 50-10 80-28 124M70 0c0 40-14 74-44 114M94 0c0 34-18 66-58 108M12 150c6 26 8 56 8 90M28 152c10 28 14 58 16 88', '#6e4888', 2) + p('M4 126c14-6 26-2 40 8l-6 12C26 138 14 136 2 142z', '#a88a4a', '#1a1206')),
  vestry: P('0 0 70 150', p('M22 60 50 4c4-6 10 0 8 6L34 78zM48 60 20 4c-4-6-10 0-8 6l24 68z', '#6e6a62', '#12100c') + p('M35 62 24 146 34 118l1-8 1 8 10 28z', '#b8b2a4', '#12100c') + `<circle cx="35" cy="66" r="4" fill="#c8aa70" stroke="#12100c"/>` + p('M17 4a11 14 0 1 0 .1 0zM17 10a6 8 0 1 1-.1 0zM53 4a11 14 0 1 0 .1 0zM53 10a6 8 0 1 1-.1 0z', '#4a3c26', '#12100c')),
  shambles: '<i class="ptr cleave"></i>',   // a picture (tools/skins/cleaver.py)
};
export const themeCss = Object.entries(THEME).map(([id, T]) => `#hall[data-b="${id}"]{--k:${T.c};--fr:${frame(T, T.body, T.c)};--fg:${frame(T, T.go, '#1a140c')};--dot:${uri('0 0 24 24', T.dot)};--arw:${uri('0 0 44 48', T.arrow)};--tg:${T.tag}}`).join('\n');
