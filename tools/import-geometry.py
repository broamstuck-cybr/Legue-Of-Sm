"""Read the exact release GLBs; do not apply modifiers or save over them."""
import bpy, hashlib, json, sys, collections, math
from pathlib import Path
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError('Run only in a new background Blender process.')
if '--' not in sys.argv or len(sys.argv[sys.argv.index('--')+1:])!=1:
    raise RuntimeError('out-dir required')
out=Path(sys.argv[-1]).absolute()
out.mkdir(parents=True,exist_ok=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
def q(v,e=1e-6):
    return tuple(round(c/e) for c in v)
def measure(o):
    m=o.data
    m.calc_loop_triangles()
    p=[o.matrix_world @ v.co for v in m.vertices]
    assert all(math.isfinite(n) for v in p for n in v),o.name
    weights=[len([g for g in v.groups if g.weight>1e-6]) for v in m.vertices]
    deform=[sum(g.weight for g in v.groups if g.weight>1e-6) for v in m.vertices]
    used={j for t in m.loop_triangles for j in t.vertices}
    edges=collections.Counter()
    for t in m.loop_triangles:
        nodes=[q(p[j]) for j in t.vertices]
        for a,b in zip(nodes,nodes[1:]+nodes[:1]):
            if a!=b:edges[tuple(sorted([a,b]))]+=1
    return dict(name=o.name,verts=len(p),tris=len(m.loop_triangles),
        minArea=min(t.area for t in m.loop_triangles),atMost1e10=sum(t.area<=1e-10 for t in m.loop_triangles),
        grouped=sum(1 for k in weights if k>0),missingUsed=sum(weights[j]==0 for j in used),maxWeights=max(weights),
        maxWeightError=max(abs(w-1) for w in deform),uv=len(m.uv_layers),
        openPositionEdgeProxies=sum(n==1 for n in edges.values()),positionOverTwoFaceProxies=sum(n>2 for n in edges.values()),
        materials=[x.name for x in m.materials],
        low=[min(v[i] for v in p) for i in range(3)],high=[max(v[i] for v in p) for i in range(3)])
data={}
files=sorted((Path(__file__).absolute().parent.parent/'assets'/'models').glob('1001-*.glb'))
assert len(files)==4,[(str(f)) for f in files]
for f in files:
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(f.absolute()))
    fresh=set(bpy.data.objects)-before
    a=[o for o in fresh if o.type=='ARMATURE']
    g=sorted((o for o in fresh if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)),key=lambda o:o.name)
    helpers=sorted(o.name for o in fresh if o.type=='MESH' and o not in g)
    assert len(a)==1 and len(g)>0
    r=[measure(o) for o in g]
    stats=dict(name=f.name,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),meshes=len(r),armatures=len(a),
        rigBones=len(a[0].data.bones),tris=sum(n['tris'] for n in r),verts=sum(n['verts'] for n in r),
        maxWeights=max(n['maxWeights'] for n in r),smallTris=sum(n['atMost1e10'] for n in r),
        maxWeightError=max(n['maxWeightError'] for n in r),
        blenderDisplayHelpers=helpers,minZ=min(n['low'][2] for n in r),maxZ=max(n['high'][2] for n in r),parts=r)
    flags=[(x['name'],x['maxWeights'],x['grouped'],x['verts'],x['missingUsed']) for x in r if x['maxWeights']>2 or x['missingUsed']]
    stats['flaggedImport']=flags
    assert not flags, flags[:3]
    print('WEIGHT_IMPORT',f.name,len(flags),flags[:4])
    data[f.stem]=stats
    print('GLB_IMPORT',json.dumps({k:v for k,v in stats.items() if k!='parts'}))
(out/'blender-import.json').write_text(json.dumps(dict(blender=bpy.app.version_string, coordinate='Blender Z up; authored glTF Y up. Object-world metres.',edgeNote='Advisory per-piece counts with 1 micron rounded positions only. This ignores skin and morph identity; never treat it as a crease or sewn seam verdict.',data=data),indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'imported-release.blend'),compress=True)
