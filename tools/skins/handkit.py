# The bare hand of the first person laid out flat, and what is needed to paint on it. Used by hands.py.
# Every texel knows where it sits on the hand (rest pose, metres), so noise and lines run over the seams; drawings go on a canvas that is looked at from above the back.
import json,struct,math,os
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree
def load(f):
    b=open(f,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); off=28+l
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        return np.frombuffer(b,t,a['count']*n,off+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    P={}
    for p in j['meshes'][0]['primitives']: A=p['attributes']; P[j['materials'][p['material']]['name']]=dict(p=acc(A['POSITION']),n=acc(A['NORMAL']),uv=acc(A['TEXCOORD_0']),f=acc(p['indices']).reshape(-1,3).astype(int))
    par={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])}; wp=lambda i:np.array(j['nodes'][i].get('translation',[0,0,0]))+(wp(par[i]) if i in par else 0)
    return P,{n['name']:wp(i) for i,n in enumerate(j['nodes'])}
def reuv(uv):   # the hand gets the whole sheet, the forearm (nearly always under the bandage) a corner of it. The same line stands in combat/vmHandSkin.js
    arm=uv[:,1:2]>.667; return np.where(arm,np.stack([.56+uv[:,0]*.78,.705+(uv[:,1]-.667)*.86],1),uv/.7)
FN=['thumb','point','middle','ring','pink']; WX=-.6952
DN=np.array([-.25128,.25128,-.93476],np.float32); E1=np.array([.96792,.06523,-.24266],np.float32); E2=np.array([0,-.96572,-.25960],np.float32)   # the same three stand in vmHandSkin.js
class Hand: pass
def lay(glb,S=int(os.environ.get('HS',1536))):
    P,J=load(glb); d=P['bare']; H=Hand(); H.S=S; H.J=J; k=(d['p'][d['f']][:,:,0]<0).all(1); F=d['f'][k]; uv=reuv(d['uv'])*S; Q=np.concatenate([d['p'],d['n']],1).astype(np.float32); M=np.zeros((S,S),bool); A=np.zeros((S,S,6),np.float32)
    for t in F:
        T=uv[t]; x0,y0=np.floor(T.min(0)).astype(int); x1,y1=np.ceil(T.max(0)).astype(int)+1; x0=max(0,x0); y0=max(0,y0); x1=min(S,x1); y1=min(S,y1)
        if x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); (ax,ay),(bx,by),(cx,cy)=T; D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(D)<1e-9: continue
        u=((by-cy)*(X-cx)+(cx-bx)*(Y-cy))/D; v=((cy-ay)*(X-cx)+(ax-cx)*(Y-cy))/D; w=1-u-v; m=(u>=-.02)&(v>=-.02)&(w>=-.02)
        if m.any(): M[y0:y1,x0:x1]|=m; s=A[y0:y1,x0:x1]; s[m]=u[m][:,None]*Q[t[0]]+v[m][:,None]*Q[t[1]]+w[m][:,None]*Q[t[2]]
    H.mask=M; dist,ix=nd.distance_transform_edt(~M,return_indices=True); H.near=(ix[0]*S+ix[1]); H.wide=dist<8*S/1536; w=H.wide; A=A.reshape(-1,6)[H.near.ravel()].reshape(S,S,6)
    H.p=A[w][:,:3]; n=A[w][:,3:]; H.n=n/np.linalg.norm(n,axis=1,keepdims=True); H.y0=None
    gx=np.gradient(A[...,:3],axis=1); gy=np.gradient(A[...,:3],axis=0); H.sx=np.clip(np.linalg.norm(gx,axis=2),2e-5,4e-4); H.sy=np.clip(np.linalg.norm(gy,axis=2),2e-5,4e-4); H.sx=nd.median_filter(H.sx,5); H.sy=nd.median_filter(H.sy,5)
    H.a=WX-H.p[:,0]; H.z=H.p[:,2]; H.y=H.p[:,1]; best=np.full(len(H.p),9.,np.float32); H.f=np.zeros(len(H.p),int); H.t=np.zeros(len(H.p),np.float32); H.ang=np.zeros(len(H.p),np.float32); H.r=np.zeros(len(H.p),np.float32); H.len=[]
    for i,f in enumerate(FN):   # which finger, how far along it (0 the knuckle, 1 the tip), which side of it (0 = the back)
        B=np.array([J[f'R_{f}{q}'] for q in(1,2,3,4)]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(B,axis=0),axis=1))]; H.len.append(L/L[-1])
        for q in range(3):
            e=B[q+1]-B[q]; l=np.linalg.norm(e); e=e/l; h=(H.p-B[q])@e; lo=-9 if q==0 else 0; hc=np.clip(h,0 if q else -.012,l if q<2 else l*1.6); v=H.p-B[q]-hc[:,None]*e; r=np.linalg.norm(v,axis=1); m=(r<best)&(h>(-.004 if q==0 else -1)); 
            up=np.array([0,1,0])-e*e[1]; up/=np.linalg.norm(up); sd=np.cross(e,up); best[m]=r[m]; H.f[m]=i+1; H.t[m]=((L[q]+np.clip(h,-.01,l*1.6))/L[-1])[m]; H.ang[m]=np.arctan2(v@sd,v@up)[m]; H.r[m]=r[m]
    body=(best>.017)|((H.f>1)&(H.t<-.02)); H.f[body]=0; H.t[body]=0; c=np.array([1.392,-.056]); H.bang=np.arctan2(H.z-c[1],H.y-c[0]); H.back=np.clip((H.n[:,1]-.02)/.4,0,1); H.back=H.back*H.back*(3-2*H.back)
    # what the player sees of a gun hand is hardly ever its back: it is the mound of the thumb and the heel of the palm. A second canvas looks at them along D
    P=np.stack([H.a,H.z,H.y-1.392],1)*1000; H.u=P@E1; H.v=P@E2-75; H.sd=ss(.05,.35,np.stack([-H.n[:,0],H.n[:,2],H.n[:,1]],1)@DN)*(1-H.back); return H
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t): t=np.asarray(t)[...,None] if np.ndim(a)>1 or np.ndim(b)>=1 and np.ndim(t)>=1 and np.shape(b)[-1:]==(3,) else t; return a*(1-t)+b*t
def rgb(h): return np.array([(h>>16&255),(h>>8&255),(h&255)],np.float32)/255
# ---- noise in the space of the hand -----------------------------------------------------------------------------------------------------
_g={}
def vn(p,f,seed=0):   # value noise, f waves a metre
    if seed not in _g: _g[seed]=np.random.default_rng(seed+77).random((32,32,32)).astype(np.float32)
    q=p*f+seed*3.7; i=np.floor(q).astype(int); u=q-i; u=u*u*u*(u*(u*6-15)+10); g=_g[seed]; o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+g[(i[:,0]+a)&31,(i[:,1]+b)&31,(i[:,2]+c)&31]*(u[:,0] if a else 1-u[:,0])*(u[:,1] if b else 1-u[:,1])*(u[:,2] if c else 1-u[:,2])
    return o.astype(np.float32)
def fbm(p,f,o=4,seed=0,g=.5): s=0;k=1;t=0;[(s:=s+k*vn(p,f*2.03**i,seed+i),t:=t+k,k:=k*g) for i in range(o)]; return s/t
def ridge(p,f,o=3,seed=0): s=0;k=1;t=0;[(s:=s+k*(1-np.abs(2*vn(p,f*2.03**i,seed+i)-1)),t:=t+k,k:=k*.5) for i in range(o)]; return s/t
def warp(p,f,k,seed=0): return p+k*(np.stack([vn(p,f,seed+i) for i in range(3)],1)-.5)*2
def cells(p,size,seed=0,pts=None,k=3):   # distance to the wall between two cells (metres), the number of the cell, distance to its middle
    r=np.random.default_rng(seed)
    if pts is None: lo,hi=p.min(0)-size,p.max(0)+size; n=int(np.prod(hi-lo)/size**3); pts=r.uniform(lo,hi,(n,3))
    d,i=cKDTree(pts).query(p,k=k); A=pts[i[:,0]]; e=np.full(len(p),9.)
    for q in range(1,k): B=pts[i[:,q]]; m=(A+B)/2; v=B-A; l=np.linalg.norm(v,axis=1)+1e-9; e=np.minimum(e,((m-p)*v).sum(1)/l)
    return e.astype(np.float32),i[:,0],d[:,0].astype(np.float32)
# ---- the canvas over the back of the hand: a from the wrist to the fingers, z across. PX pixels a millimetre ----------------------------------
PX=int(os.environ.get('HPX',10)); A0,Z0=-60,-122; CW,CH=320*PX,182*PX
class Canvas:
    def __init__(s,n=1): s.im=[Image.new('L',(CW,CH)) for _ in range(n)]; s.d=[ImageDraw.Draw(i) for i in s.im]
    @staticmethod
    def xy(P): P=np.asarray(P,float); return np.stack([(P[...,0]-A0)*PX,(P[...,1]-Z0)*PX],-1)
    def line(s,P,w,v=255,c=0):   # P millimetres (a,z); w and v along it: a number or one per point
        Q=s.xy(P); w=np.broadcast_to(w,len(Q)); v=np.broadcast_to(v,len(Q))
        for i in range(len(Q)-1): r=w[i]*PX/2; s.d[c].line([tuple(Q[i]),tuple(Q[i+1])],fill=int(v[i]),width=max(1,int(round(2*r)))); r>1 and s.d[c].ellipse((Q[i][0]-r,Q[i][1]-r,Q[i][0]+r,Q[i][1]+r),fill=int(v[i]))
    def poly(s,P,v=255,c=0): s.d[c].polygon([tuple(q) for q in s.xy(P)],fill=int(v))
    def disc(s,a,z,r,v=255,c=0): x,y=s.xy([a,z]); r*=PX; s.d[c].ellipse((x-r,y-r,x+r,y+r),fill=int(v))
    def arr(s,c=0,blur=0): a=np.asarray(s.im[c],np.float32)/255; return nd.gaussian_filter(a,blur*PX) if blur else a
def over(H,a,back=True,order=1):   # what the canvas shows at every texel
    o=nd.map_coordinates(a,[(H.z*1000-Z0)*PX-.5,(H.a*1000-A0)*PX-.5],order=order,mode='nearest').astype(np.float32); return o*H.back if back else o
def side(H,a,w=True,order=1):   # the same for the second canvas: u from the wrist forward, v from the edge of the thumb (-80) to the heel (+10)
    o=nd.map_coordinates(a,[(H.v-Z0)*PX-.5,(H.u-A0)*PX-.5],order=order,mode='nearest').astype(np.float32); return o*H.sd if w else o
def spot(H,u,v): i=np.argmin((H.u-u)**2+(H.v-v)**2+1e4*(H.sd<.5)); return H.p[i]
def both(H,b,t): return over(H,b)+side(H,t)
def pick(H,b,t): return np.where(H.sd>H.back,side(H,t,False,0),over(H,b,False,0))*((H.sd+H.back)>.02)
def smooth(P,n=12):
    P=np.asarray(P,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; from_=np.linspace(0,t[-1],len(P)*n); from scipy.interpolate import PchipInterpolator as I; return np.stack([I(t,P[:,k])(from_) for k in range(P.shape[1])],1)
# ---- the living hand under every coat: tendons, the folds over the joints, the grain ------------------------------------------------------
def flesh(H,grain=.05,fold=.16,tendon=.5):
    h=np.zeros(len(H.p),np.float32); a,z=H.a*1000,H.z*1000
    for i,f in enumerate(FN[1:]):
        k=H.J[f'R_{f}1']; za=k[2]*1000; w=-48+(za+48)*np.clip(a/132,0,1)**.8; h+=tendon*np.exp(-((z-w)/1.9)**2)*ss(20,60,a)*ss(136,112,a)*H.back
    for i in range(1,6):
        L=H.len[i-1]; m=H.f==i; t=H.t; q=np.zeros_like(h)
        for c,s in((L[1],.085),(L[2],.055)): n=4.*(t-c)/s*3.0+1.7*vn(H.p,260,3+i); q+=(np.abs(((n/2)%1)*2-1)**.6-.5)*np.exp(-((t-c)/s)**2)
        h+=m*q*fold*(.35+.65*np.clip(np.cos(H.ang),0,1))
    e,_,_=cells(H.p,.0011,5); h+=grain*(np.clip(e/.00028,0,1)-.6)+grain*2.2*(fbm(H.p,420,3,9)-.5); return h
def finish(H,out,name,col,h,rough,metal,live,phase,size=1024,q=84):
    """col sRGB, h millimetres, the rest 0..1; one value a texel of H.p"""
    S=H.S; full=lambda v:(lambda A:(A.__setitem__(H.wide,v),A.reshape(-1,*A.shape[2:])[H.near.ravel()].reshape(A.shape))[1])(np.zeros((S,S)+np.shape(v)[1:],np.float32)); Hh=nd.gaussian_filter(full(h),.6*S/2048); dx=np.gradient(Hh,axis=1)*1e-3/H.sx; dy=np.gradient(Hh,axis=0)*1e-3/H.sy
    l=np.hypot(dx,dy); lim=1.6/(1.6+l); nx,ny=-dx*lim,-dy*lim; nz=np.ones_like(nx); L=np.sqrt(nx*nx+ny*ny+1); N=np.stack([nx/L*.5+.5,ny/L*.5+.5],-1); cv=np.clip(1+(Hh-nd.gaussian_filter(Hh,9*S/2048))*1.1,.45,1.25); C=full(np.clip(col,0,1))*cv[...,None]
    im=lambda A:np.clip(np.asarray(A)*255+.5,0,255).astype(np.uint8); rs=lambda A:Image.fromarray(im(A)).resize((size,size),Image.BOX if S%size==0 else Image.LANCZOS)
    rs(C).save(f'{out}/h_{name}_c.webp',quality=q,method=6); rs(np.concatenate([N,full(np.clip(rough,0,1))[...,None]],-1)).save(f'{out}/h_{name}_n.webp',quality=q+4,method=6)
    M=np.asarray(rs(np.stack([full(np.clip(metal,0,1)),full(np.clip(live,0,1)),full(np.clip(phase,0,1))],-1))); M=(M//4*4+2*(M>3)).astype(np.uint8); Image.fromarray(M).save(f'{out}/h_{name}_m.webp',quality=92,method=6); print(name,[os.path.getsize(f'{out}/h_{name}_{k}.webp')//1024 for k in 'cnm'],'KB',flush=True)
