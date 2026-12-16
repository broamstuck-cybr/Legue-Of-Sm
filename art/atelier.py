"""Legue Of Sm • original tailoring atelier. Run offline in a fresh Blender background process.
All authored curves use metre-space, Y up, +Z forward, measured from the named joint.
Export glTF in an assembled neutral pose; the host binds the same meshes to the motion rig.
"""
import bpy, math, os, random, sys, time
from pathlib import Path
from math import sin, cos, pi, exp, sqrt, radians, atan2
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'assets' / 'models'
FINE = '--fine' in sys.argv
BAKE = '--bake' in sys.argv
RNG = random.Random(1001)
SLEEVE_REST = {}
TAU=2*pi
def sat(v): return min(1,max(0,v))
def lerp(a,b,t): return a+(b-a)*t
def smooth(a,b,x):
    t=sat((x-a)/(b-a))
    return t*t*(3-2*t)
def pulse(x,w): return exp(-x*x/(w*w))
def arc(x): return atan2(sin(x),cos(x))
def to_b(p): return Vector((p[0],-p[2],p[1]))
def vec(x,y,z): return Vector((x,y,z))
def spline(points,t):
    t=sat(t)*(len(points)-1)
    i=min(len(points)-2,int(t))
    h=t-i
    p0,p1,p2,p3=(points[min(len(points)-1,max(0,i+j))] for j in (-1,0,1,2))
    return p1+(p2-p0)*(.5*h)+(2*p0-5*p1+4*p2-p3)*(.5*h*h)+(-p0+3*p1-3*p2+p3)*(.5*h*h*h)
def curve(points):
    pts=list(map(Vector,points))
    return lambda t:spline(pts,t)
def profile(points,y):
    i=0
    while i+2<len(points) and y>points[i+1][0]: i+=1
    return [lerp(a,b,sat((y-points[i][0])/(points[i+1][0]-points[i][0]))) for a,b in zip(points[i][1:],points[i+1][1:])]
def radial(a,r,d,y,ox=0,oz=0):
    return Vector((r*sin(a)+ox,y,d*cos(a)+oz))
def face_bias(a): return smooth(-.16,.84,cos(a))
def tail(x,p): return math.copysign(abs(x)**p,x)

# PBR swatches are scene-linear. Clearcoat, twill and silk response are assigned separately.
swatches={
 'carbon':(3,(.019,.022,.031)), 'shadow':(3,(.011,.012,.019)),
 'ink':(15,(.028,.031,.041)), 'loom':(15,(.047,.049,.061)), 'fold':(3,(.038,.039,.052)),
 'velvet':(15,(.031,.032,.045)), 'edge':(3,(.064,.067,.081)),
 'scarf':(16,(.012,.253,.43)), 'sea':(16,(.012,.147,.263)),
 'blue':(16,(.013,.343,.53)), 'blue_thread':(16,(.082,.43,.621)),
 'silk':(16,(.009,.084,.145)), 'shell':(17,(.032,.038,.052)),
 'watered':(17,(.065,.077,.095)), 'leather':(18,(.025,.021,.025)),
 'skin':(13,(.72,.395,.292)), 'worn':(18,(.059,.047,.041)),
 'seam':(18,(.121,.099,.081)), 'iron':(5,(.111,.133,.154)),
 'silver':(5,(.325,.372,.407)), 'antique':(5,(.211,.155,.075)),
 'rivet':(5,(.121,.161,.186)), 'enamel':(5,(.027,.112,.172)),
 'spark':(7,(.06,.87,1.24)), 'jet':(19,(.014,.015,.024)),
 'raven':(19,(.024,.023,.034)),'graphite':(19,(.034,.036,.056)),
 'blueblack':(19,(.018,.046,.081)), 'gleam':(19,(.033,.101,.148)),
}
anchor={1:(0,1.015,0),2:(0,1.165,0),3:(0,1.760,.021),17:(-.021,1.907,-.066)}
for i,s in enumerate((-1,1)):
    for k,y in enumerate((1.56,1.245,.939)): anchor[4+3*i+k]=(.178*s,y,0)
    for k,y in enumerate((1.015,.561,.107)): anchor[10+3*i+k]=(.095*s,y,0)
    anchor[18+i]=(.095*s,.026,.095)
    anchor[24+i]=anchor[5+3*i]
    anchor[26+i]=anchor[11+3*i]
    anchor[28+i]=anchor[4+3*i]
anchor[30]=(-.184,1.932,-.219)
anchor[31]=(-.295,1.811,-.304)
# Each helper has its own position and pivot. The rig uses the same two-bone influence
# limit as both online raster paths. No dependence on engine-specific scene metadata.
bones={1:('Hips',0),2:('Spine',1),3:('Head',2),17:('Plume',3),30:('PlumeBody',17),31:('PlumeTip',30)}
for i,side in enumerate(('R','L')):
    u=4+3*i
    bones[u]=('Shoulder'+side,2)
    bones[u+1]=('Elbow'+side,u)
    bones[u+2]=('Wrist'+side,u+1)
    bones[u+6]=('Thigh'+side,1)
    bones[u+7]=('Knee'+side,u+6)
    bones[u+8]=('Ankle'+side,u+7)
    bones[18+i]=('Toe'+side,u+8)
    bones[24+i]=('SleeveCrease'+side,u)
    bones[26+i]=('KneePleat'+side,u+6)
    bones[28+i]=('Clavicle'+side,2)
def tag(j): return 'J%02d_%s'%(j,bones[j][0])
def influences(obj,p):
    j=obj['joint'];x,y,z=p
    group=obj.name[:2]
    if group in ('01','02') and j==2:
        return 1,smooth(.198,-.042,y)
    if j in (4,7) and group=='05':
        side=-1 if j==4 else 1
        if y>-.12:
            return 28+(j==7),smooth(-.119,.024,y)*(.47+.53*smooth(.059,-.083,x*side))
        # A longer outside taper and shortened inside crease meet on the same
        # topology for the seam, sleeve cuff and body. Do not twist into the wrist.
        return 24+(j==7),.88*smooth(-.147-.011*side*x/.067,-.345+.01*z/.069,y)
    if j in (5,8) and group=='06':
        if y>-.169 and 'Underglove' in obj.name:return 24+(j==8),.211*smooth(-.169,.037,y)
        if y<-.19:return j+1,smooth(-.205,-.304,y)
    if j==1 and group in ('08','09'):
        return 10 if obj.get('side',x)<0 else 13,.428*smooth(.112,-.402,y)
    if j in (10,13):
        if y>-.226:return 1,.452*smooth(-.226,.076,y)
        return 26+(j==13),.835*smooth(-.26,-.486+.011*z/.085,y)
    if j in (11,14):
        if y>-.196:return 26+(j==14),.79*smooth(-.195,.035,y)
        return j+1,.864*smooth(-.265,-.468,y)
    if j in (12,15):return 18+(j==15),smooth(.051,.146,z)
    if j==17:
        return 30,smooth(.028,.204,-x*.81-z*.51)
    if j==30:
        return 31,smooth(.018,.216,-y*.89-x*.41)
    return j,0
def rig(staged):
    data=bpy.data.armatures.new('1001 • articulation')
    rig=bpy.data.objects.new('1001 • neutral armature',data);bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for k,(_,parent) in bones.items():
        b=data.edit_bones.new(tag(k));b.head=to_b(anchor[k]);b.tail=b.head+Vector((0,0,.072))
        if parent:b.parent=data.edit_bones[tag(parent)]
    bpy.ops.object.mode_set(mode='OBJECT')
    for obj in staged:
        j=obj['joint'];groups={}
        # Cloth bands can ease into the sleeve as the clavicle rotates.
        follow=obj.data.attributes.get('sleeve_follow')
        if follow and j!=28:raise ValueError('Expected upper shoulder facing')
        resting=SLEEVE_REST.get(obj.name)
        if resting is not None and len(resting)!=len(obj.data.vertices):raise ValueError('Sleeve bind topology changed')
        for v in obj.data.vertices:
            q=resting[v.index] if resting is not None else v.co
            k,w=influences(obj,(q.x,q.z,-q.y))
            if follow:
                k,w=4,follow.data[v.index].value
            primary=j
            if j==17 and obj.name.startswith("14"):
                # A two-joint window travels down each lock. No vertex ever
                # jumps from the root directly to a free tip.
                length=-.71*q.x+.49*q.y-.51*q.z
                if length<.189:k,w=30,smooth(.016,.189,length)
                else:primary,k,w=30,31,smooth(.189,.395,length)
            for joint,f in ((primary,1-w),(k,w)):
                if f<=1e-5:continue
                if joint not in groups:groups[joint]=obj.vertex_groups.new(name=tag(joint))
                groups[joint].add([v.index],f,'REPLACE')
        obj.parent=rig
        mod=obj.modifiers.new('Deform • two influences','ARMATURE')
        mod.object=rig
    bpy.context.view_layer.update()
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    bpy.context.scene.unit_settings.scale_length=1
    bpy.context.scene.render.engine='CYCLES'
    bpy.context.scene.render.resolution_percentage=100
    bpy.context.scene.render.film_transparent=True
def material(name):
    m=bpy.data.materials.get(name)
    if m:return m
    kind,rgb=swatches[name];m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*rgb,1)
    shader.inputs['Roughness'].default_value={5:.31,17:.29,18:.57,19:.44}.get(kind,.67)
    shader.inputs['Metallic'].default_value=.82 if kind in (5,17) else 0
    return m

def patch(name,joint,dye,nu,nv,fn,wrap=False,sub=0,thick=0,flip=False,uvscale=(1,1),closed_v=False,sealed=False):
    # Parametric panels, not a tube primitive: the cross-grain, hem, weave UV and plate
    # thickness survive as edit-friendly quad strips before the final crease pass.
    verts=[];faces=[];uv=[]
    w=nu if wrap else nu+1
    for j in range(nv+(not closed_v)):
        for i in range(w):
            u=i/nu;v=j/nv
            verts.append(to_b(fn(u,v)))
    for j in range(nv):
        k=(j+1)%nv if closed_v else j+1
        for i in range(nu):
            a=j*w+i;b=j*w+(i+1)%w;c=k*w+(i+1)%w;d=k*w+i
            faces.append((a,d,c,b) if flip else (a,b,c,d))
            st=[(i/nu,j/nv),((i+1)/nu,j/nv),((i+1)/nu,(j+1)/nv),(i/nu,(j+1)/nv)]
            if flip:st=st[:1]+st[:0:-1]
            uv.extend([(x*uvscale[0],1-y*uvscale[1]) for x,y in st])
    if sealed:
        # Tiny knuckle and fingertip contours are deliberately not collapsed
        # to a pole: this keeps the shading tangent well defined. Seal their
        # boundary loops with a shared fan, wound against the adjoining ring.
        if not wrap or closed_v: raise ValueError('Expected two contour loops')
        # The upper sleeve closes under its lining at the shoulder only.
        # Leave the wrist open for the undersleeve, and use the existing
        # seam vertices so both sides keep the same exported skin weights.
        shoulder = sealed == 'shoulder'
        for row in ((nv,) if shoulder else (0,nv)):
            start=row*w
            centre=sum(verts[start:start+w],vec(0,0,0))/w
            if shoulder:centre.z+=.0052
            pole=len(verts); verts.append(centre)
            for i in range(w):
                a=start+i; b=start+(i+1)%w
                faces.append((b,a,pole) if bool(row)==flip else (a,b,pole))
                for index in faces[-1]:
                    if shoulder:
                        q=verts[index]-centre
                        uv.append((.50*uvscale[0]+2.4*q.x,1-uvscale[1]+2.4*q.y))
                        continue
                    theta=(index-start)*TAU/w
                    radius=.0 if index==pole else .001
                    uv.append((.5*uvscale[0]+radius*cos(theta),
                               1-(row/nv)*uvscale[1]+radius*sin(theta)))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    uv_layer=mesh.uv_layers.new(name='woven_uv')
    uv_layer.data.foreach_set('uv',[v for pair in uv for v in pair])
    for polygon in mesh.polygons:polygon.use_smooth=True
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    obj.location=to_b(anchor[joint]);obj['joint']=joint;obj['dye']=dye;obj['kind']=swatches[dye][0]
    obj.data.materials.append(material(dye))
    if sub:
        mod=obj.modifiers.new('Ease through folds','SUBSURF');mod.levels=sub;mod.render_levels=sub
    if thick:
        mod=obj.modifiers.new('Selvedge','SOLIDIFY');mod.thickness=thick;mod.offset=-.76;mod.use_rim=True
    return obj

def line(name,joint,dye,path,radius,n=12,m=5,flat=1,normal=(0,0,1),roll=0,loop=False):
    marks=path if callable(path) else curve(path)
    points=[marks(i/n) for i in range(n+1)]
    axes=[];guide=Vector(normal)
    for i,o in enumerate(points):
        tang=(points[(i+1)%n if loop else min(n,i+1)]-points[(i-1)%n if loop else max(0,i-1)]).normalized()
        if tang.length<.9:tang=Vector((0,1,0))
        if abs(tang.dot(guide))>.999: guide=Vector((1,0,0)) if abs(tang.x)<.94 else Vector((0,1,0))
        side=tang.cross(guide).normalized()
        guide=side.cross(tang).normalized()
        axes.append((side,guide))
    def point(u,v):
        i=round(n*v);side,forward=axes[i];a=TAU*u+roll*v
        r=radius(v) if callable(radius) else radius
        return points[i]+side*(r*sin(a))+forward*(r*flat*cos(a))
    return patch(name,joint,dye,m,n,point,True,uvscale=(.18,.88),closed_v=loop)

def ellipse(name,joint,dye,o,rx,ry,r,sag=0,n=28,normal=(0,0,1)):
    return line(name,joint,dye,lambda t:vec(o[0]+rx*cos(TAU*t),o[1]+ry*sin(TAU*t),o[2]+sag*sin(TAU*t)),r,n,6,normal=normal,loop=True)

def ribbon(name,joint,dye,path,width,depth=.0013,n=17,m=3,out=(0,0,1),thickness=0,grain=1):
    central=path if callable(path) else curve(path)
    def p(u,t):
        P=central(t);fwd=(central(min(1,t+.0004))-central(max(0,t-.0004))).normalized()
        front=Vector(out(t) if callable(out) else out)
        side=fwd.cross(front).normalized();front=side.cross(fwd).normalized()
        w=width(t) if callable(width) else width
        return P+side*((u-.5)*w)+front*(depth*sin(pi*u))
    return patch(name,joint,dye,m,n,p,False,thick=thickness,uvscale=(.14,grain))

def foldfield(w,thickness):
    return .77*pulse(w,thickness)-.48*pulse(w-thickness*1.24,.82*thickness)

# Diagonal wrap. Directional ridges run between lapel, sash and armpit rather than
# repeating at fixed heights. The shoulder seam rolls under the scarf.
jacket_profile=[(-.076,.116,.086),(-.018,.123,.086),(.051,.119,.081),(.097,.125,.081),
    (.141,.143,.09),(.219,.155,.096),(.287,.168,.111),(.345,.183,.107),(.383,.182,.097),
    (.402,.163,.089),(.416,.127,.08),(.44,.078,.068),(.462,.058,.051)]
def chest(a,y,th=0):
    r,d=profile(jacket_profile,y)
    x=sin(a)*r
    front=face_bias(a)
    side=abs(sin(a))
    skew=x*(1 if x>0 else .7)
    # Cloth pulls diagonally into the waist and across the back as the body twists.
    wave=.011*foldfield(y-.133+skew*.21-.011*cos(a*4),.012)
    wave+=.013*foldfield(y-.183-skew*.41+.018*sin(a*3-.28),.02)
    wave+=.008*foldfield(y-.254+x*.53,.019)
    wave+=.011*foldfield(y-.302-skew*.14+.025*cos(a*3),.036)
    under=.014*foldfield(y-.307+.059*cos(a+.46),.017)
    wave+=under*side**3
    wave+=.0068*sin(a*7+y*8)*pulse(y-.183,.089)
    wave+=.0047*sin(a*10.8-10*y)*pulse(y-.306,.12)*side
    wave*=smooth(.065,.128,y)*smooth(.419,.375,y)
    # Tuck this shoulder into the bias seam. At ~130 mm from the centre
    # the raised shoulder otherwise pokes through the diagonal cowl hollow.
    dart=.0082*pulse(x-.132,.037)*pulse(y-.399,.022)*smooth(.09,.39,cos(a))
    return radial(a,r+wave+th-dart,d+wave+th-.74*dart,y,
                  .004*sin(y*8),.006*front*pulse(y-.27,.119))
def lapel(side,t,across=0,th=.003):
    x=side*(.088*(1-t)-.124*t+.023*sin(t*pi))+across
    y=.421-.304*t+across*.56*side
    r,d=profile(jacket_profile,y)
    a=math.asin(max(-.94,min(.94,x/r)))
    return chest(a,y,th+(.003 if side<0 else .009))
def coat():
    patch('01 • Crossed silk bodice',2,'ink',44,35,lambda u,v:chest(u*TAU,v*.538-.076),True,uvscale=(1.71,1.1))
    for s in (-1,1):
        def panel(u,v):
            return lapel(s,v,(u-.5)*(.046+.012*sin(v*pi)),.005+.003*sin(pi*u))
        patch('02 • Bias-cut lapel',2,'loom',5,23,panel,thick=.0025,uvscale=(.19,.82))
        for j,d in enumerate([-.024,.016,.024]):
            line('02 • Edge fold',2,'edge' if j==1 else 'shadow',lambda t:lapel(s,t,d,.009),.00173,21,4,.68)
        # Sash-tension pleats and hidden side seams.
        for i in range(3):
            def pleat(t):
                a=s*(.08+(1.43+.19*i)*t)
                h=.125+i*.023+.036*t+.064*t*t+.014*sin(a*2.7+i)
                return chest(a,h,.003+.004*sin(pi*t))
            line('02 • Pulled hem',2,['fold','velvet','ink'][i],pleat,lambda t:.001+.006*(sin(pi*t)**.71),
                 n=17,m=5,flat=.44,normal=(s*.48,0,.87),roll=.46*s)
        def side_seam(t):
            return chest(s*(pi*.52-.13*sin(pi*t)),.12+.26*t,.002)
        line('02 • Side seam',2,'shadow',side_seam,.002,10,4)
        def toggle(t):
            return curve([(s*.081,.409,.064),(s*.065,.371,.118),(s*.049,.316,.124),
                          (s*.063,.241,.134),(s*.052,.205+.01*s,.133)])(t)
        line('03 • Rain-knot cord',2,'scarf',toggle,.00283,21,6)
        pt=toggle(1)
        ellipse('03 • Iron keeper',2,'silver',pt-vec(0,.011,0),.013,.013,.00283,.002,17)
        line('03 • Cord stitch',2,'silk',[pt+vec(.002,-.005,.001),pt+vec(0,.006,.002)],.00361,3,6)

def cowl(a,v):
    # Single asymmetrically hung stole with sloping bias creases. Angular amplitude
    # falls off toward the folded neck opening; the collar is never a stack of rings.
    c=cos(a);s=sin(a)
    fw=face_bias(a);back=face_bias(a+pi)
    r=.113+.011*(1-v)+.011*sin(pi*v)+.008*abs(s)**3
    d=.088+.025*sin(pi*v)+.018*fw+.016*back
    low=.409-.062*c-.028*sin(2*a+.77)-.017*fw
    top=.495-.032*c-.009*sin(3*a+.91)-.003*sin(a+.6)
    h=lerp(low,top,v)
    k1=.163+.106*sin(a+.73)+.064*cos(2*a+.66)
    k2=.443+.178*sin(a-.16)-.062*cos(2*a+.24)
    k3=.776-.119*sin(a+1.68)+.081*sin(2*a-.31)
    relief=.019*foldfield(v-k1,.086)+.019*foldfield(v-k2,.119)+.014*foldfield(v-k3,.105)
    relief+=.0047*sin(7*a+.96+5*v)*smooth(.87,.45,v)
    relief+=.006*sin(3*a-v*5.74)+.003*sin(5*a+v*9)
    r+=relief;d+=relief
    rim=smooth(.91,1,v)
    h+=.007*sin(pi*rim)-.005*rim
    r-=.018*rim;d-=.019*rim
    return radial(a,r,d,h,-.005+.013*sin(4*v),.001-.005*cos(3*v))
def scarf():
    patch('04 • Dyed rain scarf',2,'scarf',54,27,lambda u,v:cowl(TAU*u,v),True,uvscale=(2.11,.64))
    def lining(u,v):
        a=TAU*u
        return cowl(a,1).lerp(radial(a,.045,.044,.42),v)+vec(0,.005*sin(v*pi),0)
    patch('04 • Shadow inside fold',2,'sea',41,5,lining,True,uvscale=(1.84,.22))
    for j,v in enumerate((.012,.961)):
        def hem(t):
            a=t*TAU
            return cowl(a,v)+vec(.0014*sin(a),0,.0014*cos(a))
        line('04 • Hand rolled lip',2,'sea' if not j else 'blue',hem,.0024,52,5,loop=True)
    # Gathered knot at the trailing side, with two intersecting folds beneath the tails.
    for i in range(2):
        def knot(u,v):
            a=TAU*u
            off=vec(.068,.443,-.099)
            p=radial(a,.035+.005*sin(2*a+v*3),.032+.004*cos(a*3),(.11*v-.055))
            p=Matrix.Rotation((-1)**i*.8,3,'Z')@p
            return off+p
        patch('04 • Folded hitch',2,'scarf' if not i else 'sea',15,5,knot,True,uvscale=(.58,.29))

def sleeve(s):
    k=4 if s<0 else 7
    stations=[(-.355,.048,.046),(-.322,.054,.052),(-.296,.069,.061),
              (-.256,.066,.058),(-.212,.073,.064),(-.157,.068,.069),(-.094,.074,.072),
              (-.029,.073,.078),(.009,.067,.065),(.036,.046,.048),(.054,.013,.026)]
    def p(a,t,delta=0,tailored=False):
        y=lerp(-.354,.054,t)
        rx,rz=profile(stations,y)
        side=sin(a)*s;front=cos(a)
        pull=.016*foldfield(y+.249+.039*front+.029*side,.022)
        pull+=.011*foldfield(y+.294-.02*front,.014)
        pull+=.013*foldfield(y+.182-.061*side+.035*front,.017)
        pull+=.009*foldfield(y+.12-.048*front+.023*side,.021)
        pull+=.004*sin(6*a+.1*s+6*t)*pulse(y+.189,.133)
        pull+=.007*sin(a*4-12*t)*pulse(y+.275,.069)
        pull+=.004*sin(a*3+1.2)*pulse(y+.03,.036)
        pull*=smooth(-.349,-.314,y)*smooth(.027,-.026,y)
        if tailored:
            # The cuff draws two biased creases toward the inside elbow.
            # Keep the old wrist seat and shoulder roll; longer outer panels
            # lie in tension rather than repeating a whole ring of gathers.
            bias_low=.332+.093*cos(a-.42)-.104*sin(a-.28)
            bias_high=.566+.106*cos(a-1.74)
            cloth_line=smooth(-.34,.92,cos(a-.89))
            counter=smooth(-.46,.86,cos(a-1.94))
            revised=(.0018+.0157*cloth_line)*foldfield(t-bias_low,.043)
            revised+=(.0021+.0099*counter)*foldfield(t-bias_high,.055)
            revised-=.0023*pulse(t-.439-.062*side,.166)*smooth(-.42,.91,front)
            mid=smooth(.128,.317,t)*smooth(.889,.725,t)
            pull+=mid*max(-.011,min(.008,revised-pull))
        cap=smooth(-.042,.044,y)
        return radial(a,rx+pull+delta,rz+pull+delta,y+.006*sin(a*3+t)*cap,
                      -s*(.019*cap+.007*sin(t*4)),-.003+.007*sin(t*3.83))
    sleeve_panel=patch('05 • Gathered upper sleeve',k,'ink' if s>0 else 'velvet',28,28,lambda u,v:p(u*TAU,v),
                      True,uvscale=(1.12,.89),sealed='shoulder' if s<0 else False)
    if s>0:
        SLEEVE_REST[sleeve_panel.name]=[v.co.copy() for v in sleeve_panel.data.vertices]
        for v in sleeve_panel.data.vertices:
            row,col=divmod(v.index,28);a,t=TAU*col/28,row/28
            v.co+=to_b(p(a,t,tailored=True)-p(a,t))
        sleeve_panel.data.update()
    for i in range(2):
        def cuff(u,v):
            a=TAU*u
            return p(a,.038+.031*i+.039*v+.0086*cos(a),.003)
        patch('05 • Rolled sleeve hem',k,'carbon' if not i else 'fold',22,2,cuff,True)
    # Sleeve closure stitch is oriented across the arm, not around the joint centre.
    closure=line('05 • Sleeve stitch',k,'edge',lambda t:p((.9+.27*t)*s,.26+.6*t,.0024),.00135,11,4)
    if s>0:
        # Carry the stitch with its panel but retain the original bind weights
        # and attachment loops. No new skin slots or triangulation are needed.
        SLEEVE_REST[closure.name]=[v.co.copy() for v in closure.data.vertices]
        for v in closure.data.vertices:
            u=(v.index//4)/11;a,t=(.9+.27*u)*s,.26+.6*u
            v.co+=to_b(p(a,t,tailored=True)-p(a,t))
        closure.data.update()
    bare=5 if s<0 else 8
    def forearm(a,t,delta=0):
        y=lerp(-.294,.035,t)
        r=profile([(-.296,.032),(-.230,.037),(-.119,.051),(-.071,.056),(-.02,.049),(.035,.044)],y)[0]
        r+=delta+.0024*sin(a*2-7*t)+.0023*sin(a*3+5*t)
        return radial(a,r,r*.93,y,s*.005*sin(t*pi),.003*sin(t*pi))
    patch('06 • Underglove',bare,'carbon',16,10,lambda u,v:forearm(u*TAU,v),True)
    for i in range(6 if s>0 else 4):
        def wrapping(u,v):
            a=u*TAU
            return forearm(a,.106+i*(.099 if s>0 else .178)+v*(.118 if s>0 else .17)
                           +.032*sin(a+.64*i),.005+.0018*sin(pi*v))
        patch('06 • Wrapped guard',bare,('shadow' if i%2 else 'fold') if s>0 else 'shell',
              18,4,wrapping,True,uvscale=(1,.26))
        if s<0:
            line('06 • Rolled steel border',bare,'iron',lambda t:wrapping(t,.95),.0019,18,4,loop=True)
    if s<0:
        for i in range(3):
            def stud(u,v):
                a=TAU*u;y=-.212+.061*i
                return vec(-.012+cos(a)*.0047*sin(v*pi),y+sin(a)*.0047*sin(v*pi),.046+.006*i+.004*cos(v*pi))
            patch('06 • Rivet',bare,'rivet',7,5,stud,True)

def cowl_brush(obj):
    """A normal-bearing shape key: one diagonal pull on the rolled scarf.

    Use cloth-space falloff so the stitching and lining follow the same fold
    even on the opposite side of the UV wrap. Never bend the neck or jacket.
    """
    if obj.get('joint')!=2 or not obj.name.startswith('04'):return
    anchor_point=vec(.11792,.36279,.09612)
    def brush(q):
        x,y,z=vec(q.x,q.z,-q.y)-anchor_point
        # The drawn fold follows the warp diagonally towards the knot. A small
        # return ridge on either side keeps its compression visible in profile.
        across=x*.68+z*.73
        along=.73*x-.68*z
        radius=(across/.033)**2+((y-.27*along)/.031)**2+(along/.046)**2
        if radius>=3.72:return vec(0,0,0)
        roll=(y-.27*along)/.031
        amount=exp(-1.26*radius)*smooth(3.72,2.2,radius)
        fold=.00167*roll*exp(-1.32*roll*roll)
        return to_b(vec(-.0018+fold,-.00415,.00033+fold)*amount)
    delta=[brush(v.co) for v in obj.data.vertices]
    if max(p.length for p in delta)<.0001:return
    obj.shape_key_add(name='Basis',from_mix=False)
    gathered=obj.shape_key_add(name='CowlBrush',from_mix=False)
    for pt,d in zip(gathered.data,delta):pt.co+=d
    print('Cowl brush:',obj.name,'peak mm',max(p.length for p in delta)*1000)

def finish(name):
    staged=list(bpy.context.scene.objects)
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    # Apply only authored surface operations, preserving silhouette and cloth grain UVs.
    for obj in staged:
        if not len(obj.modifiers):continue
        evaluated=obj.evaluated_get(deps)
        mesh=bpy.data.meshes.new_from_object(evaluated,depsgraph=deps)
        obj.modifiers.clear();obj.data=mesh
    bpy.context.view_layer.update()
    points=[];faces=[];triangles=0
    for obj in staged:
        m=obj.data;start=len(points)
        points.extend(obj.matrix_world@v.co for v in m.vertices)
        faces.extend([start+i for i in poly.vertices] for poly in m.polygons)
        triangles+=sum(len(f.vertices)-2 for f in m.polygons)
    print('Workshop:',name,len(staged),'pieces',triangles,'triangles')
    bvh=BVHTree.FromPolygons(points,faces) if BAKE else None
    samples=[Vector((cos(i*2.39996)*sqrt(1-((i+.5)/12)**2),sin(i*2.39996)*sqrt(1-((i+.5)/12)**2),(i+.5)/12)) for i in range(12)]
    cursor=0
    for obj in staged:
        me=obj.data
        tint=me.color_attributes.new(name='shade',type='FLOAT_COLOR',domain='POINT')
        for v in me.vertices:
            normal=v.normal
            if not normal.length:normal=Vector((0,0,1))
            light=1.
            if bvh:
                q=normal.to_track_quat('Z','Y')
                origin=points[cursor]+normal*.0012
                shade=0.
                for ray in samples:
                    dist=bvh.ray_cast(origin,q@ray,.093)[3]
                    if dist is not None:shade+=(1-dist/.093)**1.38
                light=1-.79*min(1,shade/10.5)
            tint.data[v.index].color=(light,light,light,1.)
            cursor+=1
        me.color_attributes.active_color=tint
        if name=='1001-Atelier':cowl_brush(obj)
    rig(staged)
    OUTPUT.mkdir(parents=True,exist_ok=True)
    bpy.context.view_layer.objects.active=staged[0]
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT/(name+'.glb')),export_format='GLB',
        export_yup=True,export_normals=True,export_texcoords=True,export_tangents=name=='1001-Plume',export_materials='EXPORT',
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_extras=True,
        export_cameras=False,export_lights=False,export_animations=False,export_attributes=False,
        export_skins=True,export_all_influences=False,export_influence_nb=4,
        export_morph=True,export_morph_normal=True,export_morph_tangent=False)
def shirt():
    clear();coat();scarf()
    for s in (-1,1):sleeve(s)
    finish('1001-Atelier')

if __name__=='__main__':
    shirt()
