# Who covered which wall, and with what in his head (books/src/lore/bible.md). Run through madwalls.py.
def filler(ids,hand,extra,n=26,mad=.6,big=.62,hot=1.):
    B=bodies(ids); L=[]
    for i in range(n):
        if i%3!=2 and B: f=B.pop(); L.append(lambda x,y,r,f=f:fig(f,x,y,min(1.7,r*(3.6 if '_body' in f else 2.9)),R.gauss(0,.35),hand,mad=R.uniform(.3,1)*mad*1.6,claim=.33,hot=hot))
        else: L.append(R.choice(extra))
    fill(L)
def monastery():   # Bruno, the bell-ringer: chalk for the names, his forehead for the bell. The rope has rotted
    under(['zombie', 'knight', 'ghost'],'chalk')
    def bell(x,y,s,rot):   # he only ever drew one bell, and it never came out twice the same
        c,q=math.cos(rot),math.sin(rot); f=lambda P:[(x+s*(c*a-q*b),y+s*(q*a+c*b)) for a,b in P]; j=lambda v:v*R.uniform(.85,1.18); L=[(-.12,1),(-.36,j(.86)),(-.44,.4),(-j(.56),-.2),(-j(.92),-.72)]; Rr=[(.92*R.uniform(.9,1.1),-.72),(j(.55),-.2),(.44,.4),(.36,j(.86)),(.12,1)]
        blob(x,y,s*.8,.85,erase=True); line(f(L+[(0,-.9)]+Rr),'chalk',v=.95,rep=4,sh=3+s*4); line(f([(-.9,-.7),(0,-.55),(.9,-.72)]),'chalk',v=.8,rep=3); line(f([(0,1),(R.gauss(0,.1),1.8),(R.gauss(0,.2),3)]),'chalk',v=.7,rep=2); busy(W/2+x*PX,H-y*PX,s*PX)
    fig('bellwarden',.15,3.15,2.5,-.05,'chalk',1.3,.3,flip=False,claim=.4)
    for i in range(9): a=R.uniform(0,6.28); r0=R.uniform(1.0,1.2); line([(.15+math.cos(a)*r0,3.1+math.sin(a)*r0*.8),(.15+math.cos(a)*(r0+.5),3.1+math.sin(a)*(r0+.5)*.8)],'chalk',v=.6,rep=3)
    fig('choir',-2.35,2.75,1.7,.12,'chalk',1.1,.7,claim=.4); fig('choir',2.75,1.95,1.25,-.3,'chalk',1.,1.3,flip=True,claim=.4)
    bell(-1.35,1.5,.5,.3); bell(1.75,3.4,.55,-.22); bell(-3.7,3.75,.42,-.5); bell(3.75,3.3,.36,.6); bell(.1,1.35,.3,0); bell(-3.6,1.2,.62,.12)
    for x,y in((1.3,2.1),(-1.2,3.75),(3.3,.95)):   # where the forehead went in
        blob(x,y,.2,.75,'ink'); blob(x,y,.09,.9,'hot'); [line([(x,y),(x+math.cos(a)*.3,y+math.sin(a)*.3),(x+math.cos(a+.2)*R.uniform(.4,.8),y+math.sin(a+.2)*R.uniform(.4,.8))],'chalk',wd=1.5,v=.8,rep=1) for a in(R.random()*6.28 for _ in range(9))]; drip(x,y,R.uniform(.5,1.1),3,.7); drip(x+.06,y,.4,2,.6)
    names='TOMAS THE BAKER|ANNA|LITTLE JOST|MATIS|AGNES AND THE BABY|PIETER|OLD WERNER|GRETE|HANNE|THE TWO KASPARS|ILSE|BRAM|SISTER ODILE|LORAN|MARTEN|THE MILLER|THE MILLERS WIFE|JORIS|ELKE|NOBODY KNOWS HIM|LOTTE|DIRK|VEIT|RUTH|WOLF, A DOG|KLARA|EMIL|THE TALL ONE|BRUNO|BRUNO?|SHE HAD NO NAME'.split('|')
    for i,t in enumerate(names): p=free(.12,120); p and write(t,p[1]-len(t)*.035,p[2],R.uniform(.06,.13),R.gauss(0,.16),'chalk',v=R.uniform(.5,.95))
    write('I RANG IT WITH MY HEAD',-1.2,2.12,.15,.05,'chalk',.95); write('WHO IS LAST',2.1,2.95,.17,-.14,'chalk',.9)
    heads(7,0.22,0.42,'chalk')
    filler(['knight','zombie','ghost','goblin'],'chalk',[lambda x,y,r:face(x,y,r*.6,'chalk',.7),lambda x,y,r:bell(x,y,r*.75,R.gauss(0,.4)),lambda x,y,r:eye(x,y,r*.6,'chalk',.5)],38)
    for i in range(7): rub(R.uniform(-4,4),R.uniform(1,4),R.uniform(.3,.7),R.gauss(0,.5),.55)
    for t in('SEVEN AND THEN THEY SLEEP','AGAIN','IT IS NOT LOUD ENOUGH'): p=free(.05); p and write(t,p[1]-.4,p[2],.07,R.gauss(0,.2),'chalk',.6)
    fig('bellwarden',0,3.38,2.75,.04,'chalk',1.2,.15,flip=True,layer='dark')
def ossuary():   # forty who drowned at a door that opened inwards. They draw by touch, all at once, and they knock
    under(['queen', 'mutant', 'demon'],'finger')
    P=[(-4.4,3.5),(-3.4,4.0),(-2.2,3.4),(-2.6,2.2),(-1.5,1.7),(-.6,2.5),(-1.0,3.7),(.4,4.1),(1.5,3.4),(1.0,2.2),(2.1,1.5),(3.1,2.3),(2.6,3.5),(3.7,4.0),(4.5,3.0)]; Q=curve(P,2); n=len(Q)
    for i in range(0,n,5):   # one long back made out of all of them
        a=Q[i]; b=Q[min(n-1,i+4)]; t=(b-a)/max(1e-3,np.hypot(*(b-a))); u=np.array([-t[1],t[0]]); z=PX*(.17+.1*math.sin(i*.021)+R.gauss(0,.018)); A=a+u*z+t*R.gauss(0,6); B=a-u*z+t*R.gauss(0,6); L=[((p[0]-W/2)/PX,(H-p[1])/PX) for p in(A,a+t*5,B)]; line(L,'finger',wd=R.uniform(2,4.5),v=.75,rep=1,sh=2); i%40==0 and busy(a[0],a[1],z*1.1)
    fig('wyrm',.35,3.15,2.6,.1,'finger',1.4,.35,claim=.42); fig('matriarch',-3.35,2.85,1.7,-.2,'finger',1.2,.6);
    x,y=2.55,2.75; line([(x-.42,y-1),(x-.45,y+.7),(x+.4,y+.75),(x+.45,y-1)],'finger',v=.9,rep=5); line([(x+.25,y-.1),(x+.32,y-.16)],'finger',v=1,rep=4); blob(x,y-.1,.5,.9,erase=True,ax=.7); blob(x,y+.1,.09,.9,'hot'); busy(W/2+x*PX,H-y*PX,PX*.6)   # the door
    for i in range(17): a=R.uniform(0,6.28); palm(x+math.cos(a)*R.uniform(.4,.95),y+math.sin(a)*R.uniform(.5,1.15),R.uniform(.12,.21),R.gauss(0,.9),.85)
    for i in range(1,41): p=free(.05,60,y1=4.35); p and write(str(i),p[1],p[2],R.uniform(.08,.3)*(1.7 if i==40 else 1),R.gauss(0,.35),'finger',v=R.uniform(.5,1),wd=R.uniform(2,5))
    write('IT OPENS INWARDS',-2.6,1.35,.2,.06,'finger',1); write('KNOCK BACK',1.15,1.35,.2,-.1,'finger',1); write('IS THAT YOUR HAND',-4.2,1.75,.12,.1,'finger',.8)
    heads(8,0.2,0.42,'finger')
    filler(['mutant','queen','ghost','demon','zombie'],'finger',[lambda x,y,r:palm(x,y,r*.75,R.gauss(0,1)),lambda x,y,r:face(x,y,r*.65,'finger',.5),lambda x,y,r:maw(x,y,r*1.6,'finger',R.gauss(0,.5))],46,.9)
    for i in range(26): p=free(.03,80); p and palm(p[1],p[2],R.uniform(.12,.3),R.gauss(0,1.2),R.uniform(.35,.8))
    for i in range(8): rub(R.uniform(-4,4),R.uniform(1,4),R.uniform(.3,.8),math.pi/2+R.gauss(0,.3),.6)
    fig('wyrm',0,3.38,2.75,-.06,'finger',1.3,.2,flip=True,layer='dark')
def cathedral():   # Otto, the bishop, with soot from the pews. He draws all four hundred, and then he shuts their mouths
    under(['sixfold', 'witch', 'ghost'],'soot')
    fig('bishop',0,3.2,2.5,.06,'soot',1.3,.35,claim=.42)
    for x,y,h in((-3.6,2.1,1.9),(-2.5,2.9,1.5),(-1.7,1.6,1.3),(1.7,1.7,1.4),(2.5,3.0,1.6),(3.65,2.2,2.0)): 
        f=bodies(['sixfold','ghost','witch','widow'],['body']).pop(); fig(f,x,y,h*1.25,R.gauss(0,.12),'soot',1.2,1.1,claim=.3)
        [fire(x+R.uniform(-.4,.4)*h,y-R.uniform(.1,.75)*h,h*R.uniform(.5,1.1),h*R.uniform(.1,.24),.55) for _ in range(R.randint(3,6))]
    fig('sixfold',-1.45,3.65,1.25,.25,'soot',1.1,.7,claim=.38)
    for i in range(24):   # a face, and the lid on it
        p=free(.13,160,y0=.8)
        if p: d,x,y=p; r=min(.3,d*.75); face(x,y,r,'coal',0,0); cross(x,y-.62*r,r*.42,'soot',R.randint(5,14)); R.random()<.5 and blob(x+r*.3,y+.2*r,r*.07,.9,'hot')
    write('QUIET',-.62,1.72,.3,-.05,'coal',1,rep=3,wd=5); write('QUIET',2.0,1.05,.17,.2,'coal',.8,rep=2); write('THEY SANG SO LOUDLY',-4.2,3.85,.13,-.06,'coal',.9); write('FOUR HUNDRED AND ONE',1.75,4.0,.12,.07,'coal',.85); write('WHO IS STILL SINGING',-4.0,.95,.13,.08,'coal',.8)
    heads(3,0.3,0.45,'soot')
    filler(['sixfold','ghost','witch'],'soot',[lambda x,y,r:(maw(x,y,r*1.4,'soot',R.gauss(0,.4)),cross(x,y,r*.6,'coal',12)),lambda x,y,r:snarl(x,y,r*.6,'soot',70)],30,1.2)
    for i in range(34): fire(R.uniform(-4.5,4.5),-.05,R.uniform(.3,1.5),R.uniform(.1,.34),R.uniform(.25,.65))
    for i in range(12): rub(R.uniform(-4,4),R.uniform(1.4,4.2),R.uniform(.4,.9),-math.pi/2+R.gauss(0,.2),.6)
    fig('bishop',0,3.38,2.75,-.05,'soot',1.3,.2,flip=True,layer='dark')
def cloister():   # the Mother of Moths. She draws whoever looked up, in wing-dust, and eats the pupils out of the drawing
    under(['reaper', 'demon', 'knight'],'dust')
    def moth(x,y,s,rot=None):
        rot=R.gauss(0,.8) if rot is None else rot; c,q=math.cos(rot),math.sin(rot); f=lambda P:[(x+s*(c*a-q*b),y+s*(q*a+c*b)) for a,b in P]; o=R.uniform(.7,1.25); lw=R.uniform(.75,1.2); blob(x,y,s*.7,.85,erase=True,ax=1.3)
        for e in(-1,1):
            z=R.uniform(.88,1.1); U=[(0,.1),(e*.4*z,.55*o),(e*1.*z,.75*o),(e*1.08*z,.35),(e*.7*z,.02),(0,-.05)]; D=[(0,-.05),(e*.6*z,-.08),(e*.78*lw,-.5),(e*.42*lw,-.95*lw),(e*.12,-.4)]; line(f(U),'dust',v=.95,rep=3,sh=2+s*4); line(f(D),'dust',v=.9,rep=3,sh=2+s*4); [line(f([(0,0),(e*R.uniform(.5,1),R.uniform(-.4,.7))]),'dust',wd=1.1,v=.5,rep=1) for _ in range(R.randint(4,9))]; line(f([(e*.03,.3),(e*.16,.62),(e*.3,.78)]),'dust',wd=1.4,v=.8,rep=1)
            ex,ey=f([(e*.62*z,.36*o)])[0]; eye(ex,ey,s*R.uniform(.17,.27),'dust',.8,1.,1.2)
        line(f([(0,.32),(.05,0),(-.02,-.55)]),'dust',wd=4,v=.9,rep=3); busy(W/2+x*PX,H-y*PX,s*PX*1.05)
    fig('moths',-.1,3.2,2.5,-.04,'dust',1.4,.4,claim=.42); moth(2.45,3.15,1.0,-.25); moth(-3.35,1.75,.75,.6); moth(3.6,1.5,.5,-.8); moth(-1.6,1.55,.36,2.6); moth(1.55,1.75,.45,.35)
    for f,x,y,h in(('unlit',-2.55,3.15,1.8),):   # the corner of the star map somebody blacked out
        fig(f,x,y,h,.1,'dust',1.1,.5,claim=.4)
    for i in range(17):   # stars, and the sky's answer to them
        p=free(.05,60,y0=2.4,y1=4.4); 
        if p: _,x,y=p; r=R.uniform(.04,.14); [line([(x,y),(x+r*math.cos(a),y+r*math.sin(a))],'dust',wd=1.2,v=.9,rep=1,sh=1) for a in np.linspace(0,6.28,R.randint(5,9))]; R.random()<.4 and blob(x,y,.018,.9,'hot')
    write('LOOK UP',-.5,1.55,.24,.08,'dust',1,rep=2); write('IT TASTES OF STARS',1.9,2.05,.13,-.12,'dust',.9); write('HOLD STILL',-4.3,3.95,.15,.05,'dust',.9); write('ELEVEN YEARS TO COUNT IT',-4.2,1.0,.1,.05,'dust',.8); write('THEY HATCH IN THE QUIET ONES',1.3,1.0,.1,.1,'dust',.8)
    heads(6,0.2,0.4,'dust')
    filler(['reaper','demon','knight','witch'],'dust',[lambda x,y,r:moth(x,y,r*.85),lambda x,y,r:eye(x,y,r*.75,'dust',0,1,1.9),lambda x,y,r:(face(x,y,r*.65,'dust',0),blob(x-r*.2,y+r*.12,r*.16,1,erase=True),blob(x+r*.2,y+r*.12,r*.16,1,erase=True))],44)
    for i in range(30): p=free(.03,60); p and [blob(p[1]+R.gauss(0,.05),p[2]+R.gauss(0,.05),R.uniform(.012,.03),.7) for _ in range(R.randint(4,15))]   # eggs
    fig('moths',0,3.38,2.75,.05,'dust',1.3,.2,flip=True,layer='dark')
def hangedwood():   # the Veiled Widow, in thread. He came home in two bags; she keeps putting him together, and it is never him
    under(['widow', 'stag', 'hunter'],'thread')
    def rope(x,y,l): line([(x+R.gauss(0,.02),y+l*i/5) for i in range(6)],'thread',wd=2.4,v=.8,rep=3)
    fig('widow',0,3.1,2.4,.08,'thread',1.4,.4,claim=.42)
    B=bodies(['hunter','knight','duke','count','wing'],['body']); xs=[-3.8,-2.75,-1.75,1.65,2.6,3.7]; R.shuffle(xs)
    for x in xs: h=R.uniform(1.1,1.9); y=R.uniform(2.2,3.3); fig(B.pop(),x,y,h*1.35,R.gauss(0,.2)+(math.pi if R.random()<.3 else 0),'thread',1.2,1.,claim=.3); rope(x+R.gauss(0,.05),y+h*.5,4.6-y-h*.4)
    J=bodies(['hunter','horn','demon','clutch','zombie','count'],['hand','bust','head']); q=[]
    for i in range(9):   # the parts, and the thread between them
        p=free(.16,200,y0=.8)
        if p and J: d,x,y=p; fig(J.pop(),x,y,min(.95,d*2.1),R.uniform(-2,2),'thread',1.1,.6,claim=.36); q.append((x,y))
    for a,b in zip(q,q[1:]):
        m=((a[0]+b[0])/2+R.gauss(0,.3),(a[1]+b[1])/2-R.uniform(.05,.4)); line([a,m,b],'thread',wd=2,v=.95,rep=2,layer='hot'); 
        for t in np.linspace(.04,.96,R.randint(9,18)): x=(1-t)**2*a[0]+2*t*(1-t)*m[0]+t*t*b[0]; y=(1-t)**2*a[1]+2*t*(1-t)*m[1]+t*t*b[1]; z=R.uniform(.03,.07); line([(x-z,y+z),(x+z*.6,y-z)],'thread',wd=1.4,v=.9,rep=1,sh=1)
    write('I DO',-.25,1.65,.3,-.05,'thread',1,rep=3); write('THIS IS NOT HIS HAND',-4.25,1.15,.12,.05,'thread',.9); write('SMALLER BAG',2.3,.95,.12,.1,'thread',.85); write('HE HAD A DIMPLE',1.4,1.5,.11,-.08,'thread',.85); write('ONE HUNDRED AND NINETEEN GUESTS',-4.3,4.1,.1,.03,'thread',.8); write('UNTIL',2.4,4.0,.2,-.1,'thread',.9,rep=2)
    heads(6,0.2,0.4,'thread')
    filler(['widow','stag','hunter','horn'],'thread',[lambda x,y,r:face(x,y,r*.7,'thread',.6),lambda x,y,r:snarl(x,y,r*.7,'thread',90),lambda x,y,r:eye(x,y,r*.6,'thread',.5)],40)
    for i in range(22):   # branches that grew into the picture from above
        x=R.uniform(-4.5,4.5); y=4.5; a=-1.57+R.gauss(0,.6); P=[(x,y)]
        for k in range(R.randint(4,10)): a+=R.gauss(0,.5); x+=.14*math.cos(a); y+=.14*math.sin(a); P.append((x,y)); R.random()<.5 and line([(x,y),(x+R.gauss(0,.14),y+R.gauss(0,.12)),(x+R.gauss(0,.24),y+R.gauss(0,.2))],'thread',wd=1.3,v=.6,rep=1)
        line(P,'thread',wd=R.uniform(2,5),v=.7,rep=2)
    fig('widow',0,3.38,2.75,-.05,'thread',1.3,.2,flip=True,layer='dark')
def foundry():   # Lady Verdigris, in acid. She keeps the smiles. There is a jar for yours
    under(['goblin', 'clutch', 'stalker'],'acid')
    def jar(x,y,s):
        rot=R.gauss(0,.2); c,q=math.cos(rot),math.sin(rot); f=lambda P:[(x+s*(c*a-q*b),y+s*(q*a+c*b)) for a,b in P]; a=R.uniform(.5,.85); h=R.uniform(.7,1.1); blob(x,y,s*.75,.85,erase=True); line(f([(-a*.6,h),(-a*.65,h*.78),(-a,h*.5),(-a*R.uniform(.9,1.1),-h),(a*R.uniform(.9,1.1),-h),(a,h*.5),(a*.65,h*.78),(a*.6,h)]),'acid',v=.9,rep=3,sh=3+s*3); line(f([(-a*.75,h),(0,h*1.06),(a*.75,h),(0,h*.93),(-a*.75,h)]),'acid',v=.9,rep=2); line(f([(-a*.9,h*.3),(0,h*.24),(a*.9,h*.33)]),'acid',wd=1.4,v=.7,rep=2)
        z=R.random(); (maw(x,y-.2*s,s*a*1.5,'acid',rot+R.gauss(0,.4)) if z<.62 else mouth(x,y-.2*s,s*a*.72,'acid',rot+R.gauss(0,.3),1,R.uniform(.2,.9)) if z<.75 else face(x,y-.15*s,s*a*.55,'acid',.6) if z<.9 else palm(x,y-.2*s,s*.5,R.gauss(0,.6))); [blob(x+R.gauss(0,a*s*.4),y+R.uniform(-.8,.2)*s*h,s*R.uniform(.02,.06),.8,'hot') for _ in range(R.randint(2,8))]; line(f([(-a*.6,-h*1.12),(a*.5,-h*1.15)]),'acid',wd=1.4,v=.6,rep=2); busy(W/2+x*PX,H-y*PX,s*PX*1.1)
    fig('verdigris',.05,3.15,2.5,-.06,'acid',1.4,.35,claim=.42); jar(-1.55,1.7,.5); jar(1.6,1.75,.58); jar(-2.6,3.45,.62); jar(2.75,3.3,.5); jar(3.9,2.4,.55); jar(-3.95,2.3,.5)
    fig('stalker',-3.0,1.95,1.6,.2,'acid',1.2,.7,claim=.36); fig('clutch',2.75,1.75,1.5,-.2,'acid',1.2,.7,claim=.38)
    L='PIETER, ASHAMED|THE LAUGHER|FIRST TOOTH|HE THOUGHT I WAS JOKING|POLITE|MOTHERS|NOT REAL|UNDER PROTEST|A PAIR|BEST ONE|WHILE FALLING|BOUGHT|THIS ONE STILL MOVES|YOURS'.split('|')
    fill([(lambda x,y,r:jar(x,y,r*.72))]*9)
    for t in L: p=free(.08,160); p and write(t,p[1]-len(t)*.035,p[2],R.uniform(.07,.12),R.gauss(0,.12),'acid',v=.85)
    write('SMILE',-.45,1.62,.28,.05,'acid',1,rep=2)
    heads(5,0.2,0.38,'acid')
    filler(['goblin','clutch','ork','tyrant'],'acid',[lambda x,y,r:maw(x,y,r*1.5,'acid',R.gauss(0,.5)),lambda x,y,r:jar(x,y,r*.8),lambda x,y,r:face(x,y,r*.6,'acid',.5)],44)
    for i in range(34): x=R.uniform(-4.4,4.4); y=R.uniform(1.2,4.4); drip(x,y,R.uniform(.3,1.7),R.uniform(1.5,5),R.uniform(.3,.7),'hot' if i%3==0 else 'ink')
    fig('verdigris',0,3.38,2.75,.05,'acid',1.3,.2,flip=True,layer='dark')
def throne():   # the Iron Penitent, with a nail. Everyone he ever questioned; a strip of iron over each, and himself forgiven
    under(['ork', 'necro', 'zombie'],'blade')
    fig('penitent',-.1,3.15,2.5,.05,'blade',1.5,.35,claim=.42)
    B=bodies(['zombie','ork','necro','knight','witch','hunter','count'],['head','bust','body']); 
    def strip(x,y,s,a):
        c,q=math.cos(a),math.sin(a); f=lambda P:[(x+s*(c*u-q*v),y+s*(q*u+c*v)) for u,v in P]; h=R.uniform(.13,.22); blob(x,y,s*h*1.1,1,erase=True,ax=2.6); line(f([(-1,h),(1,h*R.uniform(.8,1.2)),(1.02,-h),(-.98,-h*R.uniform(.8,1.2)),(-1,h)]),'blade',v=1,rep=5,sh=2); [line(f([(-1+2*t+R.gauss(0,.03),h),(-1+2*t-.1+R.gauss(0,.05),-h)]),'blade',wd=1.2,v=.6,rep=1,sh=1) for t in np.linspace(.03,.97,R.randint(9,24))]
        for u in(-.85,.85): blob(*f([(u,R.gauss(0,.04))])[0],s*.07,1,erase=True); line([(f([(u,0)])[0][0]+s*.07*math.cos(t),f([(u,0)])[0][1]+s*.07*math.sin(t)) for t in np.linspace(0,6.3,9)],'blade',v=1,rep=2,sh=1)
    for i in range(20):
        p=free(.2,200,y0=.8)
        if not p or not B: break
        d,x,y=p; r=min(.75,d*1.05); fig(B.pop(),x,y,r*2.1,R.gauss(0,.2),'blade',1.2,.8,claim=.4); R.random()<.75 and strip(x+R.gauss(0,r*.1),y+r*R.uniform(.1,.45),r*R.uniform(.45,.8),R.gauss(0,.3))
    write('I FORGIVE ME',-1.15,1.7,.2,-.04,'nail',1,rep=2); write('HE SAID IT WAS HIM',-4.2,4.0,.12,.05,'nail',.9); write('SHE SAID IT WAS HIM',1.7,4.05,.12,-.06,'nail',.9); write('GUILTY 0',2.5,1.0,.2,.1,'nail',.95,rep=2); write('ASK AGAIN',-4.1,1.0,.18,-.08,'nail',.9); 
    for i in range(16): p=free(.06,100); p and tally(p[1],p[2],R.randint(2,9),R.uniform(.07,.14),'blade')
    heads(4,0.24,0.4,'blade')
    filler(['necro','ork','zombie'],'blade',[lambda x,y,r:face(x,y,r*.7,'nail',.6),lambda x,y,r:eye(x,y,r*.7,'nail',.7)],36)
    for i in range(16): x=R.uniform(-4,4); y=R.uniform(1,4.2); a=R.gauss(.6,.5); l=R.uniform(.3,1); [line([(x+j*.05,y),(x+j*.05+l*math.cos(a),y-l*math.sin(a))],'nail',wd=1.4,v=.85,rep=1,sh=2) for j in range(R.randint(3,5))]
    fig('penitent',0,3.38,2.75,-.05,'blade',1.5,.2,flip=True,layer='dark')
def coven():   # the Last Count. No chalk, no ink: he has licked it into the stone. A dinner, and he remembers every guest by the taste
    under(['tyrant', 'horn', 'duke'],'tongue')
    fig('count',0,3.2,2.45,-.05,'tongue',1.4,.35,claim=.42); T=[(-4.4,1.95),(-2.2,2.12),(-1.2,1.98)]; T2=[(1.2,1.95),(2.4,2.1),(4.4,1.9)]; line(T,'tongue',v=1,rep=4,sh=9); line(T2,'tongue',v=1,rep=4,sh=9)
    G2=['herald','duke','horn','tyrant']; xs=[-3.7,-2.25,2.2,3.65]
    for g,x in zip(G2,xs): fig(g,x,2.95+R.gauss(0,.12),1.55+R.gauss(0,.15),R.gauss(0,.15),'tongue',1.2,.6,claim=.42)
    B=bodies(['count','sixfold','hunter','duke','widow'],['head','bust'])
    for x in(-3.9,-2.95,-1.95,1.7,2.75,3.8):   # what is on the plates
        y=1.5+R.gauss(0,.1); line([(x+.42*math.cos(t),y-.22+.09*math.sin(t)) for t in np.linspace(0,6.3,14)],'tongue',v=.9,rep=2,sh=3); B and fig(B.pop(),x,y+.08,R.uniform(.6,.85),R.gauss(0,.5),'tongue',1.2,.7,claim=.45); [drip(x+R.uniform(-.35,.35),y-.28,R.uniform(.1,.6),3,.7,'hot') for _ in range(R.randint(2,5))]
    write('STILL WARM',-.72,1.66,.19,.05,'tongue',1); write('SALT',-1.5,2.5,.2,.2,'tongue',.8); write('WHO HAS NOT EATEN',1.35,4.05,.13,-.05,'tongue',.85); write('THEY BOUGHT TICKETS',-4.2,4.0,.13,.05,'tongue',.85); write('YOUR CHAIR',2.1,.85,.16,.06,'tongue',.9); write('STONE IS ALSO MEAT',-4.1,.8,.12,.06,'tongue',.8)
    heads(6,0.2,0.4,'tongue')
    filler(['count','duke','horn','tyrant','sixfold'],'tongue',[lambda x,y,r:maw(x,y,r*1.6,'tongue',R.gauss(0,.5)),lambda x,y,r:face(x,y,r*.6,'tongue',.6),lambda x,y,r:eye(x,y,r*.65,'tongue',.6)],44)
    for i in range(26):   # one long lick
        x,y=R.uniform(-4.2,4.2),R.uniform(.8,4.2); a=R.gauss(1.4,.6); l=R.uniform(.3,1.1); line([(x,y),(x+l*.5*math.cos(a)+.05,y+l*.5*math.sin(a)),(x+l*math.cos(a),y+l*math.sin(a))],'tongue',wd=3,v=.32,rep=1,sh=4)
    fig('count',0,3.38,2.75,.05,'tongue',1.3,.2,flip=True,layer='dark')
def vestry():   # the Scarlet Fallen, flayed. It tries on whatever it finds hanging, and draws itself in it
    under(['wing', 'flayed', 'widow'],'coal')
    fig('wing',0,3.15,2.5,.06,'coal',1.3,.4,claim=.42)
    B=bodies(['widow','count','hunter','witch','flayed','sixfold','duke'],['body']); xs=[-3.9,-3.0,-2.05,1.7,2.65,3.7]
    P=[(-4.5,3.95)]+[(x+R.gauss(0,.1),3.95+R.gauss(0,.07)) for x in xs]+[(4.5,4.0)]; line(P,'coal',wd=5,v=.9,rep=3)
    for x in xs:   # skins on hooks: a body with the middle let out
        h=R.uniform(1.6,2.3); y=3.8-h*.55; fig(B.pop(),x,y,h*1.45,R.gauss(0,.1),'coal',1.1,1.5,claim=.32); line([(x,3.95),(x+.09,3.82),(x+.03,3.7),(x-.07,3.76)],'coal',wd=3.5,v=1,rep=3,sh=1)
        for t in np.linspace(.15,.85,R.randint(6,12)): yy=y+h*(.38-.75*t); z=R.uniform(.04,.09); line([(x-z,yy+R.gauss(0,.02)),(x+z,yy+R.gauss(0,.03))],'coal',wd=1.8,v=1,rep=1,sh=1,layer='hot' if R.random()<.4 else 'ink')
        line([(x+R.gauss(0,.02),y+h*.3),(x+R.gauss(0,.04),y),(x+R.gauss(0,.03),y-h*.4)],'coal',v=.95,rep=2)
    write('DOES THIS SUIT ME',-1.35,1.6,.18,-.04,'coal',1,rep=2); write('TOO TIGHT IN THE FACE',-4.3,1.05,.12,.06,'coal',.85); write('SHE BLINKED',2.6,1.3,.13,-.1,'coal',.85); write('LEFT SLEEVE STILL WARM',1.5,.85,.11,.05,'coal',.8); write('MINE CAME OFF IN HEAVEN',-3.0,4.25,.1,.02,'coal',.8)
    heads(6,0.22,0.44,'coal')
    filler(['wing','flayed','widow','hunter'],'coal',[lambda x,y,r:face(x,y,r*.7,'coal',.6),lambda x,y,r:(face(x,y,r*.7,'coal',0,0),cross(x,y,r*.5,'coal',6)),lambda x,y,r:eye(x,y,r*.6,'coal',.6),lambda x,y,r:palm(x,y,r*.7,R.gauss(0,.8))],44)
    for i in range(9): rub(R.uniform(-4,4),R.uniform(1,4),R.uniform(.3,.8),-math.pi/2+R.gauss(0,.3),.5)
    fig('wing',0,3.38,2.75,-.05,'coal',1.3,.2,flip=True,layer='dark')
def iron():   # above the knee, the two of you. Below it, somebody who was here first and was not tall
    under(['demon', 'wing', 'hunter'],'nail')
    fig('mask_grin',0,3.1,2.35,.05,'nail',1.5,.35,claim=.4); fig('mask_calm',-2.75,3.3,1.25,-.25,'nail',1.2,.8,claim=.42); fig('mask_gape',2.8,3.05,1.6,.22,'nail',1.2,.9,claim=.42)
    write('ONE MORE',-.95,1.62,.3,-.03,'nail',1,rep=3,wd=4)
    for t,x,y,s,a in(('ALMOST',-4.2,2.4,.24,.12),('ALMOST',1.35,2.05,.15,-.2),('ALMOST',3.3,1.75,.11,.3),('HALF A FINGER',-2.3,2.15,.14,-.08),('IT CLICKS LIKE THE KETTLE',1.5,4.1,.11,-.03),('THIS IS SAYO. HE IS OURS.',-4.3,4.05,.12,.03),('WE CAN STOP TOMORROW',-4.2,1.6,.12,.05),('SHE NEVER LIES',2.2,2.15,.12,.1),('THE DOOR IS NOT LOCKED',1.9,1.4,.13,-.05)): write(t,x,y,s,a,'nail',.9)
    for i in range(15): p=free(.09,120,y0=1.4); p and tally(p[1]-.2,p[2],R.randint(4,17),R.uniform(.07,.15),'nail')
    for i in range(14):   # the low ones: a child's people, holding hands with something
        x=-4.2+i*.62+R.gauss(0,.12); y=R.uniform(.35,.95); s=R.uniform(.14,.34); line([(x+s*.32*math.cos(t),y+s*(1.1+.34*math.sin(t))) for t in np.linspace(0,6.3,10)],'chalk',v=.8,rep=2,sh=3); line([(x,y+s*.75),(x+R.gauss(0,.02),y-s*.1)],'chalk',v=.8,rep=2); [line([(x,y-s*.1),(x+e*s*.3,y-s*.9)],'chalk',v=.8,rep=1) for e in(-1,1)]; [line([(x,y+s*.45),(x+e*s*R.uniform(.5,.9),y+s*R.uniform(0,.9))],'chalk',v=.8,rep=1) for e in(-1,1)]; [blob(x+e*s*.12,y+s*1.15,s*.05,.9) for e in(-1,1)]; busy(W/2+x*PX,H-y*PX,s*PX)
    i=0; write('WHO',-1.6,.9,.12,.1,'chalk',.8); write('NOT YOUR TURN',1.5,.6,.1,-.06,'chalk',.75)
    heads(6,0.22,0.42,'nail')
    filler(['flayed','demon','wing','stag','tyrant','hunter'],'nail',[lambda x,y,r:eye(x,y,r*.75,'nail',.7),lambda x,y,r:face(x,y,r*.65,'nail',.6),lambda x,y,r:maw(x,y,r*1.5,'nail',R.gauss(0,.5)),lambda x,y,r:palm(x,y,r*.7,R.gauss(0,.8))],46)
    fig('mask_gape',0,3.38,2.75,-.03,'nail',1.6,.15,layer='dark')
def shambles():   # Matthes, who kept the door, until somebody took his hands for it. He draws with his teeth: every hand he ever let in, and not one of them will turn the handle
    under(['zombie','mutant','ghost'],'teeth',5); D=(0.,2.95); dw,dh=.56,.98   # the door: its middle, half its width and height
    def near(x,y): return min(max(x,D[0]-dw),D[0]+dw),min(max(y,D[1]-dh),D[1]+dh)
    def to(x,y): a,b=near(x,y); a=a*.55; b=D[1]+(b-D[1])*.7; return math.atan2(-(a-x),b-y),math.hypot(near(x,y)[0]-x,near(x,y)[1]-y)
    def pr(x,y,s,rot,k=.8,layer='ink',drag=0.,lost=None,solid=0.):   # one print of one hand: never the same hand. rot 0: fingers up. s: its length in metres
        n=int(s*PX*1.9); cx,cy=W/2+x*PX,H-y*PX; X0,Y0=int(cx-n),int(cy-n); yy,xx=np.mgrid[:2*n,:2*n].astype(np.float32); ax,ay=(xx+X0-cx)/(s*PX),-(yy+Y0-cy)/(s*PX); c,q=math.cos(rot),math.sin(rot); m=R.choice([-1,1]); u=(c*ax+q*ay)*m; v=-q*ax+c*ay; w1=noise(2*n,2*n,max(5,n*.3),2)-.5; w2=noise(2*n,2*n,max(5,n*.3),2)-.5; u=u+w1*.05; v=v+w2*.05; T=np.zeros_like(u)
        fat=R.uniform(.82,1.2); lng=R.uniform(.85,1.25); sp=R.uniform(.5,1.7)
        def pad(px,py,rx,ry,a=0.,p=1.):
            du,dv=u-px,v-py; e=np.hypot((du*math.cos(a)+dv*math.sin(a))/rx,(-du*math.sin(a)+dv*math.cos(a))/ry); np.maximum(T,np.clip((1-e)*min(rx,ry)*s*PX/2.2,0,1)*p*(.80+.20*np.clip(e*1.3,0,1)),out=T)
        pad(-.14*fat,-.24,.115*fat,.20,.45,R.uniform(.7,1)); pad(.15*fat,-.22,.095*fat,.23,-.12,R.uniform(.6,1)); [pad((-.17+.115*i)*fat,.035-.018*abs(i-1.2),.068*fat,.075,0,R.uniform(.6,1)) for i in range(4)]; pad(0,-.12,.23*fat,.27,0,R.uniform(.25,.6)+solid*.3); solid and pad(0,-.40,.12*fat,.16,0,.9)
        for i,(bx,by,l,a) in enumerate(((-.18,.09,.36,-.13),(-.06,.12,.42,-.03),(.06,.11,.39,.07),(.17,.07,.30,.2))):
            if lost is not None and i in lost:
                pad(bx*fat,by+.05,.045,.05,0,.9); continue
            t=by; a=a*sp+R.gauss(0,.05); px=bx*fat; b=R.gauss(0,.22)
            q0=R.uniform(.55,.9); pad(px+math.sin(a)*l*lng*.45,t+math.cos(a)*l*lng*.45,.05*fat,l*lng*.52,a+b*.3,q0)
            for j,f in enumerate((.40,.30,.30)):
                h=l*lng*f; pad(px+math.sin(a)*h*.5,t+math.cos(a)*h*.5,.056*fat*(1.05-.07*j),h*.60,a*1,R.uniform(.6,1) if R.random()>.05 else .12); px+=math.sin(a)*h; t+=math.cos(a)*h; a+=b*.6
        a=-.85*R.uniform(.7,1.2); px,py=-.2*fat,-.17; 
        for j,h in enumerate((.17,.15)): pad(px+math.sin(a)*h*.55,py+math.cos(a)*h*.55,.064*fat,h*.62,a,R.uniform(.65,1)); px+=math.sin(a)*h; py+=math.cos(a)*h; a+=.25
        if drag:   # it did not come off the wall, it was pulled off
            Z=np.zeros_like(T); L=int(drag*s*PX/2.5); dx,dy=math.sin(rot),math.cos(rot)
            for i in range(1,L): Z=np.maximum(Z,nd.shift(T,(dy*i*2.5,dx*i*2.5),order=0)*(1-i/L)**1.4*.55)
            T=np.maximum(T,Z*(.5+.9*(noise(2*n,2*n,3.,2)-.2)))
        a0=rot+R.gauss(.6,.5); sc=N.random(4*n+90); sc=np.clip((nd.gaussian_filter1d(sc,.8)-.5)*3.6+.5,0,1); st=np.interp((xx-n)*math.cos(a0)+(yy-n)*math.sin(a0)+w1*30+2*n+40,np.arange(len(sc)),sc); g=noise(2*n,2*n,3.2,2); T=T*(.72+.36*st)*np.clip(1.5-1.35*g*(1.2-solid),.12,1)
        a,b,cc,d=max(0,-Y0),max(0,-X0),min(2*n,H-Y0),min(2*n,W-X0)
        if cc-a<4 or d-b<4: return
        if solid and layer=='ink':
            M=nd.gaussian_filter((T>.1).astype(np.float32),2); w.ink[Y0+a:Y0+cc,X0+b:X0+d]*=1-.9*np.clip(M[a:cc,b:d]*1.5,0,1)
        lay((T[a:cc,b:d]*k,X0+b,Y0+a),layer)
    def limb(P,w0,w1,layer='ink',k=1.,dens=1.3,stump=False):   # an arm that had to grow to get there. P: metres
        Q=curve(P,2.2); x0,y0=[int(max(0,v)) for v in Q.min(0)-w0*PX*1.3]; x1,y1=int(min(W,Q[:,0].max()+w0*PX*1.3)),int(min(H,Q[:,1].max()+w0*PX*1.3))
        if x1-x0<9 or y1-y0<9: return
        Z=np.ones((y1-y0,x1-x0),bool); tt=np.zeros(Z.shape,np.float32); U=np.linspace(0,1,len(Q)*9); qx,qy=[np.interp(U*(len(Q)-1),np.arange(len(Q)),Q[:,i]) for i in(0,1)]; ix,iy=(qx-x0).astype(int),(qy-y0).astype(int); ok=(ix>=0)&(iy>=0)&(ix<Z.shape[1])&(iy<Z.shape[0]); Z[iy[ok],ix[ok]]=0; tt[iy[ok],ix[ok]]=U[ok]
        if not ok.any(): return
        d,I=nd.distance_transform_edt(Z,return_indices=True); t=tt[I[0],I[1]]; tx=np.gradient(qx); ty=np.gradient(qy); yy,xx=np.mgrid[:Z.shape[0],:Z.shape[1]]; k0=np.clip((t*(len(U)-1)).astype(int),0,len(U)-1); sd=np.sign((xx-I[1])*ty[k0]-(yy-I[0])*tx[k0]); ph=R.random()*6
        ww=(w0+(w1-w0)*np.clip(t,0,1)**1.1)*PX*(1-.16*np.exp(-((t-.36)/.07)**2)+.20*np.exp(-((t-.47)/.035)**2)+.26*np.exp(-((t-.62)/.11)**2)-.16*np.exp(-((t-.93)/.08)**2)+.06*np.sin(t*23+ph)); r=d/ww*sd; al=np.clip((1-np.abs(r))*ww/2.5,0,1); T=(.07+.80*np.clip(.42-r*.95,0,1)*np.sqrt(np.clip(1-r*r,0,1))+.35*np.clip(1-np.abs(np.abs(r)-.9)/.1,0,1))*al
        for e in(R.uniform(-.5,-.2),R.uniform(.1,.5)): T+=.34*np.clip(1-np.abs(r-e-.12*np.sin(t*13+ph))*ww/2.4,0,1)*al*(t>.3)
        T=np.clip(T,0,1).astype(np.float32); S=[(p+[x0,y0],wq,v) for p,wq,v in scribble(T,'teeth',dens)]; p=ink(S,0,0,(x0,y0,x1,y1),'teeth')
        if p is None: return
        a,X,Y=p; a=np.clip(a[:T.shape[0],:T.shape[1]]*(.12+1.35*T)+.20*T,0,1); fr=np.clip(t*7,0,1)
        if layer=='ink':
            m=nd.gaussian_filter(al,1.6)*.9*fr
            for L in(w.ink,w.hot): L[Y:Y+a.shape[0],X:X+a.shape[1]]*=1-m
        lay((a*k*fr,X,Y),layer); [busy(px,py,w0*PX,1) for px,py in Q[::12]]
        if stump: x,y=(Q[-1][0]-W/2)/PX,(H-Q[-1][1])/PX; [line([(x+w1*1.0*q*math.cos(b),y+w1*.75*q*math.sin(b)) for b in np.linspace(0,6.3,14)],'teeth',v=.9,rep=2,sh=2,layer=layer) for q in(1.,.62)]; [blob(x+e*w1*.34,y+R.gauss(0,.01),w1*.22,.9,layer) for e in(-1,1)]
    def bite(x,y,s,rot):   # where he only bit
        for e in(-1,1):
            for i in range(R.randint(6,9)): a=math.pi/2+(i-3.5)*.27; q=s*R.uniform(.92,1.06); px,py=math.cos(a)*q*.8,e*(math.sin(a)*q-s*.35); c,z=math.cos(rot),math.sin(rot); X,Y=x+c*px-z*py,y+z*px+c*py; b=rot+a*e+math.pi/2; l=s*R.uniform(.07,.13); line([(X-math.cos(b)*l,Y-math.sin(b)*l),(X+math.cos(b)*l,Y+math.sin(b)*l)],'chalk',wd=s*PX*R.uniform(.09,.16),v=R.uniform(.5,.95),rep=1,sh=.6)
    # old ones, very large, and then the crowd: thicker and smaller the nearer they get
    for i in range(22): x,y=R.uniform(-4.4,4.4),R.uniform(1.,4.4); a,d=to(x,y); d>.5 and pr(x,y,R.uniform(.8,1.35),a+R.gauss(0,.25),R.uniform(.16,.3),drag=R.uniform(0,.5))
    A=[]
    for i in range(1500):
        if len(A)>=330: break
        x=R.uniform(-4.5,4.5); y=R.uniform(.7,4.5); a,d=to(x,y)
        if d<.05: continue
        s=min(.72,(.20+.17*min(d,2.6)**.8)*R.uniform(.7,1.45))
        if d<s*.55+.02: continue
        if any((x-p)**2+(y-q)**2<((s+z)*(.27 if d<1 else .33))**2 for p,q,z in A): continue
        A.append((x,y,s)); pr(x,y,s,a+R.gauss(0,.2),min(1.25,R.uniform(.45,1.2)*(1.15 if d<1.2 else 1)),drag=R.choice([0,0,0,0,R.uniform(.3,1.6)]),lost=R.sample(range(4),R.randint(1,2)) if R.random()<.14 else None)
    # the arms: out of the corners, the ceiling, the floor, all of them for one handle
    E=[([(-4.6,4.45),(-3.7,3.75),(-3.1,3.52),(-2.95,3.55),(-2.2,3.85),(-1.42,3.62)],.12),([(-4.6,1.35),(-3.5,1.62),(-2.9,1.72),(-2.75,1.85),(-2.1,2.45),(-1.36,2.62)],.11),([(4.6,3.55),(3.6,3.95),(3.05,4.1),(2.88,4.0),(2.2,3.55),(1.42,3.35)],.12),([(4.6,2.2),(3.7,1.85),(3.2,1.72),(3.02,1.8),(2.2,2.2),(1.38,2.35)],.115),([(-1.9,4.7),(-1.75,4.4),(-1.62,4.33),(-1.3,4.3),(-.98,4.27)],.07)]
    for P,z in E:
        P=[(x+R.gauss(0,.03),y+R.gauss(0,.03)) for x,y in P]; limb(P,z,z*.50,k=.8); x,y=P[-1]; dx,dy=P[-1][0]-P[-2][0],P[-1][1]-P[-2][1]; a=math.atan2(-dx,dy); L=math.hypot(dx,dy); h=z*5.2; pr(x+dx/L*h*.36,y+dy/L*h*.36,h,a+R.gauss(0,.1),1.1,solid=.9)
    # the door. Nobody touches it
    for q in(1.15,1.02): blob(D[0],D[1],.3,1,erase=True)
    X0,X1,Y0,Y1=[int(v) for v in(W/2-(dw+.03)*PX,W/2+(dw+.03)*PX,H-(D[1]+dh+.03)*PX,H-(D[1]-dh-.03)*PX)]; m=np.zeros((H,W),np.float32); m[Y0:Y1,X0:X1]=1; m=nd.gaussian_filter(m,3); w.ink*=1-.985*m; w.hot*=1-m
    for a,b in(((-dw,-dh),(-dw,dh)),((-dw,dh),(dw,dh)),((dw,dh),(dw,-dh))): 
        for o in(0,.05): line([(D[0]+a[0]*(1.035-o),D[1]+a[1]*(1.02-o*.5)),(D[0]+(a[0]+b[0])/2*(1-o)+R.gauss(0,.01),D[1]+(a[1]+b[1])/2*(1-o*.5)),(D[0]+b[0]*(1.035-o),D[1]+b[1]*(1.02-o*.5))],'teeth',v=.95 if not o else .6,rep=4 if not o else 2,sh=2)
    for i in range(1,5): x=-dw+2*dw*i/5+R.gauss(0,.01); line([(x,D[1]-dh+.03),(x+R.gauss(0,.012),D[1]),(x,D[1]+dh-.06)],'chalk',v=.5,rep=2,sh=2)
    for y in(.62,-.6): line([(-dw+.05,D[1]+y),(0,D[1]+y+.02),(dw-.06,D[1]+y-.01)],'teeth',v=.55,rep=3,sh=2); [blob(-dw+.12+i*.27,D[1]+y,.017,.9) for i in range(4)]
    hx,hy=.36,D[1]-.06; [line([(hx-.045+R.gauss(0,.006),hy+.12),(hx-.05+R.gauss(0,.006),hy-.16),(hx+.045+R.gauss(0,.006),hy-.165),(hx+.05,hy+.12),(hx-.045,hy+.125)],'chalk',wd=2,v=.95,rep=1,sh=1) for q in range(5)]; blob(hx,hy+.05,.036,1); [line([(hx+.01,hy+.055+R.gauss(0,.006)),(hx-.09,hy+.06+R.gauss(0,.008)),(hx-.2,hy+.045+R.gauss(0,.008)),(hx-.225,hy+.01)],'chalk',wd=3.4,v=1,rep=1,sh=1.2) for q in range(7)]
    [line([(hx-.09+(.24+.05*q)*math.cos(t+q),hy+.0+(.23+.045*q)*math.sin(t+q)) for t in np.linspace(0,6.1+R.uniform(-.4,.9),12)],'chalk',wd=1.6,v=.62-.08*q,rep=1,sh=3) for q in range(4)]; line([(hx,hy-.07),(hx+.004,hy-.125)],'chalk',wd=5,v=.9,layer='hot')
    line([(-dw+.03,D[1]-dh+.01),(0,D[1]-dh+.015),(dw-.03,D[1]-dh+.01)],'chalk',wd=5,v=1,rep=5,sh=1.2,layer='hot'); line([(dw-.012,D[1]-dh+.02),(dw-.016,D[1]-.2),(dw-.012,D[1]+dh-.1)],'chalk',wd=2,v=.75,rep=3,sh=.8,layer='hot')
    for t,x,y,s,a in(('IT HAS A HANDLE',-3.95,3.02,.21,.05),('MINE WERE HERE',1.75,2.98,.19,-.06),('LEFT LEFT LEFT RIGHT LEFT',-4.3,1.12,.11,.04),('ASK HIM TO KNOCK',1.9,1.02,.12,.07),('I ONLY EVER OPENED IT',-4.2,3.72,.10,-.05),('SOFT ONES FIRST',2.3,4.18,.105,.04),('COUNT THE THUMBS',-3.6,2.02,.11,.1),('SOMEBODY WITH FINGERS PLEASE',1.25,1.62,.075,-.05)): write(t,x,y,s,a,'chalk',1,wd=1.6+s*13,rep=2)
    for i in range(17): x,y=R.uniform(-4.3,4.3),R.uniform(.8,4.3); a,d=to(x,y); d>.2 and bite(x,y,R.uniform(.05,.12),R.gauss(0,1.2))
    for i in range(7): x=R.choice([-1,1])*R.uniform(.8,4); drip(x,R.uniform(2.,4.),R.uniform(.2,.8),R.uniform(2,4),.6)
    keep=R.getstate(); R.seed(int(os.environ.get('FACE',9))); f=badface(); R.setstate(keep); fig('own',0,3.25,2.35,0,'teeth',1.5,.4,flip=False,layer='dark',tone=f,occ=0); [limb([(e*2.0,1.2),(e*1.75,2.0),(e*1.35,2.6),(e*1.22,3.7)],.2,.13,'dark',1.,1.5,True) for e in(-1,1)]
AUTHORS=dict(iron=iron,monastery=monastery,ossuary=ossuary,cathedral=cathedral,cloister=cloister,hangedwood=hangedwood,foundry=foundry,throne=throne,coven=coven,vestry=vestry,shambles=shambles)
