"""Reduce every authored CC0 hair lock independently in Blender, retaining the roots."""
from pathlib import Path
import bpy, bmesh, json, struct, numpy as np
from mathutils.kdtree import KDTree
D=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
d=(D/'Input/Source.vrm').read_bytes()
n=struct.unpack_from('<I',d,12)[0]
g=json.loads(d[20:20+n])
def read(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
 return np.frombuffer(d,{5126:'f',5123:'H',5125:'I'}[a['componentType']],count=a['count']*{'VEC3':3,'SCALAR':1}[a['type']],offset=28+n+v.get('byteOffset',0)+a.get('byteOffset',0))
locks=[]
for k,p in enumerate(g['meshes'][2]['primitives']):
 X=read(p['attributes']['POSITION']).reshape(-1,3)
 ids,inv=np.unique(read(p['indices']),return_inverse=True)
 m=bpy.data.meshes.new('Lock%02d'%k);m.from_pydata(X[ids].tolist(),[],inv.reshape(-1,3).tolist())
 kd=KDTree(len(ids))
 for ix,j in enumerate(ids):kd.insert(X[j],int(j))
 kd.balance()
 bm=bmesh.new();bm.from_mesh(m)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000002)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(m);bm.free()
 ob=bpy.data.objects.new(m.name,m);bpy.context.collection.objects.link(ob)
 mod=ob.modifiers.new('LOD0','DECIMATE');mod.ratio=.345;mod.use_collapse_triangulate=True
 bpy.context.view_layer.objects.active=ob
 bpy.ops.object.modifier_apply(modifier='LOD0')
 m=ob.data
 locks.append(([list(v.co) for v in m.vertices],[list(f.vertices) for f in m.polygons],[kd.find(v.co)[1] for v in m.vertices],p['material']))
(D/'cache/locks.json').write_text(json.dumps(locks))
print('Groom',len(locks),sum(len(l[1]) for l in locks))
