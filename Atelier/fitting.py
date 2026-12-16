from forge import *
from scipy.spatial.transform import Rotation
from collections import defaultdict
h=GLB(D/'Input/Source.vrm');G=h.g;v=G['extensions']['VRM']
assert v['meta']['licenseName']=='CC0'
names='Brow Mouth Iris Glints Sclera Complexion Cilia Liner Tear Hands Jacquard Clasp Silk Boots Nape Raven Violet'.split()
A=Pack();g=A.g;g['nodes']=copy.deepcopy(G['nodes']);g['scenes']=G['scenes']
X=np.array([-1,1,-1])*1.8/1.9215537
for n in g['nodes']:
 n['translation']=(X*n['translation']).tolist()
 if 'mesh' in n:n['name']='Lotus'+n['name']
g['skins']=[]
for s in G['skins']:
 mat=h.read(s['inverseBindMatrices'],'MAT4').copy();mat[:,12:15]*=X
 g['skins'].append(dict(s,inverseBindMatrices=A.attr(mat,'MAT4')))
def read(m,k):return h.read(m[k],h.g['accessors'][m[k]]['type'])
def solid(x,uv,w,j,ids,f,morph,mode):
 # Preserve seams. Only the topology operation uses welded positions.
 from scipy.spatial import cKDTree
 x=x.astype("f").astype(float)
 # Join exporter seams before closing neckline, waist and wrist loops
 for a,b in sorted(cKDTree(x).query_pairs(.000006)):x[b]=x[a]
 f=np.asarray(f,dtype=int)
 unique,ii=np.unique(x.round(6),axis=0,return_inverse=True)
 ii=ii.reshape(-1)
 y=ii[f];edges=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]])
 counts=defaultdict(list)
 for a,b in edges: counts[tuple(sorted([ii[a],ii[b]]))].append((a,b))
 boundary=[pair[0] for pair in counts.values() if len(pair)==1]
 if mode=='sheet' and len(boundary):
  # Watertight backing offset along the artist's surface normals.
  a,b=np.array(boundary).T;l=len(x)
  offset=smooth(unique,y)[ii]*.00024
  x=np.vstack([x,x-offset]);ids=np.tile(ids,2)
  f=np.vstack([f,f[:,::-1]+l,np.column_stack([b,a,a+l]),np.column_stack([b,a+l,b+l])])
 elif len(boundary):
  nxt={ii[a]:(a,b) for a,b in boundary}
  caps=[]
  while nxt:
   start=pt=next(iter(nxt));loop=[]
   while True:
    a,b=nxt.pop(pt);loop.append(a);pt=ii[b]
    if pt==start:break
   q=x[loop].mean(0);c=len(x)
   x=np.vstack([x,q]);ids=np.r_[ids,ids[loop[0]]]
   for a,b in zip(loop,loop[1:]+loop[:1]):caps.append([b,a,c])
  f=np.vstack([f,caps])
 # Ensure every shell is facing out, even if a source island is reversed.
 un,inv=np.unique(x.round(6),axis=0,return_inverse=True);t=inv.reshape(-1)[f]
 from scipy.sparse import coo_matrix
 from scipy.sparse.csgraph import connected_components
 cm=coo_matrix((np.ones(3*len(t)),(t.ravel(),np.roll(t,-1,1).ravel())),shape=(len(un),len(un)))
 _,lab=connected_components(cm,directed=False)
 a,b,c=x[f].transpose(1,0,2);vol=np.bincount(lab[t[:,0]],weights=np.einsum('ij,ij->i',a,np.cross(b,c)))
 flip=vol[lab[t[:,0]]]<0;f[flip]=f[flip,::-1]
 # Keep smooth authored surfaces. Split normals locally at folds and cap creases.
 normals=smooth(x,f);fn=flat(x,f)
 special=np.flatnonzero(np.einsum('ij,ij->i',fn,normals[f].sum(axis=1))<.04)
 if len(special):
  idx=f[special].ravel();f[special]=np.arange(len(idx)).reshape(-1,3)+len(x)
  x=np.vstack((x,x[idx]));ids=np.r_[ids,ids[idx]];normals=np.vstack((normals,np.repeat(fn[special],3,axis=0)))
 return x,f,uv[ids],w[ids],j[ids],normals,[q[ids] for q in morph]
def compile():
 for mi,m in enumerate(G['meshes']):
  parts=defaultdict(list)
  pr=m['primitives'][0];a=pr['attributes'];P=read(a,'POSITION')*X;P[:,1]-=.0001448993;uv=read(a,'TEXCOORD_0')
  j=read(a,'JOINTS_0');w=read(a,'WEIGHTS_0')
  morph=[read(pr['targets'][k],'POSITION')*X for k in [10,2,3]] if mi==0 else []
  if mi==2:
   for p,t,ids,ma in json.loads((D/'cache/locks.json').read_text()):
    parts[ma].append(solid(np.array(p)*X,uv,w,j,np.array(ids),np.array(t),[],'lock'))
  else:
   for i,p in enumerate(m['primitives']):
    if mi==1 and i in (1,5):continue # feet inside boots and the school tie
    ma=p['material']
    if ma in parts:continue
    merged=np.concatenate([h.read(pr['indices'],'SCALAR').ravel() for u,pr in enumerate(m['primitives']) if pr['material']==ma and (mi!=1 or u not in (1,5))])
    ids,inv=np.unique(merged,return_inverse=True)
    parts[p['material']].append(solid(P[ids],uv,w,j,ids,inv.reshape(-1,3),morph,'sheet' if mi==0 else 'cap'))
  obj=dict(name='Cloud'+str(mi),primitives=[])
  if morph:obj.update(weights=[0,0,0],extras=dict(targetNames=['Blink','Angry','Joy']))
  for ma,pcs in parts.items():
   cat=lambda k:np.concatenate([o[k] for o in pcs])
   x=cat(0);n=cat(5)
   f=np.vstack([o[1]+int(base) for base,o in zip(np.cumsum([0]+[len(o[0]) for o in pcs]),pcs)])
   bad=np.linalg.norm(n,axis=1)<.1;n[bad]=[0,1,0]
   try:topology(x.astype('f').astype(float),f,n)
   except Exception as ex:print('FAIL',names[ma],ex)
   attrs=dict(POSITION=A.attr(x),NORMAL=A.attr(n),TEXCOORD_0=A.attr(cat(2)),JOINTS_0=A.attr(cat(4),ct=5123),WEIGHTS_0=A.attr(cat(3)))
   pr=dict(attributes=attrs,indices=A.attr(f,'SCALAR',5123),material=material(ma))
   if morph:pr['targets']=[dict(POSITION=A.attr(np.vstack([o[6][k] for o in pcs]))) for k in range(3)]
   obj['primitives'].append(pr);print(names[ma],len(f))
  A.add('meshes',obj)
def material(ma):
 k=v['materialProperties'][ma]['textureProperties']['_MainTex'];im=G['images'][k];fn=D/'cache'/('skin%d.webp'%ma)
 if not fn.exists():fn.write_bytes(web(bytes(h.view(im['bufferView'])[0])))
 return A.mat(names[ma],[fn.read_bytes(),cloth if ma in (10,12,13) else soft,normTex if ma in (10,12) else flatTex,white if ma in (2,3) else black],ma in [0,1,2,3,4,6,7,8,14])
if __name__=='__main__':
 soft,flatTex,white,black=[web(c) for c in ['#ec3455','#8080ff','#ffffff','#000000']]
 tex=D/'Input';cloth=web(tex/'weave.jpg');normTex=web(tex/'weave-normal.jpg')
 compile()
 if (D/'motion.py').exists():
  from motion import retarget
  retarget(A)
 A.save(dest/'hero/Lotus.glb')
