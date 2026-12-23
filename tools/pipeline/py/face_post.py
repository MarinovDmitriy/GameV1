# python -I face_post.py indir outdir px id... : the same noir grade as the mask; the edges of the frame sink into nothing (alpha)
import sys,numpy as np; from PIL import Image,ImageFilter
a,b,px,*ids=sys.argv[1:]; px=int(px); GAIN=dict(sixfold=.8,wyrm=.95,matriarch=1.25,bishop=1.1,choir=1.05,verdigris=1.1,herald=1.7,moths=1.9,stag=2.2,stalker=1.8,penitent=1.4,bellwarden=1.4,widow=1.3)
for i in ids:
    A=np.asarray(Image.open(f'{a}/{i}.png').convert('RGBA')).astype(float)/255; c=A[...,:3]*A[...,3:]*GAIN.get(i,1.1); l=c@[.3,.59,.11]
    red=np.clip((c[...,0]-c[...,1]*1.6)*2,0,1)[...,None]; c=(l[...,None]*np.array([1,.88,.82]))*(1-red)+c*red*np.array([.9,.8,.8]); c=np.clip((c-.03)*1.22,0,1)**1.3
    s=lambda k,r:np.asarray(Image.fromarray((np.clip(k,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
    h,w=l.shape; c=np.clip(c+(c-s(c,w/300))*.7,0,1); c=1-(1-c)*(1-s(np.clip(c-.6,0,1)*2,w/40)*.6)
    y,x=np.mgrid[0:h,0:w]; d=np.hypot((x/w-.5)*1.02,(y/h-.47)*.98); v=np.clip((.52-d)/.24,0,1); v=v*v*(3-2*v)
    c=np.clip(c+np.random.default_rng(3).normal(0,.02,(h,w,1))*np.clip(c.mean(-1,keepdims=True)*10,0,1),0,1); al=np.clip(np.maximum(A[...,3]*.92,s(c,w/60).max(-1)*1.6),0,1)*v
    Image.fromarray((np.dstack([c,al])*255).astype('uint8'),'RGBA').resize((px,px),Image.LANCZOS).save(f'{b}/{i}.webp',quality=78,method=6)
