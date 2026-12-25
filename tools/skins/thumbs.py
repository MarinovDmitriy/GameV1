# Packs thumbs.mjs pictures into one sheet per place: rows are the guns, columns bare / a / b / c / g / x / y.   python -I thumbs.py <raw> <out> "<place>:<gun>,<gun>;..."
import sys,numpy as np,os
from PIL import Image
raw,out,spec=sys.argv[1:4]; W,H=320,150; COL=['','.a','.b','.c','.g','.x','.y']
for part in spec.split(';'):
    place,guns=part.split(':'); COL=['','.a','.b','.c','.g','.x']+(['.y'] if place=='coven' else []); guns=guns.split(','); sheet=Image.new('RGBA',(W*len(COL),H*max(5,len(guns))))
    for y,g in enumerate(guns):
        box=None
        for x,c in enumerate(COL):
            f=f'{raw}/{g}{c}_0.png'
            if not os.path.exists(f): continue
            a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255; b=np.asarray(Image.open(f'{raw}/{g}{c}_1.png').convert('RGB')).astype(float)/255
            al=np.clip(1-(b-a).mean(-1),0,1); al[al<.03]=0; rgb=np.clip(a/np.maximum(al,.05)[...,None],0,1)**.72; im=Image.fromarray((np.dstack([rgb,al])*255).astype('uint8'))
            if box is None or c in ('.g','.x','.y'):   # every plain coat of one gun is framed alike; what has grown on the living ones needs its own frame
                r=np.argwhere(al>(.1 if x<4 else .25)); y0,x0=r.min(0); y1,x1=r.max(0)+1; k=min((W-14)/(x1-x0),(H-12)/(y1-y0)); box=(x0,y0,x1,y1); size=(int((x1-x0)*k),int((y1-y0)*k))
            q=im.crop(box).resize(size,Image.LANCZOS); sheet.paste(q,(x*W+(W-size[0])//2,y*H+(H-size[1])//2))
    sheet.save(f'{out}/t_{place}.webp',quality=80,method=6,alpha_quality=80)
