"""Original Legue Of Sm costume parts: 1001's right shoulder and two gloves.

Run Blender in background in the project root:
  blender -b --factory-startup -Y --offline-mode --python-exit-code 2 --python "$PWD/art/bracers.py" -- --bake
The default asset name matches atelier.py; --dest keeps inspection builds isolated.
Frames are metres in the joint's local space, Y up, +Z toward the character's front.
"""
import argparse
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import atelier as studio
from atelier import TAU, cos, sin, pi, lerp, pulse, smooth, profile, radial, vec, patch, line, curve

studio.swatches.update({
    'collar_suede': (18, (.054, .055, .058)),
    'collar_tape':  (18, (.036, .032, .031)),
    'pressed_edge': (18, (.097, .082, .066)),
    'lamella':      (17, (.036, .056, .071)),
    'lamella_mid':  (17, (.034, .048, .061)),
    'lamella_low':  (17, (.031, .043, .053)),
    'lamella_dark': (17, (.026, .032, .041)),
    'lamella_age':  (5, (.166, .185, .209)),
    'rolled_rim':   (5, (.186, .217, .247)),
    'rim_scrape':   (5, (.28, .31, .34)),
    'copper_wash':  (5, (.135, .104, .077)),
    'sky_stone':    (17, (.022, .168, .251)),
    'sky_pinlight': (7, (.028, .49, .63)),
    'glove_hide':   (18, (.028, .024, .025)),
    'glove_palm':   (18, (.038, .03, .029)),
    'glove_rib':    (18, (.076, .057, .046)),
    'glove_welt':   (18, (.053, .044, .041)),
    'glove_dark':   (18, (.019, .017, .019)),
    'glove_thread': (18, (.082, .064, .058)),
    'finger':       (13, (.54, .306, .235)),
    'nail':         (13, (.61, .364, .293)),
})

# Front root, swept front wing, outer ridge, rear edge. The three pressed
# plates have individual cut lines and a rolled-in cradle instead of cones.
TOP = curve([
    (-.006, .026, .095), (-.049, .070, .104), (-.103, .103, .069),
    (-.146, .144, -.017), (-.137, .087, -.076), (-.096, .061, -.105),
    (-.026, .029, -.091),
])
BOTTOM = curve([
    (-.013, -.050, .091), (-.047, -.046, .106), (-.094, -.042, .085),
    (-.124, -.066, .016), (-.116, -.073, -.050), (-.068, -.047, -.093),
    (-.027, -.036, -.089),
])


def normal_of(fn, u, v, invert=False):
    d = .0025
    du = fn(min(1, u+d), v) - fn(max(0, u-d), v)
    dv = fn(u, min(1, v+d)) - fn(u, max(0, v-d))
    n = du.cross(dv).normalized()
    return -n if invert else n


def brooch(label, joint, panel, u, v, small):
    center = panel(u, v)
    n = normal_of(panel, u, v, True)
    y = (vec(0, 1, 0) - n*n.y).normalized()
    x = y.cross(n).normalized()
    def surface(radius, depth, squash=1.):
        def disc(t, r):
            a = t*TAU
            p = max(.006, r)*radius
            return center+x*(cos(a)*p)+y*(sin(a)*p*squash)+n*(depth*(1-.61*r*r))
        return disc
    patch(label+' • Punched bead seat', joint, 'lamella_age', 12, 3,
          surface(small*1.62, .00324, .94), True, flip=True)
    patch(label+' • Dark enamel fillet', joint, 'lamella_dark', 12, 3,
          surface(small*1.26, .00396, .91), True, flip=True)
    patch(label+' • Inlaid sky stone', joint, 'sky_stone', 12, 4,
          surface(small, .00514, .9), True, flip=True)
    patch(label+' • Point of reflected sky', joint, 'sky_pinlight', 9, 2,
          surface(small*.62, .00551, .68), True, flip=True)


def saddle(panel, joint):
    """A worn inner facing and one turned fabric loop on the right shoulder."""
    # Use the same grid as the crest at its return, preserving the narrow
    # line of metal above the facing. Keep the inner layer on the same joint
    # so it cannot peel away from the rim when the arm rises.
    def inner(u,v,d):
        return panel(u,v)+normal_of(panel,u,v)*d

    def facing(s,t):
        u=(16+11*s+.65*(2*t-1)**6*(1-2*s)**3)/28
        v=(3+7*t+.52*(2*s-1)**6*(1-2*t)**3)/12
        pillow=.0012*sin(pi*s)*sin(pi*t)
        return inner(u,v,.00524+pillow)

    patch('26 • Half lining',joint,'collar_suede',11,7,facing,
          thick=.00290,uvscale=(.68,.39))

    def selvedge(t):
        face=facing(t,1)
        return face+normal_of(facing,t,1)*.00062

    line('26 • Turned inner seam',joint,'pressed_edge',selvedge,
         lambda t:.00114+.00018*sin(pi*t),17,5,.77)
    # The loop comes off the back return, rolls forward and disappears
    # into the sleeve, rather than bridging to a free-floating ornament.
    def bridge(u,v):
        a=u*2-1
        start=inner(.738+.035*a,.752-.051*a,.00560)
        bend=vec(-.094+.014*a,.092+.002*a,-.105-.003*a)
        fold=vec(-.028+.011*a,.034+.002*a,-.062-.007*a)
        end=vec(-.007+.007*a,-.017,-.008-.007*a)
        w=1-v
        p=start*(w**3)+bend*(3*w*w*v)+fold*(3*w*v*v)+end*(v**3)
        p.y+=sin(pi*v)*(.0027*(1-a*a)-.0011*sin(a*3+v)+.0031*pulse(v-.24,.1))
        return p

    def sewn(obj,width,rows,start=0.,end=1.):
        # Author once on the quad grid. Solidify carries the same weight to
        # its matching underside and we apply it equally to the narrow hems.
        weights=obj.data.attributes.new(name='sleeve_follow',type='FLOAT',domain='POINT')
        for i,w in enumerate(weights.data):
            t=lerp(start,end,(i//width)/rows)
            w.value=.265*smooth(.020,.49,t)

    band=patch('26 • Folded suspension tape',joint,'collar_tape',4,12,bridge,
          thick=.0025,flip=True,uvscale=(.24,.86))
    sewn(band,5,12)
    for side in (.083,.917):
        def hem(t):
            v=lerp(.02,.754,t)
            return bridge(side,v)+normal_of(bridge,side,v,True)*.00044
        edge=line('26 • Pressed edge',joint,'pressed_edge',hem,.00093,11,4,.63)
        sewn(edge,4,11,.02,.754)


def pauldrons():
    for i, (joint, height, reach, peak, depth) in enumerate([
        (28, .032, 1., .83, 1.),
        (4, -.061, .967, .675, 1.006),
        (4, -.147, .893, .597, .967),
    ]):
        label = ('21 • Crest', '22 • Shoulder wing', '23 • Turned skirt')[i]
        def shield(u, v):
            outer = TOP(u)
            inner = BOTTOM(u)
            f = sin(pi*u)
            camber = sin(pi*v)
            keel = pulse(u-(.505+i*.029), .113+i*.012)
            p = inner.lerp(outer, v)
            # The body of the sheet is slightly drawn in; its rim rises as the
            # metal flares toward the high cantle. The keel holds a real ridge.
            # Stagger radial spacing as well as height, so the upper lower lip
            # is always outside the next panel's shoulder instead of crossing it.
            opening=(2-i)*.0198
            a=lerp(-.24,pi*.968,u)
            p.x = p.x*reach-opening*sin(a)+(.010*f-.0075*keel)*camber
            spike=(.021+.0018*i)*max(0.,1-abs(u-.500)/.144)**1.36*v**5
            retreat=(.0,.0205,.0215)[i]*smooth(.47,.88,u)*smooth(.40,1,v)
            p.y = p.y*peak+height+.0065*f*camber-.004*keel*sin(pi*v)**2+spike
            p.x += .28*retreat-.0035*v**4*pulse(u-.50,.074)
            p.z = p.z*depth+opening*cos(a)*.92+.006*(v-.5)*f+.0046*sin(2.1*pi*u+i*.5)*camber+retreat
            p.x += .0019*sin(16*u+5*v)*f*camber
            p.z += .0012*sin(13.2*u-3.4*v)*(1-f)*camber
            return p
        patch(label+' • Cambered blackened steel', joint,
              ['lamella', 'lamella_mid', 'lamella_low'][i], 28, 12, shield,
              thick=.0041-i*.00044, flip=True, uvscale=(.78, .46))
        for edge in [0, 1]:
            # Pressed lip, flattened to the shell and continuously rolled around
            # both end returns. The primary rim survives at mid shot size.
            def path(u):
                u*=.72 if i>0 and edge>0 else 1.
                return shield(u, edge)+normal_of(shield, u, edge, True)*.00061
            line(label+' • Rolled nickel lip', joint, 'rolled_rim' if i<2 or edge else 'lamella_age',
                 path, lambda t: .00223+.00042*sin(pi*t)+.00027*edge, 27, 5, .82)
        for edge in [0, 1]:
            line(label+' • Bound side return', joint, 'lamella_age',
                 lambda t:shield(edge,t), .00251, 12, 5, .83)
        for k, (u0, u1) in enumerate(([(.066,.133),(.427,.492),(.617,.665)],
                                         [(.112,.197),(.530,.582)],
                                         [(.152,.216),(.707,.769)])[i]):
            edge=(k+i)%2
            if i>0 and edge>0 and u1>.72:continue
            def burnish(t):
                u=lerp(u0,u1,t)
                return shield(u,edge)+normal_of(shield,u,edge,True)*.00138
            line(label+' • Use wear',joint,'rim_scrape',burnish,
                 lambda t:.001+.00089*sin(pi*t),7,4,.59)
        brooch(label,joint,shield,.178,.237,.00555-i*.00044)
        # A squat slotted metal pin, plain and dark by contrast with the inlay.
        u=.868;v=.22;p=shield(u,v);n=normal_of(shield,u,v,True)
        y=(vec(0,1,0)-n*n.y).normalized();x=y.cross(n)
        def pin(a,r):
            return p+x*(.0045*r*cos(TAU*a))+y*(.00425*r*sin(TAU*a))+n*(.0024-.0016*r*r)
        patch(label+' • Rear pin',joint,'copper_wash',10,3,pin,True,flip=True)
        if i==0:
            saddle(shield, joint)


def gloves(s):
    joint = 6 if s<0 else 9
    right = s<0
    name = '24 • Wrapped grip' if right else '25 • Relaxed hand'
    # Slightly wider and thinner toward the metacarpals, with asymmetry for the
    # thenar pad. A short wrist opening mates to the existing forearm underlay.
    rows = [(-.069,.013,.037,.002),(-.061,.016,.041,.000),(-.052,.019,.044,.001),
            (-.043,.0225,.044,.002),(-.030,.024,.044,.004),(-.016,.0245,.0425,.005),
            (-.003,.023,.039,.005),(.011,.023,.035,.004),(.022,.022,.034,.003),
            (.035,.023,.034,.003)]
    def glove(u, v, offset=0.):
        a=u*TAU
        y=lerp(-.068,.035,v)
        rx, rz, fore=profile(rows,y)
        knuckle=pulse(y+.052,.017)*.0019*cos(6.2*a+.3)
        flex=(.00118*sin(6*a-3.3*v)+.0009*sin(11*a+8.1*v))*sin(pi*v)
        muscle=.0036*pulse(y+.026,.026)*pulse(studio.arc(a+s*1.05),.47)
        x=(rx+offset+flex+muscle+knuckle)*sin(a)+s*(.0039+.0045*pulse(y+.035,.029))
        z=(rz+offset+.54*flex)*cos(a)+fore*(.75+.25*cos(2*a))
        y+=.0041*sin(a)*sin(pi*v)**2 + .0025*cos(2*a)*smooth(-.038,-.068,y)
        return vec(x,y,z)
    patch(name+' • Fitted leather',joint,'glove_hide',24,15,glove, True,
          uvscale=(.60,.37))
    # Outer patch spanning the knuckles; tapered ends are stitched under the
    # rolled glove opening, not a free-floating plastic armor cap.
    def reinforcement(u,v):
        a=.25*s+(u-.5)*(.371-.102*abs(2*v-1))
        return glove(a,.094+.558*v+.046*sin(pi*u),.00161+.00178*sin(pi*u)*sin(pi*v))
    patch(name+' • Knuckle reinforcement',joint,'glove_palm',11,9,reinforcement,
          flip=False,uvscale=(.42,.33))
    for i in range(2):
        def fold(t):
            a=.25*s+(t-.5)*.387
            return glove(a,.268+.155*i+.036*sin(pi*t),.0028)
        line(name+' • Pressed fold',joint,'glove_welt',fold,
             lambda t:.00132+.00105*sin(pi*t),13,4,.58)
    cuff=lambda t:glove(t,.895+.022*sin(t*TAU-.33*s),.00235)
    line(name+' • Wrist welt',joint,'glove_welt',cuff,.00272,22,5,.81,loop=True)
    cuff2=lambda t:glove(t,.804+.025*sin(t*TAU-.33*s),.00125)
    line(name+' • Wrist stitch',joint,'glove_thread',cuff2,.00132,21,4,.68,loop=True)
    for k in range(5):
        z=-.028+.0142*k
        def stitch(t):
            return vec(s*(.021+.0014*sin(pi*t)),-.045+.009*t,z+.0018*t)
        line(name+' • Back stitch',joint,'glove_thread',stitch,.00127,3,4,.64)

    depths=[.031,.011,-.010,-.030]
    lengths=[.062,.071,.065,.052]
    for i,(z,L) in enumerate(zip(depths,lengths)):
        if right:
            # Different arcs for the four curled fingers. Each skin tip turns
            # inward toward the grip instead of pointing down as on the offhand.
            path=[(-.018,-.048,z),(-.021,-.061-L*.16,z),
                  (-.005,-.071-L*.15,z+.0018),(.019,-.067-L*.115,z+.0037),
                  (.027,-.048-L*.097,z+.0065)]
            split=[.56,.56,.58,.60][i]
        else:
            flare=[.005,.001,-.004,-.008][i]
            path=[(.019,-.044,z),(.021,-.064,z+flare*.4),
                  (.018,-.064-L*.32,z+flare*.75),
                  (.007+.002*i,-.061-L*.68,z+flare),
                  (.001+.0019*i,-.059-L,z+flare*.8+.003)]
            split=[.46,.46,.475,.50][i]
        digit(name+' • Finger '+str(i+1),joint,path,split,
              (.00909,.0096,.00892,.00768)[i],thumb=False,right=right,anatomy=None if right else i)
    if right:
        thumb=[(.006,.005,.035),(.023,-.006,.047),(.039,-.020,.043),
               (.042,-.040,.031),(.040,-.047,.019)]
    else:
        thumb=[(.003,.007,.036),(-.010,-.010,.047),(-.021,-.031,.050),
               (-.020,-.050,.049),(-.017,-.062,.044)]
    digit(name+' • Opposable thumb',joint,thumb,.49,.01175,thumb=True,right=right)


def digit(label,joint,points,split,radius,thumb,right,anatomy=None):
    center=curve(points)
    def frame(t,path=center):
        p=path(t)
        tangent=(path(min(1,t+.007))-path(max(0,t-.007))).normalized()
        A=tangent.cross(vec(0,0,1)).normalized()
        B=A.cross(tangent).normalized()
        return p,A,B
    ax=[(-.002,.64),(.086,.79),(.208,1.),(.352,.91),(.474,.915),
        (.59,.815),(.694,.84),(.786,.748),(.89,.674),(.936,.564),(.97,.41),(.989,.25),(1.,.036)]
    def finger(u, t, offset=0):
        p,A,B=frame(t)
        a=u*TAU
        width=radius*profile(ax,t)[0]
        creases=.00052*pulse(t-.696,.0135)+.00038*pulse(t-.846,.018)
        crest=.00088*pulse(t-.372,.092)*(1-.46*cos(a))-creases*(.61-.36*cos(a))
        return p+A*((width+offset+crest)*sin(a))+B*((width*(.85 if thumb else .92)+offset)*cos(a))
    # Harden neither clip nor contact in the dressed glove. The new geometry
    # begins under the existing cuff and only curls once clear of the leather.
    if anatomy is None:
        patch(label+' • Bare tip',joint,'finger',10,10,
              lambda u,t:finger(u,lerp(split-.035,1,t)),True,flip=True,uvscale=(.17,.22),sealed=True)
    else:
        curls=(.0013,.0035,.0061,.0095)
        length=(.0008,.0013,.0023,.0041)
        splay=(.0011,.00018,-.00118,-.00286)
        twist=(.046,.018,-.049,-.097)
        def soft_center(t):
            draw=smooth(split+.032,.975,t)
            return center(t)+vec(-curls[anatomy]*draw,
                                 length[anatomy]*draw,
                                 splay[anatomy]*draw*smooth(.58,.91,t))

        distal=[(-.002,.64),(.086,.79),(.208,1.),(.352,.91),(.474,.915),(.56,.865),
                (.628,.805),(.701,.838),(.752,.818),(.815,.713),(.874,.678),(.916,.635),
                (.950,.557),(.974,.443),(.990,.280),(.997,.141),(1.,.006)]
        def skin_surface(u,t,offset=0.):
            # Raised dorsal knuckle and a softer volar pad, not uniform tubes.
            # The polygonal nail is replaced by a shaped low nail bed below.
            p,A,B=frame(t,soft_center)
            w=smooth(split+.019,.71,t)
            theta=u*TAU+twist[anatomy]*w
            over=sin(theta)
            cross=cos(theta)
            dorsal=(.5-.5*over)**3
            volar=(.5+.5*over)**3
            radius_here=radius*lerp(profile(ax,t)[0],profile(distal,t)[0],w)
            dip=pulse(t-.705,.054)*(.00041+.00017*(anatomy==0))+(1-.13*anatomy)*.00052*pulse(t-.752,.043)
            crease=(.00031*pulse(t-.627,.0133)+.00043*pulse(t-.686,.012))*(.45+1.1*dorsal)*w
            bed=pulse(t-.862,.103)*dorsal
            pad=(.00076-.00009*anatomy)*pulse(t-.848,.088)*volar
            # Compression over the nail and a slight lateral shelf at the cuticle.
            x=(radius_here+offset+pad+dip*dorsal*w-crease-.00048*bed*w)
            z=radius_here*(.92+.052*bed*w)+offset-.00021*crease/.00031
            return p+A*(x*over)+B*(z*cross)
        # A single watertight surface routes an actual material region through
        # the nail footprint. The skin and nail meet at shared vertices, so
        # there is no intersecting nail decal or visible floating boundary.
        cols,nail_cols=24,6
        before,within,after=9,10,4
        rows=before+within+after
        start,end=.756+.005*anatomy,.962-.0025*anatomy
        def exposed(u,v):
            row=round(v*rows)
            q=min(1.,max(0.,(row-before)/within))
            if row<before:
                p=lerp(split-.035,start,1-(1-row/before)**1.13)
            elif row<=before+within:
                p=lerp(start,end,q)
            else:
                p=lerp(end,1,(row-before-within)/after)
            fill=sin(pi*q)
            span=.015+(.143-.006*anatomy)*fill**.47*(.91+.078*q)
            half=nail_cols/cols
            into=min(1.,u/half)
            if u<=half:
                a=.74+(into-.5)*span
                height=.00041*max(0.,sin(pi*into)*fill)**.73*(1-.57*pulse(q-.39,.27))
            else:
                a=.74+.5*span+(1-span)*(u-half)/(1-half)
                height=0.
            new=skin_surface(a,p,height)
            return finger(a,p).lerp(new,smooth(split+.021,.66,p))
        surface=patch(label+' • Bare tip',joint,'finger',cols,rows,exposed,True,
                      flip=True,uvscale=(.17,.22),sealed=True)
        surface.data.materials.append(studio.material('nail'))
        for poly in surface.data.polygons:
            row,col=divmod(poly.index,cols)
            if before<=row<before+within and col<nail_cols:
                poly.material_index=1
    patch(label+' • Split hide',joint,'glove_hide',10,8,
          lambda u,t:finger(u,lerp(0,split+.019*sin(TAU*u+.12),t),.00126),
          True,flip=True,uvscale=(.20,.31))
    line(label+' • Finger opening',joint,'glove_rib',
         lambda t:finger(t,split+.019*sin(TAU*t+.12),.00128),.00135,12,4,.74,loop=True)
    # Nails are modeled along the distal skin planes, never reflective caps.
    # Turn the right nail around the hand so it does not appear on the palm.
    na=.24 if right else .74
    def nail(u,v):
        w=.137*sin(pi*v)**.49
        return finger(na+(u-.5)*w,lerp(.752,.944,v),.00096+.00081*sin(pi*u)*sin(pi*v))
    if anatomy is None:
        patch(label+' • Nail',joint,'nail',5,5,nail,flip=True,uvscale=(.14,.10))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dest', type=Path, help='override the destination folder for the GLB')
    parser.add_argument('--bake', action='store_true', default=studio.BAKE)
    parser.add_argument('--fine', action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if args.dest:
        studio.OUTPUT=args.dest.expanduser().resolve()
    studio.BAKE=args.bake
    studio.clear()
    pauldrons()
    gloves(-1)
    gloves(1)
    studio.finish('1001-Bracers')

if __name__=='__main__':
    main()
