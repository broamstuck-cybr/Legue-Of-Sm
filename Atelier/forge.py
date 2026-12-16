"""GLB writer and rest-space checks. No engine dependencies."""
from pathlib import Path
import sys,json,struct,copy,subprocess,io
import numpy as np
D=Path(__file__).resolve().parent
sys.path.insert(0,str(D.parent))
from validate_assets import GLB,topology
dest=D.parent/'Moonpass/public/assets'
def pack(x,t,pad):
 x+=pad*(-len(x)%4)
 return struct.pack('<I4s',len(x),t)+x
class Pack:
 def __init__(self):
  self.g=dict(asset={'version':'2.0','generator':'Astra • Lune'},accessors=[],bufferViews=[],buffers=[],meshes=[],nodes=[],scene=0,scenes=[dict(nodes=[])],samplers=[dict(wrapS=10497,wrapT=10497)],textures=[],images=[],extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],materials=[])
  self.data=bytearray();self.used={}
 def add(self,k,v):
  self.g[k].append(v);return len(self.g[k])-1
 def view(self,b):
  self.data+=bytes(-len(self.data)%4)
  v=self.add('bufferViews',dict(buffer=0,byteLength=len(b),byteOffset=len(self.data)))
  self.data+=b;return v
 def attr(self,x,t=None,ct=5126):
  x=np.asarray(x,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[ct])
  if t=='SCALAR':x=x.reshape(-1,1)
  if t is None:t='VEC'+str(x.shape[1])
  return self.add('accessors',dict(bufferView=self.view(x.tobytes()),componentType=ct,type=t,count=len(x),min=x.min(0).tolist(),max=x.max(0).tolist()))
 def tex(self,b):
  if b not in self.used:
   i=self.add('images',dict(mimeType='image/webp',bufferView=self.view(b)))
   self.used[b]=self.add('textures',dict(sampler=0,extensions={'EXT_texture_webp':dict(source=i)}))
  return {'index':self.used[b]}
 def mat(self,name,maps,alpha=False,seamless=False):
  c,l,n,e=[self.tex(x) for x in maps]
  return self.add('materials',dict(name=name,pbrMetallicRoughness=dict(baseColorTexture=c,roughnessFactor=.65,metallicFactor=0),occlusionTexture=l,normalTexture=n,emissiveTexture=e,alphaMode='MASK' if alpha else 'OPAQUE',alphaCutoff=.46,extras=dict(ILM='AO_SPEC_RAMP',normalConvention='OpenGL',seamless=seamless)))
 def save(self,p):
  self.g['buffers']=[dict(byteLength=len(self.data))]
  raw=pack(json.dumps(self.g,separators=(',',':')).encode(),b'JSON',b' ')+pack(bytes(self.data),b'BIN\0',b'\0')
  p.write_bytes(struct.pack('<4sII',b'glTF',2,12+len(raw))+raw)
  print(p.name,len(raw)+12,'bytes',sum(self.g['accessors'][p['indices']]['count']//3 for m in self.g['meshes'] for p in m['primitives']),'tris')
def web(data,n=1024):
 if isinstance(data,Path):data=data.read_bytes()
 if isinstance(data,str):cmd=['-size',str(n)+'x'+str(n),'xc:'+data];data=b''
 else:cmd=['-','-resize',str(n)+'x'+str(n)+'!']
 return subprocess.check_output(['convert',*cmd,'-strip','-quality','93','webp:-'],input=data)
def norm(v):
 return v/np.maximum(1e-16,np.linalg.norm(v,axis=-1,keepdims=True))
def flat(P,F):
 a,b,c=P[F].transpose(1,0,2)
 return norm(np.cross(b-a,c-a))
def smooth(P,F):
 N=np.zeros_like(P,dtype=float);np.add.at(N,F.reshape(-1),flat(P,F).repeat(3,axis=0))
 return norm(N)
