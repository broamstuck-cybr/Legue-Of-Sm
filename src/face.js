// The sculpt uses millimetres in the head's local frame; only write() converts to metres.
// Sections: height from eye line, half-width, front, side seam, rear. The jaw
// travels forward as it narrows, leaving room for the nape behind the chin.
import {V,M,PI,TAU,sin,cos,sqrt,exp,abs,min,max,lerp,clamp,smooth,mul,atan2,pow} from './math.js';

const SKIN=13, EYE=14, CORNEA=33;
const sections=[
  [-110,  .1, 79,  78, 77],[-108, 12, 85, 74, 66],[-104, 20, 89, 68, 54],
  [-96,  31.8, 91, 60, 36],[-85, 47.2, 89, 48, 13],[-72, 60, 92, 35, -14],
  [-62,  65.3, 93, 24,-36],[-48, 72, 93, 14,-57],[-30, 79, 94,  7,-75],
  [-16,  82, 95,  2,-83],[  0, 81, 96,  0,-87],[ 16, 79, 97, -1,-90],
  [ 35,  80, 92, -1,-90],[ 55, 78, 82, -2,-87],[ 75, 73, 71, -4,-80],
  [ 95,  64, 58, -6,-70],[115, 48, 41, -6,-53],[128, 32, 25, -6,-37],
  [134,  13,  8, -5,-18],[135,.1, -4, -5, -6]
];
const bell=(d,w)=>exp(-d*d/(w*w));
const mix=(a,b,s)=>[lerp(a[0],b[0],s),lerp(a[1],b[1],s),lerp(a[2],b[2],s)];
const write=(g,p,n,c,m=SKIN,wet=.045,grain=0)=>{p.multiplyScalar(.001);g.vertex(p,n,c,m,p.x,p.y,1,wet,grain);};
// Cubic interpolation with physical height as the parameter, including closely
// spaced sections at the chin. Contours and all attached features share this field.
function section(y,female){
  let i=1;
  while(i<sections.length-1&&sections[i][0]<y)i++;
  const a=sections[max(0,i-2)],b=sections[i-1],c=sections[i],d=sections[min(sections.length-1,i+1)];
  const h=c[0]-b[0],s=clamp((y-b[0])/h),w=s*(1-s);
  const f=k=>lerp(b[k],c[k],s*s*(3-2*s))+h*w*((1-s)*(c[k]-a[k])/(c[0]-a[0])-s*(d[k]-b[k])/(d[0]-b[0]));
  // The hero's temple coordinates are fixed for the coiffure. Under that
  // line the zygomatic and masseter sections taper into a lighter jaw.
  const taper=female?1-.105*bell(y+71,37)-.028*bell(y,55):
    1-.051*bell(y+46,24)*smooth(-7,-27,y)-.058*bell(y+82,18.5);
  return [f(1)*taper,f(2),f(3),f(4)];
}
function mouthY(x,female){
  const u=x/(female?27.2:28.9);
  return female?-68.4+.95*bell(x,5.9)-.83*u*u
    :-69.5+.37*bell(x,7.6)+u*u*(1.52+1.47*u)-.32*bell(abs(x)-10,6.8);
}
function relief(x,y,female){
  const d=abs(x),a=female?.787:1,edge=1-smooth(57,74,d);
  // Six planes: radix, bridge, sidewall, tip, alar wings and the columella.
  const bridgeRadius=7.7+2.3*smooth(-10,-35,y)+.9*bell(y+14,18);
  // An elongated plane under the radix, with a less inflated cartilage tip.
  // Flatten the central band to create one controlled highlight in side key.
  const plane=exp(-pow(d/(bridgeRadius+1.1),lerp(2.85,2.05,smooth(-18,-40,y))));
  const rail=(6.55+9.95*smooth(1,-40,y))*plane*smooth(27,-16,y)*smooth(-54,-37,y);
  const asianTip=5.3*exp(-pow(d/7.0,2.65))*bell(y+42.3,6.24)+4.75*bell(d-10.0,5.1)*bell(y+46.2,5.8);
  const seam=2.1*bell(d,3.75)*bell(y+49.3,3.5)-1.5*bell(d-7.9,3.42)*bell(y+50.2,1.75);
  const bridge=(10.1+6.8*smooth(-10,-38,y))*bell(d,bridgeRadius)
    *smooth(25,-14,y)*smooth(-54,-36,y);
  const tip=6.3*bell(d,7.2)*bell(y+41,8.1)+4.8*bell(d-10.9,5.9)*bell(y+45.4,5.9);
  const nose=female?a*(bridge+tip+1.8*bell(d,4.8)*bell(y+48.1,4)
    -1.25*bell(d-8.8,3.7)*bell(y+49.4,1.8)):rail+asianTip+seam;
  // Cheekbones flow toward the sides; soft rows below carve the buccal fat.
  const malar=female?5.15*bell(d-52,21)*bell(y+24-d*.065,18)+1.8*bell(d-38,25)*bell(y+29,20):
    4.15*bell(d-49,20.25)*bell(y+22-d*.106,13.25)+.61*bell(d-37,22)*bell(y+27,17);
  const cheekPlane=female?0:-2.82*bell(d-56,19)*bell(y+42.5+d*.045,16.0);
  const orbit=-5.3*bell(d-37,24)*bell(y-1.6,12.4)+3.55*bell(d-34,28)*bell(y-15.1,8);
  const buccal=-(female?2.1:4.56)*bell(d-48,17.5)*bell(y+56,17.25);
  const chin=(female?1.25:2.65)*bell(d,female?24:18.8)*bell(y+92.4,9.75);
  const lip=y-mouthY(x,female);
  const columns=female?(1.6*bell(d-4.8,2.7)-.72*bell(d,2.6))*bell(y+60.2,6.5):
    (.64*bell(d-4.2,4.1)-.36*bell(d,2.85))*bell(y+60.9,4.35);
  const lips=bell(d,19.5)*((female?3.3:2.72)*bell(lip-3.4,female?3.4:4.7)
    +3.8*bell(lip+4.3,3.8)-(female?1.28:.88)*bell(lip+11,4.8))
    +columns-(female?1.53:1.28)*bell(d-(female?26:28.9),5.8)*bell(lip,3.8);
  return edge*(nose+malar+orbit+buccal+cheekPlane+chin+lips);
}
function contour(s,c){
  // Match the side-tangent derivative between front and rear. The narrow
  // transition prevents a specular line at the jaw seam on the profile camera.
  const mid=s[2],span=c>=0?s[1]-mid:mid-s[3];
  const slope=.5*(s[1]-s[3]),a=abs(c);
  const joined=mid+c*(slope+(span-slope)*a);
  const original=c>=0?lerp(mid,s[1],a*(1.26-.26*a)):lerp(mid,s[3],a);
  return lerp(joined,original,smooth(.04,.48,a));
}
function surface(x,y,female,s=section(y,female)){
  return contour(s,sqrt(max(0,1-(x/s[0])**2)))+relief(x,y,female);
}
function surfaceNormal(x,y,female,d=.18){
  return V(surface(x-d,y,female)-surface(x+d,y,female),
    surface(x,y-d,female)-surface(x,y+d,female),2*d).normalize();
}
function paint(x,y,female){
  const d=abs(x),tone=female?[.88,.542,.438]:[.737,.465,.372];
  const warmth=bell(d-51,20.5)*bell(y+26-d*.04,15)+.51*bell(d,12)*bell(y+42,8.5);
  const orbit=bell(d-35,25)*bell(y-2.2,15.9);
  const lid=bell(d-37,23)*bell(y-8,3.7);
  const lip=y-mouthY(x,female);
  const alae=bell(d-8.5,6)*bell(y+48,3.15);
  const subnose=bell(d,13)*bell(y+51,4.0);
  const sidewall=bell(d-12,7)*bell(y+22,20);
  const cheek=bell(d-58,15)*bell(y+51,16.5);
  const corner=bell(d-(female?25:27.8),5)*bell(lip,4.65);
  const line=(1-smooth(female?17:23,female?26:28.9,d))*.16*bell(lip+.13,1.65);
  const shadow=(female?.43:.47)*orbit+.16*lid+.12*alae+(female?.15:.087)*subnose+.117*sidewall+.167*cheek+(female?.13:.109)*corner+line
    +.14*bell(d,18)*bell(lip+10,5.7)+.17*smooth(48,72,d)
    +.29*smooth(5,53,y)+.28*smooth(-90,-111,y);
  const skin=mix(tone,female?[.86,.26,.22]:[.795,.387,.295],clamp(.37*warmth+.36*orbit+.205*sidewall));
  const lipColor=female?[.51,.149,.129]:[.59,.295,.247];
  const color=mix(skin,lipColor, .64*bell(d,19)*bell(lip+1.1,female?6.7:5.65));
  // Small fixed feldspar modulation is baked in local space, never animated.
  const toneVariation=.009*sin(.45*x+.13*y)*sin(.21*y-.59*x)+.006*cos(1.15*x+.623*y);
  return mul(color,max(.17,1-shadow+toneVariation));
}
function stitch(g,j,cols,rows){
  for(let k=0;k<rows;k++)for(let i=0;i<cols;i++){
    const a=j+k*(cols+1)+i,b=a+cols+1;
    g.i.push(a,a+1,b,b,a+1,b+1);
  }
}
function headShell(g,female){
  const side=[0,2,4,6,8,10,12,15,18,21,24,27,30,34,38,42,46,51,56,62,69,76,83,90,101,115,130,145,161,180];
  const angles=[...side.slice(1).reverse().map(n=>-n),...side].map(n=>n*PI/180);
  const levels=[-110,-108,-106,-103,-99,-95,-91,-87,-83,-79,-76,-73,-71,-69,-67,-65,-63,-61,-58,-55,-53,-51,-49,-47,-45,-43,-41,-38,-34,-30,-26,-22,-18,-14,-11,-8,-5,-2,1,4,7,10,13,16,20,25,32,42,55,65,77,90,101,111,119,125,130,134,135];
  function point(y,t,s){
    const x=sin(t)*s[0],c=cos(t);
    const z=contour(s,c)+relief(x,y,female)*smooth(-.10,.10,c);
    return V(x,y,z);
  }
  const begin=g.n;
  for(const y of levels){
    const s=section(y,female),above=section(y+.25,female),below=section(y-.25,female);
    for(const t of angles){
      const p=point(y,t,s),n=point(y,t+.003,s).sub(point(y,t-.003,s))
        .cross(point(y+.25,t,above).sub(point(y-.25,t,below))).normalize();
      const front=cos(t);
      const c=mix([.57,.345,.271],paint(p.x,y,female),smooth(-.51,.16,front));
      const gloss=.034+(front>0?.19*bell(p.x,9)*bell(y+34,17):0);
      const grain=front>0?.13+.18*bell(abs(p.x)-49,27)*bell(y+23,24)+.23*bell(p.x,15)*bell(y+24,38):0;
      write(g,p,n,c,SKIN,gloss,grain);
    }
  }
  stitch(g,begin,angles.length-1,levels.length-1);
}
// Curved bands follow the sculpt in depth. A little extra height in the eye
// opening suggests the cornea, while the margins agree with the eyelid line.
function patch(g,female,cols,rows,fn,m=EYE){
  const j=g.n;
  for(let k=0;k<=rows;k++)for(let i=0;i<=cols;i++){
    const [x,y,z,c,wet=0,seam=0]=fn(i/cols,k/rows);
    const p=V(x,y,surface(x,y,female)+z);
    const n=surfaceNormal(x,y,female);
    if(m===EYE)n.lerp(V(x*.011,y*.017,1).normalize(),.55).normalize();
    write(g,p,n,c,m,wet,seam);
  }
  stitch(g,j,cols,rows);
}
// A continuous corneal shell spans the almond opening; iris, pupil and sclera
// share the same curved geometry and anatomy. This avoids floating stickers at
// steep camera angles, as well as coplanar iris/white depth intersections.
const eyeFit=female=>female?[15,59.3,-5.65,7.5]:[14.7,60.5,-6.78,8.51];
function eye(g,female,sign,head){
  const center=(female?35.7:36.1)+sign*(female?.48:.72);
  const radius=11.2,irisY=.8; // Scarlet Ronin retains the painted shell.
  const [x0,x1,base,rise]=eyeFit(female);
  const lid=x=>{
    const t=clamp((x-x0)/(x1-x0)),w=sin(PI*t);
    const foot=base+rise*t+(female?.5:-.31)*w;
    const soft=max(0,w)**(female?.77:.67);
    const lop=sin(PI*(.2+.8*t));
    const hood=female?11.3+1.12*lop:7.65+1.23*lop+.52*sin(PI*(1.18*t+.15))+.19*sign;
    return [foot-(female?1.45:(1.65+.13*sign))*soft,foot+soft*hood];
  };
  const dome=(x,y)=>{
    const u=clamp((x-x0)/(x1-x0));
    const fall=sin(PI*u);
    return 1.43+(1.3+.9*bell(x-center,11))*fall*bell(y-1,14);
  };
  g.bone=head+(sign<0?17:18);
  if(!female){
    // The full, curved almond stays attached to the lid bones. Pigment is
    // evaluated in the head frame: moving the iris never moves the sclera,
    // eyelids or brows. UV.zw stores the open-shell margin coordinates.
    const start=g.n;
    for(let j=0;j<=16;j++)for(let i=0;i<=40;i++){
      const u=i/40,v=j/16,x=lerp(x0,x1,u),[lo,hi]=lid(x);
      const y=lerp(lo,hi,v),sx=sign*x,z=surface(sx,y,false)+dome(x,y);
      const n=surfaceNormal(sx,y,false).lerp(V(.012*sx,.019*y,1).normalize(),.57).normalize();
      g.vertex(V(.001*sx,.001*y,.001*z),n,[.45,.45,.45],CORNEA,.001*sx,.001*y,1,u,v);
    }
    // At either canthus the two lids meet at one position. Emit a fan
    // there rather than collapsed quads. Mirror winding with the eye.
    const face=(a,b,c)=>sign>0?g.i.push(a,b,c):g.i.push(a,c,b);
    for(let j=0;j<16;j++)for(let i=0;i<40;i++){
      const a=start+41*j+i,b=a+41;
      if(i>0)face(a,a+1,b);
      if(i<39)face(b,a+1,b+1);
    }
  }else patch(g,female,59,24,(u,v)=>{
    const x=lerp(x0,x1,u),[lo,hi]=lid(x),y=lerp(lo,hi,v);
    const r=Math.hypot((x-center)/radius,(y-irisY)/(radius*1.11));
    const top=smooth(.30,1,v),fold=smooth(.68,1,v);
    const white=mix([.49,.497,.499],[.075,.073,.077],.56*top+.22*fold+.35*(2*u-1)**4);
    const tear=bell(x-x0,4.7)*bell(y+5.2,4.8);
    const sclera=mix(white,[.246,.128,.115],.64*tear);
    const radial=atan2((y-irisY)/(radius*1.11),(x-center)/radius);
    const fibril=.94+.075*cos(22*radial+.64*sin(11*r))+.035*sin(31*radial-4*r);
    const arc=smooth(4.8,-4.2,y)*smooth(.38,.63,r)*smooth(1,.72,r);
    const iris=mix([.123,.043,.023],[.88,.279,.076],arc*fibril);
    const tinted=mix(iris,[.075,.037,.026],smooth(.82,1.01,r)*.69);
    const pupil=mix([.004,.009,.011],tinted,smooth(.35,.493,r));
    let c=mix(pupil,sclera,smooth(.96,1.063,r));
    const glint=bell(sign*(x-center)+2.08,.96)*bell(y-2.32,.69)*smooth(.68,.42,r);
    const bounce=bell(sign*(x-center)-3.45,.48)*bell(y+1.09,.32)*smooth(.81,.53,r);
    c=mix(c,[.81,.92,.984],.71*glint+.19*bounce);
    return [sign*x,y,dome(x,y),c,lerp(.76,.27,smooth(.82,1.04,r))];
  },EYE);
  // Upper lash hugs the cornea. Only the far edge briefly tapers upward.
  patch(g,female,28,4,(u,v)=>{
    const x=lerp(x0-.2,x1+(female?3.1:1.65),u);
    const vTint=pow(sin(PI*v),.88)*.74+.23;
    const edge=(.57-v)*sin(PI*u)**.55*((female?3.98:3.74)+u*.96);
    const y=lid(x)[1]+.31*max(0,x-x1)+edge;
    const lash=mix(paint(x,y,female),[.014,.010,.014],vTint);
    return [sign*x,y,dome(x,y)+(female?.34:.48),lash,0,female?0:edge*.001];
  });
  g.bone=head;
  patch(g,female,24,3,(u,v)=>{
    const x=lerp(x0,x1,u),w=sin(PI*u);
    const y=lid(x)[0]-.41+(1-v)*1.66*w**.62;
    const liner=female?[.24,.133,.112]:[.206,.11,.095];
    const c=mix(paint(x,y,female),liner,w*(female?.49:.56)+.27*sin(PI*v));
    return [sign*x,y,dome(x,y)+.22,c,.15];
  },SKIN);
  // Eyelid folds are filled interpolated bands instead of inked borders.
  patch(g,female,24,4,(u,v)=>{
    const x=lerp(x0+1.6,x1-1.4,u),w=sin(PI*u)**.73;
    const y=lid(x)[1]+4.4*w+(v-.39)*3.4*w;
    const c=mul(paint(sign*x,y,female),1-.34*w*bell(v-.47,.215));
    return [sign*x,y,.67,c,.09];
  },SKIN);
  g.bone=head+19;
  const brow=u=>{
    const y=(female?12.2+9.5*u:8.55+17.2*u)+3.45*sin(PI*u)-max(0,u-.71)**2*(female?161:113);
    return y+sign*(female?.64:(.7+.61*u))*sin(PI*u)+(female?0:.45*sin(2.7*u)*sign);
  };
  const thickness=u=>(female?4.77:6.31)*min(1,u*7.9)**.55*(1-u**2.43);
  patch(g,female,33,6,(u,v)=>{
    const x=lerp(9.4,65.2,u),y=brow(u)+thickness(u)*(v-.52);
    const reveal=smooth(0,.44,sin(PI*v))*(.88+.12*sin(PI*u));
    return [sign*x,y,.88,mix(paint(sign*x,y,female),female?[.121,.045,.033]:[.03,.021,.022],reveal),0];
  },SKIN);
  for(let j=0;j<17;j++){
    const u0=.051+j*.049;
    patch(g,female,3,2,(u,v)=>{
      const s=u0+.068*u,x=lerp(9.4,65.2,s);
      const y=brow(s)+thickness(s)*(-.43+.82*u+(v-.5)*.20*sin(PI*u));
      return [sign*x,y,1.09,mix([.023,.016,.021],[.052,.037,.034],sin(PI*u)*(.45+.42*sin(j*8.21))),0];
    });
  }
  g.bone=head;
}
function expression(g,female,head){
  for(const sign of [-1,1]){
    eye(g,female,sign,head);
    patch(g,female,18,4,(u,v)=>{
      const x=(4.93+8.4*u)*(female?.86:1),w=sin(PI*u)**.76;
      const y=-49.71+u*1.95+.79*w+(v-.52)*1.65*w;
      const c=mix(paint(sign*x,y,female),[.168,.068,.049],w*bell(v-.52,.31)*.72);
      return [sign*x,y,1.24,c,.028];
    },SKIN);
  }
  g.bone=head+20;
  const width=female?26.4:28.9;
  patch(g,female,42,10,(u,v)=>{
    const x=width*(2*u-1),t=abs(x)/width;
    const h=(female?7.8:5.08)*(1-t**1.78);
    const bot=1-.12*bell(x,6),cup=.76-.25*bell(x,2.8)+.105*bell(abs(x)-5,2.99);
    const y=mouthY(x,female)+h*(v*2-1)*(v<.5?bot:cup);
    const vermilion=female?[.553,.161,.128]:(v<.5?[.539,.249,.207]:[.431,.214,.176]);
    const c=mix(vermilion,paint(x,y,female),clamp(.74*t*t+.83*(1-2*v)**2+.065));
    const sheen=female?.12+.23*bell(v-.32,.21)*bell(x,14):.068+.118*bell(v-.28,.23)*bell(x,13);
    return [x,y,1.08+.41*sin(PI*v),mul(c,1.018-.14*smooth(.49,.80,v)),sheen];
  },SKIN);
  patch(g,female,42,4,(u,v)=>{
    const x=width*(2*u-1),w=sin(PI*u);
    const y=mouthY(x,female)+(v-.51)*((female?1.71:1.43)+.40*cos(PI*u*4))*w**.53;
    const handoff=smooth(.65,1,abs(x)/width);
    const crease=female?mix([.130,.044,.035],[.097,.041,.033],handoff):mix([.120,.042,.032],[.074,.033,.028],handoff);
    const c=mix(paint(x,y,female),crease,(.33+.63*bell(v-.52,.33))*w**.31);
    return [x,y,female?2.16:1.84,c,female?.065:.021];
  },SKIN);
  g.bone=head;
}
// Each ear folds back towards the skull: recessed concha, bifurcating inner
// cartilage, an overhanging outer rim and a softer lobe below the jaw hinge.
function ear(g,sign,female){
  const root=g.n,N=24;
  const rings=[[.015,-4,.34],[.27,-3.5,.51],[.43,1,.78],[.53,3.2,.96],[.68,.4,.63],
    [.78,1.2,.79],[.9,5.4,1.12],[1,2.5,.91],[.94,-3,.73],[.65,-7,.65],[.02,-9,.61]];
  const point=(i,t)=>{
    const [radius,depth]=rings[i],u=cos(t),v=sin(t);
    const a=radius*(u*(15+4.7*v)+4*v),b=radius*(30*v-1.7*u);
    const base=smooth(-8,-23,b),size=female?.89:1;
    const fold=3.9*bell(a-1,3.9)*bell(b-9,6)+3.7*bell(a+8,4)*bell(b+4,5);
    const h=lerp(depth+fold,2.1+depth*.44,base);
    return V(sign*(82+size*(.58*a+.815*h)),b*size-7,12+size*(-.815*a+.58*h));
  };
  for(let i=0;i<rings.length;i++)for(let j=0;j<=N;j++){
    const t=j/N*PI*2,p=point(i,t);
    const n=point(i,t+.02).sub(point(i,t-.02)).cross(point(min(i+1,rings.length-1),t)
      .sub(point(max(i-1,0),t))).normalize().multiplyScalar(-sign);
    const c=mul(female?[.93,.48,.38]:[.79,.386,.29],lerp(rings[i][2],1,smooth(-17,-35,p.y)*.72));
    write(g,p,n,c);
  }
  stitch(g,root,N,rings.length-1);
}
// The lower nape shares the torso's frame. Its last two rings turn with the
// skull, so a deep nod bends the silhouette instead of exposing a flat cap.
function nape(g,female,head){
  const widths=[[412,81,65,-3],[425,73,58,-1],[434,62,53,0],[444,55,49,1],
    [452,52,47,2],[461,50,47,4],[472,48,48,5],[482,48,48,6],
    [492,49,48,6],[506,51,49,6],[529,52,49,5],[550,51,49,2],[570,42,45,0]];
  const j=g.n,N=32;
  const point=(i,t)=>{
    const [y,w,d,z]=widths[i],p=clamp((y-434)/95);
    const cord=bell(abs(t)-.25-p,.24)*sin(PI*p);
    const larynx=bell(t,.22)*bell(y-470,11);
    const swell=1+.067*cord+.055*larynx;
    return V(sin(t)*w*swell*(female?.84:1),y,z+cos(t)*d*swell*(female?.89:1));
  };
  for(let i=0;i<widths.length;i++)for(let k=0;k<=N;k++){
    const t=(2*k/N-1)*PI,p=point(i,t);
    const n=point(i,t+.017).sub(point(i,t-.017))
      .cross(point(min(i+1,widths.length-1),t).sub(point(max(i-1,0),t))).normalize();
    const shadow=.45*bell(p.y-500-17*abs(t),25)+.41*smooth(480,418,p.y)+.15*(1-cos(t));
    const tint=mul(female?[.81,.48,.382]:[.715,.41,.31],max(.23,1-shadow));
    g.bone=head-1;
    if(i>=widths.length-2){p.y-=595;p.z-=21;g.bone=head}
    write(g,p,n,tint);
  }
  stitch(g,j,N,widths.length-1);
}
export function sculptFace(g,kind,transfer=null){
  const start=g.n;
  const head=g.bone,female=kind==='ronin';
  nape(g,female,head);
  headShell(g,female);
  for(const sign of [-1,1])ear(g,sign,female);
  expression(g,female,head);
  // Alpha is spare on opaque skin. Always restore real visibility in
  // the vertex stage, before it is interpolated over the cheek.
  if(!female&&transfer)for(const [j,code] of transfer){
    const i=(start+j)*16;
    if(g.v[i+7]!==SKIN)throw Error('Stale 1001 brow transfer');
    g.v[i+11]=1+code;
  }
  g.bone=head;
}
// Mild vestibulo-ocular correction plus an authored eye line. The head leads
// the large turns; the iris acquires the target just before the skull arrives.
// Values passed to the renderer are head-local millimetres. Both eyes target
// one distant point; the small convergence term lives on the corneal shells.
export function eyeLine(a,t,head){
  const m=head.elements,heading=atan2(m[8],m[10]),pitch=atan2(-m[9],Math.hypot(m[8],m[10]));
  const film=Number.isFinite(a.cinematicTime);
  const s=film?a.cinematicTime:t;
  const yawError=Number.isFinite(a.lookYaw)?a.lookYaw-heading:0;
  const pitchError=Number.isFinite(a.lookPitch)?pitch-a.lookPitch:0;
  let x=clamp(atan2(sin(yawError),cos(yawError))*18,-1.51,1.51);
  let y=clamp(pitchError*14,-.74,.74);
  const beat=(start,hold,release,end)=>smooth(start,hold,s)*(1-smooth(release,end,s));
  if(film){
    // Find the turned-up hem and hold the look. A short, restrained correction
    // during the open eye shot resolves onto the distant figure, then relaxes.
    const hem=beat(3.01,3.28,5.31,6.16);
    const survey=beat(6.11,6.45,7.07,7.31);
    const lock=beat(7.04,7.24,8.54,9.44);
    const settle=beat(7.45,7.59,8.05,8.27);
    x+=2.17*hem+1.81*survey-1.63*lock+.48*settle;
    y-=1.48*hem+.43*survey-.94*lock+.16*settle;
  }else if(a.state==='idle'){
    const at=(s+2.18)%8.24;
    const drift=smooth(.65,.84,at)*(1-smooth(1.98,2.32,at));
    x+=.35*sin(s*.63)-1.67*drift;
    y-=.45*drift+.08*sin(s*1.51);
  }else if(a.state==='attack'||a.state==='skill'){
    const drive=sin(PI*clamp(a.phase||0));
    x+=1.08*drive*sin((a.phase||0)*TAU-.65);
    y-=.98*drive;
  }
  return {x:clamp(x,-2.85,2.85),y:clamp(y,-1.65,1.32)};
}
// An eye lock precedes the small lift on the unarmoured corner. The
// slide starts after the blink and is gone before the full-body handoff.
export function cheekLift(a,t){
  if(a.state!=='idle')return 0;
  if(Number.isFinite(a.cinematicTime)){
    const s=a.cinematicTime;
    return smooth(7.18,7.78,s)*(1-smooth(8.31,9.10,s));
  }
  const at=(t+2.18)%8.24;
  return .55*smooth(.88,1.38,at)*(1-smooth(1.92,2.63,at));
}
const cornealZ=.001*(surface(36.1,.85,false)+3.61);
export function cornealCentre(head){
  return V(0,.00085,cornealZ).applyMatrix4(head);
}
export function poseFace(a,t,head){
  const female=a.kind==='ronin',phase=(t+(female?1.1:0))%7.1;
  const pulse=d=>smooth(-.067,0,d)*smooth(.122,.023,d);
  const doubleBlink=max(pulse(phase-2.18),pulse(phase-5.6),pulse(phase-5.88));
  const film=!female&&Number.isFinite(a.cinematicTime);
  const clock=film?a.cinematicTime:t;
  const close=d=>smooth(-.052,.005,d)*smooth(.128,.032,d);
  const relaxed=max(close(phase-2.27),close(phase-5.72));
  const cues=film?max(close(clock-1.54),close(clock-4.51),close(clock-6.68),close(clock-9.37),close(clock-11.58)):relaxed;
  // Do not let the idle blink cycle close the eyes on a committed gaze.
  const poised=a.state==='skill'&&a.move==='r'&&a.phase<.2;
  const blink=a.state==='dead'?1:female?doubleBlink:poised?0:cues;
  if(!female){
    a.eyeLine=eyeLine(a,t,head);
    a.eyes=cornealCentre(head);
    a.cheek=cheekLift(a,t);
  }
  // Collapse on the sloped lash line instead of flattening around the origin.
  function lid(sign){
    const [x0,x1,yBase,rise]=eyeFit(female);
    const slope=rise/(x1-x0),y0=yBase-slope*x0;
    const tension=!female&&(a.state==='attack'||a.state==='skill')?.14*sin(PI*clamp(a.phase||0)):0;
    const s=max(blink*(female?.995:.9994),tension);
    const seal=female?0:-.00052*blink;
    return head.clone().multiply(M().set(1,0,0,0, sign*slope*s,1-s,0,y0*s*.001+seal, 0,0,1,0, 0,0,0,1));
  }
  const idle=a.state==='idle',lift=idle?.5+.5*sin(1.15*t+.25):0;
  const tilt=female?0:(.010+.014*lift+.013*a.cheek)*(1-.6*blink);
  const brow=head.clone().multiply(M().set(1,0,0,0, tilt,1,0,.00128*lift-.00106*blink, 0,0,1,.00019, 0,0,0,1));
  const smile=female?0:.048*(lift-.42),crook=female?0:.012*lift;
  const lips=head.clone().multiply(M().set(1,0,0,0, crook,1+smile,0,.0695*smile, 0,0,1,0, 0,0,0,1));
  return [lid(-1),lid(1),brow,lips];
}
