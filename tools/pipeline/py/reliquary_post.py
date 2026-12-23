# python -I reliquary_post.py indir outdir : the grade of the faces (bone goes grey, only blood keeps its colour); alpha kept
import sys,os,numpy as np; from PIL import Image,ImageFilter
a,b=sys.argv[1:]
for n in ('frame','s1','s2','s3','s4'):
    if not os.path.exists(f'{a}/{n}.png'): continue
    A=np.asarray(Image.open(f'{a}/{n}.png').convert('RGBA')).astype(float)/255; c=A[...,:3]*(1 if n=='frame' else 1.9); l=c@[.3,.59,.11]; red=np.clip((c[...,0]-c[...,1]*1.6)*2,0,1)[...,None]
    c=(l[...,None]*np.array([1,.88,.8]))*(1-red)+c*red*np.array([.95,.8,.8]); c=np.clip((c-.02)*1.3,0,1)**1.15
    s=np.asarray(Image.fromarray((c*255).astype('uint8')).filter(ImageFilter.GaussianBlur(l.shape[1]/400))).astype(float)/255; c=np.clip(c+(c-s)*.7,0,1)
    Image.fromarray((np.dstack([c,A[...,3]])*255).astype('uint8'),'RGBA').save(f'{b}/rq_{n}.webp',quality=82,method=6)
