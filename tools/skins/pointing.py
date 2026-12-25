# The hand that shows the way at the butcher's table: python -I pointing.py shotsdir out.webp     (shotsdir: point_0.png, point_1.png of handshots.mjs, over black and over white)
import sys; import numpy as np; from PIL import Image
b,w=[np.asarray(Image.open(f'{sys.argv[1]}/point_{i}.png').convert('RGB'),np.float32)/255 for i in(0,1)]; a=np.clip(1-(w-b).mean(2),0,1); c=np.where(a[...,None]>.02,b/np.maximum(a[...,None],.02),0); I=Image.fromarray((np.clip(np.dstack([c**.9*1.1,a]),0,1)*255).astype(np.uint8),'RGBA').transpose(Image.ROTATE_270)
I=I.crop(I.getchannel('A').point(lambda v:255*(v>20)).getbbox()); I.thumbnail((260,200),Image.LANCZOS); I.save(sys.argv[2],quality=84,method=6); print(I.size)
