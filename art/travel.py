"""A front crossing, three independent layers of pleats, gathered breeches and leather boots."""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import (TAU,Vector,Matrix,cos,sin,sqrt,pi,lerp,pulse,smooth,foldfield,arc,tail,sat,
                     patch,line,ellipse,ribbon,profile,radial,vec,clear,finish,curve,swatches)
swatches.update({
    'waist':(15,(.036,.033,.041)),'weft':(15,(.065,.061,.074)),
    'smoke':(3,(.028,.027,.036)),'crease':(3,(.056,.055,.066)),
    'satin':(3,(.039,.037,.045)),'boot':(18,(.023,.021,.027)),
    'vellum':(18,(.038,.032,.035)),'waxed':(18,(.067,.051,.038)),
    'stitch':(18,(.127,.092,.059)), 'sole':(18,(.014,.012,.013)),
    'keeper':(5,(.192,.164,.13)), 'blue_lining':(16,(.005,.106,.177))
})

def fastener(name,j,at,w,h,tilt=0,twist=0,dye='silver'):
    # A bent metal frame with a dark tongue and one warm-abraded bevel.
    rot=Matrix.Rotation(tilt,3,'Y')@Matrix.Rotation(twist,3,'Z')
    locate=lambda x,y,z:at+rot@vec(x,y,z)
    def rim(t):
        angle=t*TAU
        return locate(w*.5*tail(cos(angle),.294),h*.5*tail(sin(angle),.29),.0007*cos(angle))
    line(name+' • keeper',j,dye,rim,.00289,22,5,normal=rot@vec(0,0,1),loop=True)
    line(name+' • roller',j,'iron',[locate(-w*.34,-h*.52,.001),locate(-w*.34,h*.52,.001)],.00223,2,5)
    line(name+' • tongue',j,dye,[locate(-w*.35,0,.001),locate(.18*w,-.0003,.003),locate(.48*w,.001,.001)],.00189,6,4)
    line(name+' • highlight',j,'silver',[locate(-w*.33,h*.49,.002),locate(w*.36,h*.50,.002)],.00123,3,4)
def tie():
    # The wrap cinches into the slender waist, then opens into the upper pleats.
    def drop(a,y,dr=0):
        rx,d=profile([(-.082,.157,.108),(.033,.153,.108),(.12,.134,.091),
                      (.168,.124,.088),(.214,.121,.087),(.254,.127,.089)],y)
        h=.0049*sin(a*5.0+y*31)+.0042*sin(3*a-y*37)+.002*cos(a*8+y*43)
        return radial(a,rx+dr+h,d+dr+h,y,.003*sin(21*y),0)
    patch('07 • Underwrap',1,'waist',34,11,lambda u,v:drop(u*TAU,lerp(-.079,.246,v)),True,uvscale=(1.38,.74))
    for i,(base,slope,height,dye,r) in enumerate([
        (.204,-.044,.052,'ink',.008),(.172,.042,.053,'carbon',.011),
        (.189,-.026,.018,'sea',.012),(.163,-.036,.035,'fold',.015),
        (.132,.027,.036,'scarf',.023),(.084,.032,.043,'vellum',.028)
    ]):
        def strap(u,v,d=0):
            a=u*TAU
            y=base+slope*sin(a-.14)+.004*sin(a*3+i)+height*(v-.48)
            return drop(a,y,r+d+.0026*sin(v*pi)+.0016*sin(a*5-v*5))
        patch('07 • Cross-grain sash',1,dye,39,4,strap,True,uvscale=(1.05,.10))
        for edge in (.021,.96):
            line('07 • Rolled bias',1,'blue' if i==4 else 'stitch' if i==5 else 'shadow',
                 lambda u:strap(u,edge,.00096),.00162 if i>3 else .00126,39,4,loop=True)
        if i==4:fastener('07 • Sash',1,strap(0,.5,.0031),.046,.032,0,.137)
        if i==5:
            fastener('07 • Harness',1,strap(-.077,.49,.0038),.033,.025,-.367,.139,'keeper')
            for u in [.034,.061,.088,-.133]:
                p=strap(u,.53,.0016)
                ellipse('07 • Awl hole',1,'shadow',p,.00183,.00248,.00087,n=8)
            for u in [-.23,-.104,-.045,.101,.196,.29,.43]:
                ribbon('07 • Leather stop',1,'worn',lambda t:strap(u,t*1.12-.047,.0044),
                     .012,.0019,6,3,(sin(u*TAU),0,cos(u*TAU)),thickness=.0016)
    # Soft tuck, reserved catch at left hip and a folded flap concealing the join.
    for s in (-1,1):
        def flank(u,v):
            a=s*(.27+.92*u+.31*v)
            y=.129-.054*u+.018*s-.115*v+.027*sin(v*pi)
            return drop(a,y,.02+.004*sin(pi*u)+.007*v)
        patch('07 • Offset tuck',1,'waist',9,5,flank,thick=.002,flip=s>0,uvscale=(.25,.17))
def skirts(s):
    # Fitted Y-shaped opening. Each shingle is cut with a continuous drape from
    # a tucked, narrow bias at the belt to a free diagonal tip over the knee.
    def fluted(name,shape,dye,n,m,grain,trim=True):
        obj=patch(name,1,dye,n,m,shape,thick=.0024,flip=s>0,uvscale=grain)
        obj['side']=s
        if trim:
            for edge in [0.,1.]:
                rail=line(name+' • selvedge',1,'crease' if edge==0 else 'smoke',
                    lambda v:shape(edge,v),lambda v:.0014*(1-.32*v),m,4)
                rail['side']=s
            cut=line(name+' • hand-pressed crease',1,'edge',lambda u:shape(u,.985),.00154,n,4)
            cut['side']=s
    for i in range(3):
        # Dark inner flap, longer rear-fold, then a very short shoulder of sash silk.
        def panel(u,v):
            a=s*(.025+.037*i+u*(1.65+.09*i)+v*(.18+.041*i)+.085*sin(v*4.1+u*2.07))
            y0=.095+.027*sin(a+.4)-.041*(2-i)
            # Upper envelope hides the lower panel top; the gaps expose deep lining.
            y1=[-.274,-.144,-.023][i]-.13*u-.069*u**1.83+.015*s*cos(3*u+i)
            y1+=.059*(1-smooth(0,.39,u))+.015*sin(4*u)
            y=lerp(y0,y1,v)
            length=smooth(.094,-.311,y)
            wave=.005*sin(9.2*u+v*2.7+i)+.0058*sin(u*14-1.64*v-i)
            wave+=.009*foldfield(u-.248-.33*v-.14*i,.061)
            wave+=.016*(u-.78)*(v-.11)*sin(.3+u*3.1)
            gap=.0093*i+(.008+.006*i)*sin(v*pi)
            r=lerp(.152,.217,length)+.039*v**3*u+wave+gap
            d=lerp(.109,.155,length)+.019*v+.009*sin(v*pi)+wave+gap
            return radial(a,r,d,y,0,.008*sin(a*2-s*.4))
        fluted('08 • Descending fold',panel,['waist','ink','loom'][i],12,12,(.64,.54))
    for j in range(2):
        def back(u,v):
            a=s*(1.43+u*1.761+.14*v+.061*sin(5*v+u*2.8)-.23*j)
            y=lerp(.097+.013*s-.041*u,-.342-.102*sin((u+.13)*pi)+.126*j+.049*u,v)
            fold=.014*sin(14.2*u-5.62*v+j*4)*(.29+.71*v)+.0047*sin(8.4*u+7*v)
            return radial(a,.158+.069*v+.01*j+fold,.107+.074*v+.009*j+fold,y,.008*s*v,-.009)
        fluted('08 • Cascading back fold',back,'velvet' if j==0 else 'ink',12,13,(.64,.78))
    # Embroidered long central gore displaced forward along gravity.
    def inner(u,v):
        x=s*(.013+.072*u+v*(.022+.04*u)+.011*sin(u*3-v*4))
        y=lerp(.089,-.313+.047*u+.052*s-.062*abs(2*u-1),v)
        z=.12+.054*sin(v*pi*.68)-.013*u+.0081*sin(u*7+v*2.94)
        return vec(x,y,z)
    fluted('08 • Brocade lining',inner,'ink',7,14,(.196,.79))
    def tailpiece(u,v):
        # Both ends hang to one side of the keeper; many individually tapered
        # cuts break the hem. Width changes continuously along the silk.
        x=.027*(s-.6)-v*(.034+.037*(s<0))-.017*sin(v*pi)+(.049-.014*v)*(u-.5)
        y=lerp(.096,-.271+.048*s,v)+(.026*u-.033*abs(u-.33))*v**7
        y+=.015*(.57+.43*cos(17.1*u))*v**19
        z=.14+.051*sin(v*pi*.72)-.001*s+.0045*cos(u*5+v*7)+.014*v
        return vec(x,y,z)
    t=patch('09 • Long rain tie',1,'scarf' if s<0 else 'sea',10,18,tailpiece,thick=.0017,flip=True,uvscale=(.17,.94))
    t['side']=-1
    for k in range(5):
        u=k*.203+.056
        p=tailpiece(u,.97)
        tip=line('09 • Ravel',1,'sea' if k%2 else 'blue', [p,p+vec(.00042,-.012,.0013),p+vec(.003,-.023+.005*cos(8*k),-.002)],
                 lambda t:.0019*(1-.934*t),6,3)
        tip['side']=-1
def breeches(s):
    j=10 if s<0 else 13
    stations=[(-.471,.051,.054),(-.443,.052,.055),(-.415,.068,.074),
       (-.397,.082,.077),(-.358,.093,.079),(-.31,.091,.083),
       (-.254,.088,.092),(-.177,.095,.092),(-.135,.093,.098),(-.082,.084,.097),
       (-.023,.083,.087),(.054,.077,.079)]
    def pants(u,v):
        a=TAU*u;y=lerp(-.466,.052,v);r,d=profile(stations,y)
        side=s*sin(a)
        bend=.013*foldfield(y+.266+.078*side-.032*cos(a),.026)
        bend+=.011*foldfield(y+.329-.049*side+.033*cos(a),.027)
        bend+=.013*foldfield(y+.376+.028*side+.017*cos(a),.017)
        gather=.012*sin(a*6+16*v)*pulse(y+.39,.066)+.008*cos(9*a+3*v)*pulse(y+.404,.044)
        slip=.0042*sin(a*4-v*6.3)+.0036*sin(a*7+.21+v*2.1)
        edge=smooth(-.462,-.407,y)
        fold=(bend+gather+slip)*edge
        return radial(a,r+fold,d+fold,y+.006*sin(a*3)*edge,s*.008*sin(v*3.9),.001-.015*sin(v*pi))
    patch('10 • Gathered breeches',j,'smoke',27,27,pants,True,uvscale=(1.06,1.04))
    for offset in [-.025,.015]:
        line('10 • Trouser seam',j,'crease' if offset<0 else 'shadow', lambda t:pants(.5+s*(.27+offset+.014*sin(5*t)),.036+.953*t),
              .00148,21,4)
def shin(s):
    j=11 if s<0 else 14
    stations=[(-.476,.037,.042),(-.391,.039,.044),(-.298,.042,.046),(-.232,.052,.052),
        (-.135,.063,.059),(-.063,.06,.063),(.021,.055,.057),(.052,.061,.057)]
    def wrap(a,y,d=0):
        r,t=profile(stations,y)
        fold=.0025*sin(3*a+17.4*y)+.004*sin(a*2-67*y)*pulse(y+.343,.06)+.0041*cos(3*a+92*y)*pulse(y+.382,.058)
        return radial(a,r+fold+d,t+fold+d,y,s*.002*cos(7*y),-.009*sin(-y*7.1))
    patch('11 • Wrapped shin',j,'boot',21,22,lambda u,v:wrap(u*TAU,lerp(-.457,.037,v)),True,uvscale=(.74,1.25))
    for i in range(7):
        def layer(u,v):
            a=u*TAU
            y=-.319+.049*i+(.062*v)+(.023+.019*sin(i*2))*sin(a+.83*i)
            return wrap(a,y,.00179+.002*sin(v*pi))
        patch('11 • Bias crossing',j,['smoke','ink','fold','waist'][i%4],21,4,layer,True,uvscale=(.66,.14))
    for i,y in enumerate((-.224,-.117)):
        def binding(u,v):
            a=u*TAU
            return wrap(a,y+.023*(v-.5)+.005*sin(a),.006+.00094*sin(v*pi))
        patch('11 • Worn calf strap',j,'vellum',23,3,binding,True,uvscale=(.61,.046))
        # The clasp points outwards so the opposing boot cannot strike it.
        fastener('11 • Buckle',j,binding(.203*s,.5)+vec(s*.0022,0,.0015),.029,.025,s*1.242,-.047,'keeper')
    for h in [-.001,.024]:
        line('11 • Knee binding',j,'carbon',lambda t:wrap(t*TAU,h+.006*sin(t*TAU+.922),.0042),.0091,
            20,5,.61,normal=(0,1,0),loop=True)
def boot(s):
    j=12 if s<0 else 15
    def outsole(a,layer=0,scale=1):
        ca=cos(a);sa=sin(a)
        z=.0525+.1215*tail(ca,.763)
        rx=.056-.013*pulse(z-.032,.049)-.007*pulse(z+.053,.06)+.0029*ca
        # A scooped waist leaves distinct heel and toe contact islands.
        arch=.012*smooth(-.011,.002,z)*(1-smooth(.029,.056,z))
        y=-.104+arch*(1-layer)+.025*layer
        x=tail(sa,.871)*rx*scale+s*(.0017-.0043*smooth(.075,.168,z))
        return vec(x,y,lerp(.0525,z,scale))
    def bottom(u,v):
        p=outsole(TAU*u)
        return vec(.001*s,p.y,.0525).lerp(p,.001+.999*v)
    patch('12 • Worn sole',j,'sole',28,2,bottom,True,uvscale=(.67,.32))
    patch('12 • Heel and rise',j,'sole',31,4,lambda u,v:outsole(TAU*u,v,.987+.018*sin(pi*v)),True)
    line('12 • Welt',j,'waxed',lambda t:outsole(TAU*t,.896,1.02),.0025,31,5,.61,normal=(0,1,0),loop=True)
    stations=[(-.081,.054,.12,.051),(-.073,.055,.119,.051),(-.061,.055,.116,.052),
       (-.046,.054,.107,.047),(-.035,.051,.089,.034),(-.018,.046,.073,.017),
       (.008,.045,.059,.006),(.038,.041,.051,-.003),(.054,.043,.049,-.003),
       (.072,.044,.046,-.006),(.096,.041,.044,-.006)]
    def shoe(a,y,bias=0):
        r,d,b=profile(stations,y)
        z=b+d*tail(cos(a),.766+.229*smooth(-.063,.015,y))
        narrow=.011*pulse(z-.032,.042)+.007*pulse(z+.053,.07)
        r-=narrow*(1-smooth(-.061,-.014,y))
        front=smooth(.02,.095,z)
        fold=.0031*sin(109*y+3*a)*pulse(y-.051,.043)
        fold+=.0045*foldfield(y-.025+.011*sin(2*a),.0057)
        fold+=front*(.0057*foldfield(z-.082,.011)+.0031*foldfield(z-.099,.008))
        rx=r+bias+fold
        x=tail(sin(a),.857)*rx+s*(.0017-.004*smooth(.081,.167,z))
        return vec(x,y+.004*front*sin(2*a),z+(bias+fold)*cos(a))
    patch('12 • Hand lasted boot',j,'boot',31,19,lambda u,v:shoe(TAU*u,lerp(-.081,.096,v)),True,uvscale=(.93,.48))
    def joins(k):
        # The ankle leather is fitted under the shin wrap and buckles, not a stack of cylinders.
        a=k*TAU
        return shoe(a,.083+.006*sin(a-.19),.0013)
    line('12 • Collar',j,'vellum',joins,.00283,27,5,loop=True)
    def inlay(u,v):
        a=TAU*u
        y=.008+.023*(v-.5)-.021*cos(a+.34*s)-.009*sin(2*a)
        return shoe(a,y,.0023+.0017*sin(v*pi))
    patch('12 • Instep strap',j,'vellum',27,4,inlay,True,uvscale=(1.04,.13))
    for u in (0,1):
        line('12 • Rolled strap',j,'waxed',lambda t:inlay(t,u),.00137,27,4,loop=True)
    def seam(a):
        # Trace the pressed toe-cap seam across the curved vamp.
        y=lerp(-.029,-.074,abs(2*a-1)**1.15)
        return shoe((a-.5)*2.1,y,.002)
    line('12 • Toe cap bevel',j,'vellum',seam,.00247,15,4)
    for z in (-1,1):
        def side(t):
            return shoe(z*(1.03+.57*t+.037*sin(5*t)),lerp(-.079,.027,t),.00212)
        line('12 • Quarter seam',j,'waxed',side,.0015,9,4)
    for i in range(3):
        def pad(t):
            a=(t-.5)*1.75
            return shoe(a,-.024+.0096*i-.012*(2*t-1)**2,.0022)
        line('12 • Vamp fold',j,'carbon',pad,lambda t:.0017+.00282*sin(pi*t),11,4,.53)
def travel():
    clear();tie()
    for side in (-1,1):
        skirts(side);breeches(side);shin(side);boot(side)
    finish('1001-Travel')
if __name__=='__main__': travel()
