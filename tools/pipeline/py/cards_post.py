# python -I cards_post.py indir outdir : card1..5.png of reliquary.py -> card1..5.webp. Bone and hide go grey, blood, gold and burning eyes keep their colour; the hide is darkened where the text sits.
import sys,os,numpy as np; from PIL import Image,ImageFilter
a,b=sys.argv[1:]
for i in range(1,6):
    if not os.path.exists(f'{a}/card{i}.png'): continue
    P=Image.open(f'{a}/card{i}.png').convert('RGBA'); A=np.asarray(P).astype(float)/255; M=np.asarray(P.filter(ImageFilter.MedianFilter(5))).astype(float)/255; f=np.clip((np.abs(A-M).max(-1)-.1)*8,0,1)[...,None]; m3=np.asarray(P.filter(ImageFilter.MedianFilter(3))).astype(float)/255; A=np.dstack([(m3*(1-f)+M*f)[...,:3],A[...,3]]); c=A[...,:3]*1.2; l=c@[.3,.59,.11]; mx=c.max(-1); mn=c.min(-1); sat=(mx-mn)/(mx+1e-3)
    red=np.clip((c[...,0]-c[...,1]*1.6)*2,0,1); eye=np.clip((sat-.55)*4,0,1)*np.clip((mx-.45)*4,0,1); k=np.maximum(red,eye)
    if i==4: k=np.maximum(k,.7)
    k=k[...,None]; c=l[...,None]*np.array([1,.88,.8])*(1-k)+c*k*np.array([.74,.7,.72] if i!=4 else [.9,.8,.8]); c=np.clip((c-.015)*1.3,0,1)**1.1
    h,w=l.shape; z=(np.arange(h)/h*4.6-2.3)[:,None]; x=(np.arange(w)/w*3.1-1.55)[None]
    d=np.clip(1-np.maximum(np.abs(x)/1.0,np.abs(z+.02)/1.42)**6,0,1); c*=(1-.45*d)[...,None]
    s=np.asarray(Image.fromarray((c*255).astype('uint8')).filter(ImageFilter.GaussianBlur(w/400))).astype(float)/255; c=np.clip(c+(c-s)*.7,0,1)
    A[...,3]*=np.clip((1.55-np.abs(x))/.09,0,1)   # arms that run out of the picture
    Image.fromarray((np.dstack([c,A[...,3]])*255).astype('uint8'),'RGBA').save(f'{b}/card{i}.webp',quality=80,method=6)
