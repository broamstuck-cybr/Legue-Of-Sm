"""Author the 1001 accessory in Blender. Run in a disposable background process."""
import bpy, math, sys, json
from pathlib import Path
from math import pi, sin, cos, radians
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
D=Path(__file__).resolve().parent
OUT=D.parent/'Build'
OUT.mkdir(exist_ok=True)
if not bpy.app.background: raise RuntimeError("Background authoring only")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=30
scene.frame_start=1
scene.frame_end=90
scene.unit_settings.system='METRIC'
wardrobe=bpy.data.collections.new("1001 | Nguyet trieu")
scene.collection.children.link(wardrobe)
# Tail drape stations, metres. Half-width, twist, direction of bias cut and hollow of pleat.
long=[
 (-.023,.078,1.066,.041, -.28, .02,.014),
 (-.072,.146,.949,.064,-.44,.06,.017),
 (-.115,.204,.782,.077,-.25,.18,.021),
 (-.101,.265,.642,.081,.32,.25,.015),
 (-.124,.397,.501,.088,.73,.06,.020),
 (-.226,.476,.376,.093,.39,-.18,.017),
 (-.311,.463,.255,.097,-.27,-.36,.016),
 (-.361,.422,.121,.096,-.45,-.47,.014),
 (-.461,.447,.008,.092,-.21,-.68,.010)]
short=[
 (.027,.091,1.066,.034,.34,.13,.012),
 (.066,.146,.950,.049,.62,.12,.015),
 (.097,.188,.845,.057,.54,-.15,.017),
 (.134,.244,.758,.059,.07,-.27,.017),
 (.167,.316,.650,.061,-.47,-.16,.011),
 (.161,.423,.562,.063,-.77,.03,.014),
 (.169,.505,.455,.066,-.49,.08,.012),
 (.225,.528,.350,.065,.03,.26,.011),
 (.301,.504,.307,.061,.54,.73,.009)]
def cubic(st,t):
    i=min(7,int(t))
    a,b,c,d=[Vector(st[max(0,min(8,j))]) for j in (i-1,i,i+1,i+2)]
    u=t-i
    return b+(c-a)*(.5*u)+(2*a-5*b+4*c-d)*(.5*u*u)+(-a+3*b-3*c+d)*(.5*u*u*u)
# All mesh surfaces are sewn closed with a second layer. Flat seam normals and soft faces.
verts,faces,uv,smooth,weights=[],[],[],[],[]
def v(p,skin):
    verts.append(Vector(p));weights.append(skin)
    return len(verts)-1
def f(ids,tex,soft=True):
    faces.append(tuple(ids));uv.append(tex);smooth.append(soft)
def quad(ids,u1,v1,u2,v2,soft=True):
    f(ids,[(u1,v1),(u2,v1),(u2,v2),(u1,v2)],soft)
def weight(t,side):
    near=max(0,t-.50); k=min(7,int(near));frac=near-k
    if k==7:return [(side+'7',1)]
    return [(side+str(k),1-frac),(side+str(k+1),frac)]
for side,st in [('Tide.',long),('Mist.',short)]:
    rows=[]
    # Spread the embroidered tip across approximately one cloth width, preserving the moon.
    def tex_v(t):
        cut=6.42 if st==long else 6.71
        return .545+(.995-.545)*(1-t/cut) if t<cut else .545*(8-t)/(8-cut)
    for i in range(33):
        t=i*.25
        x,y,z,w,tw,slope,h=cubic(st,t)
        axis=Vector((cos(tw),sin(tw),slope)).normalized()
        normal=Vector(cubic(st,min(8,t+.04))[:3])-Vector(cubic(st,max(0,t-.04))[:3])
        normal=axis.cross(normal).normalized()
        row=[]
        for layer in (1,-1):
            ring=[]
            for j,pleat in enumerate([.24,-.60,-.75,.26,.68,.32,-.58]):
                q=(j/3-1)
                p=Vector((x,y,z))+axis*(w*q)+normal*(pleat*h+layer*.00125)
                ring.append(v(p,weight(t,side)))
            row.append(ring)
        rows.append(row)
    for i in range(32):
        a,b=rows[i],rows[i+1]
        u0,u1=tex_v(i*.25),tex_v((i+1)*.25)
        for j in range(6):
            quad([a[0][j],a[0][j+1],b[0][j+1],b[0][j]],j/6,u0,(j+1)/6,u1)
            quad([a[1][j+1],a[1][j],b[1][j],b[1][j+1]],(j+1)/6,u0,j/6,u1)
        for j,h0,h1 in [(0,1,0),(6,0,1)]:
            quad([a[h0][j],a[h1][j],b[h1][j],b[h0][j]],.009,u0,.014,u1,False)
    for i,h0,h1 in [(0,1,0),(-1,0,1)]:
        r=rows[i]
        for j in range(6):
            quad([r[h0][j],r[h0][j+1],r[h1][j+1],r[h1][j]],j/6,.006,(j+1)/6,.011,False)
# Draped cowl cross-section from inner lower seam to outer folds and back.
profile=[(.099,-.053),(.129,-.092),(.158,-.064),(.166,-.034),(.143,-.040),
         (.152,-.017),(.143,.001),(.121,-.006),(.134,.028),(.114,.054),
         (.104,.047),(.091,.057),(.078,.042),(.080,-.019)]
cowl=[]
for i in range(36):
    a=i*2*pi/36
    row=[]
    for j,(r,z) in enumerate(profile):
        fall=.035*cos(a-1.25)-.013*cos(a*2+.2)
        wrap=(.021*cos(a+.15))*(1-j/7)+.006*sin(3*a+j*.39)
        radius=r*(1+.045*sin(3*a+.23*j))
        row.append(v((radius*cos(a),.89*radius*sin(a),1.067+z+fall+wrap),[('Clasp',1.)]))
    cowl.append(row)
for i in range(36):
    a,b=cowl[i],cowl[(i+1)%36]
    for j in range(14):
        k=(j+1)%14
        quad([a[j],b[j],b[k],a[k]],.04+.92*i/36,.55+.42*j/14,.04+.92*(i+1)/36,.55+.42*(j+1)/14)
lift=-min(p.z for p in verts)
for p in verts:p.z+=lift
mesh=bpy.data.meshes.new('Sewn silk | two hems')
mesh.from_pydata(verts,[],faces)
mesh.update()
cloth=bpy.data.objects.new("1001 | Nguyet trieu",mesh)
wardrobe.objects.link(cloth)
uv_layer=mesh.uv_layers.new(name='Silk')
for face,coords,soft in zip(mesh.polygons,uv,smooth):
    face.use_smooth=soft
    for li,xy in zip(face.loop_indices,coords):uv_layer.data[li].uv=xy
arm=bpy.data.armatures.new("Tide | control chains")
rig=bpy.data.objects.new('ScarfRoot',arm)
wardrobe.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
clasp=arm.edit_bones.new('Clasp')
clasp.head=Vector((0,0,1.067+lift));clasp.tail=clasp.head+Vector((0,0,.07))
for side,st in [('Tide.',long),('Mist.',short)]:
    prev=clasp
    for k in range(8):
        b=arm.edit_bones.new(side+str(k))
        b.head=Vector(st[k][:3])+Vector((0,0,lift));b.tail=Vector(st[k+1][:3])+Vector((0,0,lift))
        b.parent=prev;b.use_connect=k>0
        b.align_roll(Vector((0,1,0)))
        prev=b
bpy.ops.object.mode_set(mode='OBJECT')
groups={b.name:cloth.vertex_groups.new(name=b.name) for b in arm.bones}
for idx,pairs in enumerate(weights):
    for n,wt in pairs:
        if wt>0:groups[n].add([idx],wt,'REPLACE')
cloth.parent=rig
cloth.modifiers.new('Wind weights','ARMATURE').object=rig
rig.show_in_front=False
arm.display_type='STICK'
rig['mount_rest_z_m']=1.067+lift
rig['description']='Parent the clasp to the neck socket. Rest axes in Blender are Z up and Y behind.'
# A wave starts at the nape. Stagger the crests, relax the root and bias the shorter tail.
for side,phase in [('Tide.',0),('Mist.',.85)]:
    for k in range(8):
        b=rig.pose.bones[side+str(k)]
        b.rotation_mode='XYZ'
        for frame in range(1,92,3):
            t=(frame-1)*2*pi/90
            a=t-.74*k+phase
            m=radians([.4,2.4,3.25,3.5,4.5,5.2,6.0,7.2][k])
            b.rotation_euler=(m*(.85*sin(a)+.32*sin(2*a+.25)),m*.78*sin(a-.77),m*.91*cos(a+.54))
            b.keyframe_insert(data_path='rotation_euler',frame=frame,group=b.name)
rig.animation_data.action.name='1001 | Wind over the pass'
rig.animation_data.action.asset_mark()
scene.frame_set(1)
# Export rest geometry and a cyclic motion. The packer binds compressed maps after export.
bpy.ops.export_scene.gltf(filepath=str(OUT/'tail.glb'),export_format='GLB',export_materials='NONE',
    export_animations=True,export_frame_range=False,export_morph=False,export_yup=True,
    export_animation_mode='ACTIONS',export_force_sampling=True,export_def_bones=False)
print("REST ANCHOR",rig['mount_rest_z_m'])
# Native lookdev shader. Art-directed value steps before anisotropic surface lighting.
def make_silk():
    mat=bpy.data.materials.new('1001 | Silk · indigo and gold')
    mat.use_nodes=True
    tree=mat.node_tree;tree.nodes.clear()
    def node(kind,label,x,y):
        n=tree.nodes.new('ShaderNode'+kind);n.label=label;n.location=(x,y);return n
    def link(n,idx,node,inp):
        tree.links.new(n.outputs[idx],node.inputs[inp])
    def bitmap(name,y):
        n=node('TexImage',name,-1150,y)
        n.image=bpy.data.images.load(str(D/'Textiles'/(name+'.webp')))
        if name!='Silk':n.image.colorspace_settings.name='Non-Color'
        n.image.pack();n.extension='EXTEND'
        return n
    albedo=bitmap('Silk',520);normal=bitmap('NormalGL',-540);ilm=bitmap('ILM',-195)
    height=node('NormalMap','Woven thread | +Y',-610,-620);height.inputs['Strength'].default_value=.56
    link(normal,'Color',height,'Color')
    split=node('SeparateColor','AO / spec / band',-700,-198);link(ilm,'Color',split,'Color')
    geo=node('NewGeometry','Geometric folds',-1100,1020)
    dot=node('VectorMath','Key direction',-855,965);dot.operation='DOT_PRODUCT'
    dot.inputs[1].default_value=(.55,.56,.62);link(geo,'Normal',dot,0)
    shift=node('MapRange','Soft terminator',-646,940);shift.inputs[1].default_value=-1
    link(dot,1,shift,0)
    band=node('ValToRGB','Three values | indigo penumbra',-380,885)
    cr=band.color_ramp;cr.interpolation='EASE'
    cr.elements.remove(cr.elements[1]);cr.elements[0].position=.30
    cr.elements[0].color=(.46,.43,.72,1)
    for x,c in [(.36,(.85,.82,.97,1)),(.62,(.85,.82,.97,1)),(.69,(1.12,1.08,1.,1))]:
        cr.elements.new(x).color=c
    link(shift,0,band,'Fac')
    blend=node('MixRGB','Tinted shadow',-72,522);blend.blend_type='MULTIPLY'
    link(split,'Blue',blend,0);link(albedo,0,blend,1);link(band,0,blend,2)
    ao=node('MixRGB','Thread occlusion',145,522);ao.blend_type='MULTIPLY';ao.inputs[0].default_value=.75
    link(blend,0,ao,1);link(split,'Red',ao,2)
    gold=node('MapRange','Gold coverage',-360,-180);gold.inputs[1].default_value=.31
    gold.inputs[2].default_value=.85;gold.inputs[4].default_value=.76;link(split,'Green',gold,0)
    rough=node('MapRange','Satin to metallic thread',-110,-288)
    rough.inputs[3].default_value=.47;rough.inputs[4].default_value=.20;link(split,'Green',rough,0)
    surface=node('BsdfPrincipled','Woven satin',430,550)
    link(gold,0,surface,'Metallic');link(rough,0,surface,'Roughness')
    link(ao,0,surface,'Base Color');link(height,0,surface,'Normal')
    surface.inputs['Sheen Weight'].default_value=.18
    surface.inputs['Anisotropic'].default_value=.55
    surface.inputs['Specular IOR Level'].default_value=.29
    tangent=node('Tangent','Warp direction',154,-485);tangent.direction_type='UV_MAP'
    link(tangent,0,surface,'Tangent')
    out=node('OutputMaterial','Surface',812,505);link(surface,'BSDF',out,'Surface')
    mat.asset_mark();mat.asset_data.description='Silk for 1001. Adjust Key direction in world space when relighting.'
    return mat
mesh.materials.append(make_silk())
wardrobe.asset_mark()
# Camera looks at the back of the costume. A front study is available as a second camera.
scene.render.engine='CYCLES'
scene.cycles.samples=14
scene.cycles.use_denoising=False
scene.cycles.max_bounces=3
scene.render.resolution_percentage=100
scene.render.resolution_x=880
scene.render.resolution_y=1024
scene.world=bpy.data.worlds.new('Soft dawn')
scene.world.use_nodes=True
world=scene.world.node_tree
bg=world.nodes.get('Background');bg.inputs[0].default_value=(.44,.53,.85,1)
bg.inputs[1].default_value=.53
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def point_at(o,aim):o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
def light(label,loc,power,size,color):
    data=bpy.data.lights.new(label,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
    ob=bpy.data.objects.new(label,data);scene.collection.objects.link(ob)
    ob.location=loc;point_at(ob,(0,.2,.66))
light('Overcast key',(1.2,1.55,2.4),66,1.7,(1,.919,.84))
light('Slate bounce',(-1.3,1.45,.86),40,1.5,(.65,.77,1))
light('Hem light',(-.95,-1.15,1.84),119,1.1,(1,.79,.59))
def camera(label,loc,aim,span):
    cam=bpy.data.objects.new(label,bpy.data.cameras.new(label));scene.collection.objects.link(cam)
    cam.data.type='ORTHO';cam.data.ortho_scale=span;cam.location=loc;point_at(cam,aim);return cam
scene.camera=camera('Rear | motion',(0.75,3.4,1.43),(-.06,.23,.65),1.51)
camera('Clasp | front',(-.25,-1.75,1.53),(0,0,1.13),.59)
camera('Gold | hem',(-.52,2.5,.65),(-.35,.45,.207),.43)
bpy.context.view_layer.objects.active=cloth
rig.hide_set(True)
cloth.select_set(True)
scene.render.image_settings.file_format='PNG'
scene.render.filepath='//Still.png'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='TEXTURE'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Nguyet-Trieu.blend'),compress=True)
