# The wall of the gambling hall: chalk drawings by somebody who has been here far too long. Greyscale, seamless left to right.  python -I wall.py out.webp
import sys,math,random
from PIL import Image,ImageDraw,ImageFilter,ImageChops
R=random.Random(13); W,H,K=2048,1024,2; im=Image.new('L',(W*K,H*K)); d=ImageDraw.Draw(im); cur=[200,1.]
def line(P,w=2.4,rep=2,j=1.6,close=False):   # a shaky hand that goes over the same line again and again
    if close: P=P+[P[0]]
    for r in range(rep):
        ph=R.random()*9; Q=[(x+R.gauss(0,j)+j*1.2*math.sin(i*.6+ph),y+R.gauss(0,j)+j*1.2*math.cos(i*.7+ph)) for i,(x,y) in enumerate(P)]
        for (a,b),(c,e) in zip(Q,Q[1:]):
            n=max(1,int(math.hypot(c-a,e-b)/5))
            for i in range(n):
                if R.random()<.07: continue   # chalk skips
                u,v=i/n,(i+1)/n; g=int(cur[0]*(.55+.45*R.random())*(.8 if r else 1)); ww=max(1,int(w*K*(.7+.6*R.random())))
                for o in(-W,0,W): d.line([((a+(c-a)*u+o)*K,(b+(e-b)*u)*K),((a+(c-a)*v+o)*K,(b+(e-b)*v)*K)],fill=g,width=ww)
def el(cx,cy,rx,ry,a0=0,a1=6.283,rot=0,n=26): c,s=math.cos(rot),math.sin(rot); return [(cx+c*rx*math.cos(t)-s*ry*math.sin(t),cy+s*rx*math.cos(t)+c*ry*math.sin(t)) for t in(a0+(a1-a0)*i/n for i in range(n+1))]
def xf(P,x,y,s,r): c,q=math.cos(r),math.sin(r); return [(x+s*(c*a-q*b),y+s*(q*a+c*b)) for a,b in P]
def scrib(x,y,rx,ry,n=22,w=2,r=0): line(xf([((-1)**i*rx*math.sqrt(max(0,1-(2*i/n-1)**2)),ry*(2*i/n-1)) for i in range(n+1)],x,y,1,r),w,2,1.2)
def eye(x,y,s,r=0,mad=True):
    up=[(math.cos(math.pi-t*math.pi/14),-.62*math.sin(t*math.pi/14)**.8) for t in range(15)]; lo=[(a,-b*.8) for a,b in up]
    line(xf(up,x,y,s,r),2.8,3); line(xf(lo,x,y,s,r),2.6,3); line(el(x,y,s*.42,s*.42),2.4,3); scrib(x,y,s*.18,s*.2)
    for i in range(1,14):
        a=math.pi*(1-i/14); line(xf([(math.cos(a),-.62*math.sin(a)**.8),(math.cos(a)*1.22,-.62*math.sin(a)**.8*1.5-.05)],x,y,s,r),2,1)
    if mad:
        for i in range(7): a=R.random()*6.28; line(xf([(.44*math.cos(a),.36*math.sin(a)),(.62*math.cos(a+.1),.42*math.sin(a+.1)),(.82*math.cos(a),.34*math.sin(a))],x,y,s,r),1.3,1)
        for i in(-.3,.05,.4): line(xf([(i,.5),(i+.02,.9),(i-.03,1.2+R.random()*.9)],x,y,s,r),1.8,2)
def skull(x,y,s,r=0):
    line(xf([(-.55,.45),(-.62,.2),(-.86,-.1),(-.8,-.6),(-.45,-.95),(0,-1.05),(.45,-.95),(.8,-.6),(.86,-.1),(.62,.2),(.55,.45),(.48,.95),(0,1.05),(-.48,.95)],x,y,s,r),3,3,1.8,True)
    for q in(-1,1): line(xf(el(q*.36,-.08,.24,.28),x,y,s,r),2.4,2); c=xf([(q*.36,-.08)],x,y,s,r)[0]; scrib(*c,s*.17,s*.2,16,2.4)
    line(xf([(0,.2),(-.1,.42),(.1,.42)],x,y,s,r),2.4,2,1.2,True); line(xf([(-.48,.62),(.48,.62)],x,y,s,r),2.2,2); line(xf([(-.46,.8),(.46,.8)],x,y,s,r),1.8,2)
    for i in range(-4,5): line(xf([(i*.105,.56),(i*.105,.9)],x,y,s,r),1.8,1)
    line(xf([(.2,-1),(.12,-.75),(.3,-.62),(.2,-.45)],x,y,s,r),1.6,1)
def bone(x,y,s,r):
    line(xf([(-.8,-.1),(.8,-.1)],x,y,s,r),2.6,2); line(xf([(-.8,.1),(.8,.1)],x,y,s,r),2.6,2)
    for q in(-1,1):
        for p in(-1,1): line(xf(el(q*.92,p*.14,.17,.15),x,y,s,r),2.4,2)
def hand(x,y,s,r=0):
    line(xf([(-.4,.9),(-.42,.2),(-.75,-.1),(-.85,-.4),(-.68,-.42),(-.4,-.12),(-.4,-.95),(-.24,-1.),(-.2,-.2),(-.14,-1.15),(.02,-1.18),(.04,-.2),(.14,-1.02),(.3,-1.),(.24,-.15),(.42,-.75),(.56,-.7),(.46,.1),(.4,.9)],x,y,s,r),2.8,3)
    eye(*xf([(0,.3)],x,y,s,r)[0],s*.26,r,False)
def spiral(x,y,s): line([(x+s*(t/70)*math.cos(t*.42),y+s*(t/70)*math.sin(t*.42)) for t in range(71)],2.4,2)
def tally(x,y,n,s=20):
    for g in range(n):
        gx=x+(g%7)*s*3.1; gy=y+g//7*s*2.3
        for i in range(4): line([(gx+i*s*.45,gy+R.random()*4),(gx+i*s*.45+R.gauss(0,2),gy+s*1.4)],2.2,1)
        line([(gx-s*.35,gy+s*1.15),(gx+s*1.75,gy+s*.2)],2.2,1)
def man(x,y,s):   # the hanged one
    line([(x,y-3.2*s),(x,y-1.1*s)],2.2,3); line(el(x+.12*s,y-.75*s,.32*s,.38*s,rot=.4),2.6,3); line([(x,y-.4*s),(x-.03*s,y+.9*s)],3,3); line([(x,y-.2*s),(x-.45*s,y+.6*s)],2.4,2); line([(x,y-.2*s),(x+.4*s,y+.65*s)],2.4,2); line([(x-.03*s,y+.9*s),(x-.25*s,y+1.9*s)],2.4,2); line([(x-.03*s,y+.9*s),(x+.2*s,y+1.95*s)],2.4,2)
def mouth(x,y,s,r=0):
    line(xf(el(0,0,1,.5),x,y,s,r),3,3,2); line(xf(el(0,0,.84,.33),x,y,s,r),2.2,2)
    for i in range(-6,7): a=i/7; h=.33*math.sqrt(max(0,1-(a/.84)**2)) if abs(a)<.84 else 0; e=.5*math.sqrt(1-a*a); line(xf([(a-.05,-e),(a,-h*.35),(a+.05,-e)],x,y,s,r),1.9,1); line(xf([(a-.05,e),(a,h*.35),(a+.05,e)],x,y,s,r),1.9,1)
G={'O':[el(.5,.5,.42,.5,n=14)],'N':[[(0,1),(0,0),(.9,1),(.9,0)]],'E':[[(.8,0),(0,0),(0,1),(.8,1)],[(0,.5),(.6,.5)]],'M':[[(0,1),(.05,0),(.5,.7),(.95,0),(1,1)]],'R':[[(0,1),(0,0),(.6,.05),(.65,.4),(0,.5),(.8,1)]],'A':[[(0,1),(.45,0),(.9,1)],[(.2,.62),(.7,.62)]],'G':[[(.85,.15),(.4,0),(0,.5),(.4,1),(.85,.8),(.85,.55),(.5,.55)]],'I':[[(.3,0),(.3,1)]],' ':[]}
def word(t,x,y,s,r=0,w=2.2):
    cx=0
    for ch in t:
        dy=R.gauss(0,.06)
        for P in G[ch]: line(xf([(cx+a*.8,b+dy) for a,b in P],x,y,s,r),w,2,1)
        cx+=.62 if ch==' ' else (.45 if ch=='I' else 1.02)
cur[0]=95   # far layer, faint
for i in range(26): word(R.choice(['ONE MORE','ONE MORE','AGAIN','AGAIN','NO']),R.random()*W,R.random()*H*.94,16+R.random()*16,R.gauss(0,.12),1.6)
for i in range(8): tally(R.random()*W,R.random()*H*.9,5+int(R.random()*14),14)
for i in range(14): eye(R.random()*W,R.random()*H,18+R.random()*16,R.gauss(0,.4),False)
cur[0]=235   # near layer
eye(300,330,150); skull(690,560,140,-.08); hand(1010,330,135,.12); man(1270,470,95); eye(1560,620,120,.15); skull(1830,330,105,.18); mouth(1010,760,135,-.1); spiral(500,820,105); bone(1330,850,105,.4); bone(1450,250,90,-.6); spiral(1650,250,70); man(150,760,58); man(60,740,44); bone(780,200,80,.2); mouth(1830,790,85,.2); hand(330,700,70,-.4)
word('ONE MORE',1480,810,56,-.08,3); word('ONE MORE',560,300,44,.1,2.8); word('AGAIN',1150,130,50,-.05,2.8); word('AGAIN',90,930,40,.04,2.6); tally(780,900,11,22); tally(1580,410,8,20); eye(860,90,44); eye(520,120,34,.3); eye(1960,560,40,-.3); eye(1230,930,36); skull(1120,560,38,.3); skull(420,520,34,-.2)
im=im.resize((W,H),Image.LANCZOS)
sm=ImageChops.offset(im,7,3).filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.45)); im=ImageChops.lighter(im,sm)   # chalk dust, rubbed by a sleeve
im.save(sys.argv[1],quality=76,method=6)
