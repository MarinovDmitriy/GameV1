# Puts one more column (the second Condemned, .y) on a finished sheet, without taking the other pictures again.   python -I thumb_add.py <sheet.webp> <raw dir> <gun> <row> <rows>
import sys, numpy as np; from PIL import Image
sheet, raw, gun, row, rows = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); W, H = 320, 150
S = Image.open(sheet).convert('RGBA'); O = Image.new('RGBA', (W * 7, S.height)); O.paste(S.crop((0, 0, W * 6, S.height)), (0, 0)); assert S.height == H * rows
a, b = [np.asarray(Image.open(f'{raw}/{gun}.y_{i}.png').convert('RGB')).astype(float) / 255 for i in (0, 1)]; al = np.clip(1 - (b - a).mean(-1), 0, 1); al[al < .03] = 0; rgb = np.clip(a / np.maximum(al, .05)[..., None], 0, 1) ** .72
im = Image.fromarray((np.dstack([rgb, al]) * 255).astype('uint8')); r = np.argwhere(al > .25); y0, x0 = r.min(0); y1, x1 = r.max(0) + 1; k = min((W - 14) / (x1 - x0), (H - 12) / (y1 - y0)); z = (int((x1 - x0) * k), int((y1 - y0) * k)); q = im.crop((x0, y0, x1, y1)).resize(z, Image.LANCZOS)
O.paste(q, (6 * W + (W - z[0]) // 2, row * H + (H - z[1]) // 2)); O.save(sheet, quality=80, method=6, alpha_quality=80)
