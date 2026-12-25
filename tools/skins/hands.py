# The skins of the hands: nine Condemned and six plain ones, each painted as another matter.   python -I hands.py <arms.glb> <fontsdir> <outdir> [name ...]
# Sheets: h_<name>_c colour; _n slope of the relief (r,g) and gloss (b); _m metal (r), what is alive (g), where along it (b). What the last two mean is said in src/combat/handFx.js.
import sys,os,io,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from handkit import *
from PIL import ImageFont
GLB,FONTS,OUT=sys.argv[1:4]; R=random.Random(1); N=np.random.default_rng(1)
def font(n,size):
    from fontTools.ttLib import TTFont
    f=TTFont(f'{FONTS}/{n}.woff2'); f.flavor=None; b=io.BytesIO(); f.save(b); b.seek(0); return ImageFont.truetype(b,size)
KN={2:(131,-20),3:(134,-47),4:(134,-72),5:(125,-98)}   # the knuckles on the canvas, mm: point, middle, ring, pink
YY,XX=np.mgrid[:CH,:CW].astype(np.float32); CA,CZ=(XX+.5)/PX+A0,(YY+.5)/PX+Z0
def stamp(D,a,z,r,f):   # a patch of the canvas round (a,z) mm: f(da,dz) -> {channel: (value, cover)}
    x,y=Canvas.xy([a,z]); q=int(r*PX)+2; x0,x1,y0,y1=max(0,int(x)-q),min(CW,int(x)+q),max(0,int(y)-q),min(CH,int(y)+q)
    if x1<=x0 or y1<=y0: return
    for k,(v,c) in f(CA[y0:y1,x0:x1]-a,CZ[y0:y1,x0:x1]-z).items(): s=D[k][y0:y1,x0:x1]; s[:]=s*(1-c)+v*c
def sheets(*k): return {q:np.zeros((CH,CW),np.float32) for q in k}
def cn(s,o,seed):   # noise of the canvas itself
    g=np.random.default_rng(seed); a=0;t=0;k=1.
    for i in range(o): q=g.random((int(CH/s)+3,int(CW/s)+3)).astype(np.float32); a=a+k*nd.map_coordinates(q,[YY/s+.5,XX/s+.5],order=1); t+=k; k*=.5; s/=2.1
    return a/t
def base(H,c0,c1,c2,seed=1,v=.35):   # dead flesh: two tones in clouds, and the third where the blood has come to rest
    a=H.a*1000; m=fbm(H.p,38,4,seed); b=fbm(H.p,95,3,seed+5); c=mix(rgb(c0),rgb(c1),ss(.35,.65,m)); c=mix(c,rgb(c2),v*ss(.48,.72,b)); return c*(.90+.2*fbm(H.p,700,2,seed+9))[:,None]
def tint(c,k,h): return mix(c,np.broadcast_to(rgb(h),c.shape),k)
def tree(D,seeds,seed,l=9,w=1.6,turn=.35,split=.22,depth=0,ends=(140,-108,30)):   # veins: from the wrist forward, thinner as they go; returns nothing, draws (value, way)
    r=random.Random(seed); st=[(x,z,t,w,0.,0) for x,z,t in seeds]
    while st:
        x,z,t,ww,d,k=st.pop(); P=[(x,z)]; n=r.randint(4,9); W=[ww]
        for i in range(n): t+=r.gauss(0,turn)*.5; t*=.86; x+=l*.5*math.cos(t); z+=l*.5*math.sin(t); P.append((x,z)); W.append(ww*(1-.1*i/n))
        D.line(smooth(P,6),np.interp(np.linspace(0,1,len(P)*6),np.linspace(0,1,len(W)),W)); d+=n*l*.5
        if x<ends[0] and ends[1]<z<ends[2] and ww>.35:
            st.append((x,z,t,ww*.88,d,k)); r.random()<split+.35 and k<5 and st.append((x,z,t+r.choice([-1,1])*r.uniform(.5,.95),ww*.62,d,k+1))
# =============================================================================================================================================
def moon(H):
    """Blue porcelain that is night by the time it reaches the fingers. live: how much of it is night; phase: which moon (1/8 .. 7/8), or 0"""
    a,z=H.a*1000,H.z*1000; q=a+34*(fbm(H.p,30,4,3)-.5)*2; q=np.where(H.f==1,q+46*np.clip(H.t+.1,0,1),q); q=q+34*H.sd*ss(28,62,H.u); night=ss(62,132,q); e,_,_=cells(warp(H.p,60,.002,2),.0052,4); glaze=1-ss(.00004,.00016,e); mott=fbm(H.p,55,3,8)
    c=mix(rgb(0x5f7ba6),rgb(0xa9b6c6),ss(.3,.7,mott)); c=tint(c,.55*ss(.52,.75,fbm(H.p,24,3,31)),0x2c4678); c=c*(1-.20*glaze)[:,None]; nc=mix(rgb(0x04060e),rgb(0x101a36),ss(.35,.75,fbm(H.p,34,4,12))); c=mix(c,nc,night)
    r=np.random.default_rng(11); I0=np.array([WX-.030,H.y.max()-.004,-.034]); I1=spot(H,24,-44); P=np.r_[I0+r.normal(0,1,(300,3))*(.004+.085*r.random((300,1))**1.5),I1+r.normal(0,1,(220,3))*(.004+.045*r.random((220,1))**1.3)]; e,i,_=cells(warp(H.p,130,.0016,5),.01,0,P); wd=.00022+.00026*vn(H.p,120,6); near=np.minimum(np.linalg.norm(H.p-I0,axis=1),np.linalg.norm(H.p-I1,axis=1)); hole=ss(.40,.50,vn(H.p,46,17)+.30*ss(.075,.012,near)); seam=(1-ss(wd*.70,wd*1.05,e))*hole; h=.15*seam+.10*flesh(H,.0,.9,.45); tone=(np.random.default_rng(4).random(520)[i]-.5)*.14*(1-night); c=c*(1+tone)[:,None]
    def face(arc,R0,R1,seed,box):
        D=sheets('v','k','m','p'); K=Canvas(2); K.line([arc(t) for t in np.linspace(-1.14,1.14,60)],.30); [K.line([(arc(t)[0]+R0*.42,arc(t)[1]),(arc(t)[0]+R0*.42+1.6,arc(t)[1])],.20) for t in np.linspace(-1.05,1.05,43)]
        for n in range(7):
            t=(n-3)/3; ca,cz=arc(t); rr=R0-R1*abs(t)**1.2; ph=(n+1)/8*2*math.pi; g=np.random.default_rng(40+n)
            def f(da,dz,rr=rr,ph=ph,n=n,g=g):
                d=np.hypot(da,dz); u,v=dz/rr,-da/rr; s=np.sqrt(np.clip(1-u*u-v*v,0,1)); lit=ss(-.05,.20,u*math.sin(ph)-s*math.cos(ph)); sea=np.zeros_like(d)
                for _ in range(9): b=g.uniform(-.7,.7,2); w=g.uniform(.10,.34); sea+=np.exp(-((u-b[0])**2+(v-b[1])**2)/w**2)
                for _ in range(14): b=g.uniform(-.8,.8,2); w=g.uniform(.04,.10); sea-=.5*np.exp(-((np.hypot(u-b[0],v-b[1])-w)/.03)**2)
                on=1-ss(rr-.05,rr+.05,d); ring=(1-ss(.16,.26,np.abs(d-rr-.25))); return dict(v=(np.clip(lit*(1-.55*np.clip(sea,0,1.2))*(.55+.45*s),0,1),on),k=(1.,on),m=(ring,ring),p=((n+1)/8,on))
            stamp(D,ca,cz,rr+2,f)
        cs=np.random.default_rng(seed); T=[]; [T.append(p) for p in cs.uniform(*box,(70,2)) if all(np.hypot(*(p-o))>10 for o in T)]; K1=cKDTree(np.array(T))
        for p in T:
            for d,j in zip(*K1.query(p,k=3)): 0<d<21 and cs.random()<.62 and K.line([p,T[j]],.20,190,1)
            K.disc(*p,cs.uniform(.35,.75),255,1)
        return D,K
    D,K=face(lambda t:(56-17*t*t+3*t,-48+39*t),5.6,2.1,9,([88,-104],[150,-6])); D2,K2=face(lambda t:(37+27*t,-69-7.5*t+5*t*t),4.6,1.5,3,([56,-112],[150,-20]))
    k=both(H,D['k'],D2['k']); v=both(H,D['v'],D2['v']); inl=np.maximum(both(H,K.arr(0),K2.arr(0)),both(H,D['m'],D2['m'])); con=both(H,K.arr(1),K2.arr(1))*ss(.5,.9,night); c=mix(c,mix(rgb(0x060912),rgb(0xc9ced4),v),k); seam=seam*(1-k); met=np.clip(np.maximum(np.maximum(seam,inl*(1-k)),con*.9),0,1); c=mix(c,rgb(0xb8c0c8)*(.8+.2*vn(H.p,300,2))[:,None],met); h=h*(1-k)+k*.10+.10*inl*(1-k)
    ro=np.where(night>.5,.16,.20)+.10*glaze+.08*mott; ro=mix(ro,.27+.1*vn(H.p,300,8),met); ro=mix(ro,.45,k); finish(H,OUT,'moon',c,h,ro,met,night*(1-met)*(1-k),pick(H,D['p'],D2['p']))
def rift(H):
    """Skin broken like a pane. live over .55: a hole one can look into (its depth); live under .45: the track of what crawls underneath, phase: where on it"""
    c=base(H,0x8a7f7c,0x6f6468,0x4a3444,2,.5); h=flesh(H,.05,.17,.55); out={}
    def pane(put,X,Y,im,E,seed,track,vs):
        V=Canvas(); tree(V,vs,5+seed,9,1.5,.35,.22,0,(140,-108,8)); v=put(V.arr(0,.22)); hv=.32*put(V.arr(0,.5)); eye=np.hypot(CA-E[0],(CZ-E[1])/1.25); r=random.Random(8+seed); n=15; th=sorted((i+r.uniform(-.38,.38))/n*2*math.pi for i in range(n)); Rr=[[0]+[x*r.uniform(.78,1.25) for x in(5,11,19,30,46,70,110,170)] for _ in range(n)]; pt=lambda i,j:(im[0]+Rr[i%n][j]*math.cos(th[i%n]),im[1]+Rr[i%n][j]*math.sin(th[i%n])); G=Canvas(3); q=0
        for i in range(n):
            for j in range(8):
                P=[pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j)]; m=np.mean(P,0); G.poly(P,30+(q*53)%200,0); q+=1; j in(1,2,3,4) and r.random()<.32 and np.hypot(m[0]-E[0],(m[1]-E[1])/1.25)>19 and G.poly([(p[0]+(m[0]-p[0])*.06,p[1]+(m[1]-p[1])*.06) for p in P],255,2)
        for i in range(n):
            for j in range(8): w=max(.18,.62-.055*j); r.random()<.95-.06*j and G.line([pt(i,j),pt(i,j+1)],[w,w*.7],255,1); 0<j<7 and r.random()<.78-.05*j and G.line([pt(i,j),pt(i+1,j)],w*.75,255,1)
        far=ss(15,19,eye); crk=put(G.arr(1)*far); hole=put(G.arr(2)*far); sh=put(G.arr(0),False,0); lip=ss(.0,.3,put(G.arr(1,.35)*far)); tilt=(np.cos(sh*311)*((X-im[0])*.012)+np.sin(sh*177)*((Y-im[1])*.014))*np.clip(1.4-np.hypot(X-im[0],Y-im[1])/75,0,1)*put(far)
        da,dz=(CA-E[0]),(CZ-E[1]); w=13.5; up=np.clip(1-(dz/w)**2,0,1); slit=-1.2+3.0*up; d=da-slit; dome=np.clip(1-(dz/15.5)**2-((da-1)/10.5)**2,0,1); dome=dome*dome*(3-2*dome); lid=(1-ss(.18,.42,np.abs(d)/(.4+.6*up)))*(np.abs(dz)<w); fold=np.exp(-((da-(slit-5.4*up-1.5))/.55)**2)*ss(w,w*.7,np.abs(dz))+.6*np.exp(-((da-(slit+3.8*up+1))/.5)**2)*ss(w,w*.6,np.abs(dz)); L=Canvas()
        for i in range(46): x=r.uniform(-w*.94,w*.94); s=-1.2+3.0*(1-(x/w)**2); l=r.uniform(2.0,4.4); b=x/w*1.9+r.gauss(0,.5); L.line(smooth([(s,E[1]+x),(s+l*.55,E[1]+x+b*.35),(s+l,E[1]+x+b)],5)+[E[0],0],np.linspace(.30,.08,15))
        P=smooth(track,40); d,i=cKDTree(P).query(np.stack([X,Y],1),distance_upper_bound=6.5); on=np.isfinite(d); dm=put(dome); tr=np.where(on,np.cos(np.clip(d/6.0,0,1)*math.pi/2)**1.4,0)*put(np.ones((CH,CW),np.float32))*(1-hole)*(1-ss(0,.2,dm)); return dict(far=put(far),v=v,hv=hv,crk=crk,hole=hole,sh=sh,lip=lip,tilt=tilt,lid=put(lid),fold=put(fold),las=put(L.arr()),dm=dm,tr=tr,ph=np.where(on,np.minimum(i,len(P)-1)/len(P),0))
    B=pane(lambda a,w=True,o=1:over(H,a,w,o),H.a*1000,H.z*1000,(112,-80),(57,-46),0,[(-20,-84),(4,-78),(22,-88),(44,-80),(62,-78),(84,-72),(80,-52),(96,-34),(116,-26),(140,-22),(170,-20)],[(-30,-70,.05),(-30,-40,0),(-20,-22,.2),(-24,-92,.1)])
    T=pane(lambda a,w=True,o=1:side(H,a,w,o),H.u,H.v,(64,-44),(33,-62),5,[(-20,-30),(2,-26),(18,-40),(34,-40),(48,-26),(62,-20),(84,-22),(110,-14),(150,-10)],[(-30,-50,.05),(-30,-30,0),(-20,-64,-.2)])
    t=H.sd>H.back; G={k:(np.where(t,T[k],B[k]) if k in('sh','ph') else B[k]+T[k]) for k in B}; w=np.maximum(H.back,H.sd); h=h+G['hv']+1.5*G['tilt']*w; c=tint(c,.55*np.clip(G['v'],0,1),0x2c2c44); e,_,_=cells(H.p,.016,21); crk=np.maximum(np.clip(G['crk'],0,1),(1-w)*(1-ss(.0001,.0002,e))*ss(.45,.6,vn(H.p,60,5))); c=c*(1+np.sin(G['sh']*91)*.08*w*G['far'])[:,None]; c=tint(c,.45*np.clip(G['lip'],0,1),0x3a1418); c=c*(1-.93*crk)[:,None]; h=h-.8*crk; hole=ss(.35,.65,G['hole'])
    dm,fold,lid,las=G['dm'],np.clip(G['fold'],0,1),G['lid'],G['las']; c=tint(c,.42*dm,0x5a3040); c=tint(c,.5*fold,0x2e1a22); c=c*(1-.9*np.clip(np.maximum(lid,las*.95),0,1))[:,None]; h=h*(1-.6*dm)+1.7*dm-.55*lid-.22*fold+.12*las
    live=np.where(hole>.5,.55+.45*hole,np.clip(G['tr'],0,1)*.44); ro=.52+.16*(fbm(H.p,160,3,4)-.5)-.12*G['lip']; c=c*(1-.96*hole)[:,None]; finish(H,OUT,'rift',c,h,ro,0*ro,live,G['ph'])
def lily(F,L0,seed,turn=0.):   # the red spider lily from above: six narrow petals rolled back at the ends, their edges ruffled, and the long threads that stand out past them
    pet,cov,hh,sd=[np.zeros((CH,CW),np.float32) for _ in range(4)]; r=random.Random(seed); F=np.array(F,float)
    for k in(0,2,4,1,3,5):
        ang=turn+k*math.pi/3+r.uniform(-.16,.16); L=L0*r.uniform(.86,1.10); W=L0*.088*r.uniform(.9,1.15); cu=r.uniform(.7,1.15); t=np.linspace(0,1,90); th=ang+cu*t**1.6*1.3; st=L/90*np.stack([np.cos(th),np.sin(th)],1)*(1-.45*t[:,None]**3); ax=np.cumsum(st,0)+F; d=np.gradient(ax,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; n=np.stack([-d[:,1],d[:,0]],1); w=W*np.clip(np.sin(np.clip(t*.90+.09,0,1)*math.pi),0,1)**.6+.12; f1,f2=r.uniform(20,27),r.uniform(20,27); p1,p2=r.uniform(0,6),r.uniform(0,6); amp=.10+.16*t
        e1=ax+n*(w*(1+amp*np.sin(t*f1+p1)))[:,None]; e2=ax-n*(w*(1+amp*np.sin(t*f2+p2)))[:,None]; im=Canvas(); [im.poly([e1[i],e1[i+1],e2[i+1],e2[i]]) for i in range(89)]; m=im.arr(0,.04); sh=np.roll(im.arr(0,.7),(int(.9*PX),int(-.6*PX)),(0,1)); y,x=np.nonzero(m>.02); Q=np.stack([(x+.5)/PX+A0,(y+.5)/PX+Z0],1); dd,ii=cKDTree(ax).query(Q); tt=t[ii]; sg=np.sign(((Q-ax[ii])*n[ii]).sum(1)); u=np.clip(dd/w[ii],0,1.6)
        ruf=np.sin(tt*np.where(sg>0,f1,f2)+np.where(sg>0,p1,p2)); vein=np.exp(-((((u*3.1)%1)-.5)/.16)**2)*(u<1.05); val=.52-.24*tt-.30*np.exp(-(u/.13)**2)+.20*u+.09*ruf*u-.13*vein*(1-.5*tt)-.35*np.exp(-tt*9); H_=.45+.5*np.clip(np.sin(np.clip(tt*1.05,0,1)*math.pi),0,1)+.30*u*u+.14*ruf*u-.22*np.exp(-(u/.16)**2)-.06*vein
        mm=m[y,x]; pet[y,x]=pet[y,x]*(1-mm)+val*mm; hh[y,x]=hh[y,x]*(1-mm)+(.5+H_)*mm; s0=np.clip(sh-m,0,1); pet*=1-.55*s0*(cov>0); sd=np.maximum(sd,s0*(cov<.5)); cov=np.maximum(cov,m)
    T=Canvas(2)
    for k in range(7):
        a=turn+.35+k*2*math.pi/7+r.uniform(-.2,.2); L=L0*r.uniform(1.0,1.32); cu=r.choice([-1,1])*r.uniform(.2,.7); P=[F+L*q*np.array([math.cos(a+cu*q*q),math.sin(a+cu*q*q)]) for q in np.linspace(.03,1,24)]; T.line(P,np.linspace(.62,.38,24),255,0); e=P[-1]; g=a+cu+r.uniform(.8,2.2); T.line([e-1.1*np.array([math.cos(g),math.sin(g)]),e+1.1*np.array([math.cos(g),math.sin(g)])],1.15,255,1)
    th=T.arr(0,.02); an=T.arr(1,.03); pet=pet*(1-th)+.78*th; pet=pet*(1-an)+1.25*an; hh=np.maximum(hh,np.maximum(1.5*th,1.7*an)); cov=np.maximum(cov,np.maximum(th,an)); return pet,cov,hh,sd
def higan(H):
    """It grows in there. live: stems under the skin, phase: how far along; live 1 with phase 1: the flower"""
    c=base(H,0x9b8e80,0x7e7568,0x5c4a44,3,.45); r=random.Random(3); F=(74,-46); F2=(44,-60)
    def grow(G3,F,thin):
        S=Canvas(3)
        for k,g in enumerate(G3):
            P=smooth(g,14); w=np.linspace(2.5,1.15,len(P))*(.72 if k in thin else 1); st=(P[:,0]+40)/235*255; S.line(P,w,255,0); S.line(P,w+.4,np.clip(st,3,255),1)
            for q in range(5,len(P)-8,r.randint(12,20)):
                sd=r.choice([-1,1]); l=r.uniform(6,15); t=math.atan2(*(P[q+1]-P[q])[::-1])+sd*r.uniform(.5,.9); B=smooth([P[q],P[q]+l*.5*np.array([math.cos(t),math.sin(t)]),P[q]+l*np.array([math.cos(t-sd*.5),math.sin(t-sd*.5)])],5); S.line(B,np.linspace(w[q]*.5,.25,len(B)),255,0); S.line(B,np.linspace(w[q]*.5,.25,len(B))+.4,np.clip((B[:,0]+40)/235*255,3,255),1)
        for k in range(7): t=k/7*6.28+.4; P=smooth([F,(F[0]+6*math.cos(t),F[1]+6*math.sin(t)),(F[0]+(9+4*(k%2))*math.cos(t+.2),F[1]+(9+4*(k%2))*math.sin(t+.2))],6); S.line(P,np.linspace(2.0,.2,len(P)),255,2)
        return S
    S=grow([[(-40,-66),(-10,-60),(18,-66),(44,-54),F],[(-40,-40),(-8,-46),(20,-38),(48,-44),F],[(-40,-52),(-4,-54),(30,-50),(58,-49),F],[(-40,-84),(0,-88),(30,-82),(62,-92),(96,-90),(125,-97),(165,-98)],[(-40,-30),(4,-22),(30,-30),(58,-20),(92,-24),(130,-20),(180,-19)],[F,(92,-60),(108,-58),(134,-70),(180,-71)],[F,(96,-42),(112,-49),(134,-46),(190,-46)],[(-40,-24),(0,-14),(24,2),(44,14),(70,24),(110,34)],[(0,-88),(26,-98),(60,-100),(110,-104)]],F,(7,8))
    Z=grow([[(-40,-50),(-10,-46),(10,-55),(28,-54),F2],[(-40,-30),(-8,-34),(12,-28),(28,-42),F2],[(-40,-62),(0,-62),(18,-68),(34,-64),F2],[F2,(58,-70),(74,-78),(96,-82),(125,-92)],[F2,(52,-44),(58,-30),(76,-20),(110,-24),(150,-26)],[(-40,-10),(0,-12),(26,-4),(50,2),(80,4),(120,8)],[(12,-28),(34,-20),(52,-12),(70,-14)]],F2,(5,6))
    s=both(H,S.arr(0,.10),Z.arr(0,.10)); sb=both(H,S.arr(0,.55),Z.arr(0,.55)); wide=both(H,S.arr(0,1.5),Z.arr(0,1.5)); ph=pick(H,S.arr(1),Z.arr(1)); fin=np.zeros(len(H.p))
    for i in range(1,6): m=(H.f==i)&(H.t>.02); wob=.32*np.sin(H.t*17+i)+.16*np.sin(H.t*41+i*3); hl=np.abs((H.ang-H.t*5.2*(-1)**i-wob+math.pi)%(2*math.pi)-math.pi)*np.maximum(H.r,.003)*1000; ww=1.05*(1-.45*np.clip(H.t,0,1)); fin=np.where(m,np.maximum(fin,1-ss(ww*.6,ww*1.6,hl)),fin); ph=np.where(m&(hl<ww*1.7),np.clip((130+H.t*100+40)/235*.9,0,.98),ph)
    fin*=ss(0,.12,H.t); s=np.maximum(s,fin); sb=np.maximum(sb,fin*.9); c=tint(c,.62*ss(.02,.5,wide),0x4a4238); c=tint(c,.90*ss(.15,.8,sb),0x12180f); c=tint(c,.7*ss(.6,1,s),0x1d2816); h=flesh(H,.05,.17,.35)+1.15*sb+.25*s; ro=.50-.16*sb+.1*(fbm(H.p,200,2,2)-.5)
    raw=both(H,S.arr(2,.12),Z.arr(2,.12)); c=tint(c,.85*raw,0x3c0a0c); c=tint(c,.6*ss(0,.6,both(H,S.arr(2,1.2),Z.arr(2,1.2))),0x54211f); h-=.7*raw; ro=ro-.22*raw
    b=lily(F,37,2,.25); t=lily(F2,29,5,.6); pv,pk,ph_,sd=[both(H,x,y) for x,y in zip(b,t)]; pk=np.clip(pk,0,1); c=c*(1-.65*np.clip(sd,0,1))[:,None]; pc=mix(rgb(0x200205),rgb(0x8e0b14),np.clip(pv*1.6,0,1)); pc=mix(pc,rgb(0xb8402e),.6*ss(.62,.85,pv)); pc=mix(pc,rgb(0xb89048),ss(1.0,1.2,pv)); c=mix(c,pc,pk); h=h*(1-pk)+ph_*1.15; ro=mix(ro,.34,pk); live=np.maximum(ss(.25,.8,s),pk); ph=np.where(pk>.5,1,np.minimum(ph,.93)); finish(H,OUT,'higan',c,h,ro,0*ro,live,ph)
def held(H):
    """Under water long enough. Somebody holds on. live over .5: her five fingertips and her palm, phase: which (1/7..6/7); under .45: hair"""
    a,z=H.a*1000,H.z*1000; c=base(H,0x9fb0ac,0x7e938f,0x5a5a74,4,.55); c=tint(c,.40*ss(.45,.7,fbm(H.p,30,4,19)),0x46605e); V=Canvas(); tree(V,[(-30,-62,0),(-30,-34,.05),(-26,-88,0),(-20,-20,.3)],15,9,1.3,.5); v=over(H,V.arr(0,.35)); c=tint(c,.45*v,0x2f4a58); h=flesh(H,.03,.10,.35)+.15*v
    X,Y=H.u,H.v; pr=np.zeros_like(a)   # washerwoman's fingers
    for i in range(1,6): m=(H.f==i); q=warp(H.p,190,.004,i); s=np.sin((q[:,2 if i>1 else 1]*1000*2.2+q[:,1]*900+3*np.sin(q[:,0]*400)))*.5+.5; w=ridge(warp(H.p,130,.003,4),240,2,6); pr+=m*ss(.25,.85,H.t)*(.55*w+.45*s-.5)
    pr+=(H.f==0)*(1-H.back)*.35*(ridge(H.p,140,3,8)-.5); h+=.62*pr; c=c*(1+.26*pr)[:,None]; c=tint(c,.45*ss(.4,.95,H.t)*(H.f>0),0xa9b4b4)
    B=Canvas(2); r=random.Random(12); pads=[(98,-92,5.2,7.6,.25),(86,-70,5.6,8.6,.12),(84,-50,5.5,8.4,-.05),(92,-30,5.0,7.4,-.25),(30,-14,6.6,9.6,-1.0)]; D=sheets('m','p','h')   # she holds the hand from below and behind
    for k,(pa,pz,rz,ra,t) in enumerate(pads):
        def f(da,dz,k=k,t=t,rz=rz,ra=ra): x=da*math.cos(t)+dz*math.sin(t); y=-da*math.sin(t)+dz*math.cos(t); d=np.hypot(x/ra,y/rz); tail=np.exp(-(y/(rz*.80))**2)*ss(-ra*4.6,-ra*.8,x)*ss(ra*.4,-ra*.3,x)*(.80-.22*np.exp(-((x+ra*2.1)/1.5)**2)); w=np.maximum(ss(1.08,.62,d),tail); rid=.5+.5*np.sin(np.hypot(x*1.15+2,y)*5.2); return dict(m=(np.maximum(w,0),ss(0,.2,w)),h=(rid*ss(1.0,.7,d),ss(0,.2,w)),p=((k+1)/7,(w>.02)*1.))
        stamp(D,pa,pz,46,f)
    D2=sheets('m','p','h')
    for k,(pa,pz,rz,ra,t) in enumerate([(64,-78,5.4,7.6,.95),(47,-66,5.9,8.6,.80),(30,-56,5.8,8.4,.66),(14,-47,5.0,7.4,.50),(84,-10,6.4,9.0,2.6)]):
        def f(da,dz,k=k,t=t,rz=rz,ra=ra): x=da*math.cos(t)+dz*math.sin(t); y=-da*math.sin(t)+dz*math.cos(t); d=np.hypot(x/ra,y/rz); tail=np.exp(-(y/(rz*.80))**2)*ss(ra*4.6,ra*.8,x)*ss(-ra*.4,ra*.3,x)*(.80-.22*np.exp(-((x-ra*2.1)/1.5)**2)); w=np.maximum(ss(1.08,.62,d),tail); rid=.5+.5*np.sin(np.hypot(x*1.15-2,y)*5.2); return dict(m=(np.maximum(w,0),ss(0,.2,w)),h=(rid*ss(1.0,.7,d),ss(0,.2,w)),p=((k+1)/7,(w>.02)*1.))
        stamp(D2,pa,pz,44,f)
    pm=both(H,D['m'],D2['m']); c=tint(c,.62*pm,0x39344e); c=tint(c,.45*pm*both(H,D['h'],D2['h']),0x1c1a2c); h-=.85*pm; 
    hair=np.zeros_like(a); g=np.random.default_rng(8); th=H.bang; rad=np.hypot(H.z+.056,H.y-1.392)*1000
    for k in range(34):   # wet hair, wound round and round
        ph0=g.uniform(0,6.28); pit=g.uniform(.05,.20)*g.choice([-1,1,1]); cen=g.uniform(-30,118)**1.0; wob=g.uniform(.4,1.4); ln=g.uniform(9,34); q=(a-cen)-(((th-ph0)%(2*math.pi))-math.pi)*ln*pit*2-wob*np.sin(th*g.integers(1,4)+k); w=g.uniform(.24,.44); hair=np.maximum(hair,(1-ss(w*.7,w*1.3,np.abs(q)))*(H.f==0)*ss(1.0,.7,np.abs((((th-ph0)%(2*math.pi))-math.pi)/math.pi)))
    for i in range(1,6):
        for k in range(6): m=H.f==i; cen=g.uniform(.05,.8); q=((H.t-cen)*95-g.uniform(-3,3)*np.cos(H.ang+k)-g.uniform(-1.5,1.5)*np.sin(2*H.ang)); w=g.uniform(.2,.34); hair=np.maximum(hair,m*(1-ss(w*.7,w*1.4,np.abs(q))))
    L=Canvas()
    for k in range(26): x=g.uniform(-30,20); y=g.uniform(-100,-10); P=[(x,y)]; t=g.normal(0,.25); [P.append((P[-1][0]+13*math.cos(t+.5*math.sin(j+k)),P[-1][1]+13*math.sin(t+.5*math.sin(j+k)))) for j in range(g.integers(4,10))]; L.line(smooth(P,8),g.uniform(.34,.62))
    L2=Canvas()
    for k in range(20): x=g.uniform(-30,20); y=g.uniform(-90,8); P=[(x,y)]; t=g.normal(0,.25); [P.append((P[-1][0]+12*math.cos(t+.6*math.sin(j+k)),P[-1][1]+12*math.sin(t+.6*math.sin(j+k)))) for j in range(g.integers(4,11))]; L2.line(smooth(P,8),g.uniform(.32,.60))
    hair=np.maximum(hair,both(H,L.arr(0,.02),L2.arr(0,.02))); sq=nd_like=hair; c=mix(c,rgb(0x07090a),ss(.2,.7,hair)); h+=.10*hair; ro=.24+.14*fbm(H.p,120,3,4); ro=mix(ro,.22,hair); live=np.where(pm>.06,.5+.5*pm,ss(.3,.8,hair)*.4); finish(H,OUT,'held',c,h,ro,0*ro,live,np.where(pm>.06,pick(H,D['p'],D2['p']),0))
def plume(H):
    """A wing laid over a hand. live: feather (1 at its edge), phase: how far from the wrist, for the wind that goes through it"""
    a,z=H.a*1000,H.z*1000; c=base(H,0x2a2034,0x1a1424,0x44264e,5,.6); e,ci,_=cells(warp(H.p,80,.001,3),.0036,9); sc=ss(.0,.0006,e); c=c*(.55+.45*sc)[:,None]; h=flesh(H,.02,.12,.2)+.16*sc*(H.f>0)+.08*sc
    def wing(seed,z0,back):
        D=sheets('v','k','h','e','n'); g=np.random.default_rng(seed); fs=[]
        row=0; x=150.
        while x>-26:
            L=np.interp(x,[-26,20,80,125,150],[34,30,23,15,9]); step=L*.34; w=np.interp(x,[-26,40,150],[7.2,6.2,3.6]); n=int(118/(w*1.25))
            for i in range(n+1):
                zz=z0+118*(i+.5*(row%2))/n+g.normal(0,.7); zc=-48
                if back and x>118 and min(abs(zz-k[1]) for k in KN.values())>6.8: continue
                fs.append((x+g.normal(0,1.4),zz,L*g.uniform(.88,1.14),w*g.uniform(.86,1.12),((zz-zc)*.0045*(1.2 if x<110 else .2) if back else -.20+(zz+50)*.004)+g.normal(0,.07),g.integers(1e6)))
            x-=step; row+=1
        for x,zz,L,w,t,s in fs:   # those nearer the wrist lie on top
            q=np.random.default_rng(s); cut=[(q.uniform(.35,.95),q.choice([-1,1]),q.uniform(.4,.9)) for _ in range(q.integers(1,4))]; br=q.uniform(.75,1.15); vio=q.random()
            def f(da,dz):
                X=da*math.cos(t)+dz*math.sin(t); Y=-da*math.sin(t)+dz*math.cos(t); u=X/L; Y=Y-.05*L*u*u*(1 if zz>-48 else -1); W=w*np.clip(np.sin(np.clip(u*.80+.16,0,1)*math.pi),0,1)**.55*ss(1.02,.90,u)*ss(-.02,.05,u); m=np.abs(Y)/np.maximum(W,.05); on=(1-ss(.96,1.04,m))*(u>0)*(u<1.02); bb=X-np.abs(Y)*1.25
                for cu,sd,dp in cut: on=on*(1-(np.abs(bb-cu*L)<.32*(m))*(Y*sd>0)*(m>1-dp))
                barb=.5+.5*np.sin(bb*6.4+q.random()*6); ra=np.exp(-(Y/(.28*(1.15-u)+.05))**2); val=br*(.26+.36*np.clip(u,0,1)+.18*m*m-.13*barb)+.42*ra*(1-.5*u); val=val*(.42+.58*ss(.0,.5,u)); hh=1.0*(1-m*m*.75)+.10*barb+.35*ra+u*.55
                sha=np.exp(-np.clip(m-1,0,9)**2*3)*(u>-.02)*(u<1.10)*(1-on)*.42; D_=dict(v=(val,on),k=(1.,on),h=(hh,on),e=(np.clip(ss(.55,1,m)+ss(.8,1,u),0,1),on),n=(vio,on)); 
                return D_|dict(v=(np.where(on>.01,val,0),np.maximum(on,sha*(1-on))))
            stamp(D,x+L/2,zz,L*.62+3,lambda da,dz:f(da+L/2,dz))
        return D
    D=wing(3,-112,True); D2=wing(8,-104,False)
    # where it looks out
    E=(50,-40); E2_=(40,-61); d=np.hypot((CA-E[0])/7.6,(CZ-E[1])/10.4); d2=np.hypot((CA-E2_[0])/7.6,(CZ-E2_[1])/10.4); near=lambda d:1-ss(1.22,1.02,d); k=over(H,D['k']*near(d))*ss(.12,.5,H.back)+side(H,D2['k']*near(d2))*ss(.10,.4,H.sd); v=both(H,D['v'],D2['v']); nn=pick(H,D['n'],D2['n']); fc=mix(rgb(0x08060e),rgb(0x4e3a6a),np.clip(v,0,1)); fc=mix(fc,rgb(0x7a4a9c)*np.clip(v,0,1)[:,None],.45*ss(.6,.9,nn)); c=mix(c,fc,k); h=mix(h,both(H,D['h'],D2['h'])*.95,k)
    dd=np.where(H.sd>H.back,side(H,np.where(d2<1.6,d2,1.6),False),over(H,np.where(d<1.6,d,1.6),False)); wb=np.maximum(H.back,H.sd); lid=np.exp(-((dd-1.0)/.13)**2)*wb; c=tint(c,.8*np.clip(lid,0,1),0x2a0f26); c=tint(c,.8*ss(.98,.88,dd)*wb,0x0a0510); h=h+1.5*lid*(1-k*.4); ro=np.where(k>.5,.40,.34); ro=ro-.14*lid
    finish(H,OUT,'plume',c,h,ro,0*ro,k*(.45+.55*both(H,D['e'],D2['e'])),np.clip((a+30)/270,0.02,1))
def ovation(H):
    """An evening glove, sewn on, applauded through. live under .45: thread; over .5: raw flesh; phase: how soon the blood gets there (1 = at once)"""
    a,z=H.a*1000,H.z*1000; q=H.p*np.array([.30,1,1]); st=fbm(q,900,3,3); fo=ridge(warp(H.p*np.array([2.2,1,1]),40,.003,2),46,3,5)*ss(60,5,a)+.55*ridge(H.p,70,2,9)*ss(.5,.9,H.t); c=mix(rgb(0xb9ad97),rgb(0xd8cfbd),ss(.3,.7,fbm(H.p,45,3,6))); c=c*(.94+.10*st)[:,None]; c=tint(c,.35*ss(.55,.8,fbm(H.p,60,4,15)),0x8d7c60); h=.10*st+.75*(fo-.5)+flesh(H,0,.30,.55)
    G=Canvas(6); r=random.Random(5)   # 0 seams 1 gold 2 thread 3 tear 4 fray 5 stitch holes
    for z0,z1 in((-36,-33),(-52,-59),(-70,-85)): P=smooth([(30,z0),(70,(z0+z1)/2+.4),(112,z1)],10); G.line(P,.36,255,0); [G.line([(P[i][0],P[i][1]-1.0),(P[i][0]+.4,P[i][1]+1.0)],.26,200,0) for i in range(0,len(P),2)]
    for i in range(1,6): sd=np.abs(np.abs(H.ang)-1.42)*np.maximum(H.r,.003)*1000; m=(H.f==i)*(H.t>.12); h-=.35*m*np.exp(-(sd/.35)**2); c=c*(1-.35*m*np.exp(-(sd/.4)**2))[:,None]
    B=lambda P,w,v=255:G.line(P,w,v,1)   # bullion: the curtain, round the wrist
    for k in range(4):
        z0,z1=-108+k*29,-79+k*29
        for d in range(4): P=smooth([(6+d*1.0,z0),(15+d*4.2,(z0+z1)/2),(6+d*1.0,z1)],16); B(P,.9-.12*d,150); [G.disc(*p,.45-.05*d,255,1) for p in P[::2]]
        for s in range(9): B([(9+r.uniform(0,2),z0+(s-4)*.62),(23+r.uniform(-2,3),z0+(s-4)*.95+r.uniform(-.4,.4))],.42,170+s%3*40)
        G.disc(8,z0,2.1,255,1); G.disc(8,z0,1.1,110,1)
    for zz in np.arange(-112,14,1.5): G.disc(3.6+.3*math.sin(zz),zz,.66,235,1); G.disc(1.4,zz+.7,.5,190,1)
    gm=both(H,G.arr(1),G.arr(1)); T=[]
    for k in(2,3,4,5): T.append((KN[k][0]+r.uniform(-3,3),KN[k][1]+r.uniform(-1,1),r.uniform(6,9.5),r.uniform(5,7),r.uniform(-.5,.5)))
    def worn(T,CUT,G):
        tr=np.zeros((CH,CW),np.float32); n1=cn(38,3,2)
        for ta,tz,ra,rz,t in T:
            da,dz=CA-ta,CZ-tz; x=da*math.cos(t)+dz*math.sin(t); y=-da*math.sin(t)+dz*math.cos(t); tr=np.maximum(tr,ss(1.15,.92,np.hypot(x/ra,y/rz)+(n1-.5)*.9))
            for _ in range(int(ra*5)): u=r.uniform(0,6.28); p=(ta+ra*math.cos(u)*math.cos(t)-rz*math.sin(u)*math.sin(t),tz+ra*math.cos(u)*math.sin(t)+rz*math.sin(u)*math.cos(t)); l=r.uniform(1.2,4.4); b=u+math.pi+r.gauss(0,.6); G.line(smooth([p,(p[0]+l*.5*math.cos(b),p[1]+l*.5*math.sin(b)),(p[0]+l*math.cos(b+.5),p[1]+l*math.sin(b+.5))],4),np.linspace(.26,.09,12),255,4)
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(CUT,axis=0),axis=1))]; G.line(CUT,.55,255,3)
        for s in np.arange(2,L[-1],5.4):   # sewn shut with red, by somebody in a hurry
            i=np.searchsorted(L,s); d=CUT[min(i+1,len(CUT)-1)]-CUT[i-1]; d/=np.linalg.norm(d); n=np.array([-d[1],d[0]]); j=r.uniform(2.4,4.2); A=CUT[i]+n*j-d*r.uniform(.6,2); C=CUT[i]-n*r.uniform(2.4,4.2)+d*r.uniform(.6,2); G.line(smooth([A,(A+C)/2+d*r.uniform(-.5,.5),C],5),.62,255,2); G.disc(*A,.75,255,5); G.disc(*C,.75,255,5)
        return tr,G
    tr,G=worn(T+[(76,-70,15,2.6,.25)],smooth([(18,-92),(40,-84),(62,-66),(84,-52),(108,-30)],12),G); G2=Canvas(6); P=smooth([(22,-10),(48,-40),(80,-88)],14); G2.line(P,.34,255,0); [G2.line([(P[i][0]-.8,P[i][1]-.6),(P[i][0]+.8,P[i][1]+.6)],.26,200,0) for i in range(0,len(P),2)]; t2,G2=worn([(60,-70,9,5.5,-.5),(30,-22,5,3.4,.4),(92,-28,7,4,.2)],smooth([(16,-66),(30,-60),(44,-50),(58,-34),(66,-16)],12),G2)
    tear=both(H,tr,t2); cut=both(H,G.arr(3),G2.arr(3)); fr=both(H,G.arr(4),G2.arr(4)); th=both(H,G.arr(2),G2.arr(2)); ho=both(H,G.arr(5),G2.arr(5)); wi=both(H,G.arr(2,1.3)+G.arr(3,1.2),G2.arr(2,1.3)+G2.arr(3,1.2)); sea=both(H,G.arr(0),G2.arr(0)); c=c*(1-.38*sea)[:,None]; h-=.28*sea; h-=.5*wi; raw=mix(rgb(0x3c0b0b),rgb(0x742a22),ss(.35,.7,fbm(H.p,260,3,7))); raw=raw*(.7+.5*ridge(H.p*np.array([.5,1,1]),500,2,4))[:,None]
    ed=both(H,nd.gaussian_filter(tr,1.4*PX),nd.gaussian_filter(t2,1.4*PX)); c=tint(c,.75*ss(.10,.75,ed),0x5c1a14); c=mix(c,raw,ss(.3,.7,tear)); h=mix(h,h-.75+.35*fbm(H.p,300,3,3),tear); c=mix(c,rgb(0xd2c6b0),fr*.9); h+=.35*fr; c=mix(c,rgb(0x2a0808),np.maximum(cut,ho*.9)); h-=.5*np.maximum(cut,ho); c=mix(c,rgb(0x7c0d14),th); h+=.62*th; c=mix(c,rgb(0xa47a34)*(.55+.55*gm)[:,None],ss(.2,.5,gm)*(1-tear)); h+=.75*gm*(1-tear)
    wet=np.clip((1-np.maximum(H.back,H.sd))*.80+.34*ss(.2,1,H.t)*(H.f>0)+1.0*ed+.22*wi+(fbm(H.p,48,5,22)-.5)*1.25+.12*ss(60,-10,a)*0,0,1); wet=np.maximum(wet,H.sd*(.16+.95*ss(.40,.72,fbm(H.p,42,5,33)+.16*ss(20,75,H.v+60)+.10*ss(40,90,H.u)))); ro=.50-.05*st; ro=mix(ro,.24,tear); ro=mix(ro,.32,ss(.2,.5,gm)); live=np.where(tear>.5,.5+.5*tear,np.maximum(th*.44,0)); finish(H,OUT,'ovation',c,h,ro,ss(.2,.5,gm)*(1-tear),live,np.clip(wet,.02,1)*(1-ss(.2,.5,gm)*.75))
def fern(S,x,z,t,l,r,d=0,t0=0,out=None):   # frost: it grows by one rule and never twice the same
    if l<1.6 or d>3: return
    gap=(3.1,2.2,1.7,1.5)[d]; n=max(3,int(l/gap)); P=[(x,z)]; b=r.uniform(-.06,.06)
    for i in range(n): t+=b+r.gauss(0,.05); x+=l/n*math.cos(t); z+=l/n*math.sin(t); P.append((x,z))
    w=np.linspace((1.0,.58,.40,.30)[d],.18,len(P)); tt=t0+np.linspace(0,l,len(P)); out.append((np.array(P),w,tt))
    for i in range(1,n):
        for s in(-1,1):
            if r.random()<.86: k=1-i/n; fern(S,*P[i],t+s*(1.0+r.gauss(0,.10))-b*(n-i),l*(.10+.34*k)*r.uniform(.6,1.2),r,d+1,tt[i],out)
def climb(H):
    """The cold climbs a finger an hour. live: frost (its edge), phase: when it gets there; live 1 and phase 1: ice one can see into"""
    a,z=H.a*1000,H.z*1000; q=a+26*(fbm(H.p,34,4,3)-.5)*2; q=np.where(H.f==1,a+34+30*(fbm(H.p,60,3,3)-.5),q); q=q+30*H.sd*ss(35,75,H.u); ice=ss(100,116,q); c=base(H,0x6d7a88,0x4f5b6c,0x3a3450,6,.6); c=tint(c,.6*ss(50,112,q),0x222c40); V=Canvas(); tree(V,[(-30,-60,0),(-30,-36,.08),(-26,-86,0)],25,9,1.6,.4); v=over(H,V.arr(0,.2)); c=tint(c,.62*v*(1-ice),0x14203c); h=(flesh(H,.05,.17,.5)+.5*over(H,V.arr(0,.4)))*(1-ice)
    c=mix(c,mix(rgb(0x060b14),rgb(0x1c2c40),ss(.35,.7,fbm(H.p,70,4,6))),ice); e,i,_=cells(warp(H.p,60,.002,8),.0085,14); fr=(1-ss(.00006,.00020,e))*ss(.45,.60,vn(H.p,70,9)); c=mix(c,rgb(0x9fb6c6),.55*fr*ice); h+=ice*(.55*fbm(H.p,90,3,8)-.25*fr+.16*(np.random.default_rng(1).random(9999)[i%9999]))
    rim=np.exp(-((q-108)/4.5)**2); fz=fbm(H.p,520,3,2); c=mix(c,rgb(0xc3d2dc),rim*ss(.36,.6,fz)*.92); h+=.55*rim*fz
    S=Canvas(2); r=random.Random(77); out=[]
    for k in range(9): zz=-108+k*13.5+r.uniform(-3,3); fern(S,112-10*abs((zz+50)/60)**2+r.uniform(-4,6),zz,math.pi+(zz+50)*-.004+r.gauss(0,.3),r.uniform(26,68),r,0,0,out)
    for k in range(5): fern(S,r.uniform(-10,30),r.uniform(-104,0),r.uniform(0,6.28),r.uniform(9,17),r,1,50,out)
    def ink(S,out,mx=88.):
        for P,w,t in out: S.line(P,w+.45,np.clip(12+t/mx*225,1,240),1)
        for P,w,t in out: S.line(P,w,255,0)
        return S
    ink(S,out); S2=Canvas(2); o2=[]
    for x,y,t,l in((80,-88,3.12,58),(84,-74,3.0,66),(80,-60,3.25,48),(88,-50,2.9,40)): fern(S2,x,y,t,l,r,0,0,o2)
    for k in range(5): fern(S2,98+r.uniform(-6,6),-38+k*12,math.pi+r.gauss(0,.25),r.uniform(30,66),r,0,8,o2)
    for x,y,t in((12,-52,.6),(4,-30,1.9),(20,-14,-.8)): fern(S2,x,y,t,r.uniform(12,20),r,1,52,o2)
    ink(S2,o2); f=both(H,S.arr(0,.02),S2.arr(0,.02)); fw=both(H,S.arr(0,.9),S2.arr(0,.9)); ph=pick(H,S.arr(1),S2.arr(1)); c=c*(1-.18*ss(.05,.5,fw)*(1-f))[:,None]; c=mix(c,rgb(0xb9cbd8),f*.85*(1-ice*.6)); h+=.30*f; ro=.52+.1*(fbm(H.p,150,3,3)-.5); ro=mix(ro,.10+.18*fr,ice); ro=mix(ro,.62,np.maximum(f,rim*.8)*(1-ice*.5)); solid=(ice>.6)&(rim<.35); finish(H,OUT,'climb',c,h,ro,0*ro,np.where(solid,1,f*.8),np.where(solid,1,np.minimum(ph,.95)))
def kick(H):
    """Bell bronze, poured. Something was still in it. live: how thin the metal is there; phase: height of the small hand"""
    a,z=H.a*1000,H.z*1000; pit=ss(.60,.76,vn(H.p,520,3)*.6+vn(H.p,1100,4)*.4); m=fbm(H.p,60,4,2); st=ss(.42,.62,fbm(H.p*np.array([1,.5,1]),42,5,12)); c=mix(rgb(0x6a4826),rgb(0x9a6c38),ss(.3,.7,m)); c=tint(c,.70*st,0x342718); fl=flesh(H,0,.42,.75); h=fl-.24*pit+.16*fbm(H.p,300,3,5); low=ss(.10,-.35,fl)*.7+pit*.6; vg=np.clip(ss(.52,.72,fbm(H.p,75,4,21))*.8+.45*low,0,1)*(.4+.6*ss(150,60,a)); c=mix(c,mix(rgb(0x2c4a40),rgb(0x4f7462),ss(.3,.7,fbm(H.p,220,3,8))),vg*.85)
    pl=np.where(H.f>0,np.abs(np.abs(H.ang)-1.57)*np.maximum(H.r,.004)*1000,np.abs(H.n[:,1])*9+(H.back>.05)*0); sm=np.exp(-(pl/.55)**2)*(.6+.8*vn(H.p,260,6)); h+=.85*sm; c=tint(c,.4*np.clip(sm,0,1),0x9a7040)   # where the two halves of the mould met
    G=Gb=Canvas(2); f=font('cinzel',int(9.4*PX)); f.set_variation_by_axes([800])
    def ring(t,at,ph,sz=1.):   # cast letters, round the wrist as round a bell
        w=int(G.d[0].textlength(t,font=f)); im=Image.new('L',(w+20,int(13*PX))); ImageDraw.Draw(im).text((10,0),t,font=f,fill=255); im=im.resize((int(im.width*sz),int(im.height*sz)),Image.LANCZOS); im=(im.transpose(Image.FLIP_TOP_BOTTOM) if G is Gb else im).rotate(90,expand=True); x,y=Canvas.xy([at,ph]); G.im[0].paste(im,(int(x),int(y-im.height/2)))
    ring('· MVTVM ·',8,-50,.98)   # both hands are one sheet, mirrored: a word that reads the same in a mirror
    [G.line([(q,-125),(q,60)],w,255,0) for q,w in((5.2,1.0),(7.0,.4),(20.6,.4),(22.4,1.0))]; G2=Canvas(2); G=G2; ring('· MVTVM ·',4,-34,.95); [G2.line([(q,-125),(q,60)],w,255,0) for q,w in((1.4,.9),(3.0,.36),(15.6,.36),(17.2,.9))]; G=Gb; le=both(H,G.arr(0,.035),G2.arr(0,.035)); lw=both(H,G.arr(0,.4),G2.arr(0,.4)); h=h*(1-.8*ss(3,6,a)*ss(24,21,a)*H.back)*(1-.8*ss(0,3,H.u)*ss(18,15,H.u)*H.sd)+.95*le; c=mix(c*(1-.3*np.clip(lw-le,0,1))[:,None],rgb(0x9c7238)*(.8+.3*m)[:,None],le*.8)
    # a hand no longer than a finger, from inside
    def small(t,o,s):
        K=np.zeros((CH,CW),np.float32); da,dz=CA-o[0],CZ-o[1]; x=da*math.cos(t)+dz*math.sin(t); y=-da*math.sin(t)+dz*math.cos(t); x,y=x/s,y/s; K=np.maximum(K,np.clip(1.15-np.hypot((x+4)/27,y/25)**2.4,0,1))
        for ang,l,w,x0,y0 in((-.42,30,6.4,16,-17),(-.12,40,7,20,-6.5),(.08,43,7,20,5.5),(.32,37,6.6,17,17),(1.05,27,7.4,-12,20)): ux,uy=math.cos(ang),math.sin(ang); hh=np.clip((x-x0)*ux+(y-y0)*uy,0,l); d=np.hypot(x-x0-ux*hh,y-y0-uy*hh)/(w*(1+.22*np.exp(-((hh-l)/6)**2))); K=np.maximum(K,np.clip(1.25-d**2,0,1)*(.75+.25*(hh/l)))
        K=nd.gaussian_filter(np.clip(K,0,1),.55*PX); return K
    K,K2=small(.22,(66,-50),.40),small(-.30,(38,-62),.40); hd=both(H,K,K2); wide=both(H,nd.gaussian_filter(K,2.6*PX),nd.gaussian_filter(K2,2.6*PX)); h=h*(1-.75*hd)+0.85*hd+.7*wide; c=mix(c,rgb(0x8a5a30)*(.75+.5*fbm(H.p,200,2,3))[:,None],.75*ss(.1,.8,hd)); c=tint(c,.72*np.clip(wide*1.6-hd,0,1),0x120d0a); ed=np.exp(-((hd-.35)/.16)**2)
    for k in(2,3,4,5): ka,kz=KN[k]; 
    thin=np.clip(ss(.35,.95,hd)*.8+.35*ed*ss(.1,.4,hd),0,1); ro=.36+.26*vg+.12*st+.12*pit; met=np.clip(1-.85*vg-.25*st*0,0,1); finish(H,OUT,'kick',c,h,ro,met,thin,hd)
def sing(H):
    """Parchment, ruled with a knife, and every note is a nail. phase: when the note comes; live over .5: a nail; under .45: the ruled line and the sore round it"""
    a,z=H.a*1000,H.z*1000; c=base(H,0x9a8468,0x80694f,0x5c3426,7,.4); c=tint(c,.35*ss(.5,.75,fbm(H.p*np.array([.5,1,1]),120,4,8)),0x4e3a2a); wr=ridge(warp(H.p,90,.003,3)*np.array([1,1,.6]),170,3,5); h=flesh(H,.05,.20,.65)+.22*(wr-.5);
    def score(seed,ln,x1,skip=None):
        G=Canvas(4); r=random.Random(seed)
        for k in range(4):
            x=-26.
            while x<x1+8: l=r.uniform(10,46); P=smooth([(q,ln(k,q)+r.gauss(0,.12)) for q in np.linspace(x,min(x1+9,x+l),6)],6); w=r.uniform(.42,.66); G.line(P,np.interp(np.linspace(0,1,len(P)),[0,.1,.85,1],[.08,w,w*.9,.06]),255,0); x+=l-r.uniform(0,2.0)
        notes=[]; x=4.; p=3
        while x<x1:
            p=max(0,min(6,p+r.choice([-3,-2,-2,1,2,3,-1]))); notes.append((x,p)); 
            if r.random()<.30: p2=max(0,min(6,p+r.choice([-3,3,2]))); notes.append((x+.6,p2))
            x+=r.uniform(6.8,9.8)
        D=sheets('n','h','p','s','e')
        for q,(x,p) in enumerate(notes):
            k=p/2; zz=ln(k,x) if k==int(k) else (ln(int(k),x)+ln(int(k)+1,x))/2
            t=r.gauss(0,.22); s=r.uniform(2.1,2.6); tl=(r.gauss(0,.35),r.gauss(0,.35)); g=np.random.default_rng(q)
            def f(da,dz): X=da*math.cos(t)+dz*math.sin(t); Y=-da*math.sin(t)+dz*math.cos(t); d=np.maximum(np.abs(X),np.abs(Y))/s; d=d+.10*np.abs(X*Y)/s/s; on=1-ss(.94,1.04,d); R0=np.hypot(da,dz); sore=np.exp(-((R0/s-1.2)/.75)**2)*(1-on); pyr=1-.62*np.maximum(np.abs(X),np.abs(Y))/s+.10*np.sin(X*7+q)*np.sin(Y*5); puck=np.exp(-((R0/s-1.85)/.45)**2); ray=(.5+.5*np.sin(np.arctan2(dz,da)*9+q))*puck; return dict(n=(1.,on),h=(1.25+1.0*pyr+tl[0]*X*.4+tl[1]*Y*.4,on),p=((x+4)/125,(R0<s*3.4)*1.),s=(np.maximum(sore,0),(1-on)*(sore>.05)),e=(puck*.55-.45*ray-.75*np.exp(-((R0/s-1.15)/.2)**2),(1-on)*(R0<s*3)))
            stamp(D,x,zz,9,f)
            for _ in range(r.randint(1,3)): b=r.gauss(-1.6,1.0); l=r.uniform(3,15); G.line(smooth([(x,zz),(x-l*.4,zz+l*.06*b),(x-l,zz+l*.1*b)],5),np.linspace(.75,.22,15),255,1)   # it ran towards the elbow
        return G,D
    G,D=score(21,lambda k,x:(-72+k*8.2)+(k-1.5)*.030*max(0,x-20)+1.0*math.sin(x*.045+k*.2),112); G2,D2=score(34,lambda k,x:(-72+k*6.4)-.16*max(0,x-8)-.0010*max(0,x-8)**2+1.0*math.sin(x*.05+k*.2),84)   # four lines, as it was written then
    cut=both(H,G.arr(0),G2.arr(0)); cw=both(H,G.arr(0,.45),G2.arr(0,.45)); run=both(H,G.arr(1,.04),G2.arr(1,.04)); n=both(H,D['n'],D2['n']); so=both(H,D['s'],D2['s']); c=tint(c,.62*ss(.05,.6,cw),0x6e2c20); c=tint(c,.9*cut,0x280607); h-=.55*cut; h+=.25*ss(.05,.5,cw)*(1-cut); c=tint(c,.80*np.clip(so,0,1),0x4c1210); h+=both(H,D['e'],D2['e']); c=tint(c,.88*run*(1-n),0x240406); h+=.10*run
    # and what is on the knuckles
    def mouths(L):
        lip,hh,rd=[np.zeros((CH,CW),np.float32) for _ in range(3)]
        for ka,kz,w,f in L: da,dz=(CA-ka)/f,(CZ-kz)/f; w=w/f; u=np.clip(np.abs(dz)/w,0,1.3); th=3.3*np.sqrt(np.clip(1-u*u,0,1)); bow=.45*np.cos(dz*.75)*(1-u); y=np.where(da<0,-da/np.maximum(th*.86-bow,.05),da/np.maximum(th*1.12,.05)); on=ss(1.12,.85,y)*(u<1); lip=np.maximum(lip,on); hh=np.maximum(hh,on*np.clip(np.sin(np.clip(y*.86+.14,0,1)*math.pi),0,1)**.8*(.5+.5*np.sqrt(np.clip(1-u*u,0,1)))); rd=np.maximum(rd,np.exp(-(da/.34)**2)*(u<.97)*1.)
        return lip,hh,rd
    M1=mouths([(KN[k][0]-3,KN[k][1],8.4 if k<5 else 7.2,1.) for k in KN]); M2=mouths([(44,-28,14.,1.55)]); li,lh,se=[both(H,x,y) for x,y in zip(M1,M2)]; cr=ridge(H.p*np.array([.25,1,1]),900,2,2); c=mix(c,mix(rgb(0x6e3a34),rgb(0x8c5248),cr),li*.92); c=c*(1-.88*se)[:,None]; h=h*(1-.7*li)+1.75*lh+.14*li*(cr-.5)-.6*se; ir=rgb(0x2c2826)*(.7+.7*fbm(H.p,600,3,4))[:,None]; rust=ss(.5,.7,fbm(H.p,330,3,9)); ir=mix(ir,rgb(0x5a2e18),.55*rust); c=mix(c,ir,n); h=mix(h,both(H,D['h'],D2['h']),n); ro=.56-.18*li+.08*(wr-.5); ro=mix(ro,.24,np.maximum(run,cut)); ro=mix(ro,.42+.3*rust,n)
    finish(H,OUT,'sing',c,h,ro,n*(1-.6*rust),np.where(n>.5,.5+.5*n,np.clip(np.maximum(cw*1.2,so),0,1)*.44),np.where(pick(H,D['p'],D2['p'])>.01,pick(H,D['p'],D2['p']),np.clip((np.where(H.sd>H.back,H.u,a)+4)/125,.02,1)*np.maximum(H.back,H.sd)))
# ---- the plain ones: one idea each, nothing alive -------------------------------------------------------------------------------------------
def bog(H):   # tanned by the peat
    w=ridge(warp(H.p,70,.004,3)*np.array([.7,1,1]),120,4,5); w2=ridge(H.p,420,2,7); c=mix(rgb(0x1c100a),rgb(0x4a2a16),ss(.35,.8,w)); c=tint(c,.45*ss(.5,.75,fbm(H.p,50,4,9)),0x120d0a); h=flesh(H,.04,.3,1.1)+1.05*(w-.5)+.18*w2; finish(H,OUT,'bog',c,h,.34+.2*(1-w),0*w,0*w,0*w,768)
def bite(H):   # black to the second joint
    a=H.a*1000; q=np.where(H.f>0,H.t,-.3+0*H.t)+.55*(fbm(H.p,80,4,3)-.5); dead=ss(.28,.52,q); edge=np.exp(-((q-.27)/.10)**2)*(H.f>0); c=base(H,0xa79a96,0x8f8790,0x7a5f78,8,.55); c=tint(c,.8*edge,0x6a1f2c); c=mix(c,mix(rgb(0x0b090b),rgb(0x241a1c),fbm(H.p,200,3,4)),dead); w=ridge(H.p*np.array([.4,1,1]),260,3,5); bl=ss(.62,.72,vn(H.p,130,12))*edge; h=flesh(H,.05,.17,.5)+dead*.7*(w-.5)+.8*bl; c=tint(c,.6*bl,0xb08a7a); finish(H,OUT,'bite',c,h,mix(.5,.36,dead)-.2*bl,0*q,0*q,0*q,768)
def char(H):   # he reached in for something
    a=H.a*1000; q=a+50*(fbm(H.p,30,4,2)-.5); b=ss(-6,38,q); e,i,_=cells(warp(H.p,120,.0015,3),.0062,31); g=ss(.0001,.0011,e); c=base(H,0x8a5a48,0x6a3a30,0x3c1614,9,.6); k=mix(rgb(0x0d0b0b),rgb(0x2c2826),ss(.3,.75,fbm(H.p,260,3,6))); k=mix(k,rgb(0x6c6864),ss(.60,.78,fbm(H.p,140,4,16))*.8); k=mix(rgb(0x3a0d08),k,g); c=mix(c,k,b); h=flesh(H,.05,.17,.5)*(1-b)+b*(1.0*g+.4*fbm(H.p,300,3,4)); finish(H,OUT,'char',c,h,mix(.42,.82,b*g),0*a,0*a,0*a,768)
def clerk(H):   # he wrote them all down; at the end there was no paper
    a=H.a*1000; c=base(H,0xa8987e,0x93836c,0x74584c,10,.4); G=G1=Canvas(2); G2=Canvas(2); f=font('cormorant-i',int(5.6*PX)); T='item, one child, unnamed. item, her brother. item, a cooper and what was with him. item, the same again. item, two who would not let go. paid. item, a priest, late. item, I do not know. item, the one who asked my name. item, nobody claimed. item, a hand, left. item, a hand, right. item, me.'.split(' '); r=random.Random(2); i=0
    for G in(G,G2):
        for k in range(28):
            zz=-120+k*6.4; x=-18+r.uniform(0,6); 
            while x<126: w=T[i%len(T)]; i+=1; l=G.d[0].textlength(w,font=f)/PX; X,Y=Canvas.xy([x,zz+r.gauss(0,.25)]); G.d[0].text((X,Y),w,font=f,fill=r.randint(170,255)); w in('name.','paid.') and G.line([(x-1,zz+3.6),(x+l+1,zz+3.2)],.5,255,0); x+=l+1.7
    for G in(G1,G2): G.im[0]=G.im[0].transpose(Image.FLIP_TOP_BOTTOM)   # so that it reads right on the right hand; the left one is written backwards
    t=both(H,G1.arr(0,.02),G2.arr(0,.02)); q=np.where(H.f>0,H.t,-.2)+.7*(fbm(H.p,60,4,4)-.5)+np.where((H.f==2)|(H.f==1),.25,0); ink=ss(.30,.62,q); st=ss(.58,.66,fbm(H.p,36,4,30)); c=tint(c,.80*t*(1-ink),0x191520); c=tint(c,.5*st,0x2c2434); c=mix(c,rgb(0x0c0a14),ink*.96); finish(H,OUT,'clerk',c,flesh(H),mix(.55,.30,ink),0*a,0*a,0*a)
def tallow(H):   # five wicks
    a=H.a*1000; q=warp(H.p,34,.006,6)*np.array([.10,1,1]); run=fbm(q,150,2,8,.35); m=fbm(H.p,60,4,4); c=mix(rgb(0xa08a5e),rgb(0xc4b48c),ss(.3,.7,m)); burnt=ss(.45,.95,H.t+.34*(fbm(H.p,70,3,3)-.5))*(H.f>0); th=ss(.50,.66,run); c=tint(c,.12*(1-th),0x7a4c26); c=tint(c,.35*ss(.55,.75,fbm(H.p,46,4,21)),0x8a4a34); c=tint(c,.9*burnt,0x140d08); e=ss(.46,.50,run)*ss(.56,.51,run); h=flesh(H,0,.05,.30)+.85*th*(.35+.65*ss(-20,70,a))+.10*m; c=c*(1-.18*e)[:,None]; pool=ss(.60,.66,vn(H.p,120,5)); h+=.10*pool; finish(H,OUT,'tallow',c,h,.26+.14*m+.3*burnt,0*a,0*a,0*a,768)
def five(H):   # five donors, and a sixth for the wrist
    a=H.a*1000; T=[0x8f7f74,0x4c342a,0xb0a292,0x76606a,0xa07c58,0x64705f,0xa89078,0x3f2e28]; cut=[.10,.12,.05,.20,.0]; X=np.where(H.sd>H.back,H.u,a); Y=np.where(H.sd>H.back,H.v,H.z*1000); wv=2.2*np.sin(Y*.13+1)+1.2*np.sin(Y*.31); s=np.full(len(a),99.,np.float32); sa=np.zeros_like(s); g=np.zeros(len(a),int); pal=H.f==0; moun=pal&(H.sd>H.back)
    d1=X-16-wv; s=np.where(pal,d1,s); sa=np.where(pal,Y,sa); g=np.where(pal&(d1<0),6,g); d2=(H.u-55)*.88+(H.v+60)*.42-wv*.8; k=moun&(np.abs(d2)<np.abs(s)); s=np.where(k,d2,s); sa=np.where(k,H.v*.9-H.u*.4,sa); g=np.where(moun&(d2>0),7,g)
    for i in range(1,6): m=H.f==i; d=(H.t-cut[i-1]-.05*np.sin(H.ang*2+i))*105; s=np.where(m,d,s); sa=np.where(m,H.ang*np.maximum(H.r,.006)*1000,sa); g=np.where(m,np.where(d>0,i,7 if i==1 else 0),g)
    c=np.zeros((len(a),3),np.float32)
    for k in range(8): m=g==k; b=fbm(H.p,70,4,k*3+1); c[m]=(mix(rgb(T[k]),rgb(T[k])*.70,ss(.4,.7,b))*(.92+.16*vn(H.p,700,k))[:,None])[m]
    cl=np.abs(s); lin=np.exp(-(cl/.40)**2); n=np.floor((sa+.5*s)/3.2); jt=np.random.default_rng(3).random(4096)[(n.astype(int)*7+g*0)&4095]; st=(1-ss(.28,.44,np.abs((sa+(.2+.7*jt)*s)%3.2-1.6)))*(cl<1.8+1.6*jt); hole=np.exp(-((np.abs((sa+(.2+.7*jt)*s)%3.2-1.6)/.55)**2+((cl-1.8-1.6*jt)/.55)**2)); h=flesh(H,.05,.19,.6); c=tint(c,.70*np.exp(-(cl/2.6)**2),0x501a18); c=tint(c,.92*lin,0x180505); h+=.35*np.exp(-((cl-1.3)/.8)**2)-.75*np.exp(-(cl/.6)**2); c=tint(c,.8*hole,0x200808); h-=.3*hole; c=mix(c,rgb(0x0f0d0c),st); h+=.5*st; finish(H,OUT,'five',c,h,.50-.1*lin,0*a,0*a,0*a)
ALL=dict(moon=moon,rift=rift,higan=higan,held=held,plume=plume,ovation=ovation,climb=climb,kick=kick,sing=sing,bog=bog,bite=bite,char=char,clerk=clerk,tallow=tallow,five=five)
if __name__=='__main__':
    H=lay(GLB)
    for n in sys.argv[4:] or ALL: ALL[n](H)
