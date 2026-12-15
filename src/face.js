// The sculpt uses millimetres in the head's local frame; only write() converts to metres.
// Sections: height from eye line, half-width, front, side seam, rear. The jaw
// travels forward as it narrows, leaving room for the nape behind the chin.
import {V,M,PI,sin,cos,sqrt,exp,abs,min,max,lerp,clamp,smooth,mul} from './math.js';
import {LIGHT} from './mesh.js';

const SKIN=13, EYE=14;
const sections=[
  [-110,  .1, 79,  78, 77],[-108, 12, 85, 74, 66],[-104, 21, 89, 68, 54],
  [-96,  33, 91, 60, 36],[-85, 49, 89, 48, 13],[-72, 62, 92, 35, -14],
  [-62,  66, 93, 24,-36],[-48, 72, 93, 14,-57],[-30, 79, 94,  7,-75],
  [-16,  82, 95,  2,-83],[  0, 81, 96,  0,-87],[ 16, 79, 97, -1,-90],
  [ 35,  80, 92, -1,-90],[ 55, 78, 82, -2,-87],[ 75, 73, 71, -4,-80],
  [ 95,  64, 58, -6,-70],[115, 48, 41, -6,-53],[128, 32, 25, -6,-37],
  [134,  13,  8, -5,-18],[135,.1, -4, -5, -6]
];
const bell=(d,w)=>exp(-d*d/(w*w));
const mix=(a,b,s)=>[lerp(a[0],b[0],s),lerp(a[1],b[1],s),lerp(a[2],b[2],s)];
const write=(g,p,n,c,m=SKIN)=>g.vertex(p.multiplyScalar(.001),n,c,m);
// Cubic interpolation with physical height as the parameter, including closely
// spaced sections at the chin. Contours and all attached features share this field.
function section(y,female){
  let i=1;
  while(i<sections.length-1&&sections[i][0]<y)i++;
  const a=sections[max(0,i-2)],b=sections[i-1],c=sections[i],d=sections[min(sections.length-1,i+1)];
  const h=c[0]-b[0],s=clamp((y-b[0])/h),w=s*(1-s);
  const f=k=>lerp(b[k],c[k],s*s*(3-2*s))+h*w*((1-s)*(c[k]-a[k])/(c[0]-a[0])-s*(d[k]-b[k])/(d[0]-b[0]));
  const taper=female?1-.105*bell(y+71,37)-.028*bell(y,55):1;
  return [f(1)*taper,f(2),f(3),f(4)];
}
function mouthY(x,female){
  return female?-67.5+.9*bell(x,6)-1.2*(x/24)**2:-68.5-.65*bell(x,5)+(3.89+1.08*x/31)*(x/31)**4+1.14*(x/31)**2;
}
function relief(x,y,female){
  const d=abs(x),a=female?.80:1,edge=1-smooth(57,74,d);
  // The bridge broadens towards the alae; a sharper break under the tip
  // preserves the clean triangular silhouette of the profile drawing.
  const nose=a*((8.8+9.4*smooth(16,-43,y))*bell(d,8.1+3.4*smooth(-20,-49,y))*smooth(24,-4,y)*smooth(-59,-46,y)
    +3.4*bell(d,8.5)*bell(y+43,5.7)+9*bell(d-10,6.4)*bell(y+45,5));
  const cheeks=5.5*bell(d-46,24)*bell(y+23,18)-4.8*bell(d-38,21)*bell(y,10)
    +4.4*bell(d-36,28)*bell(y-14,8)-1.8*bell(d-54,18)*bell(y+48,17);
  const lip=y-mouthY(x,female);
  const lips=(female?1.2:1)*bell(d,19)*(4*bell(lip-2.6,3.9)+4.2*bell(lip+4.7,3.7)-2.2*bell(lip+12,4))
    -1.6*bell(d,3.7)*bell(y+58,5);
  return edge*(nose+cheeks+lips-2.7*bell(d-(female?23:33),5)*bell(lip,4));
}
function surface(x,y,female,s=section(y,female)){
  const c=sqrt(max(0,1-(x/s[0])**2));
  return lerp(s[2],s[1],c*(1.26-.26*c))+relief(x,y,female);
}
function paint(x,y,female){
  const d=abs(x),tone=female?[.95,.605,.486]:[.84,.52,.395];
  const warmth=bell(d-45,22)*bell(y+25,18)+.58*bell(d,13)*bell(y+45,8);
  const orbit=bell(d-38,25)*bell(y-1,14);
  const lip=y-mouthY(x,female),lipShadow=bell(d,18)*bell(lip+10,6);
  const alae=bell(d-8,6)*bell(y+49,3.3);
  const eyeCrease=bell(d-35,23)*bell(y-8,5);
  const sidewall=bell(d-11,6)*bell(y+25,20);
  const cheek=bell(d-58,13)*bell(y+45,16);
  const smile=bell(d-(female?24:33),4)*bell(lip,4);
  const shade=.55*orbit+.17*eyeCrease+.17*lipShadow+.17*alae+.18*bell(d,14)*bell(y+50,3.5)
    +.17*sidewall+.12*cheek+.25*smile
    +.17*smooth(44,74,d)+.37*smooth(3,54,y)+.24*smooth(-89,-111,y);
  const skin=mix(tone,[.87,.278,.21],clamp(.49*warmth+.45*orbit+.36*sidewall));
  const c=mix(skin,female?[.54,.085,.074]:[.60,.218,.16],bell(d,19)*bell(lip,6));
  return mul(c,max(.16,1-shade));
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
    const x=sin(t)*s[0],z=cos(t)>=0?surface(x,y,female,s):lerp(s[2],s[3],-cos(t));
    return V(x,y,z);
  }
  const begin=g.n;
  for(const y of levels){
    const s=section(y,female),above=section(y+.25,female),below=section(y-.25,female);
    for(const t of angles){
      const p=point(y,t,s),n=point(y,t+.003,s).sub(point(y,t-.003,s))
        .cross(point(y+.25,t,above).sub(point(y-.25,t,below))).normalize();
      const c=cos(t)>0?paint(p.x,y,female):[.64,.385,.29];
      write(g,p,n,c);
    }
  }
  stitch(g,begin,angles.length-1,levels.length-1);
}
// Curved bands follow the sculpt in depth. A little extra height in the eye
// opening suggests the cornea, while the margins agree with the eyelid line.
function patch(g,female,cols,rows,fn,m=EYE){
  const j=g.n;
  for(let k=0;k<=rows;k++)for(let i=0;i<=cols;i++){
    const [x,y,z,c]=fn(i/cols,k/rows);
    const p=V(x,y,surface(x,y,female)+z);
    const n=V(x*.009,y*.002,1).normalize();
    write(g,p,n,c,m);
  }
  stitch(g,j,cols,rows);
}
const ink=[.018,.009,.012];
function eye(g,female,sign,head){
  const center=female?35.4:36.8,rx=female?10.2:9.8,ry=female?11.1:10.5;
  const x0=female?14:15,x1=female?58:60,rise=female?8:6.6;
  const lid=x=>{
    const t=clamp((x-x0)/(x1-x0)),a=max(.0001,sin(PI*t))**.76;
    const base=-6+rise*t;
    return [base-.8*a,base+(female?12.9:10.7)*a];
  };
  const dome=(x,y)=>1.2+1.6*bell(x-center,19)*bell(y,13);
  g.bone=head+(sign<0?17:18);
  patch(g,female,22,4,(u,v)=>{
    const x=lerp(x0,x1,u),[lo,hi]=lid(x),y=lerp(lo,hi,v);
    const c=mix([.56,.55,.543],[.064,.044,.041],.87*v+.33*(2*u-1)**2*(1-v*.8));
    return [sign*x,y,dome(x,y),c];
  });
  // Separate pupil and limbal crescents clipped to the almond, not a disc
  // pasted over the lid. The illuminated crescent is below the cast shadow.
  const shade=female?[.093,.016,.012]:[.007,.042,.063];
  const light=female?[1.12,.225,.047]:[.016,.63,1.06];
  for(let pupil=0;pupil<2;pupil++){
    const scale=pupil?.465:1;
    patch(g,female,pupil?10:24,pupil?3:11,(u,v)=>{
      const dx=2*u-1,x=center+rx*dx*scale,half=ry*sqrt(max(0,1-dx*dx))*scale;
      const [lo,hi]=lid(x),y=lerp(clamp(1-half,lo,hi),clamp(1+half,lo,hi),v);
      const r=sqrt(dx*dx+((y-1)/ry)**2);
      const amount=smooth(6,-6,y)*smooth(1,.8,r)*(.82+.18*cos(34*dx));
      const c=pupil?[.002,.008,.012]:mix(shade,light,amount);
      return [sign*x,y,dome(x,y)+.39+.38*pupil,c];
    });
  }
  for(const [offset,cy,r] of [[-3.9,2.1,1.67],[3.5,-1.48,.6]]){
    patch(g,female,8,1,(u,v)=>{
      const x=center+sign*offset+(u*2-1)*r,y=cy+(v*2-1)*sqrt(max(0,1-(2*u-1)**2))*r;
      return [sign*x,y,dome(x,y)+1.3,[1.68,1.92,2.11]];
    },LIGHT);
  }
  patch(g,female,24,2,(u,v)=>{
    const x=lerp(x0,x1+5,u),y=lid(x)[1]+.54*max(0,x-x1)+(.8-v)*sin(PI*u)**.6*(3.1+u*1.5);
    return [sign*x,y,dome(x,y)+1.16,ink];
  });
  g.bone=head;
  patch(g,female,18,1,(u,v)=>{
    const x=lerp(x0,x1,u),y=lid(x)[0]+(.79-v)*sin(PI*u)**.55*1.82;
    return [sign*x,y,dome(x,y)+1.37,[.105,.044,.034]];
  });
  // A muted upper fold and the short lower outside crease break up the
  // transition into the painted socket without a full dark outline.
  patch(g,female,16,1,(u,v)=>{
    const x=lerp(x0+1,x1-1,u),y=lid(x)[1]+5.1+sin(PI*u)*(.85-v);
    return [sign*x,y,.73,[.21,.099,.079]];
  },SKIN);
  patch(g,female,12,1,(u,v)=>{
    const x=lerp(32,56,u),y=lid(x)[0]-3.8+u+sin(PI*u)*(.55-v);
    return [sign*x,y,.73,[.339,.158,.121]];
  },SKIN);
  g.bone=head+19;
  patch(g,female,22,2,(u,v)=>{
    const x=lerp(9,67,u);
    const y=(female?12+10*u:8.2+15*u)+2.1*sin(PI*u)-max(0,u-.79)**2*112;
    const thick=(female?5.6:6.4)*min(1,u*8)**.64*(1-u**2.8);
    return [sign*x,y+thick*(v-.53),1.28,female?[.106,.024,.019]:[.025,.013,.015]];
  });
  g.bone=head;
}
function expression(g,female,head){
  for(const sign of [-1,1]){
    eye(g,female,sign,head);
    patch(g,female,10,1,(u,v)=>{
      const x=(5+7.6*u)*(female?.88:1),y=-48.8+u*1.65+(v-.5)*sin(PI*u)*1.95;
      return [sign*x,y,1.1,[.171,.059,.047]];
    });
  }
  g.bone=head+20;
  const width=female?23:31;
  patch(g,female,32,5,(u,v)=>{
    const x=width*(2*u-1),t=abs(x)/width;
    const h=(female?8.8:6.5)*(1-t**1.7),y=mouthY(x,female)+h*(v*2-1)*(v<.5?1:.83-.2*bell(x,4));
    const c=mix(female?[.59,.102,.088]:[.49,.125,.117],paint(x,y,female),clamp(t*t+.7*(1-2*v)**2));
    return [x,y,.94+.3*sin(PI*v),mul(c,1.05-.24*smooth(.38,.75,v))];
  },SKIN);
  patch(g,female,36,2,(u,v)=>{
    const x=width*(2*u-1),y=mouthY(x,female)+(v-.5)*(2.31+.71*cos(PI*u*4))*sin(PI*u)**.28;
    return [x,y,1.9,[.112,.025,.021]];
  });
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
    [492,49,48,6],[506,51,49,6],[529,53,50,5],[550,54,51,4],[572,49,48,4]];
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
export function sculptFace(g,kind){
  const head=g.bone,female=kind==='ronin';
  nape(g,female,head);
  headShell(g,female);
  for(const sign of [-1,1])ear(g,sign,female);
  expression(g,female,head);
  g.bone=head;
}
export function poseFace(a,t,head){
  const female=a.kind==='ronin',phase=(t+(female?1.1:0))%7.1;
  const pulse=d=>smooth(-.067,0,d)*smooth(.122,.023,d);
  const blink=a.state==='dead'?1:max(pulse(phase-2.18),pulse(phase-5.6),pulse(phase-5.88));
  // Collapse on the sloped lash line instead of flattening around the origin.
  function lid(sign){
    const slope=(female?8/44:6.6/45),y0=-6-slope*(female?14:15);
    const s=blink*.993;
    return head.clone().multiply(M().set(1,0,0,0, sign*slope*s,1-s,0,y0*s*.001, 0,0,1,0, 0,0,0,1));
  }
  const idle=a.state==='idle',lift=idle?.5+.5*sin(1.15*t+.25):0;
  const brow=head.clone().multiply(M().makeTranslation(0,.0016*lift-.001*blink,.0002));
  const smile=female?0:.18*(lift-.55);
  const lips=head.clone().multiply(M().set(1,0,0,0, 0,1+smile,0,.068*smile, 0,0,1,0, 0,0,0,1));
  return [lid(-1),lid(1),brow,lips];
}
