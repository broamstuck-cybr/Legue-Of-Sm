"""1001 • original hair sculpt. Sweep curves and their combed flow in millimetres."""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import (TAU,Vector,Matrix,cos,sin,pi,lerp,pulse,smooth,arc,
                     patch,line,ellipse,vec,clear,finish,curve,swatches)
swatches.update({
    'obsidian':(19,(.006,.0065,.0094)), 'char':(19,(.011,.011,.016)),
    'gloss':(19,(.022,.021,.03)), 'blueShadow':(19,(.012,.023,.038)),
    'paleFlash':(19,(.024,.069,.117)), 'binding':(16,(.006,.252,.408)),
    'horn':(17,(.011,.009,.011)), 'horn_edge':(5,(.182,.15,.113))
})
def comb(name,head,path,width,dye='char',depth=.61,guide=(0,0,1),roll=0,n=19,m=10,tip=True,
         seed=.0,envelope=None,highlight=0):
    marks=curve([vec(*p)*.001 for p in path])
    points=[marks(i/n) for i in range(n+1)]
    front=Vector(guide);axes=[]
    for i,p in enumerate(points):
        t=i/n
        tangent=(points[min(i+1,n)]-points[max(0,i-1)]).normalized()
        if abs(tangent.dot(front))>.99:front=Vector((1,0,0)) if abs(tangent.x)<.91 else Vector((0,1,0))
        side=tangent.cross(front).normalized()
        front=side.cross(tangent).normalized()
        # Parallel transport avoids flipping the spine of a long S curl.
        spin=Matrix.Rotation(roll*t+.121*sin(t*7+seed),3,tangent)
        axes.append((spin@side,spin@front))
    def point(u,t):
        i=round(t*n);a=TAU*u
        side,fwd=axes[i]
        if envelope is not None:k=envelope(t)
        elif tip:k=(.32+.81*sin(pi*(t**.77))**.66)*(1-.973*t**3.63)
        else:k=.45+.57*sin(pi*t)**.56
        # Convex, slightly bifurcated lock, one uninterrupted surface.
        flatten=depth*(.92+.145*sin(.86+seed+5.23*t))
        fall=1+.093*sin(3*a+2.6*t+seed)+.075*cos(2*a-4*t)
        depthOffset=cos(a)*flatten*(1-.128*sin(3*a+1.6*t))+sin(a)*.136*sin(t*6+seed)
        return points[i]+(side*(sin(a)*fall)+fwd*depthOffset)*(width*.001*k)
    patch(name,head,dye,m,n,point,True,uvscale=(1,1))
    if highlight:
        # Isolated blue picks run through select tresses, not around every silhouette.
        slat=lambda u,v:point(.021+.018*sin(5.3*v+seed)+highlight*(u-.5)*sin(pi*v)**.68,v)+axes[round(n*v)][1]*(.00012+.00033*sin(pi*v))
        patch('14 • Hand-turned steel pick',head,'paleFlash',2,n,slat)
def crown():
    # The actual skin has an 81 mm half-width at the temples. Fit the hairline
    # to the brow/surface rather than burying a cap in the cheeks.
    def root(u,v):
        a=u*TAU;front=cos(a)
        lower=lerp(-.075,.047,smooth(-.89,.83,front))
        lower+=.012*sin(a*4-.48)-.017*pulse(arc(a+.43),.21)
        # Ease in with anatomical offset behind the ear; no planar strip across forehead.
        high=lerp(lower,.159,sin(v*pi*.5)**.87)
        ry=sin(pi*clampcircle((high+.1)/.265))**.47
        w=(.095+.0046*sin(a*6+v*4)+.0018*sin(a*11-4*v))*ry
        fw=.111+.0038*cos(a*4+5*v)+.0075*smooth(.008,.115,high)
        back=.12
        Z=lerp(fw,back,smooth(.7,-.4,front))*ry
        return vec(w*sin(a),high,Z*front-.011-.008*v)
    patch('13 • Rooted crown',3,'obsidian',34,16,root,True)
    def button(u,v):
        a=u*TAU;t=.031+v*(pi-.062)
        return vec(.054*sin(t)*cos(a)-.011,.121+.033*cos(t),.075*sin(t)*sin(a)-.022)
    patch('13 • Knot underlay',3,'obsidian',16,9,button,True)
    # Around the skull, broad sections pull up and back to meet the topknot.
    for s in (-1,1):
        for k in range(7):
            t=k/6
            begin=(-61+28*t)
            comb('13 • Temple torch',3,[
                (-13,139,-85),(s*(27+32*t),124-12*t,-74-13*t),
                (s*(63+25*t),88-11*t,-73+64*t),(s*(69+27*t),31,-65+68*t),
                (s*(75+22*t),-9+6*sin(4*t),-52+75*t),(s*(79+18*t),begin,-64+86*t)],
                15-2.7*t,'jet' if k%3==0 else 'char',.64,guide=(s*.67,.18,-.56),roll=s*.76,n=13,m=8,seed=k)
        # Fine strands behind the visible ear; no sharp horizontal cutline.
        for k in range(4):
            comb('13 • Nape tuck',3,[
                (s*25,99,-78),(s*(68-12*k),51,-87-9*k),(s*(68-11*k),-12,-69-10*k),
                (s*(63-12*k),-58,-47-7*k),(s*(64-13*k),-74-6*k,-49-4*k)],
                12+1.6*k,'char',guide=(s*.43,.1,-.8),roll=.28,n=10,m=7,seed=k+6)
    # Asymmetric heart part, two principal sweeps and irregular split ends.
    fringe=[
      ([(-16,128,-58),(-31,141,20),(-36,113,67),(-14,86,93),(-19,48,109),(-10,18,104)],19,'jet',-.55),
      ([(-13,137,-29),(-21,126,48),(-42,105,69),(-61,67,84),(-75,32,56),(-71,-3,64)],22,'char',.54),
      ([(-8,122,-62),(-48,134,-31),(-79,109,19),(-84,67,62),(-91,28,56),(-83,-14,41)],18,'jet',-.83),
      ([(-4,127,-52),(37,128,-9),(46,115,55),(27,81,89),(34,52,103),(54,17,86)],23,'jet',.79),
      ([(21,121,-29),(56,127,2),(74,99,42),(82,69,54),(95,32,49),(86,-3,58)],19,'char',-.86),
      ([(4,137,-67),(54,134,-41),(88,98,-13),(95,47,15),(103,15,42),(99,-29,36)],15,'char',.38),
      ([(-19,134,12),(-7,116,74),(-9,77,105),(-32,54,105),(-57,48,87),(-75,23,71)],11,'gloss',-.15),
      ([(11,139,-11),(22,136,39),(28,98,86),(13,68,106),(14,40,107),(33,17,97)],13,'char',.63),
      ([(11,141,7),(43,118,66),(44,97,82),(56,74,87),(79,55,73),(96,42,59)],10,'jet',-.32),
      ([(-38,126,4),(-72,105,37),(-88,65,51),(-94,34,31),(-83,14,39),(-85,-18,41)],9,'char',-.61),
      ([(-18,123,-42),(-62,113,-24),(-105,74,8),(-115,50,28),(-109,26,39),(-118,17,31)],9,'gloss',.31),
      ([(22,127,-41),(67,115,8),(93,82,25),(109,74,32),(117,62,25),(113,52,19)],8,'jet',-.44),
      ([(9,132,2),(-5,115,68),(-28,97,90),(-39,70,109),(-44,36,104),(-31,8,101)],7,'char',.68),
      ([(24,115,58),(37,95,90),(28,74,110),(41,45,106),(63,26,91),(68,-4,71)],7.7,'char',.31),
      ([(-46,111,15),(-75,86,53),(-83,56,62),(-77,27,52),(-69,8,59),(-76,-26,57)],8,'obsidian',1.03),
      ([(47,107,14),(84,77,56),(87,61,69),(71,15,62),(76,-2,46),(70,-28,51)],6.8,'char',.51),
      ([(31,123,-3),(59,123,22),(97,87,47),(105,52,40),(95,31,52),(82,-16,43)],9,'char',.74),
      ([(-15,113,9),(-55,103,43),(-73,75,81),(-70,44,79),(-68,9,70),(-50,-3,73)],6.5,'char',-.21),
    ]
    # Thin only the two principal frontal sweeps. Bend them towards the
    # separate masses rather than piling their widest sections at the part.
    # Keep the buried root and all temple/side furniture from the approved rig.
    frontFringe={
      0:([(-16,128,-58),(-31,137,19),(-34,113,65),(-24,91,89),(-16,56,104),(-15,17,106)],15.6,.385),
      7:([(11,139,-11),(26,133,39),(32,98,82),(26,74,103),(31,47,105),(39,20,101)],10.6,.37),
    }
    for k,(p,width,dye,turn) in enumerate(fringe):
        revised=frontFringe.get(k)
        if revised:
            p,width,depth=revised
            comb('13 • Faceline',3,p,width,dye,depth=depth,roll=turn,seed=k*1.631,n=23,m=12)
        else:
            comb('13 • Faceline',3,p,width,dye,depth=.46,roll=turn,seed=k*1.631,n=19,m=10)
    # Sweep irregular wisps under the parted crown and past just one eyebrow.
    veils=[
      ([(-24,125,4),(-42,106,79),(-31,84,108),(-18,58,113),(-9,32,112),(-14,7,100)],8.6,.047),
      ([(-27,130,-23),(-13,123,48),(-21,90,108),(-32,55,114),(-50,32,104),(-47,4,92)],7.1,.011),
      ([(-11,123,66),(-13,101,101),(6,81,109),(4,47,113),(-4,21,106),(7,1,100)],5.2,.034),
      ([(-34,132,-5),(-57,117,42),(-72,77,77),(-64,44,95),(-69,6,80),(-86,-17,62)],6.7,.023),
      ([(-19,127,39),(-44,112,87),(-59,88,109),(-62,62,104),(-45,43,105),(-39,24,101)],4.7,.021),
      ([(12,132,19),(38,118,51),(53,98,93),(56,68,103),(47,47,109),(53,15,92)],9.3,.031),
      ([(29,120,28),(19,114,79),(26,94,107),(37,64,111),(32,38,114),(24,13,101)],7.2,.014),
      ([(12,131,-6),(62,119,20),(78,96,64),(61,72,88),(67,54,93),(66,14,81)],6.4,.015),
      ([(9,121,34),(16,95,99),(12,66,112),(15,46,113),(22,29,107),(17,9,102)],4.2,.029),
      ([(28,126,23),(53,118,61),(67,88,72),(83,44,55),(77,17,77),(61,-23,74)],5.2,.02),
      ([(-13,123,11),(-36,99,67),(-56,72,103),(-62,52,96),(-53,25,95),(-58,-14,82)],4.4,.013)
    ]
    # One loose offset temple-side turn and one short counter-tuck. The
    # isolated flyaways keep their original paths, exposing a wedge of brow
    # rather than replacing the approved character's forehead silhouette.
    frontVeil={
      0:([(-24,125,4),(-43,104,78),(-37,82,107),(-28,56,112),(-21,29,110),(-18,4,106)],6.6,.355),
      2:([(-11,123,66),(-13,101,101),(-1,84,108),(7,62,113),(8,43,109),(10,27,105)],3.75,.349),
    }
    for i,(path,width,_) in enumerate(veils):
        revised=frontVeil.get(i)
        if revised:
            tuned,w,d=revised
            comb('13 • Parting',3,tuned,w,'gloss' if i%4==0 else 'jet',depth=d,n=22,m=11,roll=.92*cos(4*i),seed=4.43*i)
        else:
            comb('13 • Parting',3,path,width,'gloss' if i%4==0 else 'jet',depth=.43,n=17,m=8,roll=.92*cos(4*i),seed=4.43*i)
        if i%2==0 or i==9:
            fly=[(x+3*sin(1.51*j+3*i),y+3.81*cos(.74*j+.51*i),z+3.44*sin(.75*j)) for j,(x,y,z) in enumerate(path)]
            comb('13 • Whisper',3,fly,1.62,'char',depth=.46,n=15,m=5,roll=.37,seed=i)
    for s in (-1,1):
        # Sculpted black temple ornament with a worn metal inset.
        ctl=[(s*74,44,67),(s*88,48,77),(s*101,59,81),(s*111,76,76),(s*108,99,62)]
        width=lambda v:(.66+.46*sin(pi*v))*(1-.96*v**1.66)
        comb('13 • Moon thorn',3,ctl,15,'horn',.77,n=17,m=13,envelope=width,roll=s*.615)
        comb('13 • Silversmith seam',3,[(s*79,43,74),(s*89,48,87),(s*103,61,88),(s*114,78,77),(s*108,98,63)],
             1.53,'silver',.76,n=14,m=5,roll=-s*.261)
        ellipse('13 • Inset star',3,'horn_edge',vec(s*.088,.051,.087),.006,.0077,.00188,.0016,13)
        ellipse('13 • Dark centre',3,'blueblack',vec(s*.088,.051,.088),.003,.0035,.00195,.0004,10)
def clampcircle(t):return max(.004,min(.996,t))

def pony():
    # Knot anchored to skull. Each following lock uses a sliding two-influence
    # weight window over the next three pivots; the crossing near the root
    # deliberately stays dense enough that a turn never shows the clear sky.
    knot=vec(-.021,.147,-.087)
    stem=vec(-.47,.61,-.695).normalized()
    U=stem.cross(vec(0,0,1)).normalized()
    V=U.cross(stem).normalized()
    def loop(u,v):
        a=TAU*u
        d=(v-.5)*.034+.0038*sin(a-.36)+.0017*cos(3*a+1.42)
        r=(.035+.0032*cos(3*a+v*2.46)+.0022*sin(a*7+v*6))*(1+.13*(2*v-1)**2)
        return knot+d*stem+r*(U*sin(a)+V*cos(a))
    patch('13 • Silk knot',3,'binding',33,7,loop,True,thick=.003,uvscale=(1,.39))
    for i,t in enumerate((.039,.47,.966)):
        line('13 • Wound silk',3,['sea','blue','blue_thread'][i],
             lambda u:loop(u,t),[.0029,.0024,.0018][i],33,6,loop=True)
    comb('13 • Bundled hair',3,[(-8,82,-36),(-10,111,-46),(-16,132,-66),
         (-23,144,-85),(-29,157,-94)],42,'obsidian',.94,tip=False,n=10,m=15)
    # The plume climbs, turns under its own weight, then opens into individual
    # wind-caught hooks. Broad trunks carry mass; thinner locks split the edge.
    groups=[
      ([(0,-3,2),(-38,37,-41),(-95,43,-94),(-156,7,-157),(-184,-54,-219),
         (-228,-117,-252),(-287,-148,-302),(-309,-197,-366),(-299,-244,-396)],53,'char',-.47,.81),
      ([(4,-4,-4),(-24,42,-76),(-84,56,-128),(-157,36,-158),(-201,-8,-209),
         (-247,-48,-275),(-264,-63,-353),(-271,-112,-416),(-276,-154,-431)],41,'jet',.63,.85),
      ([(0,-6,5),(-35,20,-8),(-66,31,-20),(-117,24,-87),(-155,-26,-135),
         (-189,-78,-184),(-218,-112,-247),(-223,-165,-283),(-201,-203,-313)],42,'jet',-.54,.62),
      ([(3,-5,1),(-30,62,-56),(-103,64,-84),(-169,29,-149),(-213,4,-168),
         (-286,-14,-217),(-322,-30,-276),(-359,-79,-324),(-359,-131,-351)],35,'char',-.35,.71),
      ([(-7,8,-6),(-19,42,-94),(-67,25,-171),(-125,-39,-224),(-148,-100,-265),
         (-173,-131,-302),(-223,-139,-366),(-249,-151,-432)],36,'obsidian',.68,.51),
      ([(-7,0,-2),(-59,21,-15),(-82,17,-25),(-141,-9,-78),(-185,-28,-149),
         (-239,-47,-203),(-291,-96,-207),(-315,-129,-252),(-318,-183,-282)],29,'gloss',.96,.57),
      ([(2,6,0),(-29,49,-15),(-77,75,-51),(-129,69,-76),(-166,43,-131),
         (-202,21,-177),(-267,13,-211),(-296,-33,-245)],28,'jet',-.51,.64),
      ([(-2,2,-3),(-24,21,-69),(-81,-4,-131),(-134,-79,-183),(-178,-127,-226),
         (-180,-176,-259),(-201,-216,-278),(-222,-227,-311)],25,'char',1.26,.53),
      ([(1,-4,3),(-37,34,-10),(-89,36,-65),(-155,18,-86),(-203,-6,-110),
         (-267,-23,-135),(-293,-62,-192),(-315,-80,-254),(-353,-104,-291)],19,'jet',-1.18,.64),
      ([(5,3,-2),(-14,42,-61),(-56,68,-114),(-99,51,-178),(-132,-3,-209),
         (-181,-32,-263),(-232,-71,-346),(-237,-106,-376)],23,'gloss',.93,.66),
      ([(2,3,-4),(-27,26,-47),(-104,3,-127),(-148,-54,-189),(-165,-119,-211),
         (-202,-173,-251),(-255,-218,-272),(-263,-266,-319),(-248,-282,-343)],21,'gloss',-.53,.72)
    ]
    for k,(path,r,dye,turn,depth) in enumerate(groups):
        comb('14 • Black crest',17,path,r,dye,depth,roll=turn,n=26,m=13,seed=.81*k)
    # Silvery-blue glancing planes follow the reference's cool flyaway streaks.
    outer=[
      ([(-6,0,9),(-39,58,-17),(-74,75,-34),(-132,64,-46),
       (-196,32,-92),(-229,26,-135),(-262,31,-172),(-311,-6,-231)],11.1,'blueShadow',.034),
      ([(-4,3,3),(-46,39,0),(-91,49,-21),(-155,22,-55),(-197,2,-97),
       (-261,-11,-137),(-328,-48,-193),(-353,-76,-247),(-361,-133,-289)],10.3,'blueblack',.039),
      ([(-4,3,0),(-56,27,-5),(-119,18,-35),(-186,-16,-75),(-214,-22,-107),
       (-272,-37,-175),(-310,-88,-195),(-329,-146,-220),(-307,-183,-242)],12.8,'char',0),
      ([(-1,5,-2),(-16,46,-19),(-69,83,-48),(-112,91,-63),
       (-169,71,-117),(-226,24,-174),(-264,22,-207),(-283,7,-253)],12.3,'gloss',0),
      ([(6,5,-5),(-22,56,-54),(-59,82,-114),(-117,90,-171),
       (-169,50,-218),(-227,32,-276),(-242,18,-323)],8.2,'jet',0),
      ([(-5,-8,2),(-32,7,-22),(-81,-4,-27),(-134,-42,-76),(-164,-76,-133),
       (-208,-97,-166),(-260,-108,-186),(-293,-145,-214),(-302,-167,-247)],12,'blueShadow',.051),
      ([(4,-6,2),(-23,26,-61),(-61,47,-131),(-108,26,-212),
       (-165,-8,-251),(-199,-15,-296),(-276,-40,-342),(-330,-43,-397)],10.1,'blueShadow',.042),
      ([(-7,-4,-2),(-50,14,-56),(-129,-9,-109),(-191,-68,-137),
       (-257,-105,-195),(-273,-141,-244),(-275,-211,-283),(-306,-254,-329)],13,'jet',0),
      ([(-2,6,-4),(-7,32,-91),(-62,17,-183),(-96,-27,-252),
       (-152,-42,-308),(-220,-65,-337),(-251,-104,-380),(-286,-170,-442)],8.1,'jet',0)
    ]
    for k,(path,r,dye,mark) in enumerate(outer):
        comb('14 • Wind tress',17,path,r,dye,.45+.14*cos(k),roll=.57*sin(k*13.7),n=26,m=9,seed=k*1.17,highlight=mark)
    for k,(path,width,r,_) in enumerate(outer[1:7]):
        # A limited number of edge breaks: not a spray of wire loops.
        wisp=[(x-(5+8*sin(i*1.83))*(i>1),y+15*sin(i*.71+k*.95),z+10*cos(i*1.14)) for i,(x,y,z) in enumerate(path)]
        comb('14 • Flyaway',17,wisp,2.55+.96*sin(3.12*k),'blueShadow' if k==0 else 'char',
             depth=.67,roll=.4*sin(k),n=25,m=6,seed=k)

if __name__=='__main__':
    clear()
    crown()
    pony()
    finish('1001-Plume')
