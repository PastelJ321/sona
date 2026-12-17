"""Regenerate optical plates, laid paper and web type. Uses numpy, scipy, Pillow, fonttools and brotli."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
from PIL import Image,ImageDraw
assets=Path('public/assets/print')
rng=np.random.default_rng(321)
chars=''.join(p.read_text() for p in Path('src').rglob('*.ts*'))+''.join(map(chr,range(32,127)))
for p in Path('public/fonts').glob('IBM*.*'):
    if p.suffix not in ['.ttf','.woff2']:continue
    f=TTFont(p)
    s=subset.Subsetter()
    s.populate(text=chars)
    s.subset(f)
    f.flavor='woff2'
    f.save(assets/(p.stem+'.woff2'))
# Fibres collect in small patches, with a long grain parallel to the sheet.
n=512
h=Image.new('L',(n,n),130)
d=ImageDraw.Draw(h)
for _ in range(24000):
    x,y=rng.uniform(0,n,2)
    a=rng.normal(0,.72)
    l=rng.uniform(2,13)
    d.line((x,y,x+l*np.cos(a),y+l*np.sin(a)),int(rng.uniform(70,183)))
h=gaussian_filter(np.array(h,dtype=float),.55,mode='wrap')
dy,dx=np.gradient(h)
density=gaussian_filter(rng.normal(size=(n,n)),5,mode='wrap')
Image.fromarray(np.clip(135+1.4*dy+dx+140*density,0,255).astype('uint8')).save(assets/'stock.webp',quality=86)

# Relief tiles. A rounded distance field gives each piece a compressed base,
# softly rolled lip and an inset tool stroke. Light comes from upper left.
size=320
y,x=np.mgrid[-1:1:complex(size),-1:1:complex(size)]
x=x+.017*np.sin(y*7+x*4)+.016*np.cos(4*y)
y=y+.022*np.cos(7*x+3*y)-.014*np.cos(11*y-5*x)
r=np.hypot(x,y)
def line(*points):
    ds=[]
    for (a,b),(c,d) in zip(points,points[1:]):
        u,v=c-a,d-b
        f=np.clip(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1)
        ds.append(np.hypot(x-a-f*u,y-b-f*v))
    return np.min(ds,axis=0)
angle=np.arctan2(y,x)
for name,mask,groove,base in [
 ('S',line((.48,-.48),(.16,-.6),(-.21,-.57),(-.44,-.4),(-.45,-.2),(-.25,-.05),(.25,.08),(.46,.27),(.39,.47),(.21,.57),(-.18,.6),(-.48,.48))<.219,r+1,'54a7ce'),
 ('O',np.abs(np.hypot(x*1.13,y)-.56)<.255,r+1,'f8bb29'),
 ('N',line((-.49,.61),(-.49,-.59),(.46,.59),(.49,-.6))<.2,r+1,'8cb755'),
 ('A',np.minimum(line((-.53,.61),(0,-.6),(.52,.61)),line((-.29,.25),(.32,.23)))<.218,r+1,'f06e4c'),
 ('star-blob',r<.715+.133*np.cos(5*(angle+.27)),line((-.25,.03),(-.08,.2),(.27,-.2)),'efb932'),
 ('nib-pebble',r+.21*y<.75,line((-.32,.3),(0,-.39),(.32,.3)),'66b3d3'),
 ('keyhole-stamp',r<.75,np.minimum(r+.025,np.hypot(x*1.8,y+.14))*.35,'df8850'),
 ('stopwatch-pill',(r<.73)|((abs(x)<.17)&(y<0)&(y>-.86)),line((0,-.4),(0,0),(.31,.14)),'ed785d'),
 ('wave-disc',r<.77,abs(y-.14*np.sin(x*7))+(abs(x)>.48),'59abcc')]:
    m=gaussian_filter(mask.astype(float),7)>.5
    dst=gaussian_filter(distance_transform_edt(m),5)
    z=43*np.sqrt(np.maximum(0,1-np.maximum(1-dst/39,0)**2))+dst*.07
    z+=.95*np.sin(14*x+5*y)+.76*np.cos(16*y-6*x)
    stamp=np.hypot((x+.22)*.8,y-.38)
    z+=.4*np.sin(stamp*134)*np.exp(-stamp**2*11)-3*np.exp(-stamp**2*22)
    z-=6*np.exp(-(groove/.044)**2)
    z+=gaussian_filter(rng.normal(size=r.shape),.8)*.55
    dy,dx=np.gradient(z)
    light=(.79+dx*.4+dy*.63)/np.sqrt(1+dx**2+dy**2)
    color=np.array(list(bytes.fromhex(base)))
    rgb=np.clip(color*(.64+.44*light[:,:,None])+np.maximum(light[:,:,None]-.68,0)*95,0,255)
    Image.fromarray(np.dstack([rgb,m*255]).astype('uint8')).save(assets/(name+'.webp'),quality=91)
