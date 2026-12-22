# Weapon icon outlines: tests/out/icons/raw_<id>.png (normals + alpha, side view) -> src/assets/icons/<id>.png
# White line art on transparent: a bold outer contour + thin inner edges (normal breaks). Used as a CSS mask (tinted in UI).
import sys, json, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
W, H, PAD = 360, 132, 6
ids = sys.argv[1:]
melee = json.load(open('tests/out/icons/melee.json'))
for i in ids:
    im = np.asarray(Image.open(f'tests/out/icons/raw_{i}.png').convert('RGBA')).astype(np.float32) / 255
    if i in melee: im = np.rot90(im, -1)          # blade up -> tip to the right
    a = im[..., 3] > 0.5
    ys, xs = np.where(a); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; n = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1, :3]
    # fit into the icon box
    h, w = a.shape; k = min((W - 2 * PAD) / w, (H - 2 * PAD) / h)
    nw, nh = max(1, int(w * k)), max(1, int(h * k))
    A = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS)) / 255 > 0.5
    N = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS)).astype(np.float32) / 255
    A = nd.binary_closing(A, iterations=1); A = A if i in ('chakram', 'flail') else nd.binary_fill_holes(A) | A   # a ring keeps its hole
    outer = A & ~nd.binary_erosion(A, iterations=2)
    outer = nd.binary_dilation(outer, iterations=0 + 1) & nd.binary_dilation(A, iterations=1)
    g = sum(np.hypot(nd.sobel(N[..., c], 0), nd.sobel(N[..., c], 1)) for c in range(3))
    inner = (g > 1.5) & nd.binary_erosion(A, iterations=3)
    inner = inner & ~nd.binary_erosion(inner, iterations=1)   # blobs -> their rims only
    lab, nl = nd.label(inner); sizes = nd.sum(inner, lab, range(1, nl + 1)); inner = np.isin(lab, 1 + np.where(sizes >= 12)[0])
    out = np.zeros((H, W), np.float32)
    ox, oy = (W - nw) // 2, (H - nh) // 2
    out[oy:oy + nh, ox:ox + nw] = np.maximum(outer * 1.0, inner * 0.6)
    alpha = Image.fromarray((out * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))
    rgba = Image.new('RGBA', (W, H), (255, 255, 255, 0)); rgba.putalpha(alpha)
    rgba.save(f'src/assets/icons/{i}.png', optimize=True)
print('done', len(ids))
