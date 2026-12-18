"""LAST BELL economy simulator: RoR2-style difficulty, director, XP, cards, reliquary (777)."""
import random, math, statistics as st, sys
from collections import deque

D = float(sys.argv[1]) if len(sys.argv) > 1 else 2.0   # 1 Vigil / 2 Requiem / 3 Damnation
RUNS = int(sys.argv[2]) if len(sys.argv) > 2 else 600
TMAX = 200*60
# ---------------- difficulty ----------------
def coeff(t, stage): return (1 + 0.0506*D*t/60) * 1.15**stage
def mlevel(C): return 1 + (C-1)/0.33
LABELS=[(1,"Dusk"),(1.6,"Nightfall"),(2.3,"Vespers"),(3.2,"Compline"),(4.3,"Penance"),
        (5.8,"Inquisition"),(7.8,"THE BELL TOLLS"),(10.5,"IT SEES YOU"),(14,"NO ABSOLUTION")]
def label(C): return [n for c,n in LABELS if C>=c][-1]
# ---------------- director ----------------
K = 10.0                                  # credits multiplier (horde game, RoR2 uses 0.75)
MOBS = {  # name: hp, cost, weight, min_stage
 'ghoul':(60,8,50,0),'acolyte':(45,12,30,0),'juggernaut':(400,40,15,0),'warden':(1500,200,5,1)}
ELITE1=(4,6); ELITE2=(18,36)              # hp mult, cost mult (RoR2)
XPK = 1.0
import os
PDMG=float(os.environ.get('PDMG',.03)); PHP=float(os.environ.get('PHP',.04)); G=float(os.environ.get('G',1.12))
def need(L): return 150*G**(L-1)
CHEST_X = 9600.0                          # random reliquary: p = cost/(X*(1+0.4C)) -> ~1 per 20 min
BELL_AVG = 7.5*60                         # avg time between boss kills (stage)
# ---------------- weapons ----------------
# slot, tier, single-target dps, aoe factor
W = {'revolver':(1,0,120,1.0),'katana':(2,0,112,1.6),'shotgun':(3,1,157,1.4),'smg':(3,1,168,1.0),
     'rifle':(3,2,252,1.1),'wavesword':(2,2,154,3.0),'skullmg':(3,3,408,1.3),'flamer':(3,3,300,2.4),
     'victoria':(3,4,550,2.0),'sayonara':(1,4,720,1.2)}
TIERW={1:['shotgun','smg'],2:['rifle','wavesword'],3:['skullmg','flamer'],4:['victoria','sayonara']}
def spin_table(stage, boss):
    w = {1:20,2:40,3:30,4:10} if boss else {1:55,2:30,3:12,4:3}
    if stage<1: w[3]=0
    if stage<3: w[4]=0
    return w
# ---------------- cards ----------------
R=['W','B','P','G']; RW=[62,27,9,2]; RIDX={r:i for i,r in enumerate(R)}
CARDS = {  # name: values per rarity (None = not in that rarity), stat
 'slot1':[.05,.10,.15,.30],'slot2':[.05,.10,.15,.30],'slot3':[.05,.10,.15,.30],
 'cdr':[.02,.05,.07,.10],'dash':[None,None,1,None],'aspd':[.04,.08,.12,.20],
 'critc':[.03,.06,.09,.15],'critd':[.10,.20,.30,.50],'hp':[.05,.10,.15,.25],
 'leech':[.005,.01,.015,.03],'move':[.03,.06,.09,.15],'wave':[.05,.10,.15,.25],
 'magnet':[.10,.20,.30,.50],'xp':[.03,.06,.09,.15],'regen':[.3,.6,1,2],'armor':[5,10,15,25],
 'sin':[.03,.06,.09,.15],'harvest':[None,1,2,4],'echo':[None,None,None,1],
 'frozen':[None,None,1,2],'vit':[10,20,35,60],'rites':[None,None,.30,.60]}
CAP={'dash':2,'echo':3,'leech':.10,'move':.60,'wave':1.0,'frozen':4}
OFF={'slot1','slot2','slot3','aspd','critc','critd','sin','rites'}
def roll_card(rar, have):
    pool=[n for n,v in CARDS.items() if v[RIDX[rar]] is not None and not
          (n in CAP and have.get(n,0)>=CAP[n])]
    n=random.choice(pool); return n, CARDS[n][RIDX[rar]]
def roll_rarity(boss=False):
    return random.choices(['P','G'],[80,20])[0] if boss else random.choices(R,RW)[0]

class Player:
    def __init__(s):
        s.slots={1:'revolver',2:'katana',3:None}; s.st={}; s.cards=[]; s.L=1
    def g(s,k): return s.st.get(k,0)
    def slot_dps(s,i):
        w=s.slots[i]
        if not w: return 0
        _,_,dps,aoe=W[w]
        cc=min(1,0.05+s.g('critc')); cd=2+s.g('critd')+max(0,0.05+s.g('critc')-1)
        return (1+PDMG*(s.L-1))*dps*aoe*(1+s.g('slot%d'%i))*(1+s.g('sin')+0.5*s.g('rites'))*(1+s.g('aspd'))*(1+cc*(cd-1))
    def dps(s): return max(s.slot_dps(i) for i in (1,2,3))
    def tough(s):  # crowd tolerance multiplier
        return (1+s.g('vit')/100)*(1+s.g('hp'))*(1+s.g('armor')/100)*(1+3*s.g('leech'))*(1+0.05*s.g('regen'))\
               *(1+0.3*s.g('harvest')/4)*(1+0.5*s.g('move'))*(1+0.15*s.g('dash'))*(1+0.1*s.g('echo'))
    def add(s,n,v):
        if n=='cdr': s.st['cdrm']=max(0.30,s.st.get('cdrm',1)*(1-v))
        s.st[n]=s.g(n)+v
        if n in CAP: s.st[n]=min(s.st[n],CAP[n])
        s.cards.append(n)
    def pick(s, offer):
        if random.random()<0.6:
            base=s.dps(); best=None;bg=-1
            for r,n,v in offer:
                old=dict(s.st); s.st[n]=s.g(n)+v; gain=s.dps()-base; s.st=old
                if gain>bg: bg=gain;best=(r,n,v)
            if bg>0: return best
        return max(offer,key=lambda o:RIDX[o[0]])
    def weapon(s,w):  # True if equipped
        slot,tier,_,_=W[w]; cur=s.slots[slot]
        if cur==w: return False
        if cur is None or W[cur][1]<tier or (W[cur][1]==tier and W[w][2]*W[w][3]>W[cur][2]*W[cur][3]):
            s.slots[slot]=w; return True
        return False

def run(seed):
    random.seed(seed); p=Player(); t=0; stage=0; credits=0; nxt=None; next_wave=0
    alive=deque(); kills=0; xp=0; L=1; lvl_times=[]; chests=0; spins=[]; gold_seen=0
    next_bell=BELL_AVG*random.uniform(.75,1.3); boss_hp=0; snaps={}; dead=None; KS=[100,500,1000,2500,5000,7500,10000,15000]
    tsnap={}
    while t<TMAX:
        t+=1; C=coeff(t,stage); ml=mlevel(C); hpm=1+0.3*(ml-1)
        credits+=K*(1+0.4*C)
        wave = t>=next_wave                                 # spawn waves every 3-5 s (src/enemies/director.js)
        if wave: next_wave=t+random.uniform(3,5)
        while wave:
            if nxt is None:
                c=[(n,v) for n,v in MOBS.items() if stage>=v[3]]
                nxt=random.choices([n for n,_ in c],[v[2] for _,v in c])[0]
            hp,cost,_,_=MOBS[nxt]
            if credits<cost: break
            m=1;cm=1
            if stage>=5 and credits>=cost*ELITE2[1] and random.random()<.3: m,cm=ELITE2
            elif credits>=cost*ELITE1[1] and random.random()<.3: m,cm=ELITE1
            credits-=cost*cm; alive.append([hp*m*hpm,cost*cm]); nxt=None
        # boss
        if t>=next_bell:
            boss_hp=2100*hpm*6; next_bell=t+BELL_AVG*random.uniform(.75,1.3)+90
        # player kills
        p.L=L; full=p.dps()*0.55
        budget=full
        bosskill=False
        if boss_hp>0:
            boss_hp-=full*0.5; budget=full*0.5
            if boss_hp<=0: boss_hp=0; alive.appendleft([0,600])
        budget*=min(2.0, max(1,len(alive)))
        while alive and budget>0:
            a=alive[0]
            if a[0]<=budget:
                budget-=a[0]; alive.popleft(); kills+=1; cost=a[1]
                xp+=cost*C*XPK*(1+p.g('xp'))
                boss = cost==600
                if boss: stage+=1
                if boss or random.random()< cost/(CHEST_X*(1+0.4*C)):
                    chests+=1; tw=spin_table(stage,boss)
                    tier=random.choices(list(tw),list(tw.values()))[0]
                    w=random.choice(TIERW[tier])
                    if w=='wavesword' and p.slots[2]=='wavesword': w='rifle'
                    if not p.weapon(w):
                        p.add(*roll_card(R[min(3,tier-1)],p.st))
                    spins.append((t,tier,w,boss))
                if boss:
                    offer=[(r,)+roll_card(r,p.st) for r in [roll_rarity(True) for _ in range(3)]]
                    p.add(*p.pick(offer)[1:])
                while xp>=need(L):
                    xp-=need(L); L+=1; lvl_times.append(t)
                    rs=[roll_rarity() for _ in range(3)]; gold_seen+='G' in rs
                    offer=[(r,)+roll_card(r,p.st) for r in rs]
                    p.add(*p.pick(offer)[1:])
                for k in KS:
                    if kills==k: snaps[k]=dict(t=t,L=L,C=C,stage=stage,chests=chests,dps=p.dps(),
                         hp=60*hpm,slots=dict(p.slots),gold=sum(1 for _ in [0]) and gold_seen)
            else:
                a[0]-=budget; budget=0
        if t%300==0: tsnap[t//60]=dict(kills=kills,L=L,C=C,alive=len(alive),stage=stage,chests=chests,
                                       kpm=None,dps=p.dps(),hpm=hpm,tough=p.tough(),lv=len(lvl_times))
        press=(len(alive)+ (15 if boss_hp>0 else 0))*(1+0.2*(ml-1))/((1+PHP*(L-1))*p.tough())
        if press > 45: dead=t; break
    return dict(snaps=snaps,tsnap=tsnap,dead=dead,lvl_times=lvl_times,spins=spins,p=p,kills=kills)

R_=[run(i) for i in range(RUNS)]
def pct(xs,q):
    xs=sorted(xs); return xs[min(len(xs)-1,int(q*len(xs)))] if xs else float('nan')
print(f"=== Difficulty D={D}  runs={RUNS} ===")
deaths=[r['dead']/60 if r['dead'] else TMAX/60 for r in R_]
print(f"run length min: p10 {pct(deaths,.1):.0f} | median {pct(deaths,.5):.0f} | p90 {pct(deaths,.9):.0f}")
kl=[r['kills'] for r in R_]
print(f"kills at death: p10 {pct(kl,.1)} | median {pct(kl,.5)} | p90 {pct(kl,.9)}")
print("\nBY KILLS (median among runs that reached it)")
print(f"{'kills':>6} {'reach%':>6} {'min':>5} {'lvl':>4} {'coef':>5} {'label':>15} {'stage':>5} {'chests':>6} {'ghoulHP':>7} {'DPS':>6}")
for k in [100,500,1000,2500,5000,7500,10000,15000]:
    s=[r['snaps'][k] for r in R_ if k in r['snaps']]
    if not s: print(f"{k:>6} {0:>6}"); continue
    med=lambda f: st.median([x[f] for x in s])
    print(f"{k:>6} {100*len(s)/RUNS:>5.0f}% {med('t')/60:>5.1f} {med('L'):>4.0f} {med('C'):>5.2f} {label(med('C')):>15} {med('stage'):>5.0f} {med('chests'):>6.0f} {med('hp'):>7.0f} {med('dps'):>6.0f}")
print("\nBY TIME (median among alive)")
print(f"{'min':>4} {'alive%':>6} {'kills':>6} {'kpm':>5} {'lvl':>4} {'lvl-up every':>12} {'coef':>5} {'mobLvl':>6} {'chests':>6} {'DPS/ghoulHP':>11}")
for m in [5,10,15,20,30,45,60,75,90,120,150]:
    s=[r for r in R_ if m in r['tsnap']]
    if not s: continue
    med=lambda f: st.median([r['tsnap'][m][f] for r in s])
    prev=[r['tsnap'].get(m-5) for r in s]
    kpm=st.median([(r['tsnap'][m]['kills']-(r['tsnap'][m-5]['kills'] if m-5 in r['tsnap'] else 0))/5 for r in s])
    gaps=[]
    for r in s:
        lt=[x for x in r['lvl_times'] if (m-5)*60<x<=m*60]
        if lt: gaps.append(300/len(lt))
        else: gaps.append(300)
    ratio=st.median([r['tsnap'][m]['dps']/(60*r['tsnap'][m]['hpm']) for r in s])
    print(f"{m:>4} {100*len(s)/RUNS:>5.0f}% {med('kills'):>6.0f} {kpm:>5.0f} {med('L'):>4.0f} {st.median(gaps):>10.0f} s {med('C'):>5.2f} {mlevel(med('C')):>6.0f} {med('chests'):>6.0f} {ratio:>11.1f}")
print("\nWEAPON MILESTONES (% of runs that REACHED N kills and own it)")
for w in ['wavesword','rifle','skullmg','flamer','victoria','sayonara','FULL SET']:
    row=[]
    for k in [500,1000,2500,5000,10000]:
        c=0; n_=0
        for r in R_:
            if k not in r['snaps']: continue
            n_+=1; sl=r['snaps'][k]['slots']
            if w=='FULL SET': ok=sl[1]=='sayonara' and sl[2]=='wavesword' and sl[3]=='victoria'
            else: ok=w in sl.values() or (w in('rifle','skullmg','flamer') and sl[3] and W[sl[3]][1]>=W[w][1])
            c+=bool(ok)
        row.append(f"{100*c/max(1,n_):5.1f}%")
    print(f"{w:>10}: "+"  ".join(f"{k}k:{v}" if False else v for k,v in zip([500,1000,2500,5000,10000],row)))
print("            (columns: 500 / 1000 / 2500 / 5000 / 10000 kills)")

sp=[s_ for r in R_ for s_ in r['spins']]
print(f"\nreliquary spins total {len(sp)}: boss {sum(1 for x in sp if x[3])}, random {sum(1 for x in sp if not x[3])}")
for m in [10,20,30,45,60,90]:
    rnd=[sum(1 for x in r['spins'] if not x[3] and x[0]<=m*60) for r in R_ if (r['dead'] or 1e9)>=m*60]
    if rnd: print(f"  random chests by {m:>3} min: mean {st.mean(rnd):.2f}, P(0) {100*sum(1 for x in rnd if x==0)/len(rnd):.0f}%")

