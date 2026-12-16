"""View real GLBs or captured GPU-skinned triangles as clay and topology.
No game shading, decorative particles, stylization or rig approximation.
"""
import bpy, json, math, sys, hashlib, array, time
from pathlib import Path
from mathutils import Vector
import gpu

if not bpy.app.background:
    raise RuntimeError('Run only in a new background Blender process.')
args=sys.argv[sys.argv.index('--')+1:]
src=Path(args[0]).absolute()
dest=Path(args[1]).absolute()
dest.mkdir(parents=True,exist_ok=False)
specs=args[2:]
assert specs
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=1280
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.film_transparent=False
scene.view_settings.view_transform='Standard'
sh=scene.display.shading
sh.light='STUDIO'
sh.color_type='MATERIAL'
sh.background_type='WORLD'
sh.show_shadows=False
sh.show_cavity=False
sh.show_object_outline=False
scene.world=bpy.data.worlds.new('Geometry slate')
scene.world.color=(.052,.066,.079)
def mat(label,c):
    m=bpy.data.materials.new(label)
    m.diffuse_color=(*c,1)
    return m
clay=mat('Pale matte',(.61,.631,.664))
ink=mat('Edges only',(.064,.093,.112))
red=mat('Other fighter matte',(.47,.50,.55))
camdata=bpy.data.cameras.new('Diagnostic meter camera')
cam=bpy.data.objects.new('Diagnostic camera',camdata)
scene.collection.objects.link(cam)
scene.camera=cam
camdata.clip_start=.018
camdata.clip_end=300
camdata.sensor_fit='VERTICAL'
camdata.sensor_height=24
def vector(p):
    return Vector((p[0],-p[2],p[1]))
def lens(eye,aim,fov):
    p,q=vector(eye),vector(aim)
    cam.location=p
    cam.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler()
    camdata.type='PERSP'
    camdata.lens=camdata.sensor_height/(2*math.tan(math.radians(fov/2)))
def clean():
    for o in list(bpy.data.objects):
        if o!=cam:bpy.data.objects.remove(o,do_unlink=True)
    for m in list(bpy.data.meshes):
        if m.users==0:bpy.data.meshes.remove(m)
def unpack(path,type='f',checksum=None):
    data=path.read_bytes()
    if checksum:assert hashlib.sha256(data).hexdigest()==checksum,path.name
    a=array.array(type)
    a.frombytes(data)
    if sys.byteorder!='little':a.byteswap()
    return a
def make(name,points,faces,surface,mode,normals=None):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    mesh.update()
    mesh.materials.append(surface)
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    if mode=='smooth':
        mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
        if normals and len(normals)==len(points):
            mesh.normals_split_custom_set_from_vertices(normals)
    return obj
def wire(obj):
    obj.data.materials.append(ink)
    m=obj.modifiers.new('Actual triangle edges','WIREFRAME')
    m.thickness=.00075
    m.use_even_offset=False
    m.use_relative_offset=False
    m.use_boundary=True
    m.use_replace=True
    m.offset=.72
    m.material_offset=1
def draw(name):
    scene.render.filepath=str(dest/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    print('BLENDER_FRAME',name,gpu.platform.renderer_get(),flush=True)
if src.is_dir():
    manifest=src/'report.json' if (src/'report.json').is_file() else src/'partial.json'
    report=json.loads(manifest.read_text())
    objs={o['name']:o for o in report['objects']}
    for spec in specs:
        shot,mode,*focus=spec.split(':')
        rec=next(r for r in report['paths'] if r['name']==shot)
        assert mode in ('smooth','wire','flat')
        actors=rec['actors']
        if focus and focus[0]=='1001':actors=[a for a in actors if a['id']==0]
        clean()
        for a in actors:
            p=unpack(src/(shot+'-actor-'+str(a['id'])+'-tf.bin'),'f',a['sha'])
            i=unpack(src/a.get('indices','model-'+str(a['id'])+'-indices.bin'),'I',objs[a['key']]['hashI'])
            n=a['n']
            assert len(p)==8*n and len(i)==3*a['t'] and max(i)<n
            pos=[(p[k],-p[k+2],p[k+1]) for k in range(0,len(p),8)]
            normal=[(p[k+4],-p[k+6],p[k+5]) for k in range(0,len(p),8)]
            tris=list(zip(i[::3],i[1::3],i[2::3]))
            skin=clay if a['kind']=='hero' else red
            make(a['key'],pos,tris,skin,'smooth' if mode=='wire' else mode,normal)
            if mode=='wire':
                # Local inspection, not a game wireframe surface. Keep true
                # triangle indices, omit unrelated dense hair/eye overlays.
                sections=report['parts'] if a['id']==0 else []
                if not sections:sections=[dict(triangleOffset=0,triangles=len(tris),part=a['key'])]
                for part in sections:
                    lower=part['part'].lower()
                    if a['id']==0 and not any(k in lower for k in ('sleeve','hem','underglove','guard','finger','knee','boot','strap')):
                        continue
                    lo,hi=part['triangleOffset'],part['triangleOffset']+part['triangles']
                    faces=tris[lo:hi]
                    used=sorted({v for t in faces for v in t})
                    remap={x:j for j,x in enumerate(used)}
                    w=make(part['part'],[pos[k] for k in used],[tuple(remap[q] for q in f) for f in faces],skin,'flat')
                    wire(w)
        camera=rec['s']['camera']
        lens(camera['eye'],camera['aim'],camera['fov'])
        draw(shot+'-'+mode+('-1001' if focus else ''))
else:
    assert src.is_file() and src.suffix=='.blend'
    append=[]
    with bpy.data.libraries.load(str(src),link=False) as (files,items):
        items.objects=files.objects
    for o in items.objects:
        if o and (o.type=='ARMATURE' or (o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers))):
            scene.collection.objects.link(o)
            if o.type=='MESH':
                o.data.materials.clear();o.data.materials.append(clay)
                o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
                append.append(o)
    assert len(append)>300
    camdata.type='ORTHO'
    camdata.ortho_scale=2.6
    cam.location=vector((0,1.0,5.1))
    cam.rotation_euler=(vector((0,1.0,0))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=850
    scene.render.resolution_y=850
    draw('glb-front-rest')
    cam.location=vector((3.1,1.53,4.91))
    cam.rotation_euler=(vector((0,1.03,0))-cam.location).to_track_quat('-Z','Y').to_euler()
    draw('glb-three-quarter-rest')
