"""Independent modular kit. +Y up, metres. Section lines are designer profiles, not character geometry."""
from forge import *
from math import sin,cos,pi
A=Pack()
maps=[web(D/'Input'/('rock_tile_floor_'+x+'_1k.jpg')) for x in ('diff','arm','nor_gl')]+[web('#000000')]
units=[dict(role="hero",id="Lotus",files=["hero/Lotus.glb"],provenance="pixiv VRoid beta CC0. Custom fit and Quaternius motion. See Notices/Source.md.")]
# stone, orichalcum, shadow joint, ivory sun, flame, teal inlay, lacquered guard, sapphire, crossweave, azure selvedge
palette=np.array([[.24,.32,.46],[.79,.4,.097],[.042,.056,.12],[.67,.73,.88],[1,.094,.017],[.024,.78,.94],[.066,.095,.16],[.036,.13,.55],[.022,.046,.123],[.12,.51,.91]])
def section(profile,ring,inks,cyclic=False):
 # Sealed bands between transverse sections
 start=len(p);N=len(ring)
 for shape in profile:
  for u,v in ring:p.append(shape(u,v))
 for i in range(len(profile)-1+int(cyclic)):
  a=start+i*N;b=start+(i+1)%len(profile)*N
  for k in range(N):
   h=(k+1)%N
   f.extend([[a+k,a+h,b+h],[a+k,b+h,b+k]])
   ink.extend([inks[i%len(inks)]]*2)
 if not cyclic:
  end=start+(len(profile)-1)*N
  for i in range(1,N-1):
   f.extend([[start,start+i+1,start+i],[end,end+i,end+i+1]])
   ink.extend([inks[0],inks[-1]])
def bevel(b):
 return [(-1+b,-1),(1-b,-1),(1,-1+b),(1,1-b),(1-b,1),(-1+b,1),(-1,1-b),(-1,-1+b)]
def axis(rings,n,inks,offset=(0,0,0),flute=False):
 def vertical(h,a,b):
  return lambda u,v:(a*u+offset[0],h+offset[1],b*v+offset[2])
 radius=lambda i:1 if not flute or i%3 else .905
 ring=bevel(.1) if n==0 else [(radius(i)*cos(pi*(2*i+1)/n),radius(i)*sin(pi*(2*i+1)/n)) for i in range(n)]
 section([vertical(h,w,d) for h,w,d in rings],ring,inks)
def arch(t0,t1,r,h,half,d,k,N):
 def archpiece(t):
  return lambda u,v:((r+half*u)*cos(t),h+(r+half*u)*sin(t),v*d)
 section([archpiece(t0+(t1-t0)*i/N) for i in range(N+1)],bevel(.21),[k])
def build(name,role='architecture'):
 global p,f,ink
 p=[];f=[];ink=[]
 if name=='Course':
  axis([(0,.963,.963),(.255,.999,.999),(.285,.998,.998),(.31,.989,.989)],0,[2,0,0])
 if name=='Minaret':
  axis([(0,.72,.72),(.18,.72,.72),(.25,.65,.65),(.31,.66,.66),(.41,.49,.49),(.65,.465,.465),(.78,.41,.41)],0,[2,0,1,0,2,1])
  axis([(.777,.413,.413),(.916,.366,.366),(.95,.359,.359),(1,.315,.315),(4.37,.297,.297),(4.44,.375,.375)],30,[2,1,2,0,1],flute=True)
  axis([(4.431,.387,.387),(4.51,.421,.421),(4.67,.58,.58),(4.73,.58,.58),(4.85,.524,.524),(4.93,.39,.39)],0,[2,0,1,2,0])
  axis([(4.924,.274,.274),(5.08,.251,.251),(5.64,.014,.014)],8,[1,6])
 if name=='Lintel':
  for i in range(12):
   a=pi*i/12;b=pi*(i+1)/12
   arch(a+.002,b-.002,3.42,0,.295+(.074 if i in (5,6) else 0),.294,0,3)
  for r in (3.06,3.175,3.674,3.803):arch(0,pi,r,0,.024,.312,1,30)
 if name=='Steps':
  for i in range(4):
   z=.79-.513*i
   axis([(0,1.998,.252),(.147+i*.185,1.998,.252),(.16+i*.185,1.976,.246),(.182+i*.185,1.96,.231)],0,[0,1,0],(0,0,z))
 if name=='Rail':
  for x in (-1.05,1.05):axis([(0,.139,.139),(.43,.132,.132),(.5,.163,.163),(.567,.147,.147),(.617,.094,.094)],0,[2,0,1,0],(x,0,0))
  for y in (.151,.358):axis([(y,1.52,.043),(y+.066,1.52,.048),(y+.093,1.515,.039)],0,[6,1])
 if name=='Beacon':
  axis([(0,.33,.33),(.118,.33,.33),(.21,.25,.25),(.241,.251,.251),(.295,.167,.167),(.588,.122,.122),(.733,.259,.259),(.824,.275,.275)],6,[2,0,1,2,0,0,1])
  axis([(.821,.195,.195),(.87,.213,.213),(1.25,.213,.213),(1.29,.195,.195)],6,[1,4,1])
  for i in range(6):
   t=pi*(i*2+1)/6
   axis([(.805,.021,.021),(1.303,.021,.021)],4,[6],(.214*cos(t),0,.214*sin(t)))
  axis([(1.284,.217,.217),(1.312,.404,.404),(1.36,.433,.433),(1.43,.273,.273),(1.56,.128,.128),(1.599,.109,.109),(1.79,.014,.014)],6,[6,1,2,0,1,1])
 if name=='Oracle':
  axis([(0,.03,.03),(.33,.178,.178),(.364,.221,.221),(.479,.271,.271),(.73,.315,.315),(.869,.21,.21),(.92,.146,.146),(1.216,.026,.026)],8,[1,6,1,4,4,1,6])
  for k in range(8):
   ang=k*pi/4
   def fold(y,u,r):
    return lambda a,b:((u+b*r*.49)*sin(ang)+a*r*cos(ang),y,(u+b*r*.49)*cos(ang)-a*r*sin(ang))
   section([fold(y,r,b) for y,r,b in [(.055,.297,.009),(.28,.39,.081),(.44,.523,.117),(.502,.55,.135),(.69,.55,.122),(.759,.563,.09),(1.044,.715,.008)]],bevel(.43),[6,0,1,2,1,6])
 if name=='Wing':
  # Three nested curved shoulder plates. Origin on the lower edge of the last lame.
  for i in range(3):
   def arc(t,i=i):
    return lambda u,v:((.119+.018*i+.006*u+.018*v)*cos(t),.255-.088*i-.045*v+.044*cos(t),(.145+.01*i+.007*u+.013*v)*sin(t))
   section([arc(-1.54+j*.22) for j in range(15)],bevel(.2),[6])
   def rim(t,i=i):
    return lambda u,v:((.139+.018*i+.006*u)*cos(t),.214-.088*i+.007*v+.044*cos(t),(.16+.01*i+.006*u)*sin(t))
   section([rim(-1.54+j*.22) for j in range(15)],bevel(.2),[1])
 if name=='Cuff':
  axis([(0,.066,.056),(.018,.072,.063),(.041,.065,.056),(.15,.073,.07),(.172,.076,.076),(.183,.083,.079),(.195,.075,.07)],10,[1,6,6,7,1,6])
 if name=='Stream':
  # Flat sewn strip. Rest pose hangs down with top edge at 0.84.
  def hem(t):
   return lambda u,v:(u*(.048-.017*t),t*.84+.012*u+.0015*v,v*.00087+.0028*u)
  section([hem(i/16) for i in range(17)],bevel(.16),[7,7,7,7])
 pts=np.asarray(p);pts[:,1]-=pts[:,1].min();t=np.asarray(f)
 # Independent closed islands
 from scipy.sparse import coo_matrix
 from scipy.sparse.csgraph import connected_components
 _,lab=connected_components(coo_matrix((np.ones(3*len(t)),(t.ravel(),np.roll(t,-1,1).ravel())),shape=(len(pts),len(pts))),directed=False)
 a,b,c=pts[t].transpose(1,0,2);vol=np.bincount(lab[t[:,0]],weights=np.einsum('ij,ij->i',a,np.cross(b,c)))
 flip=vol[lab[t[:,0]]]<0;t[flip]=t[flip,::-1]
 # Flat bevel normals and tangent UV projection
 pos=pts[t.ravel()];N=flat(pts,t).repeat(3,0);F=np.arange(len(pos)).reshape(-1,3)
 C=palette[np.repeat(ink,3)]
 if name=='Stream':
  C=np.where((abs(pos[:,0])>(.048-.017*pos[:,1]/.84)*.94)[:,None],np.array([.96,.61,.19]),np.array([.025,.21,.93]))
 uv=np.stack((np.where(abs(N[:,0])>.72,pos[:,2],pos[:,0]),np.where(abs(N[:,1])>.72,pos[:,2],pos[:,1])),1)*.64
 topology(pos.astype('f').astype(float),F,N)
 A=Pack()
 attr=dict(POSITION=A.attr(pos),NORMAL=A.attr(N),TEXCOORD_0=A.attr(uv),COLOR_0=A.attr(C))
 typ='hero' if role=='prop' else 'env'
 mat=A.mat(name,props if role=='prop' else maps,seamless=True)
 A.g['nodes']=[dict(name=name,mesh=0)];A.g['scenes'][0]['nodes']=[0];A.g['meshes']=[dict(name=name,primitives=[dict(attributes=attr,material=mat,indices=A.attr(F,'SCALAR',5123))])]
 file=typ+'/'+name+'.glb';A.save(dest/file)
 units.append(dict(id=name,role=role,files=[file],provenance="Original studio section drawings with CC0 Poly Haven maps. See Notices."))
props=[web(D/'Input'/('rock_tile_floor_'+x+'_1k.jpg'),512) for x in ('diff','arm','nor_gl')]+[web('#000000',512)]
if __name__=='__main__':
 for n in ['Course','Minaret','Lintel','Steps','Rail','Beacon','Oracle']:build(n)
 for n in ['Wing','Cuff','Stream']:build(n,'prop')
 (dest/'manifest.json').write_text(json.dumps({'units':units},indent=2))
