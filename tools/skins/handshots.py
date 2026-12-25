# Packs the pictures of handshots.mjs into the sheet of the reel and the collection: a row for each hand, hanging / twitching / shut, and the last row is one tied up in a sack.
#   python -I handshots.py shotsdir out.webp look [look ...]     (looks in the order of WIRE, src/progression/hands.js)
import sys; import numpy as np; from PIL import Image,ImageDraw; from scipy import ndimage as nd
D,OUT=sys.argv[1:3]; L=sys.argv[3:]; W,H=200,280; N=np.random.default_rng(4)
def cut(n):
    b,w=[np.asarray(Image.open(f'{D}/{n}_{i}.png').convert('RGB'),np.float32)/255 for i in(0,1)]; a=np.clip(1-(w-b).mean(2),0,1); c=np.where(a[...,None]>.02,b/np.maximum(a[...,None],.02),0); return np.dstack([np.clip(c,0,1),a])
def noise(h,w,s):
    g=N.random((int(h/s)+3,int(w/s)+3)); return nd.zoom(g,(h/(g.shape[0]-2),w/(g.shape[1]-2)),order=1)[:h,:w]
S=Image.new('RGBA',(W*3,H*(len(L)+1))); A=[[cut(f'{n}_{k}') for k in range(3)] for n in L]
def put(a,k,r): S.paste(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8),'RGBA').resize((W,H),Image.LANCZOS),(k*W,r*H))
# all of them in the same frame: the box round everything, kept at 200:280
M=np.max([a[...,3] for r in A for a in r],0)>.1; ys,xs=np.where(M); y0,y1,x0,x1=ys.min()-3,ys.max()+4,xs.min()-3,xs.max()+4; h=max(y1-y0,(x1-x0)*H/W); w=h*W/H; cx=(x0+x1)/2; h*=1.07; w*=1.07; box=[int(round(v)) for v in(cx-w/2,y0-h*.045,cx+w/2,y0+h*.955)]
def crop(a):
    P=np.zeros((box[3]-box[1],box[2]-box[0],4),a.dtype); h0,w0=a.shape[:2]; X,Y=max(0,box[0]),max(0,box[1]); q=a[Y:min(h0,box[3]),X:min(w0,box[2])]; P[Y-box[1]:Y-box[1]+q.shape[0],X-box[0]:X-box[0]+q.shape[1]]=q; return P
A=[[crop(a) for a in r] for r in A]
for r,row in enumerate(A):
    for k,a in enumerate(row): put(a,k,r)
# the sack: burlap drawn tight over a hand; one sees where the fingers are
hh,ww=A[0][0].shape[:2]; yy,xx=np.mgrid[:hh,:ww].astype(np.float32); n1,n2,n3=noise(hh,ww,60),noise(hh,ww,17),noise(hh,ww,2.2); spots=noise(hh,ww,34)
for k in range(3):
    m=np.mean([(r[k][...,3]>.4) for r in A],0)>.5; ys,xs=np.where(m); top=ys.min(); bot=ys.max(); d=nd.distance_transform_edt(m); near=nd.distance_transform_edt(~m); lum=np.mean([r[k][...,:3].mean(2)*r[k][...,3] for r in A],0)
    c=np.array([xs[ys==y].mean() if (ys==y).any() else xs.mean() for y in range(hh)]); c=nd.gaussian_filter1d(c,18); t=np.clip((yy-top)/(bot-top),0,1.2); neck=top+.17*(bot-top)
    wide=np.array([max(np.abs(xs[(ys>y-40)&(ys<y+40)]-c[y]).max() if ((ys>y-40)&(ys<y+40)).any() else 0,3) for y in range(hh)]); wide=nd.gaussian_filter1d(wide,9)*1.02+3
    wide=wide*(1-.42*np.exp(-((np.arange(hh)-neck)/9)**2)); u=(xx-c[:,None])/wide[:,None]; end=bot+9+5*np.sin(u*5+1)-20*u**4; al=np.clip((1-np.abs(u))*wide[:,None]/1.6,0,1)*np.clip((end-yy)/1.6,0,1)*np.clip((yy-(top-9+6*np.sin(u*9)))/1.6,0,1)
    press=nd.gaussian_filter(np.sqrt(d),3.2); z=26*np.sqrt(np.clip(1-u*u*.94,0,1))*np.clip((end-yy)/30,0,1)**.5+press*4.6
    fold=np.abs(np.sin(u*11+n1*5+(yy-neck)*.012*u*6))*np.exp(-np.abs(yy-neck)/46)*7; fold+=2.6*np.abs(np.sin(u*6+yy*.045+n1*8))*np.clip(1-press/6,0,1); z=z+fold+n2*2.2
    gy,gx=np.gradient(nd.gaussian_filter(z,1.1)); nz=1/np.sqrt(1+gx*gx+gy*gy); lit=np.clip((.55*gx*1.0+.45*gy*1.+.62)*nz,0,1.3)*1.35+.16; rim=np.clip((-gx*.8)*nz-.35,0,1)*.5
    weave=.84+.26*np.sin(xx*1.25+n1*9)*np.sin(yy*1.25+n2*7)+.5*(n3-.5); col=np.array([.40,.335,.25])*(lit*weave*(.78+.4*n1))[...,None]+np.array([.30,.33,.36])*rim[...,None]
    wet=np.clip((t*1.25-.80+(spots-.5)*.9)*3.2,0,1)*np.clip(1.15-np.abs(u)*.5,0,1); col=col*(1-wet[...,None]*.80)+np.array([.17,.018,.014])*(wet*(lit*.8+.15)*(.35+.75*weave))[...,None]+(np.clip(lit-.86,0,1)*wet*1.0)[...,None]
    I=Image.fromarray((np.clip(np.dstack([col,al]),0,1)*255).astype(np.uint8),'RGBA'); dr=ImageDraw.Draw(I)
    for i in range(5):
        y=neck-7+i*3.4; w1=wide[int(neck)]*.98; P=[(c[int(neck)]+w1*v,y+3.5*np.cos(v*1.5)+N.normal(0,.5)) for v in np.linspace(-1,1,12)]; dr.line([(p+1,q+1.5) for p,q in P],fill=(16,10,8,255),width=3); dr.line(P,fill=(122+i*7,104,76,255),width=2)
    x=c[int(neck)]+4; dr.line([(x,neck+2),(x+9,neck+22),(x+5,neck+41)],fill=(120,102,76,255),width=2); dr.line([(x-2,neck+2),(x-12,neck+18),(x-10,neck+30)],fill=(104,88,64,255),width=2)
    S.paste(I.resize((W,H),Image.LANCZOS),(k*W,len(A)*H))
S.save(OUT,quality=80,method=6,alpha_quality=88); print(S.size,len(open(OUT,'rb').read())//1024,'KB',box)
