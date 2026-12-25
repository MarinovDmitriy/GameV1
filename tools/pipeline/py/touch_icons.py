# python -I touch_icons.py <dir with the 512 px renders> <out dir> : trims, frames, puts a black edge round, engraves a little, -> webp
import sys, numpy as np; from PIL import Image, ImageFilter
D, O = sys.argv[1:3]; S = 176
for n in ('fire', 'use', 'load', 'jump', 'pause'):
    im = Image.open(f'{D}/{n}.png').convert('RGBA'); a = im.split()[3]; x0, y0, x1, y1 = a.point(lambda v: 255 * (v > 20)).getbbox(); w = max(x1 - x0, y1 - y0) * 1.06; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    im = im.crop((int(cx - w / 2), int(cy - w / 2), int(cx + w / 2), int(cy + w / 2))).resize((S * 2, S * 2), Image.LANCZOS); a = im.split()[3]; c = np.asarray(im.convert('RGB')).astype(float) / 255
    g = c.mean(-1); bl = np.asarray(Image.fromarray((g * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(9))).astype(float) / 255; k = 1 + 1.5 * (g - bl); c = np.clip(c * k[..., None], 0, 1) ** .9
    # what time does to it: soot in the hollows and from below, scratches, the red dried almost black
    yy, xx = np.mgrid[0:S * 2, 0:S * 2] / (S * 2); R = np.random.default_rng(5); no = lambda q: np.asarray(Image.fromarray((R.random((q, q)) * 255).astype('uint8')).resize((S * 2, S * 2), Image.BICUBIC)).astype(float) / 255
    mx, mn = c.max(-1), c.min(-1); sat = np.clip((c[..., 0] - np.maximum(c[..., 1], c[..., 2])) * 2.2 - .25, 0, 1); L = c.mean(-1); f = no(6) * .45 + no(17) * .35 + no(60) * .2; soot = np.clip((f - .42) * 3.2, 0, 1)
    tone = np.clip(L, 0, 1) ** 1.45; b = np.stack([np.interp(tone, [0, .25, .6, 1], v) for v in ([.03, .27, .66, .93], [.018, .19, .54, .84], [.02, .15, .41, .69])], -1); own = c * .55 + b * .45
    r = np.stack([.10 + .66 * L ** 1.1 * 1.5, .004 + .10 * L ** 3, .012 + .11 * L ** 3], -1); c = own * (1 - sat[..., None]) + np.clip(r, 0, .82) * sat[..., None]
    sc = Image.new('L', im.size, 0); from PIL import ImageDraw; dr = ImageDraw.Draw(sc)
    for _ in range(46): x, y, l, t = R.random() * S * 2, R.random() * S * 2, 8 + 46 * R.random() ** 2, -.9 + .5 * R.standard_normal() * .6; dr.line([x, y, x + l * np.cos(t), y + l * np.sin(t)], fill=int(90 + 130 * R.random()), width=1)
    sc = np.asarray(sc.filter(ImageFilter.GaussianBlur(.5))).astype(float) / 255; c = c * (1 - .62 * soot * (1 - .5 * sat))[..., None] * (1 - .55 * sc)[..., None] * (1 - .62 * np.clip((yy - .55) / .45, 0, 1) ** 1.3)[..., None]
    c = np.clip(c * 1.06 + (no(180)[..., None] - .5) * .07, 0, 1)
    if n in ('fire', 'use'): u = np.clip((im.height - np.arange(im.height)) / (im.height * .20), 0, 1)[:, None]; a = Image.fromarray((np.asarray(a) * np.where(sat > .3, 1, u * u * (3 - 2 * u)) * np.clip((im.width - np.arange(im.width)) / (im.width * .16), 0, 1)[None]).astype('uint8'))   # the arm comes out of the dark
    im = Image.merge('RGBA', (*Image.fromarray((c * 255).astype('uint8')).split(), a)); e = a.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2.5)); o = Image.new('RGBA', im.size, (6, 2, 3, 0)); o.putalpha(e); o.alpha_composite(im); o.resize((S, S), Image.LANCZOS).save(f'{O}/{n}.webp', quality=88, method=6)
