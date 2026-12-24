# Relief tiles for weapon skins -> src/assets/skins/<map>.webp (512, seamless): R,G = slope, B = height with the hollows darkened.
#   python -I tools/skins/pack.py <raw dir of relief.mjs> <out dir> <font.ttf> [size]
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
raw,out,font=sys.argv[1:4]; S=1024; OUT=int(sys.argv[4]) if len(sys.argv)>4 else 512
rng=np.random.default_rng(4)
def blur(a,s):   # periodic
    f=np.fft.fftfreq(S)[:,None]**2+np.fft.fftfreq(S)[None]**2; return np.real(np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*s*s*f)))
def noise(s,seed): r=np.random.default_rng(seed); n=blur(r.standard_normal((S,S)),s); n-=n.mean(); return n/n.std()
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def edt(mask):   # periodic distance to mask, by jumping blur: good enough for bevels
    from scipy.ndimage import distance_transform_edt as d; t=np.tile(mask,(3,3))[S//2:S//2+2*S,S//2:S//2+2*S]; return d(~t)[S//2:S//2+S,S//2:S//2+S]
def slope(h,k): return (np.roll(h,1,1)-np.roll(h,-1,1))*k,(np.roll(h,-1,0)-np.roll(h,1,0))*k   # like nx,ny (y up)
def save(name,gx,gy,h):
    ao=np.clip(1+(h-blur(h,14))*2.2,0,1); b=np.clip(h*ao,0,1); lim=np.maximum(1,np.hypot(gx,gy)/.98); im=np.stack([gx/lim*.5+.5,gy/lim*.5+.5,b],-1)
    Image.fromarray((im*255+.5).astype('uint8')).resize((OUT,OUT),Image.LANCZOS).save(f'{out}/{name}.webp',quality=88,method=6)
def wrapdraw(fn,scale=2):   # draw nine times round the seam
    im=Image.new('L',(S*scale,S*scale)); d=ImageDraw.Draw(im)
    for i in(-1,0,1):
        for j in(-1,0,1): fn(d,i*S*scale,j*S*scale,scale)
    return np.asarray(im.resize((S,S),Image.LANCZOS)).astype(float)/255
def model(name,src,rough=.1,floor=.06):
    n=np.asarray(Image.open(f'{raw}/{src}_n.png').convert('RGB')).astype(float)/255*2-1; h=np.asarray(Image.open(f'{raw}/{src}_h.png').convert('L')).astype(float)/255
    f=noise(3,8)*.5+noise(11,9)*.5; gx,gy=slope(f,rough*3); solid=(h>.02)*1.; fl=floor*(1+.5*f); save(name,n[...,0]*solid+gx*(1-.6*solid),n[...,1]*solid+gy*(1-.6*solid),np.where(h>.02,.22+h*1.15,fl))
model('ossuary','bones'); model('coven','masks',.05); model('hangedwood','roots',.22); model('foundry','chains'); model('throne','nails',.14)
# monastery: a psalm cut into stone line by line, crossed out by someone who stopped believing it
L=['VIGILATE ET ORATE','QVIA NESCITIS DIEM','NEQVE HORAM · DOMINE','NON SVM DIGNVS · VOX','MORTVOS PLANGO · VIVOS','VOCO · FVLGVRA FRANGO','DE PROFVNDIS CLAMAVI','NEMO VENIT · NEMO','AVDIT · NEMO REDIT','TENEBRAE FACTAE SVNT']
def text(d,ox,oy,k):
    n=len(L); lh=S*k/n
    for i,t in enumerate(L):
        t+=' +'; f=ImageFont.truetype(font,int(lh*.74))
        try: f.set_variation_by_axes([700])
        except Exception: pass
        W=[d.textlength(c,font=f) for c in t]; q=min(1,(S*k*.97)/sum(W))
        if q<1: f=ImageFont.truetype(font,int(lh*.74*q)); W=[d.textlength(c,font=f) for c in t]
        gap=(S*k-sum(W))/len(t); x=(i*.37%1)*S*k
        for ch,w in zip(t,W):
            if ch!=' ': d.text((ox+x%(S*k)+w/2,oy+i*lh+lh/2),ch,font=f,fill=255,anchor='mm')
            x+=w+gap
r2=np.random.default_rng(12); cuts=[(r2.random()*S,r2.random()*S,r2.normal()*.5+(0 if i%3 else 1.4),r2.random()*170+60,r2.random()*5+2) for i in range(34)]
def scr(d,ox,oy,k):
    for x,y,a,l,w in cuts: c,s=np.cos(a),np.sin(a); d.polygon([(ox+(x-c*l)*k,oy+(y-s*l)*k),(ox+(x-s*w)*k,oy+(y+c*w)*k),(ox+(x+c*l)*k,oy+(y+s*l)*k),(ox+(x+s*w)*k,oy+(y-c*w)*k)],fill=255)
t=wrapdraw(text); c=wrapdraw(scr); stone=.72+.05*noise(2.2,1)+.05*noise(16,2); pit=smooth(1.3,2.4,noise(4,3))*.2
h=stone-pit-.42*blur(t,1.6)-.34*blur(c,1.2); save('monastery',*slope(blur(h,.8),5.5),np.clip(h,0,1))
# cathedral: leaded glass after the fire, panes cracked and sagging, an eye in the round ones
from scipy.spatial import cKDTree
def vor(P): Q=np.concatenate([P+[i*S,j*S] for i in(-1,0,1) for j in(-1,0,1)]); g=np.stack(np.meshgrid(np.arange(S),np.arange(S)),-1).reshape(-1,2); D,I=cKDTree(Q).query(g,k=2); return D[:,0].reshape(S,S),D[:,1].reshape(S,S),(I[:,0]%len(P)).reshape(S,S)
eyes=np.array([[210,230],[720,140],[470,560],[930,610],[180,800],[690,900]],float); P=[]; r3=np.random.default_rng(3)
while len(P)<74:
    p=r3.random(2)*S; q=np.array(P+list(eyes)); d=np.abs(q-p); d=np.minimum(d,S-d); rr=np.where(np.arange(len(q))>=len(P),118,62)
    if (np.hypot(d[:,0],d[:,1])>rr).all(): P.append(p)
d1,d2,I=vor(np.array(P)); gap=(d2-d1); g=np.stack(np.meshgrid(np.arange(S),np.arange(S)),-1).astype(float); w1=noise(30,5)*6
ed=np.full((S,S),9e9); ex=np.zeros((S,S)); ey=np.zeros((S,S))
for e in eyes: dx=(g[...,0]-e[0]+S/2)%S-S/2; dy=(g[...,1]-e[1]+S/2)%S-S/2; q=np.hypot(dx,dy); m=q<ed; ed=np.where(m,q,ed); ex=np.where(m,dx,ex); ey=np.where(m,dy,ey)
lead=np.minimum(gap+w1*.15,np.abs(ed-78)*1.4+(ed<78)*0); lead=np.where(ed<78,np.abs(ed-78)*1.4,lead); came=1-smooth(5,15,lead)
crk1,crk2,_=vor(r3.random((420,2))*S); crack=(1-smooth(.6,2.4,crk2-crk1))*(noise(26,6)>.45)*(1-came)
lvl=np.random.default_rng(6).random(len(P))[I]; glass=.34+.2*lvl+.05*noise(22,7); lid=smooth(0,10,34*(1-(ex/72)**2)-np.abs(ey+4)); iris=smooth(30,27,ed)*lid; pup=smooth(5,3,np.abs(ex))*smooth(26,20,np.abs(ey))*lid
eye=.2+.3*lid+.18*iris*(.75+.25*np.cos(np.arctan2(ey,ex)*26))-.4*pup; glass=np.where(ed<78,eye,glass)
h=glass*(1-came)+came*(.84+.05*noise(5,8))-crack*.16; save('cathedral',*slope(blur(h,1.),5),np.clip(h,0,1))
# cloister: frost growing over a star chart
r4=np.random.default_rng(9); seg=[]
def fern(x,y,a,l,w,dep):
    n=int(l/7)
    for i in range(n):
        nx,ny=x+np.cos(a)*7,y+np.sin(a)*7; seg.append((x,y,nx,ny,w*(1-.75*i/n))); x,y=nx,ny; a+=r4.normal()*.045
        if dep and i>1 and i%2==0:
            for s in(-1,1): fern(x,y,a+s*(1.02+r4.normal()*.06),l*.42*(1-i/n)*(.7+.6*r4.random()),w*.6,dep-1)
for _ in range(11): x,y=r4.random(2)*S; a0=r4.random()*6.28; [fern(x,y,a0+i*np.pi/3,170+r4.random()*150,6.5,2) for i in range(6) if r4.random()<.72]
def fr(d,ox,oy,k):
    for a,b,c2,e,w in seg: d.line([(ox+a*k,oy+b*k),(ox+c2*k,oy+e*k)],fill=255,width=max(1,int(w*k)))
stars=[(r4.random()*S,r4.random()*S,3+r4.random()**3*11) for _ in range(70)]
def ch(d,ox,oy,k):
    for cx,cy,R in((300,330,250),(300,330,170),(300,330,262),(820,760,210),(820,760,120)): d.ellipse([ox+(cx-R)*k,oy+(cy-R)*k,ox+(cx+R)*k,oy+(cy+R)*k],outline=255,width=int(3.4*k))
    for i in range(48): a=i/48*6.283; d.line([(ox+(300+250*np.cos(a))*k,oy+(330+250*np.sin(a))*k),(ox+(300+(262 if i%4 else 285)*np.cos(a))*k,oy+(330+(262 if i%4 else 285)*np.sin(a))*k)],fill=255,width=int(3*k))
    for i in range(0,len(stars)-1,1):
        a,b=stars[i],min(stars[i+1:],key=lambda q:(q[0]-stars[i][0])**2+(q[1]-stars[i][1])**2); d.line([(ox+a[0]*k,oy+a[1]*k),(ox+b[0]*k,oy+b[1]*k)],fill=255,width=int(2.2*k))
    for x,y,R in stars: d.polygon([(ox+(x+(R*2.1 if j%2==0 else R*.55)*np.cos(j*np.pi/4))*k,oy+(y+(R*2.1 if j%2==0 else R*.55)*np.sin(j*np.pi/4))*k) for j in range(8)],fill=255)
f=wrapdraw(fr); m=wrapdraw(ch); h=.42+.03*noise(3,14)-.26*blur(m,1.1)*(1-blur(f,3))+.5*blur(f,2.2)*(1+.12*noise(3,15)); save('cloister',*slope(blur(h,.7),5.5),np.clip(h,0,1))
