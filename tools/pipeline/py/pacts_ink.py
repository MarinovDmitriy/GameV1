# python -I pacts_ink.py <outdir> : the signs of the bargains, all in the hand of the boss faces: black, bone and one red -> <id>.webp
# Every sign is a face (src/assets/faces, already drawn) with something done to it; the ground is the scratched walls of the places. No modelled props: they looked it.
import sys,os,math,numpy as np; from PIL import Image,ImageFilter,ImageDraw
out=sys.argv[1]; N=576; PX=288; A=os.path.dirname(os.path.abspath(__file__))+'/../../../src/assets/'; os.makedirs(out,exist_ok=True); yy,xx=np.mgrid[0:N,0:N]/N-.5; rr=np.hypot(xx,yy)
F=lambda im:np.asarray(im).astype(float)/255; I=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
def face(n,box,mirror=False,tored=False):   # box: centre x,y and side in the 600 px picture
    im=Image.open(f'{A}faces/{n}.webp').convert('RGBA'); w=im.width; x,y,s=[q*w for q in box]; im=im.crop((int(x-s/2),int(y-s/2),int(x+s/2),int(y+s/2))).resize((N,N),Image.LANCZOS); im=im.transpose(Image.FLIP_LEFT_RIGHT) if mirror else im; a=F(im).copy()
    if tored: c=a[...,:3]; mx,mn=c.max(-1),c.min(-1); s=np.clip((mx-mn)/(mx+.02)*1.3,0,1)[...,None]; a[...,:3]=mn[...,None]*np.array([.9,.86,.8])*(1-s*.5)+mx[...,None]*s*np.array([.95,.05,.06])
    return a
over=lambda b,a:np.dstack([a[...,:3]*a[...,3:]+b[...,:3]*(1-a[...,3:]),a[...,3]+b[...,3]*(1-a[...,3])])
def move(a,s,dx,dy,rot=0): im=I(a).rotate(rot,Image.BICUBIC); w=max(2,int(N*s)); im=im.resize((w,w),Image.LANCZOS); o=Image.new('RGBA',(N,N)); o.paste(im,(int((N-w)/2+dx*N),int((N-w)/2+dy*N)),im); return F(o)
def soft(a,x0=.42,x1=.5): return np.dstack([a[...,:3],a[...,3]*np.clip((x1-np.maximum(np.abs(xx),np.abs(yy)))/(x1-x0),0,1)])
def shards(a,hit,n,push,seed,core=None):   # broken along a web of cracks that starts at the blow
    r=np.random.default_rng(seed); P=[]; 
    for i in range(n): d=.5*r.random()**1.1; t=r.random()*6.283; P.append((hit[0]+d*math.cos(t)*1.25,hit[1]+d*math.sin(t)*1.35))
    P=np.array(P); D=np.hypot(xx[...,None]-P[:,0],yy[...,None]-P[:,1]); ix=D.argsort(-1)[...,:2]; g=ix[...,0]; e=np.take_along_axis(D,ix,-1); edge=e[...,1]-e[...,0]; o=np.zeros((N,N,4)) if core is None else core.copy()
    for i in np.argsort([-math.hypot(*(p-hit)) for p in P]):
        m=(g==i)&(edge>.005); v=P[i]-np.array(hit); d=np.hypot(*v)+1e-6; k=push*max(0,1-d/.55)**1.3; q=a.copy(); q[...,3]*=m; lip=np.clip(1-(edge-.005)/.011,0,1)*m; q[...,:3]=q[...,:3]*(1-lip[...,None]*.6)+lip[...,None]*.6*np.array([1,.93,.86])*(q[...,:3].max(-1,keepdims=True)*.6+.25); q=I(q); c=((P[i][0]+.5)*N,(P[i][1]+.5)*N)
        q=q.rotate(float(r.normal(0,1))*70*k,Image.BICUBIC,center=c,translate=(v[0]/d*k*N,v[1]/d*k*N)); o=over(o,F(q))
    return o
def streak(a,dx,n=26,fall=.9):   # torn sideways
    o=a.copy(); acc=np.zeros_like(a)
    for i in range(1,n): s=np.roll(a,-int(dx*N*i/n),1); s[:,N-int(dx*N*i/n):]=0; w=fall**i; s=s*np.array([1,.45,.45,1]); acc=np.maximum(acc,s*np.array([w,w,w,w]))
    rows=np.random.default_rng(4).random(N//5+1).repeat(5)[:N][:,None,None]; acc[...,3:]*=.25+.75*rows; return over(acc,o)
SS=3   # small drawn things are drawn three times larger and shrunk
def layer(fn): im=Image.new('RGBA',(N*SS,N*SS)); fn(ImageDraw.Draw(im),lambda x,y:((x+.5)*N*SS,(y+.5)*N*SS),N*SS); return F(im.resize((N,N),Image.LANCZOS))
def spot(n,box,p): return ((p[0]-box[0])/box[2],(p[1]-box[1])/box[2])   # a point of the face picture in the frame of the sign
def disc(c,r,tilt=0,sq=1): u=(xx-c[0])*math.cos(tilt)+(yy-c[1])*math.sin(tilt); v=(-(xx-c[0])*math.sin(tilt)+(yy-c[1])*math.cos(tilt))/sq; return np.hypot(u,v)/r,u/r,v/r
def coin(c,r,seed,tilt=.3,sq=.94):   # worn silver with somebody's head on it, pressed into the socket
    d,u,v=disc(c,r,tilt,sq); g=np.random.default_rng(seed); n=F(I(g.random((N//5+1,N//5+1))).resize((N,N),Image.BICUBIC)); m=np.clip((1-d)*r*N/1.3,0,1); rim=np.exp(-((d-.88)/.055)**2); h=np.exp(-((np.hypot(u/.8,(v+.12)/1.0)-.36)/.1)**2)+np.exp(-((np.hypot(u,v-1.02)-.62)/.09)**2)*(v<.75)
    lit=np.clip(.50-.20*u-.26*v+.30*(rim+h)*np.tanh((-u-v+.25)*2.2)-.35*np.exp(-((d-.76)/.05)**2)+.22*(n-.5),.03,1); c_=lit[...,None]**1.2*np.array([1.0,.74,.36])*1.1; sh=np.clip((1.28-d)/.3,0,1)*.85; return over(np.dstack([np.zeros((N,N,3)),sh]),np.dstack([c_,m]))
def watch(c,r,tilt,h1,h2):   # a watch where the eye was
    d,u,v=disc(c,r,tilt,.96); m=np.clip((1-d)*r*N/1.3,0,1); base=(.62-.18*u-.22*v)*np.clip(1.25-d*.55,0,1); rim=d>.84; k=np.where(rim,np.clip(.22-.5*(u+v)*np.sign(.92-d)*-1,.02,.95),base); o=np.dstack([k[...,None]*np.array([.98,.9,.78]),m])
    def dr(D,P,W):
        at=lambda a,q:P(c[0]+r*q*math.sin(a+tilt),c[1]-r*q*math.cos(a+tilt)*.96)
        for t in range(12): D.line([at(t*math.pi/6,.62 if t%3==0 else .7),at(t*math.pi/6,.8)],fill=(20,6,6,255),width=int(W*r*(.055 if t%3==0 else .03)))
        for a,q,w in ((h1,.5,.075),(h2,.74,.05)): b=at(a,q); l,rr_=at(a-1.57,w*.8),at(a+1.57,w*.8); D.polygon([l,b,rr_,at(a+3.14,.16)],fill=(150,6,14,255))
        x,y=P(*c); q=W*r*.075; D.ellipse((x-q,y-q,x+q,y+q),fill=(20,6,6,255))
    sh=np.clip((1.28-d)/.3,0,1)*.85; return over(over(np.dstack([np.zeros((N,N,3)),sh]),o),layer(dr))
def tears(L,seed=0):   # thin wet runs: (x, y, length, width)
    def dr(D,P,W):
        r=np.random.default_rng(seed)
        for x,y,l,w in L:
            q=0
            for k in range(60): t=k/59; q+=r.normal(0,.0007); a=P(x+q,y+l*t); e=W*w*(.55+.45*(1-t)+.9*math.exp(-((t-.97)/.035)**2)); D.ellipse((a[0]-e,a[1]-e*1.5,a[0]+e,a[1]+e*1.5),fill=(150,6,12,255))
    a=layer(dr); g=np.clip(np.roll(a[...,3],2,1)-np.roll(a[...,3],-2,1),0,1); a[...,:3]=np.array([.62,.02,.04])+g[...,None]*np.array([.38,.25,.22]); return a
def nail(D,P,W,x,y,a,L,r=.0085):   # driven in at (x, y), sticking out along a: a tapering shaft lit from the left, a flat head
    c,s=math.cos(a),math.sin(a); n=(-s,c); f=lambda t,o:P(x+c*L*t+n[0]*o,y+s*L*t+n[1]*o)
    for o0,o1,col in ((-1,1,(14,8,9,255)),(-.72,.72,(74,68,66,255)),(-.5,-.02,(212,200,184,255))): D.polygon([f(0,r*o0*.55),f(1,r*o0),f(1,r*o1),f(0,r*o1*.55)],fill=col)
    for q,col in ((1,(14,8,9,255)),(.8,(150,140,130,255)),(.42,(230,220,205,255))): D.polygon([f(1-.02*q,-r*2.9*q),f(1+.055/L*.32*q,-r*2.6*q),f(1+.055/L*.32*q,r*2.6*q),f(1-.02*q,r*2.9*q)],fill=col)
def moon(r,c=(0,0),seed=3):
    g=np.random.default_rng(seed); d,u,v=disc(c,r); n=np.zeros((N,N))
    for o in (5,9,18,36): n+=F(I(g.random((o,o))).resize((N,N),Image.BICUBIC))/o**.5*2.2
    n=(n-n.min())/(n.max()-n.min()); cr=np.zeros((N,N))
    for _ in range(26): q=g.random()*6.283; e=g.random()**.5*r*.9; R=r*(.03+.13*g.random()**2.5); k,uu,vv=disc((c[0]+e*math.cos(q),c[1]+e*math.sin(q)),R); cr+=np.exp(-((k-1)/.16)**2)*(uu+vv)*-.16-np.clip(1-k,0,1)*.16
    l=np.clip((.34+.62*n+cr)*np.clip(1.15-d**4*.75,0,1),0,1); return np.dstack([l[...,None]**1.25*np.array([1,.13,.09])+np.clip(l-.7,0,1)[...,None]*np.array([0,.5,.4]),np.clip((1-d)*r*N/1.5,0,1)])
def build(id):
    if id=='crowns': a=face('widow',(.5,.36,.62),tored=True); a[...,3]*=1-np.clip((-.06-xx)/.08,0,1)*np.clip((-.30-yy)/.10,0,1); return soft(a)
    if id=='glass': m=Image.open(A+'faces/mask_calm.webp').convert('RGBA'); o=Image.new('RGBA',(N,N)); h=int(N*.98); w=int(m.width*h/m.height); m=m.resize((w,h),Image.LANCZOS); o.paste(m,((N-w)//2,(N-h)//2)); a=F(o).copy(); l=a[...,:3].mean(-1,keepdims=True); a[...,:3]=np.clip(a[...,:3]*1.35+l*.25,0,1); return shards(a*np.array([1,1,1,1]),(.13,-.14),60,.085,5)
    if id=='legion':
        o=np.zeros((N,N,4)); L=[('unlit',(.46,.45,.42)),('sixfold',(.52,.5,.42)),('penitent',(.45,.46,.4)),('bellwarden',(.52,.5,.42)),('hunter',(.47,.42,.44)),('unlit',(.46,.45,.42)),('penitent',(.45,.46,.4)),('sixfold',(.52,.5,.42)),('bellwarden',(.52,.5,.42))]
        for i,(s,dx,dy) in enumerate(((.36,-.34,-.27),(.36,-.04,-.33),(.36,.28,-.28),(.44,-.2,-.12),(.44,.18,-.13),(.5,-.36,.08),(.5,.37,.09),(.58,-.13,.16),(.62,.18,.24))):
            a=face(*L[i],mirror=i%2==1); e=np.clip((.5-rr)/.13,0,1); a[...,3]*=e; a[...,:3]*=.45+.55*(i/8); sh=a.copy(); sh[...,:3]=0; o=over(over(o,move(sh,s*1.16,dx,dy)),move(a,s,dx,dy))
        return soft(o)
    if id=='powder':
        a=face('unlit',(.46,.47,.52)); g=np.clip(1-rr/.36,0,1)[...,None]; core=np.dstack([g**.5*np.array([1,.16,.05])+g**2.2*np.array([.2,.7,.35]),np.clip(g*3,0,1)]); return shards(a,(0,.04),54,.15,12,core)
    if id=='gallop': 
        a=face('hunter',(.45,.44,.56),mirror=True); a[...,3]*=np.clip((.42-np.hypot(xx*1.35,yy*.95))/.07,0,1); a=move(a,1.12,.15,.0); o=np.zeros((N,N,4)); r=np.random.default_rng(4); w=.45+.55*r.random(N//7+1).repeat(7)[:N]
        for i in range(30,0,-1): q=np.roll(a,-int(i*N*.017),1); q[:,N-int(i*N*.017):]=0; k=.93**i; l=q[...,:3].max(-1,keepdims=True); q=np.dstack([l*np.array([1,.07,.07])*(.35+.65*k),q[...,3]*.34*k*w[:,None]]); o=over(o,q)
        return soft(over(o,a),.46,.5)
    if id=='hubris': return soft(face('wing',(.5,.42,.7)))
    if id=='titans':
        a=face('herald',(.5,.42,.62)); o=soft(a,.44,.5); o[...,:3]*=np.clip(1.15-(yy+.1)*1.5,0,1)[...,None]; h=I(np.zeros((N,N,4))); d=ImageDraw.Draw(h); r=np.random.default_rng(3); q=[(0,N)]+[(x,N*(.8+.0004*0+.05*math.sin(x/90)+.012*r.random())) for x in range(0,N+12,12)]+[(N,N)]; d.polygon(q,fill=(4,2,3,255)); x,y=N*.33,N*.83
        d.polygon([(x-17,y+14),(x-9,y-34),(x,y-42),(x+9,y-34),(x+19,y+14)],fill=(4,2,3,255)); d.ellipse((x-8,y-58,x+8,y-40),fill=(4,2,3,255)); d.polygon([(x-14,y-50),(x+14,y-50),(x+6,y-55),(x+4,y-64),(x-4,y-64),(x-6,y-55)],fill=(4,2,3,255)); d.line((x+6,y-26,x+34,y-52),fill=(4,2,3,255),width=5); g=np.clip(1-np.abs(yy-.3)/.13,0,1)**1.5*np.clip(1-np.abs(xx+.17)/.42,0,1); o=over(o,np.dstack([np.full((N,N),.95),np.full((N,N),.12),np.full((N,N),.06),g*.8])); return over(o,F(h.resize((N,N))))
    if id=='omenist': return soft(over(moon(.43,(0,-.02)),np.roll(lone(face('moths',(.49,.50,.80)),.24,.09),int(.04*N),0)),.45,.5)
    if id=='avarice':   # two coins for the ferryman, in sockets that were already empty
        B=(.5,.47,.62); a=soft(face('choir',B)); L,R=spot(0,B,(.425,.428)),spot(0,B,(.588,.418)); a=over(a,tears([(L[0]-.02,L[1]+.05,.2,.006),(L[0]+.03,L[1]+.06,.11,.005),(R[0]+.01,R[1]+.05,.24,.007)],2)); return over(over(a,coin(L,.082,1)),coin(R,.079,2,-.2))
    if id=='witch':
        B=(.47,.47,.6); a=soft(face('verdigris',B,tored=True)); L,R=spot(0,B,(.358,.447)),spot(0,B,(.54,.385)); a=over(a,tears([(L[0],L[1]+.07,.17,.006),(R[0]-.02,R[1]+.07,.2,.006),(R[0]+.04,R[1]+.06,.1,.005)],3)); return over(over(a,watch(L,.098,.12,-1.0,.35)),watch(R,.104,.12,2.2,-.5))
    if id=='martyr' or id=='rq_s5':
        B=(.545,.43,.62); a=soft(face('count',B)); c=spot(0,B,(.56,.42)); g=np.random.default_rng(7); K=[]
        for t in (-172,-152,-133,-114,-94,-75,-56,-37,-17): q=math.radians(t+g.normal(0,3)); K.append((c[0]+.165*math.cos(q),c[1]+.02+.225*math.sin(q),q,.15+.05*g.random()))
        K+=[(c[0]-.045,c[1]-.12,math.radians(-118),.17),(c[0]+.06,c[1]-.13,math.radians(-68),.19)]
        a=over(a,layer(lambda D,P,W:[nail(D,P,W,*k) for k in K])); return over(a,tears([(k[0],k[1],.05+.13*g.random(),.0055) for k in K if k[1]<c[1]-.05],5))
    if id=='thirst':   # the mouth that is never full
        m=Image.open(A+'faces/mask_gape.webp').convert('RGBA'); s=560; m=m.crop((320-s//2,322,320+s//2,322+s)).resize((N,N),Image.LANCZOS); a=F(m).copy(); a[...,:3]=np.clip(a[...,:3]*1.35,0,1); Y=lambda y:(y-322)/s-.5; l=a[...,:3].max(-1); top=Y(668)+.006*np.sin(xx*40)
        half=np.interp(yy,[Y(560),Y(640),Y(700),Y(757),Y(800)],[.25,.225,.18,.115,.0]); ins=np.clip((half-np.abs(xx))/.012,0,1); void=np.clip((.16-l)/.08,0,1)*ins; deep=np.clip((yy-top)/.004,0,1)*void; f=np.exp(-((yy-top)/.007)**2)*void; w=np.random.default_rng(2).normal(0,1,(N//24,N//8)); w=F(I(w*.2+.5).resize((N,N),Image.BICUBIC))
        col=np.array([.42,.004,.016])*(.55+.9*w)[...,None]+np.clip(w-.72,0,1)[...,None]*np.array([1.6,.5,.5]); a[...,:3]=a[...,:3]*(1-deep[...,None])+col*deep[...,None]+f[...,None]*np.array([.6,.1,.1])*.7
        T=[(-.215,Y(577),.15,.006),(-.14,Y(600),.21,.007),(-.055,Y(612),.16,.006),(.0,Y(570),.22,.009),(.07,Y(612),.2,.006),(.14,Y(625),.19,.007),(.2,Y(575),.13,.006),(-.02,Y(770),.13,.008),(-.1,Y(765),.09,.006),(.09,Y(768),.11,.007)]; return soft(over(a,tears(T,8)),.46,.5)
    if id=='scholar':   # everything that has read it is still reading
        g=np.random.default_rng(21); src=Image.open(A+'faces/mask_gape.webp').convert('RGBA'); e=[src.crop((133,333,261,425)),src.crop((381,333,509,425))]
        o=np.zeros((N,N,4)); P=[]
        while len(P)<17:
            x,y=g.uniform(-.44,.44,2); q=.034+.03*g.random()
            if np.hypot(x/.25,(y-.04)/.37)>1.0+q and all(math.hypot(x-a_,y-b_)>(q+c_)*1.35 for a_,b_,c_ in P): P.append((x,y,q))
        for k,(x,y,q) in enumerate(P):
            w=int(q*N*3.0); h=int(w*.72); im=e[k%2].resize((w,h),Image.LANCZOS).rotate(float(g.normal(0,9)),Image.BICUBIC); im=F(im).copy(); yy_,xx_=np.mgrid[0:h,0:w]; f=np.hypot(xx_/w*2-1,(yy_/h*2-1)); im[...,3]*=np.clip((1-f)/.3,0,1); im[...,:3]=np.clip(im[...,:3]*1.3,0,1); L=np.zeros((N,N,4)); a0,b0=min(max(int((x+.5)*N-w/2),0),N-w),min(max(int((y+.5)*N-h/2),0),N-h); L[b0:b0+h,a0:a0+w]=im; o=over(o,L)
        f=lone(face('sixfold',(.51,.52,.52)),.36,.10); return over(o,f)
    if id=='eclipse':   # it stands where the sun was
        d,u,v=disc((0,-.06),.36); t=np.arctan2(v,u); g=np.random.default_rng(6); ray=np.interp(t,np.linspace(-math.pi,math.pi,181),np.r_[(q:=g.random(180)**3),q[:1]]); c=np.exp(-np.clip(d-1,0,9)/(.05+.30*ray))*(d>=1)+np.exp(-((d-1.005)/.018)**2); o=np.dstack([np.clip(c[...,None]*np.array([1.25,.42,.22]),0,1),np.clip(c+(d<1),0,1)])
        return soft(over(o,lone(face('stag',(.52,.53,.74)),.42,.10)),.45,.5)
    if id=='beggar': return soft(face('horn',(.49,.42,.72)))
    if id=='borrowed':   # it is running out of him
        B=(.55,.45,.62); a=soft(face('bishop',B)); g=np.random.default_rng(9); n=F(I(g.random((N//14,N//14))).resize((N,N),Image.BICUBIC)); e=xx*1.0-yy*.35+.22*(n-.5); keep=np.clip((.055-e)/.02,0,1); o=a.copy(); o[...,3]*=keep; q=3; P=a[::q,::q]; H=P.shape[0]; O=np.zeros((N,N,4))
        for y in range(H):
            for x in range(H):
                k=e[y*q,x*q]
                if P[y,x,3]<.3 or k<.02 or P[y,x,:3].max()<.05: continue
                f=min(1,(k-.02)/.42)
                if g.random()>(1-f)**1.7*.95: continue
                X_=int(x*q+N*f*(.05+.26*g.random())); Y_=int(y*q-N*f*(.02+.17*g.random())); z=q if g.random()<.45 else q-1
                if 0<=X_<N-q and 0<=Y_<N-q: O[Y_:Y_+z,X_:X_+z]=np.r_[np.clip(P[y,x,:3]*1.25,0,1),1]
        return over(O,o)
def lone(a,r,f): a=a.copy(); a[...,3]*=np.clip((r+f-np.hypot(xx,yy*.92))/f,0,1); return a
WALL=dict(crowns='throne',glass='ossuary',legion='hangedwood',powder='iron',gallop='coven',thirst='cloister',avarice='monastery',martyr='cathedral',witch='coven',omenist='hangedwood',hubris='throne',scholar='ossuary',eclipse='iron',titans='cathedral',beggar='cloister',borrowed='monastery')
if 'rq_s5' in sys.argv[2:]:   # the fifth sign of the 777: the nailed one, a head and nothing around it
    a=build('rq_s5'); a[...,3]*=np.clip((.4-np.hypot(xx*1.18+.01,(yy+.06)*.93))/.07,0,1); lo=np.clip((yy-.2)/.16,0,1); a[...,3]*=1-lo; a[...,:3]=np.clip(a[...,:3]*1.12,0,1); I(a).crop((40,10,N-40,N-70)).resize((256,256),Image.LANCZOS).save(f'{out}/rq_s5.webp',quality=86,method=6); sys.exit()
for n,(id,w) in enumerate(WALL.items()):
    if sys.argv[2:] and id not in sys.argv[2:]: continue
    a=build(id); W=Image.open(f'{A}skins/wall_{w}.webp').convert('RGB'); h=W.height; k=int(h*.62); x0=int((W.width-k)*(n*.137%1)); W=F(W.crop((x0,h//6,x0+k,h//6+k)).resize((N,N),Image.LANCZOS)).max(-1)[...,None]; hal=np.clip(1-rr/.66,0,1)[...,None]
    bg=np.array([.022,.008,.01])+hal**1.5*np.array([.30,.016,.022])+W*np.array([.34,.05,.05])*(.2+hal*.7); al=a[...,3:]; bg*=1-.8*F(I(al[...,0]).filter(ImageFilter.GaussianBlur(20)))[...,None]
    o=bg*(1-al)+np.clip(a[...,:3],0,1)*al; o=o+F(I(np.clip(o-.55,0,1)).filter(ImageFilter.GaussianBlur(11)))*.35; o+=np.random.default_rng(n).normal(0,.018,(N,N,1)); I(o).resize((PX,PX),Image.LANCZOS).save(f'{out}/{id}.webp',quality=84,method=6)
