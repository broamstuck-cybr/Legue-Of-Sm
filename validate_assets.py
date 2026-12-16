#!/usr/bin/env python3
"""Strict GLB gate. Runs entirely offline. Input is data, never Blender code."""
import argparse, collections, hashlib, io, json, math, struct, subprocess, sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
LIMIT = {'hero':30000, 'enemy':12000, 'architecture':3000, 'prop':3000}
SIZES = {'hero':(1024,2048), 'enemy':(1024,), 'architecture':(1024,), 'prop':(512,)}
TYPE = {5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'}
CHANNELS = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}

def require(test, reason):
    if not test:
        raise ValueError(reason)

def topology(p, tri, vn):
    """Weld seam splits only for tests. A vertex link must form a single cycle."""
    weld, inv = np.unique(p.round(6),axis=0,return_inverse=True)
    f = inv.reshape(-1)[tri]
    a,b,c = weld[f].transpose(1,0,2)
    n = np.cross(b-a,c-a)
    require((np.linalg.norm(n,axis=1)>1e-12).all(), 'degenerate triangle')
    require((np.einsum('ij,ij->i', n, vn[tri].sum(axis=1))>0).all(), 'inverted or tangent shading normals')
    edges = np.concatenate((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]))
    _,counts = np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
    require((counts==2).all(),'open or non-manifold edges')
    require(len(np.unique(edges,axis=0))==len(edges),'inconsistent winding')
    links = collections.defaultdict(dict)
    for i,j,k in f.tolist():
        links[i][j]=k
        links[j][k]=i
        links[k][i]=j
    for ring in links.values():
        start=next(iter(ring))
        u=ring[start]
        steps=1
        while u!=start and steps<=len(ring):
            u=ring[u]
            steps+=1
        require(steps==len(ring),'split fan at a welded vertex')
    volumes = collections.defaultdict(float)
    owner={}
    for v in links:
        if v in owner: continue
        stack=[v]
        while stack:
            q=stack.pop()
            if q in owner: continue
            owner[q]=v
            stack.extend(links[q])
    for v,vol in zip(f[:,0],np.einsum('ij,ij->i',a,n)):
        volumes[owner[v]]+=vol
    require(all(x>0 for x in volumes.values()),'inward shell or zero volume')

class GLB:
    def __init__(self, file):
        data=file.read_bytes()
        magic,version,size,n,kind=struct.unpack_from('<4s4I',data)
        require((magic,version,size,kind)==(b'glTF',2,len(data),0x4e4f534a),'bad GLB envelope')
        self.g=json.loads(data[20:20+n])
        m,t=struct.unpack_from('<II',data,20+n)
        self.buf=memoryview(data)[28+n:]
        require(t==0x004e4942 and m==len(self.buf),'bad BIN chunk')
        buffers=self.g['buffers']
        require(len(buffers)==1 and 'uri' not in buffers[0] and 0<=m-buffers[0]['byteLength']<=3,'non-local buffer')
        require(all('uri' not in image for image in self.g.get('images',[])), 'external or data-URI image')
        self.decoded={}
    def view(self,i):
        require(isinstance(i,int) and i>=0,'invalid buffer view')
        v=self.g['bufferViews'][i]
        off=v.get('byteOffset',0)
        require(v['buffer']==0 and off>=0 and off+v['byteLength']<=len(self.buf),'out of bounds view')
        return self.buf[off:off+v['byteLength']],v
    def read(self,idx,shape):
        require(isinstance(idx,int) and idx>=0,'invalid accessor')
        a=self.g['accessors'][idx]
        require(a['type']==shape and not a.get('sparse'),'invalid or sparse base accessor')
        view,v=self.view(a['bufferView'])
        dt=np.dtype(TYPE[a['componentType']])
        stride=v.get('byteStride',CHANNELS[shape]*dt.itemsize)
        require(a['count']>0 and stride>=dt.itemsize*CHANNELS[shape],'invalid stride or count')
        x=np.ndarray((a['count'],CHANNELS[shape]),dt,view,offset=a.get('byteOffset',0),strides=(stride,dt.itemsize))
        if a.get('normalized'): x=x.astype(float)/np.iinfo(dt).max
        require(np.isfinite(x).all(),'nonfinite attribute')
        return x
    def image(self,i):
        require(i>=0,'invalid image')
        if i in self.decoded:return self.decoded[i]
        item=self.g['images'][i]
        x,_=self.view(item['bufferView'])
        if item['mimeType']=='image/webp':
            with Image.open(io.BytesIO(x)) as im:
                require(im.format=='WEBP' and max(im.size)<=2048 and not im.is_animated,'bad WebP')
                im.load()
                size=im.size
        else:
            require(item['mimeType']=='image/ktx2' and bytes(x[:12])==b'\xabKTX 20\xbb\r\n\x1a\n','requires WebP or KTX2')
            fmt,_,w,h,depth,layers,faces,levels,codec=struct.unpack_from('<9I',x,12)
            require(depth==0 and layers<=1 and faces==1 and levels>0 and (codec>0 or fmt==0 or 131<=fmt<=184),'uncompressed or invalid KTX2')
            for j in range(levels):
                start,n,_=struct.unpack_from('<3Q',x,80+24*j)
                require(n>0 and start+n<=len(x),'invalid KTX2 mip')
            size=(w,h)
        self.decoded[i]=size
        return size
    def material(self,i,role):
        require(i>=0,'missing material')
        m=self.g['materials'][i]
        dims=[]
        fields=[m.get('pbrMetallicRoughness',{}).get('baseColorTexture'),m.get('occlusionTexture'),m.get('normalTexture'),m.get('emissiveTexture')]
        require(all(fields),'missing BaseColor / ILM / Normal / EmissiveMask')
        for mapping in fields:
            require(mapping.get('texCoord',0)==0 and not mapping.get('extensions') and mapping['index']>=0,'unsynced UV0')
            ext=self.g['textures'][mapping['index']].get('extensions',{})
            name='EXT_texture_webp' if 'EXT_texture_webp' in ext else 'KHR_texture_basisu'
            require(name in ext and name in self.g.get('extensionsUsed',[]),'missing compressed texture binding')
            idx=ext[name]['source']
            require(self.g['images'][idx]['mimeType']==('image/webp' if name=='EXT_texture_webp' else 'image/ktx2'),'wrong compressed binding')
            dims.append(self.image(idx))
        require(len(set(dims))==1 and dims[0][0]==dims[0][1] and dims[0][0] in SIZES[role],'resolution or channel dimensions')
        extras=m.get('extras',{})
        require(extras.get('ILM')=='AO_SPEC_RAMP' and extras.get('normalConvention')=='OpenGL','NPR packing not declared')
        if role=='architecture':require(extras.get('seamless') is True,'seamless check missing')

def inspect(path,role,out,fail):
    glb=GLB(path)
    g=glb.g
    issues=collections.Counter()
    def check(test,msg):
        if not test:issues[msg]+=1
    roots=g['scenes'][g.get('scene',0)]['nodes']
    require(roots,'no scene nodes')
    for i,node in enumerate(g['nodes']):
        check(np.allclose(node.get('scale',[1,1,1]),1,atol=1e-6,rtol=0),'unapplied scale')
        if 'matrix' in node:check(np.allclose(node['matrix'],np.eye(4).flatten(),atol=1e-6),'bake node matrix first')
        if i in roots or 'mesh' in node:
            check(np.max(np.abs(node.get('translation',[0,0,0])))<=.0001,'off-origin root or mesh')
            check(np.allclose(node.get('rotation',[0,0,0,1]),[0,0,0,1]),'bake rotation first')
        if 'mesh' not in node:continue
        for pr in g['meshes'][node['mesh']]['primitives']:
            a=pr['attributes']
            require(pr.get('mode',4)==4,'triangle mode required')
            p=glb.read(a['POSITION'],'VEC3').astype(float)
            out['low']=min(out['low'],float(p[:,1].min()))
            out['high']=max(out['high'],float(p[:,1].max()))
            ids=glb.read(pr['indices'],'SCALAR').reshape(-1) if 'indices' in pr else np.arange(len(p))
            require(ids.dtype.kind in 'ui' and ids.min()>=0 and ids.max()<len(p),'bad indices')
            tri=ids.reshape(-1,3)
            out['triangles']+=len(tri)
            vn=glb.read(a['NORMAL'],'VEC3')
            check(len(vn)==len(p) and np.allclose(np.linalg.norm(vn,axis=1),1,atol=.01),'invalid normals')
            try:topology(p,tri,vn)
            except ValueError as e:issues[str(e)]+=1
            check('TEXCOORD_0' in a and len(glb.read(a['TEXCOORD_0'],'VEC2'))==len(p),'missing UV0')
            try:glb.material(pr.get('material',-1),role)
            except ValueError as e:issues[str(e)]+=1
            if role in ('hero','enemy') or 'skin' in node:
                if 'skin' not in node or not {'JOINTS_0','WEIGHTS_0'}<=a.keys():
                    issues['missing rig']+=1
                    continue
                skin=g['skins'][node['skin']]
                require(all(0<=j<len(g['nodes']) for j in skin['joints']),'bad rig joint')
                w=glb.read(a['WEIGHTS_0'],'VEC4')
                j=glb.read(a['JOINTS_0'],'VEC4')
                check(not any(k.startswith(('WEIGHTS_','JOINTS_')) and not k.endswith('_0') for k in a),'extra bone channels')
                check(len(j)==len(w)==len(p) and j.dtype.kind=='u' and j.max()<len(skin['joints']),'bad joint references')
                check(w.min()>=0 and np.allclose(w.sum(axis=1),1,atol=.0001),'unnormalized weights')
                out['max_weights']=max(out['max_weights'],int(np.count_nonzero(w,axis=1).max()))
    for i in range(len(g.get('images',[]))):
        w,h=glb.image(i)
        check(w==h and w in SIZES[role],'invalid texture size')
    fail.extend(f'{path.name} · {k} ({n})' for k,n in sorted(issues.items()))

def audit(manifest, runtime=False):
    spec=json.loads(manifest.read_text())
    require(spec['units'],'empty manifest')
    failures=[]
    records=[]
    used=set()
    size=0
    for row in spec['units']:
        uid,role=row['id'],row['role']
        require(uid and role in LIMIT and uid not in {r['id'] for r in records},'unknown role or duplicate id')
        rec=dict(id=uid,role=role,triangles=0,low=1e9,high=-1e9,max_weights=0,hashes={})
        records.append(rec)
        errors=[]
        if not row.get('provenance','').strip(): errors.append('missing provenance')
        if not row['files']:errors.append('missing asset')
        for name in row['files']:
            path=(manifest.parent/name).resolve()
            require(path.is_relative_to(manifest.parent.resolve()) and path.suffix.lower()=='.glb','asset outside manifest or not GLB')
            if path not in used:size+=path.stat().st_size
            used.add(path)
            require(size<50000000,'stage is 50 MB or larger')
            rec['hashes'][name]=hashlib.sha256(path.read_bytes()).hexdigest()
            try:inspect(path,role,rec,errors)
            except Exception as exc:errors.append(f'{name} · unreadable ({exc})')
        if not 0<rec['triangles']<=LIMIT[role]:errors.append(f"{rec['triangles']} tris > budget or empty ({LIMIT[role]})")
        if abs(rec['low'])>.0001:errors.append('sole / pivot Y differs from 0')
        if role=='hero' and abs(rec['high']-rec['low']-1.8)>.060001:errors.append('height outside 1.80 ± 0.06 m')
        failures.extend(f'{uid} · {e}' for e in errors)
    for path in manifest.parent.rglob('*'):
        if path.is_file() and path.resolve() not in used:
            size+=path.stat().st_size
            if path.suffix.lower() in {'.glb','.gltf','.png','.jpg','.webp','.ktx2'}:
                failures.append('unregistered asset '+path.name)
    if size>=50000000:failures.append('stage must be under 50 MB')
    objects={}
    if runtime:
        gate=subprocess.check_output(['node','tools/geometry-gate.cjs','--json'],cwd=ROOT)
        for obj in json.loads(gate)['objects']:
            kind=obj['name']
            objects[kind]=obj['t']
            limit=LIMIT['hero' if kind.startswith('hero:') else 'enemy']
            if obj['t']>limit:failures.append(f"{kind} · assembled {obj['t']} > {limit}")
    return dict(passed=not failures,stage_bytes=size,units=records,assembled_triangles=objects,failures=failures)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--manifest',type=Path)
    cli.add_argument('--report',type=Path)
    args=cli.parse_args()
    try:
        result=audit((args.manifest or ROOT/'assets/manifest.json').resolve(),args.manifest is None)
    except Exception as exc:
        result={'passed':False,'failures':[str(exc)]}
    body=json.dumps(result,ensure_ascii=False,indent=2)+'\n'
    if args.report:
        args.report.parent.mkdir(parents=True,exist_ok=True)
        args.report.write_text(body)
    print(body,end='')
    sys.exit(0 if result['passed'] else 1)
