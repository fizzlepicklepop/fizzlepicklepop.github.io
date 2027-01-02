"""Create original raster app icons based on the supplied game's car/road motif."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
N=1024
im=Image.new('RGB',(N,N),'#172042');d=ImageDraw.Draw(im)
# solid background extends to edge for maskable PWA icons
d.rounded_rectangle((112,112,912,912),radius=126,fill='#195238',outline='#6c9662',width=9)
# road, checkered border, center lines
for j in range(8):
 for i in range(8):
  if (i+j)%2==0:
   x,y=192+i*80,192+j*80
   d.rectangle((x,y,x+79,y+79),fill='#1d6244')
d.rounded_rectangle((233,165,791,859),radius=100,fill='#e3d9c0')
d.rounded_rectangle((254,186,770,838),radius=82,fill='#303c4a')
for y in (218,337,456,575,694):d.rounded_rectangle((500,y,524,y+70),radius=9,fill='#e7dca1')
for i in range(8):
 x=264+i*62
 d.rectangle((x,237,x+61,285),fill='#f8f3d9' if i%2==0 else '#111927')
 d.rectangle((x,285,x+61,333),fill='#111927' if i%2==0 else '#f8f3d9')
# car silhouette and windows; visual language matches user-supplied road-sign art
d.rounded_rectangle((307,483,717,749),radius=78,fill='#101b2d')
d.rounded_rectangle((298,596,726,700),radius=43,fill='#d7263d',outline='#f6d6bd',width=11)
d.polygon([(324,597),(390,476),(624,476),(700,597)],fill='#d7263d',outline='#f6d6bd',width=11)
d.polygon([(401,502),(505,502),(505,588),(355,588)],fill='#aee6f2')
d.polygon([(523,502),(613,502),(677,588),(523,588)],fill='#8fc8de')
d.rounded_rectangle((326,617,392,647),radius=12,fill='#ffd759')
d.rounded_rectangle((632,617,698,647),radius=12,fill='#ffd759')
for x in (365,660):
 d.ellipse((x-48,666,x+48,762),fill='#121725',outline='#f6d6bd',width=10)
 d.ellipse((x-17,697,x+17,731),fill='#90a6b5')
# subtle gold ring for recognizable desktop/phone tile
d.rounded_rectangle((109,109,915,915),radius=132,outline='#f4c63d',width=10)
Path('icons').mkdir(exist_ok=True)
for size in (180,192,512):
 im.resize((size,size),Image.Resampling.LANCZOS).save(f'icons/icon-{size}.png',optimize=True)
