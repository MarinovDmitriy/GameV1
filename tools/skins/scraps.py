# The walls again, small and in the colours of their rooms: tags and pages are cut from them.  python -I scraps.py skinsdir hallPlaces.js
import sys,re; import numpy as np; from PIL import Image
D,J=sys.argv[1:]; s=open(J).read()
for n,ink,hot in re.findall(r"^  (\w+): \{ ink: 0x(\w+), hot: 0x(\w+)",s,re.M):
    a=np.asarray(Image.open(f'{D}/wall_{n}.webp').convert('RGB').resize((1152,576),Image.LANCZOS),np.float32)/255; c=lambda h:np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)
    o=c(ink)*.055+a[...,0:1]*c(ink)*.78+a[...,1:2]*c(hot)*.7; Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save(f'{D}/scrap_{n}.webp',quality=66,method=6)
