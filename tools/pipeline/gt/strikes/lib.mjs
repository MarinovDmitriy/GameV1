// Shared shapes of blows for strikes.mjs. s = −1 right, +1 left; h = the moment of the blow.
/** One claw drawn across the body: from (out, up0) behind it through the player to the other side at up1. o: step (heights forward), sink, twist, lean, off (the other arm on the swing's end), far. */
export const claw = (s, h, o = {}) => {
  const A = s < 0 ? 'R' : 'L', B = s < 0 ? 'L' : 'R', F = 'F' + B, G = 'F' + A, { up0 = 40, mid = 4, up1 = -30, step = 0.14, sink = 0.1, twist = 44, lean = 14, back = 125, end = -56, legs = true, rise = 0,  first = !o.from, T = null, nod = 0, W = null } = o, w = first ? 0.17 : 0.14, f = (x, y = 0, p = 0) => (legs ? { [F]: [-0.02 * s, y, x, p] } : {});
  return { hit: h, from: o.from, late: o.late, shake: first && h > 0.8 ? [0.35, h - 0.12, 1.2] : undefined, keys: [
    ...(first && h > 0.6 ? [[h * 0.42, { P: [0.02 * s, -0.03, -0.02], H: [0, 0.3 * twist * s, 0], S: [2, 0.3 * twist * s, 0], [A]: [back * 0.6, up0 - 45, 0.8, 25] }]] : []),
    [h - w, { P: [0.035 * s, -0.3 * sink, -0.05], H: [-2 - 0.3 * rise, 0.6 * twist * s, 0], S: [4 - 0.5 * lean, twist * s, 7 * s], N: [5 + 0.4 * nod, -0.4 * nod * s, nod * s], ...(W ? { W: [70, 50] } : {}), [A]: [back, up0, 0.95, 28, -30], [B]: o.back2 ?? [5, 0, 0.62, 20], ...f(step * 0.4, 0.05), ...(T ? { T: [-T * s, 20] } : {}) }],
    [h, { P: [-0.02 * s, -0.8 * sink, 0.6 * step], H: [0.6 * lean, -0.15 * twist * s, 0], S: [lean, -0.25 * twist * s, -5 * s], N: [4 + 0.5 * nod, 0, 0], ...(W ? { W: [30, -10] } : {}), [A]: [34, mid, 0.99, 24, 5], [B]: [64, -8, 0.75, 15], ...f(step) }],
    [h + 0.08, { P: [-0.045 * s, -sink, 0.75 * step], H: [0.8 * lean - rise, -0.6 * twist * s, 0], S: [lean - rise, -twist * s, -10 * s], N: [3, 0.4 * nod * s, -1.2 * nod * s], ...(W ? { W } : {}), [A]: [end + 16, up1, 0.95, 15, 25], [B]: [98, 0, 0.88, 15, -15], ...f(step), ...(T ? { T: [T * s, 25] } : {}) }],
    [h + 0.2, { P: [-0.05 * s, -sink, 0.72 * step], H: [0.8 * lean - rise, -0.68 * twist * s, 0], S: [lean - rise, -1.12 * twist * s, -11 * s], [A]: [end - 6, up1 * 1.25, 0.84, 12, 20], [B]: [112, 4, 0.88, 15, -15], ...f(step), ...(T ? { T: [T * 0.8 * s, 10] } : {}) }],
    [h + 0.5, { P: [-0.03 * s, -0.7 * sink, 0.5 * step], S: [lean * 0.7, -0.6 * twist * s, -4 * s], [A]: [end + 24, -36, 0.78, 10], [B]: [80, -20, 0.8, 10], ...f(step) }], [h + 1.05, {}]] };
};
/** Both arms from above straight down into the floor. o: down (how deep the pelvis falls), out (how far apart the fists land), wind (s of the last lift). */
export const slam = (h, o = {}) => {
  const { down = 0.2, out = 8, legs = true, step = 0.12, up = 118, spread = 16, lean = 50, T = null } = o, two = (a) => ({ R: a, L: a }), f = (y, x, p) => (legs ? { FR: [-0.03, y, x, p] } : {}), w = o.from ? 0.15 : 0.18;
  return { hit: h, from: o.from, late: o.late, shake: !o.from && h > 0.8 ? [0.4, h - 0.14, 1.4] : undefined, keys: [
    ...(o.from ? [] : [[h * 0.4, { P: [0, -0.06, 0], H: [6, 0, 0], S: [16, 0, 0], N: [6, 0, 0], ...two([50, -40, 0.8, 20]) }]]),
    [h - w, { P: [0, 0.02, -0.04], H: [-10, 0, 0], S: [-0.6 * lean, 0, 0], N: [6, 0, 0], ...two([spread, up, 0.93, 35, -15]), ...f(0.08, 0.05, 8), ...(T ? { T: [0, -30] } : {}) }],
    [h, { P: [0, -0.75 * down, 0.07], H: [0.36 * lean, 0, 0], S: [0.8 * lean, 0, 0], N: [2, 0, 0], ...two([out, -24, 0.99, 10]), ...f(0, step, 0) }],
    [h + 0.08, { P: [0, -down, 0.08], H: [0.5 * lean, 0, 0], S: [lean, 0, 0], N: [12, 0, 0], ...two([out + 4, -52, 0.95, 10, 10]), ...f(0, step, 0), ...(T ? { T: [0, T] } : {}) }],
    [h + 0.4, { P: [0, -0.82 * down, 0.07], H: [0.4 * lean, 0, 0], S: [0.75 * lean, 0, 0], N: [6, 0, 0], ...two([out + 12, -54, 0.88, 10, 10]), ...f(0, step, 0) }], [h + 1.1, {}]] };
};
/** Both arms ripped apart and up, out of the crossed wrists. */
export const rip = (h, o = {}) => {
  const { legs = true, step = 0.2, lean = 44, up = 30, T = null } = o, two = (a, d = 10) => ({ R: a, L: [a[0], a[1] + d, ...a.slice(2)] }), f = (y, x) => (legs ? { FL: [0.03, y, x, 0] } : {});
  return { hit: h, from: o.from, late: o.late ?? 0.03, keys: [
    ...(o.from ? [] : [[h * 0.4, { P: [0, -0.05, 0], S: [14, 0, 0], ...two([10, -30, 0.7, 20]) }]]),
    [h - (o.from ? 0.11 : 0.14), { P: [0, -0.15, 0.02], H: [18, 0, 0], S: [lean, 0, 0], N: [10, 0, 0], ...two([o.in ?? -56, -46, 0.78, 20, 35]), ...f(0.05, step * 0.4), ...(T ? { T: [0, 10] } : {}) }],
    [h, { P: [0, -0.05, 0.1], H: [0, 0, 0], S: [0, 0, 0], N: [3, 0, 0], ...two([34, up - 26, 0.99, 30]), ...f(0, step) }],
    [h + 0.07, { P: [0, -0.01, 0.11], H: [-8, 0, 0], S: [-0.6 * lean, 0, 0], N: [0, 0, 0], ...two([104, up, 0.98, 20, -28]), ...f(0, step), ...(T ? { T: [0, T] } : {}) }],
    [h + 0.22, { P: [0, 0, 0.1], H: [-8, 0, 0], S: [-0.7 * lean, 0, 0], N: [0, 0, 0], ...two([118, up + 6, 0.93, 20, -22]), ...f(0, step) }],
    [h + 0.55, { P: [0, -0.05, 0.07], S: [-6, 0, 0], ...two([80, -15, 0.85, 15]), ...f(0, step) }], [h + 1.05, {}]] };
};
/** Phase two begins. Heaves: [t, pose] while the blood gathers; coil: the last clench; burst: thrown open on 2.6 (PHASE2.turn), held through the shock. The simulation has the boss stand still. */
export const rage = (heaves, coil, burst, over, o = {}) => ({ hit: 2.6, late: o.late, blaze: o.blaze, aim: o.aim, shake: [0.5, 2.46, o.shake ?? 2.6], keys: [...heaves, [2.47, coil], [2.58, burst], [2.67, over], [2.95, { ...over, ...o.sink }], [3.25, { ...over, ...o.sink }], [4.1, {}]] });
