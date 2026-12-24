# Runebreaker repaint (v0.31): <dir with rc_0 emissive, rc_1 normal, rc_2 base .webp> -> rc_*n.png. The maker's lettering is scraped off,
# the violet energy turns to blood under the skin of the metal, a hand-cut litany of runes takes the place of the brand.
import sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = sys.argv[-1]; em, nr, ba = [np.asarray(Image.open(f'{D}/rc_{i}.webp').convert('RGB')).astype(float) / 255 for i in range(3)]
def red(a, body, hot):
    m = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - .03) * 6, 0, 1)[..., None]; l = a.max(-1, keepdims=True); return a * (1 - m) + m * (l * np.array(body) + (l ** 3) * np.array(hot))
ba = red(ba, (.34, .025, .03), (.35, .06, .05)); g = ba.mean(-1, keepdims=True); hi = np.clip((g - .55) * 3, 0, 1); ba = ba * (1 - hi) + hi * (g * np.array((.50, .44, .36)))   # white trims -> old bone
em = red(em, (.75, .05, .03), (.25, .02, 0)); R = random.Random(9)
s = 1.28; rects = [(530, 360, 556, 460, 1), (117, 340, 134, 462, 1), (302, 564, 382, 622, 0)]
for x0, y0, x1, y1, cut in rects:
    x0, y0, x1, y1 = [int(v * s) for v in (x0, y0, x1, y1)]; w, h = x1 - x0, y1 - y0; rng = np.random.default_rng(4)
    n = np.asarray(Image.fromarray((rng.random((h // 3 + 1, w // 3 + 1)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float) / 255
    ba[y0:y1, x0:x1] = (np.array((.155, .15, .155)) * (.82 + .36 * n)[..., None]); nr[y0:y1, x0:x1] = (.5, .5, 1); em[y0:y1, x0:x1] = 0
    if not cut: continue
    im = Image.new('L', (w * 4, h * 4), 0); d = ImageDraw.Draw(im); W, H = w * 4, h * 4; y = 10; u = W * .62   # runes run along the barrel (texture y)
    while y < H - u:
        st = y + u * .5; d.line([(W * .16, st + R.uniform(-3, 3)), (W * .84, st + R.uniform(-3, 3))], fill=255, width=5)
        for _ in range(R.choice((1, 2, 2, 3))): a = R.uniform(.2, .8) * W; b = a + R.choice((-1, 1)) * W * .26; d.line([(a, st), (b, st + R.choice((-1, 1)) * u * .42)], fill=255, width=4)
        y += u * .98
    k = np.asarray(im.filter(ImageFilter.GaussianBlur(1.4)).resize((w, h), Image.LANCZOS)).astype(float)[..., None] / 255
    ba[y0:y1, x0:x1] = ba[y0:y1, x0:x1] * (1 - k) + k * np.array((.22, .012, .014)); em[y0:y1, x0:x1] = k * np.array((.55, .035, .02))
    gy, gx = np.gradient(k[..., 0]); nr[y0:y1, x0:x1, 0] += gx * .9; nr[y0:y1, x0:x1, 1] += gy * .9
for n, a in (('0', em), ('1', nr), ('2', ba)): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{D}/rc_{n}n.png')
