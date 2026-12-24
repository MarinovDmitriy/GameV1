# One drawn wall for every box of the hall, 9 x 4.5 m, the box stands before the middle of it.  python -I walls.py outdir [place ...]
# red = the drawing, green = what is alight in it (eyes, fire, melt), blue = how far a thing may sway (0 = a wall, 1 = a rope's end)
import sys,math,random,re
from PIL import Image,ImageDraw,ImageFilter,ImageChops
import os; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'wall.py')).read().split('cur[0]=95')[0].replace('W,H,K=2048,1024,2','W,H,K=1536,768,2'); src=src.replace('for o in(-W,0,W)','for o in(0,)')
exec(src)
S=170.67; mx=lambda x:W/2+x*S; my=lambda y:H-y*S
L={}   # layers
def new():
    global im,d
    L['ink']=Image.new('L',(W*K,H*K)); L['hot']=Image.new('L',(W*K,H*K)); L['sway']=Image.new('L',(W*K,H*K)); on('ink')
def on(n):
    global d
    d=ImageDraw.Draw(L[n])
def fill(P,g): d.polygon([(x*K,y*K) for x,y in P],fill=g)
def blob(x,y,rx,ry,g,rot=0): fill(el(x,y,rx,ry,rot=rot),g)
def smear(P,g,n=5,j=5):   # a silhouette rubbed in with the side of the coal: solid, uneven edge
    for i in range(n): fill([(x+R.gauss(0,j),y+R.gauss(0,j)) for x,y in P],int(g*(.55+.45*i/n)))
def sway(x0,y0,x1,y1):   # everything in this box hangs from its top edge
    q=ImageDraw.Draw(L['sway']); n=40
    for i in range(n): q.rectangle([x0*K,(y0+(y1-y0)*i/n)*K,x1*K,(y0+(y1-y0)*(i+1)/n)*K],fill=int(235*i/n))
def hot(f): on('hot'); c=cur[0]; cur[0]=255; f(); cur[0]=c; on('ink')
def flame(x,y,s):
    P=[(-.32,0),(-.38,-.35),(-.12,-.75),(-.2,-1.1),(.05,-1.7),(.1,-1.15),(.34,-.8),(.38,-.35),(.28,0)]
    hot(lambda:(fill(xf(P,x,y,s,R.gauss(0,.08)),120),line(xf(P,x,y,s,0),2,2,1.2,True)))
def redeye(x,y,s): hot(lambda:(blob(x,y,s,s*.62,235),)); blob(x,y,s*.2,s*.6,0)
def monk(x,y,s,g=58,bow=0,face=True):   # hood and habit, feet at y
    P=[(-.62,0),(-.55,-1.5),(-.42,-2.2),(-.3+bow,-2.75),(-.02+bow,-3.12),(.26+bow,-2.85),(.42+bow*.6,-2.3),(.52,-1.6),(.66,0)]
    smear(xf(P,x,y,s,0),g,5,2.4); cur[0]=170; line(xf(P,x,y,s,0),2.2,2,2)
    for i in(-.3,-.05,.22): line(xf([(i,-1.7),(i*1.2+.03,-.9),(i*1.4,-.05)],x,y,s,0),1.4,1)
    blob(x+(bow+.02)*s,y-2.62*s,.2*s,.27*s,4)
    if face: redeye(x+(bow-.06)*s,y-2.64*s,.05*s); redeye(x+(bow+.1)*s,y-2.62*s,.05*s)
def tree(x,y,h,a=-math.pi/2,w=26,dep=0,g=70):
    n=7; P=[(x,y)]; aa=a
    for i in range(n): aa+=R.gauss(0,.16)+(-.05*math.cos(aa)); x+=math.cos(aa)*h/n; y+=math.sin(aa)*h/n; P.append((x,y))
    for i,((a0,b0),(a1,b1)) in enumerate(zip(P,P[1:])):
        w0=w*(1-.55*i/n); w1=w*(1-.55*(i+1)/n); nx,ny=-(b1-b0),(a1-a0); q=math.hypot(nx,ny) or 1; nx/=q; ny/=q
        fill([(a0+nx*w0/2,b0+ny*w0/2),(a1+nx*w1/2,b1+ny*w1/2),(a1-nx*w1/2,b1-ny*w1/2),(a0-nx*w0/2,b0-ny*w0/2)],g)
        if w0>7: cur[0]=135; line([(a0+nx*w0*.45,b0+ny*w0*.45),(a1+nx*w1*.45,b1+ny*w1*.45)],1.5,2); line([(a0-nx*w0*.4,b0-ny*w0*.4),(a1-nx*w1*.4,b1-ny*w1*.4)],1.5,2)
        if dep<4 and i>1 and R.random()<.62: tree(a1,b1,h*(.62-.05*dep),aa+R.choice([-1,1])*(.5+.5*R.random()),w1*.6,dep+1,g)
    if dep<4: tree(x,y,h*.5,aa+.3,w*.42,dep+1,g); tree(x,y,h*.45,aa-.4,w*.36,dep+1,g)
def hanged(x,y0,s,g=66):   # rope from the top, a sack of a man
    c=cur[0]; cur[0]=150; line([(x,y0),(x+2,y0+3*s)],1.8,3); y=y0+3*s; P=[(-.1,.55),(-.5,.75),(-.58,1.7),(-.42,2.2),(-.36,3.3),(-.3,4.4),(-.06,4.42),(0,3.3),(.08,4.36),(.3,4.3),(.32,3.2),(.44,2.1),(.56,1.6),(.46,.75),(.1,.55)]
    smear(xf(P,x,y,s,.03),g,4,1.6); line(xf(P,x,y,s,.03),2,2,1.3); blob(x+.22*s,y+.28*s,.3*s,.38*s,g,.5); line(el(x+.22*s,y+.28*s,.3*s,.38*s,rot=.5),2.2,2); sway(x-s,y0,x+s,y+4.6*s); cur[0]=c
def pile(x0,x1,y0,y1,s,k=1):   # skulls, row upon row
    y=y1; r=0
    while y>y0:
        x=x0+(r%2)*s*.95
        while x<x1:
            q=s*(.9+.2*R.random()); blob(x,y,q*.82,q*.98,int(26+22*R.random())); cur[0]=int((120+90*R.random())*k); skull(x+R.gauss(0,2),y,q,R.gauss(0,.14)); x+=s*1.9
        y-=s*1.75; r+=1
def crack(x,y,a,l,w=2.6,dep=0):
    P=[(x,y)]
    for i in range(6):
        a+=R.gauss(0,.35); x+=math.cos(a)*l/6; y+=math.sin(a)*l/6; P.append((x,y))
        if dep<3 and R.random()<.55: crack(x,y,a+R.choice([-1,1])*(.5+R.random()*.6),l*.5,w*.7,dep+1)
    line(P,w,2,1)
def chain(x,y0,y1,s=11):
    y=y0; i=0
    while y<y1: line(el(x,y,s*(.55 if i%2 else .2),s*.8),2.1,2,.8); y+=s*1.25; i+=1
def scribble(x,y,w,n,s=7):   # words nobody can read any more
    for i in range(n):
        q=x; e=x+w*(.6+.4*R.random())
        while q<e: l=s*(1+3*R.random()); line([(q+a*s*.45,y+i*s*2.3+R.gauss(0,s*.45)) for a in range(int(l/(s*.45))+1)],1.4,1,.6); q+=l+s
def arch(x,y,w,h,n=16): return [(x-w,y)]+[(x-w+ (w)*(1-math.cos(t*math.pi/2/n)),y-h+w*1.5*(1-math.sin(t*math.pi/2/n))-w*0) for t in range(n+1)]+[(x+w-(w)*(1-math.cos(t*math.pi/2/n)),y-h+w*1.5*(1-math.sin(t*math.pi/2/n))) for t in range(n,-1,-1)]+[(x+w,y)]
def candle(x,y,s): cur[0]=150; P=[(-.2,0),(-.18,-1),(.16,-1.05),(.2,0)]; smear(xf(P,x,y,s,0),70,3,1); line(xf(P,x,y,s,0),1.8,2,1,True); flame(x,y-1.15*s,s*.32)

def monastery():   # a bell with a throat, and those who kneel to it
    cx,cy=mx(0),my(3.0); s=150; P=[(-.95,.9),(-.8,.6),(-.62,0),(-.5,-.55),(-.25,-.85),(.25,-.85),(.5,-.55),(.62,0),(.8,.6),(.95,.9)]
    smear(xf(P,cx,cy,s,0),46,5,4); cur[0]=215; line(xf(P,cx,cy,s,0),3.4,4,2.2,True)
    for y in(.55,.7,-.45): line(xf([(-.8+abs(y-.62)*.2-(.0 if y>0 else -.28),y),(0,y+.06),(.8-(.0 if y>0 else .28),y)],cx,cy,s,0),2,2)
    line([(cx-60,0),(cx-20,cy-.95*s)],3,3); line([(cx+60,0),(cx+20,cy-.95*s)],3,3); line(el(cx,cy-.95*s,24,22),3,3)
    eye(cx,cy+.05*s,s*.36,0,True); redeye(cx,cy+.05*s,s*.1)
    cur[0]=200; mouth(cx,cy+.98*s,s*.7,0); line([(cx,cy+1.0*s),(cx+4,cy+1.5*s)],3,3); skull(cx+4,cy+1.62*s,24)
    for i in range(7):
        a=math.pi*(.12+.76*i/6); r0,r1=s*1.35,s*(1.75+.3*(i%2)); line([(cx+math.cos(a+math.pi)*r0,cy+math.sin(a+math.pi)*r0),(cx+math.cos(a+math.pi)*r1,cy+math.sin(a+math.pi)*r1)],2,2)
    for x,s0,b in[(-3.75,62,.12),(-3.05,54,.18),(-2.35,60,.1),(-1.7,46,.2),(1.75,48,-.2),(2.45,60,-.1),(3.1,52,-.18),(3.8,64,-.12)]: monk(mx(x),my(.12),s0*1.55,54,b)
    for x,h in[(-2.7,34),(-2.05,26),(-1.35,30),(1.4,28),(2.1,34),(2.8,26),(-3.4,24),(3.45,30)]: candle(mx(x),my(.1),h*1.4)
    cur[0]=75; scribble(mx(-4.2),my(3.9),300,9,8); scribble(mx(2.2),my(3.9),300,9,8)
def ossuary():   # a wall of heads. Two niches, and somebody still sits in each
    pile(0,W,40,my(.1),30,.72)
    for x in(-2.55,2.55):
        X=mx(x); A=arch(X,my(.1),105,370); fill(A,3); cur[0]=225; line(A,4,4,2); line(arch(X,my(.1),122,400),2.4,3)
        s=44; y=my(.15); cur[0]=205; skull(X,y-5.2*s,s*.9,.12 if x<0 else -.14); redeye(X-14,y-5.27*s,6); redeye(X+16,y-5.25*s,6)
        line([(X,y-4.2*s),(X+3,y-1.5*s)],3,3)
        for i in range(6): r=s*(1.05-.06*i); yy=y-4*s+i*s*.38; line(el(X,yy,r,s*.3,3.4,6.0),2.4,2); line(el(X,yy,r,s*.3,-.3,.2),2.4,1)
        for q in(-1,1): line([(X+q*s*.9,y-4*s),(X+q*s*1.4,y-2.8*s),(X+q*s*.5,y-1.7*s)],2.8,3); line([(X+q*8,y-1.5*s),(X+q*s*1.3,y-1.6*s),(X+q*s*1.2,y-.1*s)],3.2,3)
    A=el(mx(0),my(3.0),190,170); fill(A,3); cur[0]=225; line(A,4,4,2,True); skull(mx(0),my(3.0),125); redeye(mx(0)-45,my(3.03),15); redeye(mx(0)+45,my(3.03),15)
    for i in range(14): a=i/14*6.283; bone(mx(0)+math.cos(a)*225,my(3.0)+math.sin(a)*205,42,a)
def cathedral():   # the nave burns, the rose window looks
    cx,cy,r=mx(0),my(3.05),205; blob(cx,cy,r,r,18); cur[0]=220; line(el(cx,cy,r,r),4.5,4); line(el(cx,cy,r*.92,r*.92),2.2,2); line(el(cx,cy,r*.36,r*.36),3.4,3)
    for i in range(12):
        a=i*math.pi/6; line([(cx+math.cos(a)*r*.38,cy+math.sin(a)*r*.38),(cx+math.cos(a)*r*.9,cy+math.sin(a)*r*.9)],2.8,3); b=a+math.pi/12; line(el(cx+math.cos(b)*r*.74,cy+math.sin(b)*r*.74,r*.145,r*.145),2.2,2)
        if i%3!=1: hot(lambda:blob(cx+math.cos(b)*r*.74,cy+math.sin(b)*r*.74,r*.12,r*.12,int(60+90*R.random())))
        P=[(cx+math.cos(b+q)*r*k,cy+math.sin(b+q)*r*k) for q,k in[(0,.42),(.12,.52),(0,.6),(-.12,.52)]]; hot(lambda:fill(P,int(50+100*R.random()))); line(P,1.8,1,1,True)
    eye(cx,cy,r*.25); redeye(cx,cy,r*.085)
    for x in(-3.75,-2.9,-2.05,2.05,2.9,3.75):
        X=mx(x); w=50; h=330; A=arch(X,my(.55),w,h); fill(A,14); cur[0]=210; line(A+[A[0]],3.4,3,2); line([(X,my(.55)),(X,my(.55)-h+w*.2)],2.2,2)
        for i in range(1,8): y=my(.55)-i*40; line([(X-w,y),(X-w*.5,y-14),(X,y),(X+w*.5,y-14),(X+w,y)],1.5,1); 
        for i in range(11): px,py=X+R.choice([-1,1])*w*.5+R.gauss(0,5),my(.55)-20-R.random()*(h-90); hot(lambda:blob(px,py,8+R.random()*9,9+R.random()*9,int(30+90*R.random())))
        if x in(-2.9,2.9): cur[0]=235; skull(X,my(.55)-h*.62,30)
    for i in range(46): x=R.random()*W; flame(x,my(.05),26+R.random()*52)
def cloister():   # under the ice they still press their hands to it
    for i in range(34):
        x=R.random()*W; l=70+R.random()*230*(.5+abs(x-W/2)/W*1.4); w=9+R.random()*14; P=[(x-w,0),(x-w*.5,l*.5),(x,l),(x+w*.5,l*.45),(x+w,0)]; smear(P,36,3,1.5); cur[0]=170; line(P,2,2,1)
    for x,y,s,r in[(-3.6,1.5,72,.15),(-2.3,1.0,58,-.2),(2.2,1.15,62,.2),(3.5,1.6,74,-.12),(-1.45,2.2,44,.3),(1.55,2.35,46,-.3)]:
        X,Y=mx(x),my(y); blob(X,Y+s*1.1,s*1.25,s*2.1,17); cur[0]=80; P=[(-.7,3),(-.75,1.4),(-.35,.9),(-.36,.1),(0,-.25),(.36,.1),(.35,.9),(.75,1.4),(.7,3)]; smear(xf(P,X,Y,s,r*.4),32,3,2); line(xf(P,X,Y,s,r*.4),1.7,2)
        for q in(-1,1): c=xf([(q*.14,.3)],X,Y,s,r*.4)[0]; blob(*c,s*.075,s*.1,2)
        c=xf([(0,.66)],X,Y,s,r*.4)[0]; blob(*c,s*.1,s*.17,2); cur[0]=225; q=1 if x<0 else -1; hand(X+q*s*.95,Y+s*.75,s*.62,r)
    cx,cy=mx(0),my(3.05); cur[0]=235   # the star that fell in, and froze
    for i in range(8):
        a=i*math.pi/4+.2; l=(230 if i%2==0 else 130); P=[(cx+math.cos(a-.22)*36,cy+math.sin(a-.22)*36),(cx+math.cos(a)*l,cy+math.sin(a)*l),(cx+math.cos(a+.22)*36,cy+math.sin(a+.22)*36)]; smear(P,60,3,1.5); line(P,2.6,3,1.4)
    blob(cx,cy,42,42,8); eye(cx,cy,48); redeye(cx,cy,14); cur[0]=205
    for a in(.3,1.2,2.0,2.9,3.6,4.4,5.4): crack(cx+math.cos(a)*120,cy+math.sin(a)*120,a,430,3)
    cur[0]=130; crack(0,my(1.9),.2,420); crack(W,my(2.2),2.9,420)
def hangedwood():   # the wood where the ropes grew
    for x,h,w in[(-4.3,420,60),(4.35,430,64),(-2.6,360,38),(2.75,370,40)]: tree(mx(x),H,h,-math.pi/2,w,0,int(38+20*abs(x)/4))
    P=[(0,60)]; cur[0]=150
    tree(mx(-3.6),my(3.9),620,.12,34,1,62); tree(mx(3.8),my(3.75),600,math.pi-.1,34,1,62)
    for x,y,s in[(-3.35,40,40),(-2.0,95,30),(-1.35,30,26),(1.3,60,27),(2.05,20,33),(3.3,70,42),(0,0,52)]: hanged(mx(x),y,s)
    for x,y in[(-3.9,2.0),(-2.75,2.6),(2.55,2.45),(4.0,2.15),(-.9,3.5),(1.0,3.6),(3.2,3.3),(-3.1,3.6)]: redeye(mx(x)-9,my(y),6); redeye(mx(x)+9,my(y),6)
    cur[0]=95; [line([(x,H),(x+R.gauss(0,14),H-20-R.random()*46)],1.6,1) for x in range(0,W,9)]
def foundry():   # the furnace is hungry, and it has a face
    cx,cy=mx(0),my(2.75); P=[(-1.5,1.4),(-1.45,-.3),(-1.0,-1.15),(0,-1.45),(1.0,-1.15),(1.45,-.3),(1.5,1.4)]; s=165; smear(xf(P,cx,cy,s,0),46,5,4); cur[0]=200; line(xf(P,cx,cy,s,0),4,4,2.5); line(xf([(a*.9,b*.9) for a,b in P],cx,cy,s,0),2,2)
    for i in range(15): a=math.pi*(1+i/14); blob(cx+math.cos(a)*s*1.36,cy+math.sin(a)*s*1.3+4,5,5,190)
    for q,r in((-1,.15),(1,.2)):   # two peepholes that were never drilled level
        c=xf([(q*.5,-.42+.07*q)],cx,cy,s,0)[0]; blob(*c,r*s*1.35,r*s*1.35,8); line(el(*c,r*s*1.35,r*s*1.35),3,3); hot(lambda:blob(*c,r*s*.62,r*s*.5,215)); scrib(*c,r*s,r*s*.9,9,2.4)
        for i in range(3): line([(c[0]+(i-1)*13,c[1]+r*s*1.3),(c[0]+(i-1)*15+R.gauss(0,4),c[1]+r*s*1.3+30+R.random()*50)],2,2)
    M=[(cx+s*x+R.gauss(0,3),cy+s*(y+.62)+R.gauss(0,3)) for x,y in[(-1.1,-.12),(-.8,-.3),(-.4,-.2),(0,-.33),(.45,-.22),(.85,-.34),(1.12,-.1),(1.0,.22),(.6,.36),(.2,.3),(-.3,.42),(-.75,.3),(-1.0,.18)]]; fill(M,4); hot(lambda:(fill([(x*.86+cx*.14,y*.62+(cy+.72*s)*.38) for x,y in M],190))); line(M,4,4,2,True)
    for i in range(13):   # bars bent outwards by whatever was pushed through
        x=cx+s*(-.98+i*.163)+R.gauss(0,5); u=R.random(); q=R.choice([1,-1]); y0=cy+s*(.62-.3*q); P=[(x-9,y0),(x+R.gauss(0,12),y0+q*s*(.2+.42*u)),(x+10,y0+q*4)]; on('hot'); fill(P,0); on('ink'); fill(P,34); line(P,2.6,3,1.4)
    for x,l in((-.62,.8),(-.1,1.25),(.5,.65),(.86,1.0)): hot(lambda:(line([(cx+s*x,cy+.8*s),(cx+s*x+3,cy+s*(.8+l*.5)),(cx+s*x-2,cy+s*(.8+l))],8,3,1.6),blob(cx+s*x-2,cy+s*(.8+l),7,12,235)))
    for x in(-4.1,-3.2,-2.3,2.35,3.2,4.05): cur[0]=165; e=my(.8+R.random()*1.1); chain(mx(x),0,e,13); line(el(mx(x)+9,e+12,17,20,-1.6,2.6),4,3); sway(mx(x)-34,0,mx(x)+40,e+40)
    for x,y,r in[(-3.7,1.0,95),(-2.6,.55,66),(3.75,1.05,100),(2.6,.6,64)]:
        X,Y=mx(x),my(y); n=int(r/7); P=[(X+math.cos(i/n/2*6.283)*(r if i//1%2 else r*1.18),Y+math.sin(i/n/2*6.283)*(r if i%2 else r*1.18)) for i in range(n*2)]; smear(P,40,3,1); cur[0]=185; line(P,2.6,2,1,True); line(el(X,Y,r*.3,r*.3),2.6,2); 
        for i in range(5): a=i*1.257; line([(X+math.cos(a)*r*.32,Y+math.sin(a)*r*.32),(X+math.cos(a)*r*.86,Y+math.sin(a)*r*.86)],3.4,2)
    for x in(-1.55,1.6): 
        X=mx(x); hot(lambda:line([(X,my(2.2)),(X+4,my(1.4)),(X-3,my(.6)),(X+2,my(0))],7,3,1.4))
def throne():   # the judge has no face, and the benches are full
    cx=mx(0); B=[(-1.05,3.3),(-1.0,-.9),(-1.18,-1.15),(-.72,-1.5),(-.62,-2.15),(-.3,-1.65),(0,-2.5),(.3,-1.65),(.62,-2.15),(.72,-1.5),(1.18,-1.15),(1.0,-.9),(1.05,3.3)]; s=150; cy=my(2.75)
    smear(xf(B,cx,cy,s,0),34,5,3); cur[0]=190; line(xf(B,cx,cy,s,0),3.4,3,2)
    P=[(-.95,2.6),(-.9,.8),(-.62,.35),(-.22,.22),(-.3,-.1),(-.3,-.5),(0,-.78),(.3,-.5),(.3,-.1),(.22,.22),(.62,.35),(.9,.8),(.95,2.6)]; smear(xf(P,cx,cy,s,0),84,5,2); cur[0]=225; line(xf(P,cx,cy,s,0),3,3,2); blob(cx,cy-.27*s,.21*s,.33*s,3)
    line(xf([(-.36,-.55),(-.42,-1.02),(-.2,-.78),(0,-1.12),(.2,-.78),(.42,-1.02),(.36,-.55)],cx,cy,s,0),3.4,4,1.6,True); hot(lambda:[blob(cx+q*.0*s+q*.2*s,cy-.83*s,5,6,220) for q in(-1,0,1)])
    scrib(cx,cy-.27*s,.17*s,.27*s,26,2.2); 
    for q in(-1,1):
        hot(lambda:line(xf([(q*.05,-.02),(q*.08,.4),(q*.06,.95)],cx,cy,s,0),3,2)); line(xf([(q*.8,.9),(q*1.25,.75),(q*1.6,.5)],cx,cy,s,0),3.4,3)   # scales in both hands
        X,Y=xf([(q*1.6,.5)],cx,cy,s,0)[0]; Y+=q*22
        line([(X,Y-14),(X-46,Y+88),(X+46,Y+88),(X,Y-14)],2,2); line(el(X,Y+88,48,20,0,3.14),3,3); sway(X-52,Y-14,X+52,Y+112); skull(X,Y+72,17) if q<0 else scrib(X,Y+82,24,8,12)
    for r in range(3):
        for i in range(15):
            x=mx(-4.35+i*.62+(r%2)*.31); y=my(1.62-r*.56)
            if abs(x-cx)<195: continue
            g=26+r*14; s0=31+r*5; P=[(-1.0,1.7),(-.9,.8),(-.36,.52),(-.42,0),(-.2,-.42),(.2,-.42),(.42,0),(.36,.52),(.9,.8),(1.0,1.7)]; smear(xf(P,x,y,s0,0),g,3,1.4); cur[0]=100+r*40; line(xf(P,x,y,s0,0),1.8,2,1)
            if R.random()<.55: redeye(x-.17*s0,y-.02*s0,.085*s0); redeye(x+.17*s0,y-.02*s0,.085*s0)
        cur[0]=120+r*35
        for a,b in((-4.5,-1.2),(1.2,4.5)): line([(mx(a+(b-a)*i/12),my(1.62-r*.56)+s0*1.62) for i in range(13)],3.4,3)
    cur[0]=70; scribble(mx(-4.3),my(4.2),340,8,8); scribble(mx(2.0),my(4.2),340,8,8)
def coven():   # the theatre: what hangs on the lines is not costumes
    for q in(-1,1):
        for i in range(9):
            x=mx(q*(4.45-i*.17)); P=[(x+math.sin(t*.7+i)*7+q*-(t/12)**2*i*3,t*H/14) for t in range(15)]; cur[0]=150-i*8; line(P,2.6,2,1.6)
        fill([(mx(q*4.5),0),(mx(q*3.1),0),(mx(q*3.25),H*.5),(mx(q*3.0),H),(mx(q*4.5),H)],20)
    for i in range(9):
        a=mx(-4+i); P=[(a+t*S/10,8+46*math.sin(t*math.pi/10)) for t in range(11)]; cur[0]=165; line(P,3,3); line([(x,y+16) for x,y in P],1.8,2)
    for x,y0,s,r in[(-2.55,1.75,62,.1),(-1.5,2.35,48,-.12),(0,3.0,112,0),(1.55,2.4,50,.14),(2.6,1.7,64,-.1),(-3.2,.85,44,.2),(3.25,.8,46,-.2),(-2.05,.75,40,-.1),(2.0,.7,42,.1)]:
        X,Y=mx(x),my(y0); cur[0]=130
        for q in(-1,1): line([(X+q*.55*s,Y-.75*s),(X+q*.4*s,0)],1.5,2)
        P=[(-.55,-.75),(-.2,-.95),(.2,-.95),(.55,-.75),(.72,-.2),(.6,.4),(.3,.95),(.05,1.25),(-.25,1.0),(-.58,.45),(-.72,-.2)]; smear(xf(P,X,Y,s,r),50,4,2); cur[0]=225; line(xf(P,X,Y,s,r),2.8,3,1.6,True)
        for q in(-1,1): E=el(q*.29,-.2,.17,.12+.09*R.random()); fill(xf(E,X,Y,s,r),2); line(xf(E,X,Y,s,r),2,2); line(xf([(q*.28,-.02),(q*.31,.3),(q*.27,.62)],X,Y,s,r),1.6,2)
        M=el(0,.5,.2,.24 if s>60 else .16); fill(xf(M,X,Y,s,r),2); line(xf(M,X,Y,s,r),2.2,2)
        for i in range(12): a=i/12*6.283; c=xf([(math.cos(a)*.66,math.sin(a)*1.0),(math.cos(a)*.78,math.sin(a)*1.14)],X,Y,s,r); line(c,1.7,1)   # the stitches it was taken off with
        if s>100: redeye(*xf([(-.29,-.2)],X,Y,s,r)[0],9); redeye(*xf([(.29,-.2)],X,Y,s,r)[0],9)
        sway(X-s,0,X+s,Y+1.3*s)
    for i in range(17): x=mx(-4.2+i*.525); flame(x,my(.03),17)
def vestry():   # coats on hooks, and the feet that show below them
    cur[0]=190; line([(x,my(3.35)+6*math.sin(x*.01)) for x in range(0,W+1,48)],5,4,1.4); line([(x,my(3.42)+6*math.sin(x*.01)) for x in range(0,W+1,48)],2,2)
    for i,x in enumerate([-3.95,-3.1,-2.25,-1.35,-.45,.45,1.35,2.25,3.1,3.95]):
        X=mx(x); s=78+7*((i*7)%4); Y=my(3.3); cur[0]=175; line(el(X+6,Y+8,12,16,-2.4,1.5),3,3); line([(X-.62*s,Y+52),(X,Y+26),(X+.62*s,Y+52)],2.8,3)
        P=[(-.18,.42),(-.66,.62),(-.92,1.5),(-1.0,2.3),(-.74,2.32),(-.62,1.6),(-.66,3.3),(-.8,4.6),(-.3,4.72),(0,4.5),(.34,4.74),(.82,4.55),(.66,3.3),(.62,1.6),(.76,2.3),(1.02,2.26),(.92,1.5),(.66,.62),(.18,.42)]
        g=44+(i*13)%30; smear(xf(P,X,Y,s,0),g,4,2); cur[0]=165; line(xf(P,X,Y,s,0),2.4,3,1.8); line(xf([(0,.7),(.03,2.4),(0,4.5)],X,Y,s,0),2,2); line(xf([(-.18,.42),(0,1.0),(.18,.42)],X,Y,s,0),2.4,2)
        for k in range(5): blob(*xf([(.1,1.2+k*.5)],X,Y,s,0)[0],3,3,170)
        if i%3!=1: blob(*xf([(0,.5)],X,Y,s,0)[0],.2*s,.26*s,3); redeye(X-.08*s,Y+.48*s,.05*s); redeye(X+.09*s,Y+.48*s,.05*s)
        if i%2: cur[0]=130; [line(xf([(q*.2,4.6),(q*.22,5.5),(q*.46,5.72)],X,Y,s,0),3,3) for q in(-1,1)]
        sway(X-1.05*s,Y,X+1.05*s,Y+5.8*s)
    cur[0]=200; P=[(mx(-4.4)+i*46,my(3.95)+34*math.sin(i*.9)) for i in range(33)]; line(P,1.8,2); line([(mx(4.1),my(4.0)),(mx(3.2),my(3.75))],4,3)
def iron():   # tallies of the ones who came before
    cur[0]=80
    for i in range(20): word(R.choice(['ONE MORE','ONE MORE','AGAIN','NO MORE']),R.random()*W*.9,R.random()*H*.9,15+R.random()*15,R.gauss(0,.12),1.6)
    for x in(-4.3,-3.1,-1.9,1.35,2.5,3.6): cur[0]=150; tally(mx(x),my(1.55)+R.random()*30,21,19)
    cur[0]=235; eye(mx(-3.2),my(2.25),105,.05); eye(mx(3.2),my(2.3),100,-.08); hand(mx(-1.75),my(2.35),86,.15); hand(mx(1.8),my(2.4),86,-.2); 
    P=[(-.5,1.9),(-.95,-.9),(-.45,-1.7),(.45,-1.7),(.95,-.9),(.5,1.9)]; X,Y=mx(0),my(3.0); smear(xf(P,X,Y,118,0),32,4,3); line(xf(P,X,Y,118,0),3.6,4,2,True); line(xf([(a*.84,b*.88) for a,b in P],X,Y,118,0),2,2,1.5,True); mouth(X,Y-60,64); redeye(X-34,Y-128,8); redeye(X+34,Y-128,8); word('ONE MORE',X-46,Y+20,17,.02,2.2)
    for x,y,n in[(-3.9,.75,1),(-2.2,.5,2),(2.3,.5,3),(3.8,.7,4)]: man(mx(x),my(y),44)
ALL=['iron','monastery','ossuary','cathedral','cloister','hangedwood','foundry','throne','coven','vestry']
for n in sys.argv[2:] or ALL:
    R.seed(sum(map(ord,n))); cur[0]=200; new(); globals()[n](); o=[L[k].resize((W,H),Image.LANCZOS) for k in('ink','hot','sway')]
    sm=ImageChops.offset(o[0],5,2).filter(ImageFilter.GaussianBlur(7)).point(lambda v:int(v*.4)); o[0]=ImageChops.lighter(o[0],sm); bl=o[1].filter(ImageFilter.GaussianBlur(9)); o[1]=ImageChops.lighter(o[1],bl); o[0]=ImageChops.subtract(o[0],o[1].point(lambda v:int(v*.8))); o[2]=o[2].filter(ImageFilter.GaussianBlur(5))
    Image.merge('RGB',o).save(f'{sys.argv[1]}/wall_{n}.webp',quality=74,method=6); print(n,os.path.getsize(f'{sys.argv[1]}/wall_{n}.webp')//1024,'KB')
