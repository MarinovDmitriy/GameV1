# python -I face_post.py indir outdir px id... : the same noir grade as the mask; the edges of the frame sink into nothing (alpha)
import sys,numpy as np; from PIL import Image,ImageFilter
a,b,px,*ids=sys.argv[1:]; px=int(px); GAIN=dict(sixfold=1.35,bellwarden=1.25,moths=1.1)
HUE=dict(verdigris=[1,0,2],widow=[2,1,0])   # which channel the red goes to: poison green, mourning violet
for i in ids:
    A=np.asarray(Image.open(f'{a}/{i}.png').convert('RGBA')).astype(float)/255; c=A[...,:3]*A[...,3:]; c=c/(1+np.maximum(0,c.max(-1,keepdims=True)-.55)*1.3); f=c.mean(-1); m=np.percentile(f[f>.02],80); c=c*np.clip(.47/m,.8,3)*GAIN.get(i,1);  l=c@[.3,.59,.11]
    red=np.clip((c[...,0]-c[...,1]*1.6)*2,0,1)[...,None]; c=(l[...,None]*np.array([1,.88,.82]))*(1-red)+c*red*np.array([.9,.8,.8]); c=np.clip((c-.03)*1.22,0,1)**1.3
    s=lambda k,r:np.asarray(Image.fromarray((np.clip(k,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
    h,w=l.shape; c=np.clip(c+(c-s(c,w/300))*.7,0,1); c=1-(1-c)*(1-s(np.clip(c-.6,0,1)*2,w/40)*.6)
    if i in HUE: r0=c.copy(); c=c[...,HUE[i]]; c[...,0]=np.maximum(c[...,0],r0[...,0]*(.62 if i=='widow' else .3))
    im=lambda k:Image.fromarray((np.clip(k,0,1)*255).astype('uint8')); acc=np.zeros((h,w,4)); base=im(np.dstack([c,A[...,3]])); n=10   # it lunges: the edges of the frame smear towards you, the face stays sharp
    for q in range(n): z=1+.13*q/n; bw,bh=int(w*z),int(h*z); acc+=np.asarray(base.resize((bw,bh)).crop(((bw-w)//2,int((bh-h)*.45),(bw-w)//2+w,int((bh-h)*.45)+h))).astype(float)/255/n
    y,x=np.mgrid[0:h,0:w]; d=np.hypot((x/w-.5),(y/h-.45)); t=np.clip((d-.2)/.24,0,1)[...,None]; mix=np.dstack([c,A[...,3]])*(1-t)+acc*t; c=mix[...,:3]; A=A.copy(); A[...,3]=mix[...,3]
    e=np.maximum(np.abs(x/w-.5),np.abs(y/h-.5)); v=np.clip((.5-np.hypot(np.abs(x/w-.5)*.62,np.abs(y/h-.5)*.62)-np.maximum(0,e-.42)*1.6)/.2,0,1); v=v*v*(3-2*v)
    c=np.clip(c+np.random.default_rng(3).normal(0,.02,(h,w,1))*np.clip(c.mean(-1,keepdims=True)*10,0,1),0,1); al=np.clip(np.maximum(A[...,3]*.92,s(c,w/60).max(-1)*1.6),0,1)*v
    Image.fromarray((np.dstack([c,al])*255).astype('uint8'),'RGBA').resize((px,px),Image.LANCZOS).save(f'{b}/{i}.webp',quality=78,method=6)
