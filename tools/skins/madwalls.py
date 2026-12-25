# The walls of the hall, 9 x 4.5 m each: every one was covered by one particular inmate of the game, and no two marks on them are the same.
#   python -I madwalls.py sittersdir facesdir outdir [place ...]     (sittersdir: sitters.py, facesdir: src/assets/faces)
# red = the drawing, green = what is alight in it, blue = what is only there when the lamp fails (the one who drew it)
import sys,math,random,os,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
SIT,FACES,OUT=sys.argv[1:4]; W,H,K=2048,1024,2; PX=W/9
R=random.Random(1); N=np.random.default_rng(1)
class Wall: pass
w=Wall(); w.now=False
def reset(name):
    global R,N
    s=sum(ord(c)*(i+7) for i,c in enumerate(name)); R=random.Random(s); N=np.random.default_rng(s); w.ink=np.zeros((H,W),np.float32); w.hot=np.zeros((H,W),np.float32); w.dark=np.zeros((H,W),np.float32); w.occ=np.zeros((H//8,W//8),np.float32); w.used=set(); w.late=[]
def noise(h,wd,s,o=3):
    a=np.zeros((h,wd),np.float32); q=1.
    for i in range(o): g=N.random((max(2,int(h/s)+3),max(2,int(wd/s)+3))).astype(np.float32); a+=q*nd.zoom(g,(h/(g.shape[0]-2),wd/(g.shape[1]-2)),order=1)[:h,:wd]; q*=.5; s/=2.1
    a-=a.min(); return a/a.max()
# ---- hands: how one author makes a mark. width px, value, length, looseness, loop (curls), straight (own direction instead of the form's), gap, bundle
HAND=dict(
 chalk =dict(w=(1.6,3.2),v=.8,L=26,j=.16,loop=0,st=.15,b=1),
 finger=dict(w=(4,8),v=.5,L=20,j=.1,loop=0,st=.1,b=3),
 soot  =dict(w=(2,6),v=.55,L=24,j=.3,loop=0,st=.3,b=1),
 dust  =dict(w=(1.4,2.4),v=.85,L=20,j=.1,loop=.42,st=0,b=1),
 thread=dict(w=(1.2,1.9),v=.95,L=70,j=.22,loop=.03,st=0,b=1),
 acid  =dict(w=(1.8,4),v=.7,L=26,j=.2,loop=.1,st=.1,b=1),
 blade =dict(w=(1.1,2),v=1.,L=15,j=.03,loop=0,st=.75,b=1),
 tongue=dict(w=(1.6,2.8),v=.62,L=34,j=.06,loop=.02,st=.05,b=5),
 nail  =dict(w=(1.2,2.2),v=.95,L=22,j=.12,loop=0,st=.35,b=3),
 teeth =dict(w=(1.1,2.1),v=.9,L=19,j=.07,loop=0,st=.12,b=4,gap=1.75),
 coal  =dict(w=(1.8,4.2),v=.75,L=22,j=.35,loop=0,st=.25,b=1))
def scribble(T,hand,dens=1.):
    """Strokes (list of (k,2) arrays, width, value) that build the tone T (0..1) the way this hand would."""
    B=HAND[hand]; h,wd=T.shape; S=nd.gaussian_filter(T,2.2); gy,gx=np.gradient(S); G=np.hypot(gx,gy); th=np.arctan2(gy,gx)+math.pi/2; own=R.uniform(0,math.pi); res=T.copy(); out=[]; area=float(T.sum())
    n=int(area*dens/ (B['L']*3*np.mean(B['w'])*.8)); n=min(max(n,30),5200); rounds=10
    for r in range(rounds):
        m=max(4,n//rounds); p=np.clip(res,0,None).ravel()**1.6; tot=p.sum()
        if tot<=1e-3: break
        idx=np.searchsorted(np.cumsum(p),N.random(m)*tot); idx=np.clip(idx,0,h*wd-1); y=(idx//wd).astype(float); x=(idx%wd).astype(float); a=th[idx//wd,idx%wd]+math.pi*(N.random(m)<.5); L=np.maximum(4,N.gamma(3,B['L']/3,m)).astype(int); L=np.minimum(L,170); alive=np.ones(m,bool); cu=B['loop']*N.choice([-1,1],m)*N.uniform(.6,1.4,m); P=[[] for _ in range(m)]; dr=np.zeros(m)
        for k in range(int(L.max())):
            iy=np.clip(y,0,h-1).astype(int); ix=np.clip(x,0,wd-1).astype(int); inside=(y>=0)&(y<h)&(x>=0)&(x<wd); alive&=inside&(k<L)&((T[iy,ix]>.06)|(k<3))
            if not alive.any(): break
            for q in np.nonzero(alive)[0]: P[q].append((x[q],y[q]))
            np.subtract.at(res,(iy[alive],ix[alive]),.33); t=th[iy,ix]; t=t+math.pi*np.round((a-t)/math.pi); f=np.clip(G[iy,ix]*14,0,1)*(1-B['st'])*(0 if B['loop']>.2 else 1); dr=dr*.8+N.normal(0,B['j'],m); a=a+(t-a)*f*.6+(own-a+math.pi*np.round((a-own)/math.pi))*B['st']*.4*(1-f)+dr*.6+cu; x=x+np.cos(a)*3; y=y+np.sin(a)*3
        for q in range(m):
            if len(P[q])>2: out.append((np.array(P[q]),R.uniform(*B['w']),B['v']*R.uniform(.55,1.1)))
    return out
def ink(S,x0,y0,box,hand,M=None,k=1.):
    """Draws strokes (already in wall pixels) into a patch; returns patch (float) and its corner."""
    X0,Y0,X1,Y1=[int(v) for v in box]; X0=max(0,X0); Y0=max(0,Y0); X1=min(W,X1); Y1=min(H,Y1)
    if X1-X0<4 or Y1-Y0<4: return None
    im=Image.new('L',((X1-X0)*K,(Y1-Y0)*K)); d=ImageDraw.Draw(im); B=HAND[hand]
    S=sorted(S,key=lambda s:s[2])
    for P,wd,v in S:
        Q=(P-[X0,Y0])*K
        for b in range(B['b']):
            o=(b-(B['b']-1)/2)*wd*K*B.get('gap',.95); q=Q
            if B['b']>1: t=np.gradient(Q,axis=0); t/=np.maximum(1e-3,np.hypot(t[:,0],t[:,1]))[:,None]; q=Q+np.stack([-t[:,1],t[:,0]],1)*o; e=R.randint(0,max(1,len(q)//3)); q=q[e//2:len(q)-e//2]
            if len(q)>1: d.line([tuple(c) for c in q],fill=int(min(255,255*v*k*R.uniform(.75,1))),width=max(1,int(wd*K)),joint='curve')
    a=np.asarray(im.resize((X1-X0,Y1-Y0),Image.LANCZOS),np.float32)/255; return a,X0,Y0
def lay(p,layer='ink',k=1.):
    if p is None: return
    a,x,y=p; L=getattr(w,layer); s=L[y:y+a.shape[0],x:x+a.shape[1]]; s[:]=1-(1-s)*(1-np.clip(a*k,0,1))
def busy(x,y,r,v=1):
    yy,xx=np.ogrid[:H//8,:W//8]; w.occ[(xx*8-x)**2+(yy*8-y)**2<r*r]=v
_c={}
def sitter(name):
    if name in _c: return _c[name]
    f=f'{FACES}/{name}.webp' if os.path.exists(f'{FACES}/{name}.webp') else f'{SIT}/{name}.png'; a=np.asarray(Image.open(f).convert('RGBA').resize((480,480) if 'mask' not in name else (400,520)),np.float32)/255; al=a[...,3]; hot=np.zeros_like(al)
    if 'webp' in f: v=a[...,:3].max(2)*al; c=a[...,:3]; hot=((c[...,0]>.85)&(c[...,1]>.3)&(c[...,1]<.8)&(c[...,2]<.45)).astype(np.float32)*al; T=v**.9*1.15
    else: v=a[...,:3].mean(2)*al; T=np.clip(v-.45*nd.gaussian_filter(v,26),0,1)*1.5
    if name in('verdigris','unlit'): c=a[...,:3]; hot=((c.max(2)>.9)&(c.min(2)<.45)).astype(np.float32)*al*(nd.gaussian_filter((c.max(2)>.95).astype(np.float32),5)>.45)
    if hot.any():   # the two brightest clusters in the middle of the face: the eyes, not the blood
        hh,ww=hot.shape; lab,n=nd.label(nd.binary_dilation(hot>.3,iterations=2)); keep=np.zeros_like(hot); C=[]
        for i,sl in enumerate(nd.find_objects(lab)):
            m=lab[sl]==i+1; ar=m.sum(); cy=(sl[0].start+sl[0].stop)/2/hh; cx=(sl[1].start+sl[1].stop)/2/ww
            if 25<ar<2600 and .12<cy<.62 and .22<cx<.8: C.append(((hot[sl]*m).sum()*(1-abs(cx-.5))/ar**.25,i))
        for _,i in sorted(C)[-2:]: keep[lab==i+1]=1
        hot=hot*keep
    E=np.hypot(*np.gradient(nd.gaussian_filter(al,1.6)))*5+np.hypot(*np.gradient(nd.gaussian_filter(v,1.4)))*3.2; T=np.clip(T*.8+E*.8,0,1); hh,ww=T.shape; fy,fx=[np.clip((1-np.abs(np.linspace(-1,1,n)))*5.5,0,1) for n in(hh,ww)]; nz=np.random.default_rng(len(name)*7+hh).random((9,9)); nz=nd.zoom(nz,(hh/9,ww/9),order=1)[:hh,:ww]; fr=np.clip(np.minimum(fy[:,None],fx)*1.9-nz*.9,0,1); T=T*fr; al=al*fr; T[T<.07]=0; _c[name]=(T,al,hot); return _c[name]
def warp(I,k):
    """The hand that draws is not steady and the memory is not either."""
    h,wd=I[0].shape; yy,xx=np.mgrid[:h,:wd].astype(np.float32); s=R.uniform(55,120); dx=(noise(h,wd,s,2)-.5)*k*90; dy=(noise(h,wd,s,2)-.5)*k*90; mx,my=k*R.uniform(-.35,.35),k*R.uniform(0,.5); v=yy/h; xx2=xx+dx+mx*(v-.5)*wd*.5; yy2=yy+dy-my*np.clip(v-.5,0,1)*h*.45; return [nd.map_coordinates(a,[yy2,xx2],order=1) for a in I]
def fig(name,x,y,h,rot=0,hand='chalk',dens=1.,mad=.5,flip=None,k=1.,hot=1.,layer='ink',occ=.92,claim=.42,crop=None,tone=None):
    """A sitter, h metres high, centred at (x,y) metres (x from the middle, y from the floor)."""
    T,al,ht=tone if tone else sitter(name); w.used.add(name)
    if crop: hh,ww=T.shape; a,b,c,d=crop; T,al,ht=[q[int(b*hh):int(d*hh),int(a*ww):int(c*ww)] for q in(T,al,ht)]; fy,fx=[1-np.abs(np.linspace(-1,1,n))**6 for n in T.shape]; T=T*fy[:,None]*fx; al=al*fy[:,None]*fx
    if flip is None: flip=R.random()<.5
    if flip: T,al,ht=T[:,::-1],al[:,::-1],ht[:,::-1]
    T,al,ht=warp([T,al,ht],mad); cx,cy=W/2+x*PX,H-y*PX; s=h*PX/T.shape[0]; hh,wd=T.shape; st=scribble(T,hand,dens*(1.0 if HAND[hand]['b']>1 else 1.9)*R.uniform(.9,1.1)*max(.3,min(1.3,s*1.5)))
    c,q=math.cos(rot),math.sin(rot); r=math.hypot(hh,wd)*s*.55; box=(cx-r,cy-r,cx+r,cy+r)
    S=[(np.stack([cx+s*(c*(P[:,0]-wd/2)-q*(P[:,1]-hh/2)),cy+s*(q*(P[:,0]-wd/2)+c*(P[:,1]-hh/2))],1),wq,v) for P,wq,v in st]; p=ink(S,0,0,box,hand)
    if p is None: return
    a,X0,Y0=p; yy,xx=np.mgrid[Y0:Y0+a.shape[0],X0:X0+a.shape[1]].astype(np.float32); u=(c*(xx-cx)+q*(yy-cy))/s+wd/2; v=(-q*(xx-cx)+c*(yy-cy))/s+hh/2
    tm=nd.map_coordinates(T,[v,u],order=1); a=np.clip(a*(.10+1.45*tm**1.15)+.22*tm**1.6,0,1)   # the coal is pressed where the light falls
    if occ and layer=='ink':
        m=nd.gaussian_filter(nd.map_coordinates(al,[v,u],order=1),2)*occ
        for L in(w.ink,w.hot): L[Y0:Y0+a.shape[0],X0:X0+a.shape[1]]*=1-m
    lay((a*k,X0,Y0),layer)
    if hot and ht.sum()>10 and layer=='ink': e=nd.gaussian_filter(nd.map_coordinates(ht,[v,u],order=1),1.1)*(.5+.5*noise(*a.shape,9,2)); lay((e*hot,X0,Y0),'hot')
    if layer=='ink': busy(cx,cy,h*PX*claim)
def under(ids,hand,n=9):   # what was drawn here before, years ago, and wiped, and drawn over
    B=bodies(ids,['head','bust','body']); 
    for i in range(n):
        x=-4.1+8.2*(i+R.random())/n; y=R.uniform(1.4,3.7); h=R.uniform(1.5,2.9)
        if i%3==1: fig('own',x,y,h*.8,R.gauss(0,.4),hand,.8,1.4,k=R.uniform(.22,.4),hot=0,occ=0,claim=0,tone=badface())
        elif B: fig(B.pop(),x,y,h,R.gauss(0,.5),hand,.8,1.2,k=R.uniform(.22,.4),hot=0,occ=0,claim=0)
        R.random()<.5 and rub(x,y,h*.4,R.random()*3,.7)
def heads(n,s0,s1,hand,hot=.7,y0=.9):   # the ones it cannot stop drawing
    for i in range(n):
        p=free(.2,220,y0=y0)
        if p: d,x,y=p; face(x,y,min(R.uniform(s0,s1),d*.8),hand,hot)
def m2(P): return np.array([(W/2+x*PX,H-y*PX) for x,y in P],float)
def curve(P,n=8):   # metres in, smooth shaky pixels out
    P=m2(P) if not isinstance(P,np.ndarray) else P; t=np.arange(len(P)); u=np.linspace(0,len(P)-1,max(4,int(np.hypot(*np.diff(P,axis=0).T).sum()/5)+2)); Q=np.stack([np.interp(u,t,P[:,0]),np.interp(u,t,P[:,1])],1); s=max(1,len(Q)/len(P)/3); Q[:,0]=nd.gaussian_filter1d(Q[:,0],s,mode='nearest'); Q[:,1]=nd.gaussian_filter1d(Q[:,1],s,mode='nearest'); a=N.normal(0,1,Q.shape); return Q+nd.gaussian_filter1d(a,4,axis=0)*n
def line(P,hand='chalk',wd=None,v=.9,rep=2,layer='ink',sh=3):
    S=[]
    for r in range(rep):
        Q=curve(P,sh); a=0
        while a<len(Q)-3: b=a+R.randint(8,60); S.append((Q[a:b+2],(wd or np.mean(HAND[hand]['w']))*R.uniform(.7,1.25),v*R.uniform(.6,1))); a=b+(R.randint(0,3) if R.random()<.3 else 0)
    A=np.concatenate([s[0] for s in S]); lay(ink(S,0,0,(A[:,0].min()-14,A[:,1].min()-14,A[:,0].max()+14,A[:,1].max()+14),hand),layer)
def blob(x,y,r,k=1.,layer='ink',ax=1.,erase=False,soft=2.):
    cx,cy=W/2+x*PX,H-y*PX; rr=r*PX; X0,Y0,X1,Y1=[int(v) for v in(max(0,cx-rr*2),max(0,cy-rr*2),min(W,cx+rr*2),min(H,cy+rr*2))]
    if X1-X0<3 or Y1-Y0<3: return
    yy,xx=np.mgrid[Y0:Y1,X0:X1].astype(np.float32); d=np.hypot((xx-cx)/ax,yy-cy)/rr+(noise(Y1-Y0,X1-X0,max(6,rr*.7),3)-.5)*.9; m=np.clip((1-d)*rr/soft/4,0,1)
    if erase: w.ink[Y0:Y1,X0:X1]*=1-m*k; w.hot[Y0:Y1,X0:X1]*=1-m*k
    else: lay((m*k,X0,Y0),layer)
def rub(x,y,r,a,k=.5):   # a sleeve dragged through it
    cx,cy=W/2+x*PX,H-y*PX; rr=int(r*PX); X0,Y0,X1,Y1=max(0,int(cx-rr)),max(0,int(cy-rr)),min(W,int(cx+rr)),min(H,int(cy+rr)); s=w.ink[Y0:Y1,X0:X1]
    if s.size<900: return
    L=26; q=np.zeros_like(s); [np.add(q,nd.shift(s,(math.sin(a)*i*2.2,math.cos(a)*i*2.2),order=0),out=q) for i in range(L)]; yy,xx=np.mgrid[Y0:Y1,X0:X1]; m=np.clip(1.2-np.hypot(xx-cx,yy-cy)/rr,0,1)*k; s[:]=s*(1-m)+q/L*1.25*m
G={'A':[[(0,1),(.45,0),(.9,1)],[(.2,.62),(.72,.6)]],'B':[[(0,1),(0,0),(.6,.1),(.6,.4),(0,.5),(.75,.65),(.65,.97),(0,1)]],'C':[[(.85,.15),(.4,0),(0,.5),(.4,1),(.85,.85)]],'D':[[(0,1),(0,0),(.6,.15),(.75,.55),(.5,.95),(0,1)]],'E':[[(.8,0),(0,0),(0,1),(.8,1)],[(0,.5),(.6,.5)]],'F':[[(.8,0),(0,0),(0,1)],[(0,.48),(.6,.48)]],'G':[[(.85,.15),(.4,0),(0,.5),(.4,1),(.85,.8),(.85,.55),(.5,.55)]],'H':[[(0,0),(0,1)],[(.8,0),(.8,1)],[(0,.5),(.8,.5)]],'I':[[(.3,0),(.3,1)]],'J':[[(.7,0),(.7,.75),(.35,1),(0,.75)]],'K':[[(0,0),(0,1)],[(.8,0),(0,.55),(.8,1)]],'L':[[(0,0),(0,1),(.75,1)]],'M':[[(0,1),(.05,0),(.5,.7),(.95,0),(1,1)]],'N':[[(0,1),(0,0),(.9,1),(.9,0)]],'O':[[(.4,0),(0,.4),(.1,.85),(.5,1),(.85,.7),(.8,.2),(.4,0)]],'P':[[(0,1),(0,0),(.7,.1),(.7,.45),(0,.55)]],'Q':[[(.4,0),(0,.4),(.1,.85),(.5,1),(.85,.7),(.8,.2),(.4,0)],[(.5,.7),(.95,1.1)]],'R':[[(0,1),(0,0),(.6,.05),(.65,.4),(0,.5),(.8,1)]],'S':[[(.8,.12),(.4,0),(.05,.22),(.7,.65),(.5,.98),(0,.85)]],'T':[[(0,0),(.9,0)],[(.45,0),(.45,1)]],'U':[[(0,0),(.05,.8),(.45,1),(.8,.8),(.85,0)]],'V':[[(0,0),(.45,1),(.9,0)]],'W':[[(0,0),(.25,1),(.5,.35),(.75,1),(1,0)]],'X':[[(0,0),(.85,1)],[(.85,0),(0,1)]],'Y':[[(0,0),(.42,.5),(.85,0)],[(.42,.5),(.42,1)]],'Z':[[(0,0),(.85,0),(0,1),(.85,1)]],
 '1':[[(.1,.25),(.4,0),(.4,1)]],'2':[[(0,.2),(.4,0),(.75,.25),(0,1),(.8,1)]],'3':[[(0,.05),(.7,.05),(.3,.42),(.75,.7),(.4,1),(0,.88)]],'4':[[(.6,1),(.6,0),(0,.65),(.85,.65)]],'5':[[(.75,0),(.1,0),(.05,.45),(.6,.45),(.7,.8),(.3,1),(0,.88)]],'6':[[(.65,0),(.1,.5),(.1,.9),(.5,1),(.7,.7),(.4,.5),(.1,.65)]],'7':[[(0,0),(.8,0),(.3,1)]],'8':[[(.4,.48),(.1,.25),(.4,0),(.7,.22),(.05,.75),(.4,1),(.75,.75),(.4,.48)]],'9':[[(.7,.35),(.35,.5),(.1,.25),(.4,0),(.7,.2),(.65,1)]],'0':[[(.4,0),(.05,.5),(.4,1),(.75,.5),(.4,0)]],'.':[[(.1,.95),(.2,1)]],',':[[(.2,.9),(.05,1.2)]],"'":[[(.2,0),(.1,.25)]],'?':[[(0,.2),(.4,0),(.7,.25),(.35,.5),(.35,.7)],[(.35,.92),(.4,1)]],'-':[[(.1,.5),(.7,.5)]]}
def write(t,x,y,s,rot=0,hand='chalk',v=.8,wd=None,layer='ink',rep=1,claim=True):
    """t written from (x,y) metres, letters s metres high; it leans, swells and sinks as it goes."""
    x=max(-4.4,min(x,4.4-sum(.5 if ch in" .,'I1" else .95 for ch in t)*s*1.02)); c,q=math.cos(rot),math.sin(rot); cx=0; S=[]; bend=R.uniform(-.12,.12); g=R.uniform(-.02,.03)
    for i,ch in enumerate(t.upper()):
        z=s*(1+g*i)*R.uniform(.82,1.22)*(1.25 if R.random()<.08 else 1); dy=R.gauss(0,.1)*s+bend*s*math.sin(i*.45)
        for P in G.get(ch,[]):
            for r in range(rep):
                A=m2([(x+c*(cx+a*.75*z)+q*(b*z+dy),y+q*(cx+a*.75*z)-c*(b*z+dy)) for a,b in P]); Q=curve(A,1.6+s*3); S.append((Q,(wd or 1+s*9)*R.uniform(.7,1.3),v*R.uniform(.6,1.1)))
        cx+=(.5 if ch in" .,'" else .5 if ch in'I1' else .95)*z
    if claim and not w.now: w.late.append((S,hand,layer)); [busy(px,py,s*PX*.6,.7) for Q,_,_ in S for px,py in Q[::25]]; return
    if S: put(S,hand,layer,0)
def put(S,hand,layer,halo=1):   # it was written over whatever was there
    A=np.concatenate([a[0] for a in S]); X0,Y0,X1,Y1=int(max(0,A[:,0].min()-9)),int(max(0,A[:,1].min()-9)),int(min(W,A[:,0].max()+9)),int(min(H,A[:,1].max()+9))
    if X1-X0<5 or Y1-Y0<5: return
    if halo: z=(Y1-Y0); im=Image.new('L',(X1-X0,Y1-Y0)); d=ImageDraw.Draw(im); [d.line([(a-X0,b-Y0) for a,b in Q],fill=255,width=int(7+min(z,60)*.22)) for Q,_,_ in S]; m=1-.84*np.asarray(im.filter(ImageFilter.GaussianBlur(3)),np.float32)/255; w.ink[Y0:Y1,X0:X1]*=m; w.hot[Y0:Y1,X0:X1]*=m
    lay(ink(S,0,0,(X0,Y0,X1,Y1),hand),layer)
def fire(x,y,l,wd,k=1.):   # a tongue of it: fat below, a hair above, torn off at the top
    im=np.zeros((H,W),np.float32) if 0 else None; X0,Y0,X1,Y1=int(max(0,W/2+(x-l*.6)*PX)),int(max(0,H-(y+l*1.15)*PX)),int(min(W,W/2+(x+l*.6)*PX)),int(min(H,H-(y-.1)*PX))
    if X1-X0<4 or Y1-Y0<4: return
    im=Image.new('L',(X1-X0,Y1-Y0)); d=ImageDraw.Draw(im); 
    for i in range(R.randint(4,7)):
        ll=l*R.uniform(.45,1.05); x0=x+R.gauss(0,wd*.45); a,b=R.gauss(0,.09)*l,R.uniform(3,6); ph=R.random()*6; n=26; v=R.uniform(.35,1)
        for t in range(n): u=t/n; ww=wd*(1-u)**1.15*(.7+.3*math.sin(u*9+ph))*R.uniform(.75,1.1)*PX; cx=W/2+(x0+a*u*2+l*.07*math.sin(u*b+ph)*u)*PX-X0; cy=H-(y+ll*u)*PX-Y0; d.ellipse((cx-ww*.5,cy-ll*PX/n,cx+ww*.5,cy+ll*PX/n),fill=int(255*v*(.35+.65*(1-abs(u-.3)))))
    a=np.asarray(im.filter(ImageFilter.GaussianBlur(2.2)),np.float32)/255; a=a*(.25+1.1*noise(*a.shape,7,3)); lay((a*k,X0,Y0),'hot'); lay((a*k*.25,X0,Y0),'ink')
def block(L,x,y,s,rot=0,**k):   # lines that begin neatly and end in a panic
    for i,t in enumerate(L): write(t,x+R.gauss(0,s*.5),y,s*(1+.05*i),rot+R.gauss(0,.03)*i,**k); y-=s*(1.35+.06*i)
def eye(x,y,s,hand='chalk',hot=0,k=1.,pupil=1.):   # never the same eye twice
    op=R.uniform(.25,.8); rot=R.gauss(0,.35); sq=R.uniform(-.25,.25); c,q=math.cos(rot),math.sin(rot); f=lambda P:[(x+s*(c*a-q*b),y+s*(q*a+c*b)) for a,b in P]
    A=[(math.cos(t),op*math.sin(t)*(1+sq*math.cos(t))+R.gauss(0,.03)) for t in np.linspace(0,2*math.pi,R.randint(9,15))]; A[-1]=A[0]; blob(x,y,s*.8,.85,erase=True,ax=1.3); line(f(A),hand,v=.95*k,rep=R.randint(2,5),sh=2+s*5); ix,iy=R.uniform(-.3,.3),R.uniform(-.15,.15); r=R.uniform(.22,.48)
    n=R.randint(20,60); line(f([(ix+r*(t/n)*math.cos(t*.8),iy+r*(t/n)*math.sin(t*.8)) for t in range(n)]),hand,v=k,rep=1,sh=1.5+s*3)
    for i in range(R.randint(3,11)): a=R.random()*6.28; line(f([(ix+r*1.1*math.cos(a),iy+r*1.1*math.sin(a)*.8),(.62*math.cos(a+R.gauss(0,.2)),op*.6*math.sin(a+.1)),(.92*math.cos(a+R.gauss(0,.2)),op*.85*math.sin(a))]),hand,wd=1.1,v=.7*k,rep=1,sh=2)
    if pupil: blob(*f([(ix,iy)])[0],s*r*.42*pupil,1,erase=True)
    if hot: blob(*f([(ix,iy)])[0],s*r*.3,hot,'hot')
    for i in range(R.randint(0,6)): a=R.uniform(-.8,.8); l=R.uniform(.3,2.6); line(f([(a,-op*.8),(a+R.gauss(0,.06),-op-l*.5),(a+R.gauss(0,.1),-op-l)]),hand,wd=1.4,v=.6*k,rep=1,sh=2)
    busy(W/2+x*PX,H-y*PX,s*PX*1.2)
def mouth(x,y,s,hand='chalk',rot=None,k=1.,smile=None,teeth=1):   # nor the same mouth
    rot=R.gauss(0,.35) if rot is None else rot; op=R.uniform(.2,.85); sm=R.uniform(-.3,.7) if smile is None else smile; c,q=math.cos(rot),math.sin(rot); f=lambda P:[(x+s*(c*a-q*b),y+s*(q*a+c*b)) for a,b in P]; n=R.randint(7,19); up=[]; lo=[]
    for i in range(n+1): t=-1+2*i/n; e=math.sqrt(max(0,1-t*t)); up.append((t,sm*t*t+op*.45*e+R.gauss(0,.02))); lo.append((t,sm*t*t-op*.75*e+R.gauss(0,.03)))
    blob(x,y+s*sm*.3,s*.8,.95,erase=True,ax=1.3); line(f(up),hand,v=.95*k,rep=3,sh=2+s*3); line(f(lo),hand,v=.95*k,rep=3,sh=2+s*3)
    if teeth:
        for i in range(1,n):
            if R.random()<.14: continue
            for A,B,d in((up,lo,-1),(lo,up,1)): l=R.uniform(.25,.62); g=1/n; p=A[i]; o=B[i]; tip=(p[0]+R.gauss(0,g*.6),p[1]+(o[1]-p[1])*l); line(f([(p[0]-g*.8,p[1]),tip,(p[0]+g*.8,p[1])]),hand,wd=1.6,v=.85*k,rep=R.choice([1,2]),sh=1)
    for i in range(R.randint(1,5)): a=R.uniform(-.7,.7); line(f([(a,lo[n//2][1]*.7),(a,lo[n//2][1]-R.uniform(.2,1.3))]),hand,wd=1.5,v=.55*k,rep=1,sh=2)
    busy(W/2+x*PX,H-y*PX,s*PX*1.1)
def badface():
    """A head somebody remembers wrongly: bone in side light, holes for eyes, a mouth that has come down too far."""
    h,wd=330,260; yy,xx=np.mgrid[:h,:wd].astype(np.float32); X=(xx-wd/2)/82; Y=(yy-118)/95; ang=np.arctan2(Y,X); lo=R.uniform(1.15,1.75); br=R.uniform(.8,1.05); ph=R.random()*6
    rad=np.hypot(X/(br*(1-.22*np.clip(Y/lo,0,1.4)**1.5)),Y/np.where(Y>0,lo,.98))+.05*np.sin(ang*3+ph)+.035*np.sin(ang*5+ph*2); al=np.clip((1-rad)*9,0,1); z=np.sqrt(np.clip(1-rad**2,0,1)); sd=R.choice([-1,1]); lit=np.clip(.30+.62*(sd*X*.75-Y*.35)*(1-z*.4)+.42*z,0,1)
    cheek=np.exp(-(((np.abs(X)-.52)/.17)**2+((Y-.42)/.2)**2)); lit=lit+.25*cheek-.35*np.exp(-(((np.abs(X)-.55)/.16)**2+((Y-.85)/.35)**2)); T=lit*al; hot=np.zeros_like(T)
    for e in(-1,1):   # sockets, never level, never the same size
        if R.random()<.06: continue
        ex=e*R.uniform(.3,.43); ey=R.uniform(-.18,.12); a,b=R.uniform(.15,.29),R.uniform(.13,.34); t=R.gauss(0,.5); u=(X-ex)*math.cos(t)+(Y-ey)*math.sin(t); v=-(X-ex)*math.sin(t)+(Y-ey)*math.cos(t); d=np.hypot(u/a,v/b); T*=np.clip((d-.72)*2.6,0,1); T+=.5*np.exp(-((d-1.12)/.12)**2)*al*(Y<ey+.1)
        px,py=ex+R.gauss(0,.04),ey+R.gauss(0,.04); q=R.uniform(.03,.06); m=np.clip((q-np.hypot(X-px,Y-py))*40,0,1); T=np.maximum(T,m); hot+=m
        if R.random()<.6: T*=1-.85*np.clip(1-np.abs(X-ex-.03*np.sin(Y*9+ph))/.035,0,1)*(Y>ey)*(Y<ey+R.uniform(.4,1.5))
    T*=1-.9*np.exp(-(((np.abs(X)-.075)/.05)**2+((Y-.4)/.1)**2)); my=R.uniform(.62,.85); mw=R.uniform(.26,.56); mh=R.uniform(.1,.62)*lo*.6; cu=R.uniform(-.35,.5); yc=my+mh*.55-cu*(X/mw)**2*.25; e=np.sqrt(np.clip(1-(X/mw)**2,0,1)); ins=(np.abs(Y-yc)<mh*e); near=np.clip((np.hypot(X/mw,(Y-yc)/mh)-1)*7,0,1); T*=near; n=R.uniform(9,17); f=np.abs(((X/mw*n+ph)%2)-1); f2=np.abs(((X/mw*n*.8+ph*2)%2)-1); ln=R.uniform(.25,.7); tt=(Y-(yc-mh*e))<f*mh*ln*(.6+.4*np.sin(X*17+ph)); tb=((yc+mh*e)-Y)<f2*mh*ln*.8; T=np.where(ins&(tt|tb),R.uniform(.7,1),T)
    for _ in range(R.randint(0,30)): x0=R.uniform(-.8,.8); l=R.uniform(.3,2.2); g=R.gauss(0,.4); w0=x0+g*(Y+.8)+.05*np.sin(Y*7+x0*30); T=np.maximum(T,.75*np.clip(1-np.abs(X-w0)/.018,0,1)*(Y>-1.02+abs(x0)*.5)*(Y<-1+l)); al=np.maximum(al,T>.6)
    T=nd.gaussian_filter(np.clip(T,0,1),.8); T[T<.06]=0; return T,al.astype(np.float32),np.clip(hot,0,1)
def face(x,y,s,hand='chalk',hot=0,mth=1,k=1.): fig('own',x,y,s*3.1,R.gauss(0,.3),hand,1.,R.uniform(.5,1.7),k=k,hot=hot,claim=.36,tone=badface())
MOUTHS='bellwarden bishop choir count duke herald horn matriarch penitent sixfold stag tyrant unlit verdigris widow wing hunter clutch'.split(); _m=[]
def maw(x,y,s,hand,rot=0,mad=.8):   # a mouth cut out of one of them
    global _m
    if not _m: _m=MOUTHS[:]; R.shuffle(_m)
    n=_m.pop(); z=R.uniform(-.03,.03); fig(n,x,y,s,rot,hand,1.2,mad,crop=(.24+z,.38,.80+z,.80),hot=0,claim=.42)
def palm(x,y,s,rot=0,k=.7):   # a hand wet with something and pressed to the wall
    c,q=math.cos(rot),math.sin(rot); f=lambda a,b:(x+s*(c*a-q*b),y+s*(q*a+c*b)); blob(*f(0,-.1),s*.42,k*R.uniform(.5,.9),ax=.95)
    for i,(a,l) in enumerate(((-.95,.55),(-.32,.95),(-.08,1.08),(.16,1.),(.42,.78))):
        if R.random()<.07: continue
        for j in range(3): t=.45+(l-.45)*(j+1)/3; b=a*.5; blob(*f(math.sin(a)*t*1.05+b*.25,math.cos(a)*t*.95-.02),s*(.105-.012*j)*R.uniform(.85,1.15),k*R.uniform(.5,1),ax=.8)
    l=R.uniform(.5,3.2); [line([f(a,-.3),f(a+R.gauss(0,.04),-.3-l*R.uniform(.3,1))],'soot',wd=R.uniform(1.5,5),v=.35*k,rep=1,sh=3) for a in(-.2,.02,.22)]; busy(W/2+x*PX,H-y*PX,s*PX)
def drip(x,y,l,wd=3,v=.7,layer='ink'):
    j=[R.uniform(0,1) for _ in range(3)]+[1]; j.sort(); a=x
    for i,t in enumerate(j): b=a+R.gauss(0,.02); line([(a,y-l*(j[i-1] if i else 0)),((a+b)/2+R.gauss(0,.008),y-l*(t+(j[i-1] if i else 0))/2),(b,y-l*t)],'chalk',wd=wd*(1-.6*t),v=v*(1-.45*t),rep=2,sh=1,layer=layer); a=b
    x=a; blob(x,y-l,wd/PX*.9,v,layer)
def tally(x,y,n,s=.12,hand='nail'):
    x0=x
    for i in range(n):
        z=s*R.uniform(.7,1.4)
        for j in range(R.choice([4,4,4,3,5])): line([(x+j*s*.3,y+z*.5),(x+j*s*.3+R.gauss(0,s*.12),y-z*.5)],hand,wd=1.8,v=.75,rep=1,sh=1.5)
        line([(x-s*.2,y-z*.4),(x+s*1.45,y+z*.4)],hand,wd=1.8,v=.8,rep=1,sh=2); x+=s*R.uniform(1.7,2.5)
        if x>x0+s*R.uniform(9,17): x=x0+R.gauss(0,s); y-=s*R.uniform(1.3,1.8)
def cross(x,y,s,hand='coal',n=9):   # crossed out, and crossed out again
    a=R.random()*3; [line([(x+s*math.cos(a+q)+R.gauss(0,s*.25),y+s*math.sin(a+q)+R.gauss(0,s*.2)),(x-s*math.cos(a+q)+R.gauss(0,s*.25),y-s*math.sin(a+q)+R.gauss(0,s*.2))],hand,v=.95,rep=1,sh=4) for q in(R.gauss(0,.35) for _ in range(n))]
def snarl(x,y,s,hand='coal',n=120): line([(x+s*nx,y+s*ny) for nx,ny in zip(nd.gaussian_filter1d(N.normal(0,1,n),1.3)*.9,nd.gaussian_filter1d(N.normal(0,1,n),1.3)*.8)],hand,v=.9,rep=1,sh=1)
def free(r,tries=260,y0=.55,y1=4.3,x1=4.35):   # the emptiest place left, more or less
    D=nd.distance_transform_edt(w.occ<.5)*8/PX; best=None
    for _ in range(tries):
        x,y=R.uniform(-x1,x1),R.uniform(y0,y1); d=D[min(H//8-1,int((H-y*PX)/8)),min(W//8-1,int((W/2+x*PX)/8))]
        if best is None or d>best[0]: best=(d,x,y)
    return best if best[0]>r*.62 else None
def fill(L,n=99):   # L: things to put wherever the wall is still bare, biggest first; each is f(x,y,room)
    for f in L[:n]:
        p=free(.09)
        if not p: break
        d,x,y=p; f(x,y,min(.62,d))
def bodies(ids,only=None,skip=()):   # every usable pose of these models, shuffled
    F=[os.path.basename(f)[:-4] for i in ids for f in sorted(glob.glob(f'{SIT}/{i}_*.png'))]; F=[f for f in F if f not in w.used and f not in skip and (not only or f.split('_')[2] in only)]; o=[]
    for f in F:
        a=np.asarray(Image.open(f'{SIT}/{f}.png').resize((60,60)),np.float32); c=(a[...,3]>40).mean(); q=a[...,:3].mean(2)[a[...,3]>40]
        if .07<c<.8 and q.size and q.std()>30: o.append(f)
    R.shuffle(o); return o
def finish(name,grain=1.):
    for S,h,l in w.late: S and put(S,h,l)
    g=noise(H,W,2.2,2); b=noise(H,W,90,3); st=noise(H,W,300,4); a=w.ink; a=a*(1-.55*grain*.55*np.clip((g-.42)*3,0,1))*(.66+.5*b); d=nd.gaussian_filter(np.roll(w.ink,(3,6),(0,1)),9)*.30+nd.gaussian_filter(w.ink,28)*.16; a=1-(1-np.clip(a,0,1))*(1-d); a=np.clip(a+.045*np.clip((st-.55)*4,0,1)*(.4+g),0,1)
    h=1-(1-np.clip(w.hot,0,1)*(1-.35*np.clip((g-.45)*4,0,1)))*(1-.55*nd.gaussian_filter(w.hot,7)); a=np.clip(a-h*.7,0,1); k=np.clip(w.dark*(1-.4*np.clip((g-.42)*4,0,1)),0,1); Image.fromarray((np.stack([a,h,k],2)*255).astype(np.uint8)).save(f'{OUT}/wall_{name}.webp',quality=72,method=6); print(name,os.path.getsize(f'{OUT}/wall_{name}.webp')//1024,'KB',flush=True)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'madauthors.py')).read())   # the eleven who drew
for n in sys.argv[4:] or AUTHORS: reset(n); AUTHORS[n](); finish(n)
