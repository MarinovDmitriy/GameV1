# Penance: the chain and the censer-head are simulated, so the model render only has the handle. Draw them after icons_outline.py.
import math
from PIL import Image, ImageDraw
P = 'src/assets/icons/flail.png'; K = 4
h = Image.open(P).convert('RGBA'); W, H = h.size; h = h.crop(h.getbbox())
hw = int(W * 0.56); h = h.resize((hw * K, int(h.height * hw * K / h.width * 1.15)), Image.LANCZOS)
im = Image.new('RGBA', (W * K, H * K)); y0 = int(H * 0.60) * K; im.paste(h, (4 * K, y0 - h.height // 2), h)
d = ImageDraw.Draw(im); w = (255, 255, 255, 255); clear = (0, 0, 0, 0)
cx, cy, r = (W - 44) * K, int(H * 0.5) * K, 25 * K; x0 = (4 + hw) * K; n = 5
for i in range(n):   # links along a sagging arc, alternately face-on and edge-on
    t = (i + 0.5) / n; x = x0 + (cx - r - 9 * K - x0) * t; y = y0 + (cy - y0) * t - math.sin(t * math.pi) * 20 * K; a = (9 * K, 5 * K) if i % 2 == 0 else (8 * K, 2 * K)
    d.ellipse([x - a[0], y - a[1], x + a[0], y + a[1]], outline=w, width=2 * K)
pts = []
for i in range(24): a = i / 24 * 2 * math.pi; rr = r + (13 * K if i % 2 == 0 else 0); pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
d.polygon(pts, fill=clear); d.line(pts + pts[:2], fill=w, width=3 * K, joint='curve')
for k in (0.35, 0.75): d.ellipse([cx - r * k, cy - r * 0.96, cx + r * k, cy + r * 0.96], outline=(255, 255, 255, 170), width=K)
d.line([cx - r, cy, cx + r, cy], fill=(255, 255, 255, 170), width=K)
im.resize((W, H), Image.LANCZOS).save(P)
