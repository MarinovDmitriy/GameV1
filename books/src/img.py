from PIL import Image,ImageFilter,ImageDraw,ImageEnhance,ImageChops
import glob,os,numpy as np
B='/tmp/claude-0/s/194998455431/scratchpad/book/'; O='/home/user/gamev1/books/src/img/'; A='/home/user/gamev1/src/assets/faces/'
rng=np.random.default_rng(13)
def noise(w,h,octs=(4,9,21,60),seed=0):
    r=np.random.default_rng(seed); n=np.zeros((h,w))
    for i,o in enumerate(octs): n+=np.asarray(Image.fromarray((r.random((max(2,o*h//w+1),o))*255).astype('uint8')).resize((w,h),Image.BICUBIC),float)/255/(1.6**i)
    n-=n.min(); return n/n.max()
def bg(w,h,seed,cx=.5,cy=.5,red=1.0):
    y,x=np.mgrid[0:h,0:w]; d=np.hypot((x/w-cx)*1.5,(y/h-cy)*1.3); g=np.clip(1-d*1.35,0,1)**1.5; n=noise(w,h,seed=seed)
    a=np.zeros((h,w,3)); a[...,0]=(16 if red else 2)+g*(95*red)*(.45+n*.8); a[...,1]=(8 if red else 1)+g*12*n*red; a[...,2]=(10 if red else 2)+g*16*n*red
    return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def fit(m,w,h,pad):
    b=m.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox(); m=m.crop(b); k=min((w-2*pad)/m.width,(h-2*pad)/m.height); return m.resize((int(m.width*k),int(m.height*k)),Image.LANCZOS)
def comp(m,w,h,seed,pad=24,glow=(190,20,24),bright=1.35,red=1):
    s=bg(w,h,seed,red=red); m=fit(m,w,h,pad); p=((w-m.width)//2,(h-m.height)//2); a=m.getchannel('A')
    al=Image.new('L',(w,h)); al.paste(a,p); gl=al.filter(ImageFilter.GaussianBlur(16)); s=Image.composite(Image.blend(s,Image.new('RGB',(w,h),glow),.55),s,gl)
    rgb=ImageEnhance.Brightness(m.convert('RGB')).enhance(bright); s.paste(rgb,p,a); return s
for i,f in enumerate(sorted(glob.glob(B+'g/raw_*.png'))): comp(Image.open(f).convert('RGBA'),720,330,i).save(O+'g_'+os.path.basename(f)[4:-4]+'.jpg',quality=84)
skip=('card','rq','mask')
for i,f in enumerate(sorted(glob.glob(A+'*.webp'))):
    n=os.path.basename(f)[:-5]
    if n.startswith('card') or n.startswith('rq'): continue
    m=Image.open(f).convert('RGBA')
    if n.startswith('mask'): comp(m,900,1100,i,60,bright=1.15,**(dict(glow=(0,0,0),red=0) if n=='mask_gape' else {})).save(O+n+'.jpg',quality=86)
    else: comp(m,440,440,i,6,bright=1.15,red=.8).save(O+'b_'+n+'.jpg',quality=84)
def vig(im,k=.75):
    w,h=im.size; y,x=np.mgrid[0:h,0:w]; d=np.hypot(x/w-.5,y/h-.5)*1.42; v=1-k*np.clip(d-.35,0,1)**1.4*1.6; a=np.asarray(im,float)*np.clip(v,0,1)[...,None]; return Image.fromarray(a.astype('uint8'))
for f in glob.glob(B+'m/*.png'):
    m=Image.open(f).convert('RGB').crop((110,90,530,510)); vig(ImageEnhance.Brightness(m).enhance(1.15)).save(O+'m_'+os.path.basename(f)[:-4]+'.jpg',quality=82)
for i in range(8):
    vig(ImageEnhance.Brightness(Image.open(B+f'p/map{i}.jpg')).enhance(1.35),.6).save(O+f'map{i}.jpg',quality=84)
    vig(ImageEnhance.Brightness(Image.open(B+f'p/bell{i}.jpg').crop((280,30,920,670))).enhance(1.3),.6).save(O+f'bell{i}.jpg',quality=86)
# the page itself: black paper that has been bled on
for k in range(2):
    w,h=720,1278; n=noise(w,h,(5,13,40,160),seed=50+k); a=np.zeros((h,w,3)); a[...,0]=12+n*13; a[...,1]=6+n*6; a[...,2]=8+n*7
    im=Image.fromarray(a.astype('uint8')); sp=Image.new('L',(w*2,h*2)); d=ImageDraw.Draw(sp); r=np.random.default_rng(80+k)
    for (cx,cy,R) in ([(w*2,60,300),(0,h*2-120,260)] if k==0 else [(40,0,300),(w*2-30,h*2-40,280)]):
        for _ in range(260):
            t=r.random()*6.283; q=R*r.random()**.6*1.5; s=max(1.5,(1-q/(R*1.6))*46*r.random()**2.2); x=cx+np.cos(t)*q; y=cy+np.sin(t)*q; e=1+r.random()*1.2
            d.ellipse((x-s*e,y-s,x+s*e,y+s),fill=255)
        for _ in range(12):
            x=cx+(r.random()-.5)*R*1.7; L=80+r.random()*430; s=3+r.random()*7; y0=cy if cy<h else cy-R; d.line((x,y0,x,y0+L),fill=255,width=int(s)); d.ellipse((x-s,y0+L-s,x+s,y0+L+s*1.8),fill=255)
    sp=sp.resize((w,h),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)); im=Image.composite(Image.blend(im,Image.new('RGB',(w,h),(74,4,8)),.75),im,sp); im.save(O+f'page{k}.jpg',quality=80)
