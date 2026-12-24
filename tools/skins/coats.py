# python -I coats.py <raw> <sheet.webp>
import sys,os,numpy as np
from PIL import Image
raw,out=sys.argv[1:3]; W,H=320,150; sheet=Image.new('RGBA',(W*6,H*2))
for i in range(12):
    a,b=(np.asarray(Image.open(f'{raw}/{i}_{k}.png').convert('RGB')).astype(float)/255 for k in (0,1)); al=np.clip(1-(b-a).mean(-1),0,1); al[al<.03]=0; rgb=np.clip(a/np.maximum(al,.05)[...,None],0,1)**.85
    q=Image.fromarray((np.dstack([rgb,al])*255).astype('uint8')).resize((W,H),Image.LANCZOS); sheet.paste(q,(i%6*W,i//6*H))
sheet.save(out,quality=82,method=6,alpha_quality=80)
