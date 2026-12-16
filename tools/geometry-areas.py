"""Measured areas of authored sleeves, cuff bands and undergloves, using exact TF poses."""
import array,json,math,sys,statistics
from pathlib import Path
def floats(p,type='f'):
 a=array.array(type);a.frombytes(p.read_bytes())
 if sys.byteorder!='little':a.byteswap()
 return a
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def unit(a):
 l=math.sqrt(dot(a,a));return tuple(x/l for x in a)
def xyz(a,b,c):return (a[b*c],a[b*c+1],a[b*c+2])
def area(a,b,c):return math.hypot(*cross(sub(b,a),sub(c,a)))*.5
def project(a,cam):
 eye=cam['eye'];z=unit(sub(cam['aim'],eye));x=unit(cross(z,(0,1,0)));y=cross(x,z)
 r=sub(a,eye);u=dot(r,z)
 if u<=0:return (None,None)
 lens=360/math.tan(cam['fov']*math.pi/360)
 return (640+lens*dot(r,x)/u,360-lens*dot(r,y)/u)
def metric(xs):
 xs=sorted(xs)
 return [round(xs[round((len(xs)-1)*k)],5) for k in [0,.01,.05,.5,.95,.99,1]]
def analyze(root):
 report=json.loads((root/'report.json').read_text())
 hero=next(a for r in report['paths'] for a in r['actors'] if a['id']==0)
 rest=floats(root/hero.get('source','model-0-interleaved.bin'));ix=floats(root/hero.get('indices','model-0-indices.bin'),'I')
 by=[]
 for shot in report['paths']:
  kind=shot['name']
  p=floats(root/(kind+'-actor-0-tf.bin'))
  for part in report['parts']:
   if part.get('asset')!='Atelier' or part.get('slot') not in [4,5,7,8] or not any(x in part['part'] for x in ('sleeve','Underglove')):
    continue
   e=part['triangleOffset']*3
   results=[];rawSmall=0;degenerate=0
   for i in range(e,e+3*part['triangles'],3):
    js=ix[i:i+3];p0=[xyz(rest,j,16) for j in js];p1=[xyz(p,j,8) for j in js]
    x0=area(*p0);x1=area(*p1)
    if x0<1e-7:rawSmall+=1;continue
    if x1<1e-9:degenerate+=1
    vals=(x1/x0,i//3)
    results.append((vals, [project(v,shot['s']['camera']) for v in p1]))
   k=sorted(results,key=lambda x:x[0])
   flat=[x for y in results for x in y[1] if None not in x]
   bounds=[round(fn(v[i] for v in flat),2) for fn in (min,max) for i in range(2)] if flat else []
   stats={'frame':shot['frame'],'shot':kind,'part':part['part'],'slot':part['slot'],
       'quantilesMin01_05_50_95_99_Max':metric([s[0][0] for s in results]),'rawBelow0p1SquareMm':rawSmall,
       'deformedBelow0p001SquareMm':degenerate,'measured':len(results),'projBounds':bounds,
       'compressBelow0p5':sum(r[0][0]<.5 for r in results),
       'stretchAbove1p5':sum(r[0][0]>1.5 for r in results),
       'mostCompressed':k[:3]}
   by.append(stats)
 return by
all=[x for d in sys.argv[1:] for x in analyze(Path(d))]
print(json.dumps(all,indent=1))
