# The cleaver that points at what you win at the butcher's table: python -I cleaver.py out.webp
import sys; import numpy as np; from PIL import Image,ImageDraw; from scipy import ndimage as nd
W,H=600,1000; N=np.random.default_rng(8)
def noise(s,sx=1.):
    g=N.random((int(H/s)+3,int(W/s/sx)+3)); return nd.zoom(g,(H/(g.shape[0]-2),W/(g.shape[1]-2)),order=1)[:H,:W]
def poly(P,s=1.2): im=Image.new('L',(W,H)); ImageDraw.Draw(im).polygon(P,fill=255); return nd.gaussian_filter(np.asarray(im,np.float32)/255,s)
yy,xx=np.mgrid[:H,:W].astype(np.float32); n60,n20,n6=noise(60),noise(20),noise(6); scr=nd.gaussian_filter(N.random((H,W)),(.6,22)); scr=(scr-scr.min())/(scr.max()-scr.min()); scr=nd.rotate(np.pad(scr,300,mode='wrap'),62,reshape=False,order=1)[300:300+H,300:300+W]
# blade: spine on the right of the tang, the edge below, a bite out of it and one corner gone
B=[(84,382),(500,352),(528,384),(540,860)]+[(540-i*23,866+5*np.sin(i*2.1)+(14 if i in(7,8) else 0)+(-26 if i>18 else 0)) for i in range(1,20)]+[(70,826)]; b=poly(B)
hole=nd.gaussian_filter((np.hypot(xx-478,yy-420)<20).astype(np.float32),1.2); b=b*(1-hole)
edge=np.clip((yy-(790+.03*(300-xx)))/14,0,1); d=nd.distance_transform_edt(b>.5); bev=np.clip(1-d/7,0,1); up=np.clip((yy-352)/500,0,1)
v=.30+.16*n60+.10*(n20-.5)+.42*(scr-.5)+.20*np.exp(-((xx-yy*.35-150)/70)**2)*(1-edge)-.10*up; v=v*(1-edge)+edge*(.60+.30*(n20-.5)+.2*np.exp(-((xx-330)/120)**2)-.35*np.clip((yy-840)/40,0,1)*0); ln=np.exp(-((yy-(790+.03*(300-xx)))/3)**2); v-=.16*ln; v+=bev*np.where(yy<500,.22,-.05)-bev*(xx>480)*.2
col=np.dstack([v*1.0,v*.985,v*.95]); rust=np.clip((n60*.5+n20*.4+n6*.25-.66)*5,0,1)*(1-edge*.6); rust=np.maximum(rust,np.clip(1-np.abs(np.hypot(xx-478,yy-420)-24)/14,0,1)*.8*n20*1.4); col=col*(1-rust[...,None]*.75)+np.array([.23,.115,.06])*(rust*(.5+.7*n6))[...,None]
# blood: thrown up the blade from the edge, thick along it, run down and dried in the runs
bl=np.clip((up*1.25-.98+(n60-.5)*.85+(n20-.5)*.35)*7,0,1); im=Image.new('L',(W,H)); D=ImageDraw.Draw(im)
for i in range(70):
    a=N.uniform(-.9,.9); r=N.uniform(20,330)**1.0; x=330+np.sin(a)*r*1.1; y=800-np.cos(a)*r; q=N.uniform(2,11)*(1-r/420); D.ellipse((x-q*.7,y-q*1.5,x+q*.7,y+q*1.5),fill=255)
for x,l in((214,78),(332,120),(352,52),(455,96)): D.line([(x,800),(x+3,866+l)],fill=255,width=9); D.ellipse((x-6,858+l,x+11,882+l),fill=255)
sp=nd.gaussian_filter(np.asarray(im,np.float32)/255,1.4); sp=np.clip(sp*1.3,0,1); drip=sp*(yy>856); bl=np.maximum(bl,sp); z=nd.gaussian_filter(bl,3)*8+n20*2; gy,gx=np.gradient(z); sh=np.clip(.5-gx*1.0-gy*1.2,0,1.6); wet=np.array([.22,.016,.014])*(.28+.8*sh)[...,None]+(np.clip(sh-1.02,0,1)*.9)[...,None]*np.array([1,.86,.8]); col=col*(1-bl[...,None]*.93)+wet*bl[...,None]*.93
al=np.maximum(b,drip)
# the handle: two scales of dark wood on a tang, three pins, string wound round where it split
h=poly([(262,30),(300,14),(344,28),(352,120),(338,250),(346,330),(258,336),(266,250),(252,120)],1.4); u=(xx-301)/46; lit=np.clip(.55-u*.55,0,1)*np.sqrt(np.clip(1-u*u*.8,0,1)); gr=nd.gaussian_filter(N.random((H,W)),(30,1.2)); gr=(gr-gr.min())/(gr.max()-gr.min()); hc=np.array([.34,.215,.13])*(lit*1.25+.12)[...,None]*(.45+.9*gr)[...,None]; col=col*(1-h[...,None])+hc*h[...,None]; al=np.maximum(al,h)
f=poly([(250,326),(354,320),(362,372),(244,380)],1.2); col=col*(1-f[...,None])+(np.array([.42,.40,.37])*(.35+.7*lit+.3*(scr-.5))[...,None])*f[...,None]; al=np.maximum(al,f)
for y in(70,150,290): p=np.clip((11-np.hypot(xx-302,yy-y))/1.5,0,1); col=col*(1-p[...,None])+(.42-.02*(xx-302)-.02*(yy-y))[...,None]*p[...,None]*np.array([1,.86,.6])
for i in range(9):
    y=196+i*8.5+(xx-302)*.09+3*np.cos(u*1.4)*2; p=np.clip((4.6-np.abs(yy-y))/1.4,0,1)*(np.abs(u)<1.02)*(h>.3); col=col*(1-p[...,None])+(np.array([.52,.44,.33])*(.25+lit*1.1)*1.0 if 0 else np.array([.50,.42,.31])*(.22+lit*1.1)[...,None]*(1-.5*np.clip(np.abs(yy-y)/4.6,0,1))[...,None])*p[...,None]
I=Image.fromarray((np.clip(np.dstack([np.maximum(col,0)**.92,al]),0,1)*255).astype(np.uint8),'RGBA').resize((210,350),Image.LANCZOS); I.save(sys.argv[1],quality=84,method=6); B2=Image.new('RGB',(420,350),(22,20,20)); B2.paste(I,(0,0),I); len(sys.argv)>2 and B2.save(sys.argv[2])
