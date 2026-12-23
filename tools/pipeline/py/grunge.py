# Tileable weapon grunge -> src/assets/weapons/grunge.webp  (R blood splatter height, G scratches, B grime clouds)
import numpy as np, sys
from PIL import Image
N = 512; rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
def noise(f, seed):   # tileable value noise
    r = np.random.default_rng(seed).random((f, f)); u = xx / N * f; v = yy / N * f; i = u.astype(int); j = v.astype(int); a = u - i; b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b)
    g = lambda p, q: r[q % f, p % f]
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b
def fbm(f, seed, o=5): return sum(noise(f * 2 ** k, seed + k) * .5 ** k for k in range(o)) / sum(.5 ** k for k in range(o))
def wrap(d): return (d + N / 2) % N - N / 2
# blood: drops of a power-law size, their satellites and short runs
blood = np.zeros((N, N), np.float32); warp = (fbm(8, 11) - .5) * 14; warp2 = (fbm(8, 31) - .5) * 14
def drop(cx, cy, r, h=1, sx=1, sy=1):
    d = np.hypot((wrap(xx - cx) + warp * r / 16) / sx, (wrap(yy - cy) + warp2 * r / 16) / sy) / r
    np.maximum(blood, h * np.clip(1.25 - d, 0, 1) ** .6 * (d < 1.25), out=blood)
for _ in range(30):
    cx, cy = rng.random(2) * N; r = 4 + 26 * rng.random() ** 3.2; drop(cx, cy, r)
    if r > 9:
        for _ in range(int(r)):
            a = rng.random() * 6.28; q = r * (1.2 + rng.random() * 2.2); drop(cx + np.cos(a) * q, cy + np.sin(a) * q, 1 + rng.random() * r * .16)
        L = r * (1.5 + 2.5 * rng.random()); drop(cx + r * .3, cy + L * .5, r * .22, .8, 1, L / (r * .44))
for _ in range(160): drop(*(rng.random(2) * N), .8 + 2.4 * rng.random() ** 2)
# scratches: long hair lines, mostly along one direction, and short nicks
scr = np.zeros((N, N), np.float32)
def line(x, y, a, L, w, h):
    n = int(L * 2)
    for t in np.linspace(0, 1, n):
        px, py = x + np.cos(a) * L * t, y + np.sin(a) * L * t; k = h * np.sin(np.pi * t) ** .5
        for ox in range(-1, 2):
            for oy in range(-1, 2):
                ix, iy = int(px + ox) % N, int(py + oy) % N; d = np.hypot(px + ox - int(px + ox) - .5 + ox * 0, oy * .9 + ox * .9); scr[iy, ix] = max(scr[iy, ix], k * max(0, 1 - np.hypot(ox, oy) / w))
for _ in range(150): line(*(rng.random(2) * N), rng.normal(0, .28) + (np.pi if rng.random() < .5 else 0), 20 + 160 * rng.random() ** 2, .8 + .7 * rng.random(), .3 + .7 * rng.random())
for _ in range(220): line(*(rng.random(2) * N), rng.random() * 6.28, 3 + 14 * rng.random(), 1 + .8 * rng.random(), .4 + .6 * rng.random())
gr = fbm(5, 77, 6); gr = np.clip((gr - gr.min()) / (gr.max() - gr.min()), 0, 1)
Image.fromarray((np.stack([blood, scr, gr], -1) * 255).astype(np.uint8)).save(sys.argv[-1], quality=88)
