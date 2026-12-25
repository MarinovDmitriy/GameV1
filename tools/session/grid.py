import sys; from PIL import Image
o,c,*f=sys.argv[1:]; c=int(c); I=[Image.open(x).convert('RGB') for x in f]; w,h=I[0].size; s=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for i,m in enumerate(I): s.paste(m,(i%c*w,i//c*h))
s.save(o,quality=88)
