# python -I summons.py <raw> <out sheet dir> [ids] : draws the madness over summons.mjs pictures. Two frames of each coat: a (it holds) and b (it does not).
import sys,json,math,os,numpy as np; from PIL import Image,ImageDraw,ImageFilter
raw,out=sys.argv[1:3]; M=json.load(open(f'{raw}/marks.json')); N=900; PX=400; HERE=os.path.dirname(os.path.abspath(__file__)); WALL=HERE+'/../../src/assets/skins/wall_%s.webp'
# id: (wall behind, where on it, frame in units of the eye-to-mouth distance, ink of the wall, light of the eyes)
CFG=dict(bare=('iron',.30,5.4,(150,30,26),(255,60,40)),ash=('cathedral',.62,5.2,(150,142,134),(240,236,226)),moss=('hangedwood',.35,5.2,(92,112,60),(190,220,90)),butcher=('cloister',.7,5.4,(150,26,22),(255,70,50)),plague=('ossuary',.25,6.2,(120,110,132),(255,160,60)),
 widow=('throne',.4,5.6,(116,84,150),(214,170,255)),rope=('hangedwood',.72,5.2,(150,112,60),(245,232,200)),sexton=('monastery',.3,6.4,(176,120,48),(255,176,70)),tithe=('ossuary',.7,6.4,(170,146,96),(255,120,50)),murder=('coven',.3,6.6,(96,96,140),(255,50,40)),
 saint=('monastery',.72,6.4,(196,144,56),(255,206,110)),morning=('coven',.66,9.5,(190,24,24),(255,40,30)),forest=('cloister',.28,9.2,(190,64,26),(255,96,36)))
im=lambda k,m=None:Image.fromarray((np.clip(k,0,1)*255).astype('uint8'),m); blur=lambda k,r:np.asarray(im(k).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
class Ink:   # strokes of a shaking hand, on their own layer
    def __init__(s,seed): s.r=np.random.default_rng(seed); s.L=Image.new('L',(N,N)); s.d=ImageDraw.Draw(s.L)
    def line(s,P,w=5,j=5,v=255,taper=True):
        P=np.array(P,float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; n=max(6,int(L[-1]/5)); t=np.linspace(0,L[-1],n); x=np.interp(t,L,P[:,0]); y=np.interp(t,L,P[:,1]); k=np.array([.25,.5,.25])
        nx,ny=(np.convolve(np.pad(s.r.normal(0,j,n),1,'edge'),k,'valid') for _ in 'xy')
        for i in range(n): q=w*(.55+.45*math.sin(math.pi*min(1,(i+1)/n*1.05)) if taper else 1)*s.r.uniform(.6,1.15)/2; s.d.ellipse((x[i]+nx[i]-q,y[i]+ny[i]-q,x[i]+nx[i]+q,y[i]+ny[i]+q),fill=v); i and s.d.line((x[i-1]+nx[i-1],y[i-1]+ny[i-1],x[i]+nx[i],y[i]+ny[i]),fill=v,width=max(1,int(q*1.7)))
    def scrub(s,c,rx,ry,turns=7,w=4,v=255):
        a=np.linspace(0,turns*2*math.pi,turns*22); k=s.r.uniform(.35,1.1,turns+2); R=np.interp(a,np.linspace(0,a[-1],turns+2),k); s.line(np.c_[c[0]+np.cos(a)*rx*R,c[1]+np.sin(a*1.03)*ry*R],w,rx*.05,v,False)
    def a(s,b=0): q=s.L.filter(ImageFilter.GaussianBlur(float(b))) if b else s.L; return (np.asarray(q).astype(float)/255)[...,None]
def draw(id,b):
    wall,wx,F,ink,eye=CFG[id]; m={k:np.array(v) for k,v in M[id].items()}; seed=sum(map(ord,id))*7; E=[m['eyeL'],m['eyeR']]; mid=(E[0]+E[1])/2; mo=mid+(m['mouth']-mid)*.86; dn=mo-mid; U=np.hypot(*dn); dn=dn/U; rt=np.array([-dn[1],dn[0]]); rt=rt*np.sign(rt[0]); at=lambda x,y:mid+rt*x*U+dn*y*U   # face frame: x to the right, y down; the mouth is at (0,1)
    S=lambda k:max(1.5,k*U); A,B=(np.asarray(Image.open(f'{raw}/{id}_{k}.png').convert('RGB')).astype(float)/255 for k in (0,1)); lift=dict(plague=2.3,morning=1.5,forest=1.5,murder=1.3).get(id,1); al=np.clip(1-(B-A).mean(-1),0,1); al[al<.04]=0; yy,xx=np.mgrid[0:N,0:N]
    # the body: noir, only what is warm and saturated keeps a colour
    A=1-(1-np.clip(A,0,1))**lift; l=A@[.3,.59,.11]; sat=np.clip((A.max(-1)-A.min(-1))/(A.max(-1)+.02)*1.5-.55,0,1)[...,None]; skin=np.clip((l-.45)*4,0,1)[...,None]*np.clip(1-np.hypot(xx-mid[0],yy-mid[1])/(U*2.6),0,1)[...,None]
    c=l[...,None]*np.array([.95,.93,.92])*(1-sat*.75)+A*sat*.75; c=np.clip((c-.02)*1.25,0,1)**1.35; c=c*(1-skin*.45)+skin*.45*l[...,None]*np.array([.62,.66,.62])
    r=np.random.default_rng(seed+b); blot=blur(r.random((N//18,N//18)),0); blot=np.asarray(im(blot).resize((N,N),Image.BICUBIC)).astype(float)/255; c*=(1-skin*.55*np.clip(blot*2.2-.7,0,1)[...,None])            # bruises
    neck=np.clip(((xx-mid[0])*dn[0]+(yy-mid[1])*dn[1])/U-1.75,0,1)[...,None]; c*=1-neck*.72*np.clip(l*2.2,0,1)[...,None]   # below the chin it sinks into the dark
    # it cannot keep still: echoes of the head thrown to the sides
    body=np.dstack([c*al[...,None],al]); P=im(body,'RGBA'); acc=body.copy(); wide=.5 if b else .22
    for q in range(1,6 if b else 4):
        for sg in (-1,1): G=np.asarray(P.rotate(sg*q*(3.4 if b else 1.7),center=tuple(m['chin']),translate=(sg*q*U*wide*.5,-q*U*.03),resample=Image.BILINEAR)).astype(float)/255; acc=np.maximum(acc,G*(.5-.075*q))
    c,al=acc[...,:3],acc[...,3]; al=np.maximum(al,body[...,3]); c=np.where(body[...,3:]>.5,np.maximum(body[...,:3],c*.55),c)
    # the wall behind: what the patients of that place draw
    W=Image.open(WALL%wall).convert('RGB'); h=W.height; x0=int((W.width-h)*wx); w=np.asarray(W.crop((x0,0,x0+h,h)).resize((N,N),Image.LANCZOS)).astype(float)/255; ci=np.array(ink)/255; hal=np.clip(1-np.hypot(xx-mid[0],yy-mid[1])/(U*F*.62),0,1)[...,None]
    bg=(w[...,:1]*ci*.62+w[...,1:2]*np.array([.62,.05,.04])*.8+(w[...,2:3]*np.array([.8,.1,.06])*.8 if b else 0))*(.45+.9*hal)+ci*.09*hal**2; c=bg*(1-al[...,None])+c
    dark,lite,red=Ink(seed+1+b),Ink(seed+2+b),Ink(seed+3+b); g=np.zeros((N,N,3)); ec=np.array(eye)/255; W_=1.35 if b else 1
    def glow(p,k,col=ec,pin=.05):
        nonlocal g; d=np.hypot(xx-p[0],yy-p[1]); g+=(np.clip(1-d/S(pin*W_),0,1)[...,None]*3+np.exp(-(d/S(k*.55*W_))**2)[...,None]*.75+np.exp(-(d/S(k*1.7*W_))**2)[...,None]*.28)*col
    def grin(w,lift=.42,th=.10,y=1.0,st=9):   # a mouth drawn on by somebody else: one torn black line, stitched
        x=np.linspace(-w,w,40)*W_; Y=y-lift*(np.abs(x)/w)**2*W_; 
        for k in range(4 if b else 3): dark.line([at(a,q+(k-1)*.035*(3 if b else 1)) for a,q in zip(x,Y)],S(th*(1.5 if b else 1)),S(.018))
        for a in np.linspace(-w*.92,w*.92,st)*W_: q=y-lift*(abs(a)/w)**2*W_; e=dark.r.uniform(.09,.2)*W_; lite.line([at(a-.03,q-e),at(a+dark.r.uniform(-.05,.05),q+e)],S(.028),S(.012),210)
    def tears(col,L=1.2,n=3,w=.045):
        for e in E:
            for k in range(n): x=red.r.uniform(-.12,.12); q=e+rt*x*U; col.line([q,q+dn*U*L*red.r.uniform(.5,1.1)*W_+rt*U*red.r.uniform(-.06,.06)],S(w*red.r.uniform(.6,1.3)),S(.012))
    def out_(k=8,s=1):
        for e in E: dark.scrub(e,S(.27*s*W_),S(.2*s*W_),k,S(.045)); 
    E_=[e.copy() for e in E]
    if id=='bare': out_(11,1.1); lite.scrub(E[0],S(.3),S(.24),4,S(.018),150); lite.scrub(E[1],S(.3),S(.24),4,S(.018),150); [glow(e,.2) for e in E]; grin(.72)
    if id=='ash':
        out_(6); [glow(e,.13,pin=.035) for e in E]
        for k in range(26 if b else 16): dark.line([at(-.6+dark.r.uniform(-.1,.1),.72+k*.02),at(.6+dark.r.uniform(-.1,.1),.74+k*.022)],S(.05),S(.03),210)      # the mouth has been rubbed out
        dark.line([at(0,-1.0),at(.03,-.18)],S(.15),S(.03)); dark.line([at(-.3,-.7),at(.32,-.66)],S(.13),S(.03)); tears(lite,1.5,2,.02)
    if id=='moss':
        out_(8,1.15); [glow(e,.16) for e in E]
        def root(p,a,L,w,d=0):
            q=[p]; 
            for _ in range(6): a+=dark.r.normal(0,.3); q.append(q[-1]+np.array([math.cos(a),math.sin(a)])*L/6)
            dark.line(q,w,w*.2); lite.line([z+np.array([-w*.22,-w*.22]) for z in q],max(1.5,w*.22),w*.1,120)
            if d<3:
                for k in (2,4,5): root(q[k],a+dark.r.choice([-1,1])*dark.r.uniform(.4,1),L*.55,w*.55,d+1)
        for e in E:
            for k in range(5 if b else 3): root(e,dark.r.uniform(-math.pi,math.pi),S(1.15*W_),S(.075),0)
        root(at(0,1),1.3,S(1),S(.09)); root(at(.1,1),2.1,S(1),S(.09))
    if id=='butcher':
        dark.line([E[0]-rt*S(.3)-dn*S(.24),E[0]+rt*S(.3)+dn*S(.24)],S(.09),S(.02)); dark.line([E[0]+rt*S(.3)-dn*S(.24),E[0]-rt*S(.3)+dn*S(.24)],S(.09),S(.02)); dark.scrub(E[1],S(.26),S(.2),7,S(.05)); glow(E[1],.24); grin(.8,.5,.13,st=5)
        for k in range(16 if b else 9): x=red.r.uniform(-.55,.55); red.line([at(x,1.0-.4*x*x),at(x+red.r.uniform(-.05,.05),1.2+red.r.uniform(.1,1.3)*W_)],S(.075),S(.015))
        for k in range(70): a=red.r.uniform(0,6.28); R=red.r.exponential(.8)+.3; q=at(math.cos(a)*R,.9+math.sin(a)*R); v=np.array([math.cos(a),math.sin(a)*1.2]); red.line([q,q+v*S(red.r.exponential(.09)+.01)],max(2,U*min(.06,red.r.exponential(.018)+.008)),1.5)
    if id=='plague':
        [glow(e,.24) for e in E]
        for k in range(26 if b else 12): a=lite.r.uniform(0,6.28); R=lite.r.uniform(1.2,2.6); q=at(math.cos(a)*R,-.1+math.sin(a)*R*.9); z=lite.r.uniform(.5,1); dark.scrub(q,S(.15*z),S(.1*z),4,S(.05)); glow(q,.07*z,pin=.028)       # everything he treated looks out of him
        for k in range(7): x=k/6; q=E[0]*(1-x)+(E[0]+np.array([-U*2.0,U*.75]))*x; lite.line([q+np.array([-4,-U*.12]),q+np.array([4,U*.12])],S(.025),2,170)
    if id=='widow':
        for e in (at(-.42,-.02),at(.42,-.02)): glow(e,.22,pin=.045)
        x=np.linspace(-.85,.85,60)*W_; Y=1.05-.55*(x/.85)**2
        for k in range(2): lite.line([at(a,q+k*.05) for a,q in zip(x,Y)],S(.04),S(.02),235)
        for a in np.linspace(-.8,.8,15)*W_: q=1.05-.55*(a/.85)**2; lite.line([at(a,q-.1),at(a,q+.13)],S(.022),S(.01),220)
        tears(red,1.5,2,.04)
    if id=='rope':
        for e in E: dark.scrub(e,S(.3),S(.24),8,S(.05)); d=np.hypot(xx-e[0],yy-e[1])[...,None]/S(.17*W_); k=np.clip((1-d)*8,0,1); c=c*(1-k)+k*np.array([.86,.82,.72])*(1.05-.5*d); k=np.clip((1-np.hypot(xx-e[0]-S(.02),yy-e[1]+S(.04))[...,None]/S(.035))*6,0,1); c*=1-k; [red.line([e+np.array([math.cos(a),math.sin(a)])*S(.17*W_),e+np.array([math.cos(a+.3),math.sin(a+.3)])*S(.08)],S(.016),2) for a in np.linspace(0,6,9)]
        dark.scrub(at(0,1.02),S(.26),S(.17*W_),7,S(.08)); T=[at(0,1.05),at(.05,1.35),at(-.02,1.3+.6*W_)]; dark.line(T,S(.2),S(.012),taper=False); red.line([at(-.02,1.1),at(.03,1.35),at(-.04,1.2+.55*W_)],S(.05),S(.01),150)
    if id=='sexton':
        out_(8)
        for e in E: glow(e-dn*S(.12),.3); d=np.clip(1-np.hypot((xx-e[0])*1.0,(yy-e[1]+S(.2))*.42)/S(.095*W_),0,1)[...,None]; g+=d**.7*np.array([2.4,1.5,.5])
        for e in E:
            for k in range(4): x=lite.r.uniform(-.2,.2); lite.line([e+rt*x*U+dn*S(.12),e+rt*x*U+dn*S(lite.r.uniform(.5,1.5)*W_)],S(.07),S(.008),205)
        grin(.62,.3,st=6)
    if id=='tithe':
        out_(9); [glow(e,.2) for e in E]
        for row in range(5):
            for col in range(4):
                o=np.array([-.78+col*.44,-.95+row*.5]); 
                if abs(o[1])<.2: continue
                for k in range(4): dark.line([at(o[0]+k*.075,o[1]),at(o[0]+k*.075+.01,o[1]+.27)],S(.034),S(.008))
                dark.line([at(o[0]-.06,o[1]+.22),at(o[0]+.3,o[1]+.04)],S(.034),S(.008))
        grin(.7,.35)
    if id=='murder':
        for e in E: dark.scrub(e,S(.36),S(.3),13,S(.07)); 
        [glow(e,.09,pin=.03) for e in E]; tears(red,1.7,4,.05)
        for k in range(15 if b else 9): a=dark.r.uniform(3.3,6.1); R=dark.r.uniform(2.0,3.4); q=at(math.cos(a)*R,math.sin(a)*R*.85); z=S(dark.r.uniform(.22,.5)); t=dark.r.uniform(-.4,.4); [dark.line([q,q+np.array([sg*z*.6,-z*(.45+t)]),q+np.array([sg*z*1.25,z*(.1+t)])],z*.24,z*.04) for sg in (-1,1)]; glow(q,.03,pin=.018)
        grin(.5,.18,st=0)
    if id=='saint':
        for e in E: dark.scrub(e,S(.24),S(.2),7,S(.05)); q=e+(e-mid)*1.4-dn*S(.75); dark.line([e,q],S(.13),S(.004),taper=False); lite.line([e-rt*S(.03),q-rt*S(.03)],S(.035),S(.004),230,False); lite.scrub(q,S(.13),S(.06),5,S(.05),240); glow(e,.1,pin=.03)
        q=at(0,-.55); tears(red,2.0,4,.05); tears(lite,1.1,1,.03); grin(.6,.4,st=7)
    if id=='morning':
        for k in range(18): a=k/18*6.28; q=at(math.cos(a)*2.15,-.35+math.sin(a)*2.15); dark.scrub(q,S(.26),S(.14),5,S(.05)); lite.line([q+np.array([math.cos(t)*S(.27),math.sin(t)*S(.15)]) for t in np.linspace(0,6.4,18)],S(.03),S(.008),200); (b or k%2) and glow(q,.13,pin=.05)   # the halo has opened its eyes
        tears(red,2.6,5,.07); [glow(e,.22,pin=.06) for e in E]; grin(.85,.6,.12,st=11)
    if id=='forest':
        [glow(e,.26,pin=.07) for e in E]
        def crack(p,a,L,d=0):
            q=[p]
            for _ in range(7): a+=red.r.normal(0,.42); q.append(q[-1]+np.array([math.cos(a),math.sin(a)])*L/7)
            dark.line(q,S(.07/(1+d*.5)),S(.01)); red.line(q,S(.035/(1+d*.5)),S(.006))
            if d<2: [crack(q[k],a+red.r.choice([-1,1])*.8,L*.55,d+1) for k in (2,4,6)]
        for a in np.linspace(0,6.28,8 if b else 6)[:-1]: crack(at(0,.35),a+.3,S(1.7*W_))
        grin(.7,.45,st=0)
    hot=ec if id=='forest' else np.array([.62,.035,.03]); k=dark.a(1); c*=1-k*.97; k=red.a(1); c=c*(1-k*.92)+k*.92*hot*(1 if id!='forest' else 1.1); 
    if id=='forest': g+=red.a(S(.12))*ec*.8
    k=lite.a(.8)*.8; lc=np.array([.8,.77,.7]) if id not in('widow',) else ec; c=c*(1-k)+k*lc; c=c+np.clip(g,0,4)*(1 if b else .85)
    # the plate itself: scratches, a torn slice, grain
    P=Ink(seed+9+b); 
    for _ in range(16 if b else 9): x,y=P.r.uniform(0,N,2); a=P.r.normal(1.3,.35); L=P.r.uniform(60,520); P.line([(x,y),(x+math.cos(a)*L,y+math.sin(a)*L)],P.r.uniform(1,2.6),1.2,int(P.r.uniform(50,150)))
    c=c+P.a()*.30*(.3+c.mean(-1,keepdims=True)); 
    for _ in range(7 if b else 2): y=int(mid[1]+P.r.uniform(-1.3,1.6)*U); h=int(P.r.uniform(.04,.16)*U)+2; c[max(0,y):y+h]=np.roll(c[max(0,y):y+h],int(P.r.normal(0,.22 if b else .1)*U),1)
    c=c/(1+np.maximum(0,c-.75)*.6); c=np.clip(c+P.r.normal(0,.03,(N,N,1))*(.25+c.mean(-1,keepdims=True)),0,1)
    z=U*F/2; cy=mid+dn*U*(.35 if F<8 else .5)+(0,0); bx=[cy[0]-z,cy[1]-z,cy[0]+z,cy[1]+z]; q=im(c).crop([int(v) for v in bx]).resize((PX,PX),Image.LANCZOS)
    y,x=np.mgrid[0:PX,0:PX]/PX-.5; rr=np.random.default_rng(seed).random(180); an=(np.arctan2(y,x)/6.2832+.5)*180; ed=rr[an.astype(int)%180]*(1-an%1)+rr[(an.astype(int)+1)%180]*(an%1); d=np.maximum(np.abs(x),np.abs(y))*.72+np.hypot(x,y)*.28+ed*.05; a=np.clip((.475-d)/.035,0,1)   # torn out by hand
    return Image.merge('RGBA',(*q.split(),im(a)))
ids=sys.argv[3].split(',') if len(sys.argv)>3 else list(CFG); os.makedirs(out,exist_ok=True)
for i in ids:
    s=Image.new('RGBA',(PX*2,PX)); [s.paste(draw(i,b),(b*PX,0)) for b in (0,1)]; s.save(f'{out}/{i}.webp',quality=74,method=6,alpha_quality=70); print(i,os.path.getsize(f'{out}/{i}.webp')//1024,'KB')
