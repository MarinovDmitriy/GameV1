# alpha = the mask itself, so it hangs over the game.  python -I grin_post.py indir outdir : noir grade, bloom off the eyes, grain; black background (drawn with mix-blend screen / lighten)
import sys,numpy as np; from PIL import Image,ImageFilter
a,b=sys.argv[1:]
import os
for n in ('calm','grin','gape'):
    if not os.path.exists(f'{a}/{n}.png'): continue
    im=Image.open(f'{a}/{n}.png').convert('RGBA'); A=np.asarray(im).astype(float)/255; c=A[...,:3]*A[...,3:]
    l=c@[.3,.59,.11]; red=np.clip((c[...,0]-c[...,1]*1.6)*2,0,1)[...,None]; g=l[...,None]*np.array([1,.86,.8]); c=g*(1-red)+c*red            # bone goes grey, only blood keeps its colour
    c=np.clip((c-.022)*1.28,0,1)**1.12
    hot=np.clip(c-.55,0,1); bl=np.asarray(Image.fromarray((np.clip(hot*2,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(im.width/45))).astype(float)/255; c=1-(1-c)*(1-bl*.55)
    h,w=l.shape; yy,xx=np.mgrid[0:h,0:w]; v=np.clip(1.25-np.hypot((xx/w-.5)*1.5,(yy/h-.55)*(1. if n=='gape' else 1.25))**2*1.9,0,1)[...,None]
    r=np.random.default_rng(3).normal(0,.022,(h,w,1)); c=np.clip(c*v+r*np.clip(c.mean(-1,keepdims=True)*12,0,1),0,1)
    o=np.dstack([c,np.maximum(A[...,3],np.clip(bl.max(-1)*1.2,0,1))]); Image.fromarray((o*255).astype('uint8'),'RGBA').crop((int(w*.1),int(w*.246) if n=='gape' else int(h*.08),int(w*.9),int(w*1.48) if n=='gape' else int(h*.92))).save(f'{b}/{n}.webp',quality=80,method=6)
