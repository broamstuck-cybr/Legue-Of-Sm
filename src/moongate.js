// Original moon gate: soot-dark basalt voussoirs spring from founded masonry,
// with old bronze repairs and weather moving down the actual stone faces.
import {V,PI,TAU,cos,sin,abs,max,min,sqrt,lerp,rng,mul,clamp,frame} from './math.js';
import {IRON,STONE,CLIFF,FRONT,UP,cap,curve,edges,stroke} from './mesh.js';

const slate=[.101,.128,.137],quarry=[.146,.168,.173],worn=[.208,.223,.211];
const joint=[.049,.066,.071],silt=[.108,.108,.079],lichen=[.105,.138,.094];
const bronze=[.235,.157,.093],oxide=[.083,.140,.113];
const blend=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const offset=(p,a,b,c)=>V(p.x+a,p.y+b,p.z+c);
const easing=t=>t*t*(3-2*t);

function pierCourse(g,r,center,ground,height,w,d,lean,moss){
  // Chamfered field stone, asymmetrical lean and a separate damp band right at the seat.
  const ring=[
    [-.74,1], [.59,1.03], [.89,.79],[1,.43],[.98,-.62],[.68,-.92],
    [-.64,-1.00],[-.87,-.76],[-1,-.38],[-.96,.67]
  ].map(([x,z])=>[x+r(-.058,.057),z+r(-.043,.051),r(-.026,.018)]);
  const section=(t,k)=>{
    const slope=lean*(.2+.8*t);
    return ring.map(([x,z,j],i)=>{
      const X=center+w*x*k+slope+sin(i*1.85+t*2.6)*w*.029;
      const Y=ground+height*t+j*(.3+.71*k)+height*.021*cos(i*2.4+t*3);
      const Z=d*z*k+.006*cos(i*1.8-t*4.9)+t*.017;
      return V(X,Y,Z);
    });
  };
  const rings=[section(0,.929),section(.118,1.016),section(.59,.981),section(.923,.955),section(1,.931)];
  for(let j=0;j<rings.length-1;j++){
    const low=rings[j],high=rings[j+1];
    for(let i=0;i<low.length;i++){
      const n=(i+1)%low.length;
      const tint=mul(blend(quarry,lichen,moss*(1-j/5)).map((v,k)=>v*(k===0?.94:1)),r(.78,1.17));
      const c=j===0?mul(tint,.68):j===3?blend(tint,worn,.28):tint;
      g.quad(low[i],low[n],high[n],high[i],c,j===0||moss>.24?CLIFF:STONE,.76+j*.07,null,1.21);
    }
  }
  cap(g,rings.at(-1),blend(quarry,lichen,moss*.61),STONE,true,.91,1.34);
}

function footing(g,r,center,bottom,size,top,side){
  const r0=size*.192,sgn=side;
  // Continuous rough masonry carries load behind the dressed courses.
  pierCourse(g,r,center+.023*sgn,bottom,top-bottom,r0*.556,r0*.568,-.011*sgn,.213);
  pierCourse(g,r,center+sgn*.09,bottom,.259,r0*1.34,r0*1.22,.026*sgn,.51);
  pierCourse(g,r,center+sgn*.048,bottom+.267,.182,r0*1.13,r0*.977,-.009*sgn,.33);
  const T=bottom+.463;
  const w=top-T;
  const sections=[0,.289,.59,.847,1];
  for(let j=0;j<sections.length-1;j++){
    const a=sections[j],b=sections[j+1];
    pierCourse(g,r,center+sgn*(.042-.071*a),T+w*a,w*(b-a)-(j===3?-.018:.007),
      r0*(.715-.083*a+r(-.035,.043)),r0*(.784-.137*a+r(-.027,.015)),sgn*(.016-.023*a),.20-.16*a);
  }
  // Worn inset ledge at the spring; it accepts the first voussoir instead of ending in air.
  pierCourse(g,r,center+sgn*.022,top-.124,.141,r0*.722,r0*.711,.006*sgn,.109);
}

function staple(g,cx,h,a,b,nx,ny,d=.034){
  // Rounded, shallow bronze cramp, old poured metal seating into cold stone.
  const X=cx,Y=h,Z=a;
  const marks=[
    V(X-nx*.065,Y-ny*.065,Z-.012),V(X-nx*.060,Y-ny*.060,Z+d),
    V(X-nx*.017-ny*.009,Y-ny*.017+nx*.009,Z+d*1.24),
    V(X+nx*.017-ny*.009,Y+ny*.017+nx*.009,Z+d*1.14),
    V(X+nx*.063,Y+ny*.063,Z+d*.95),V(X+nx*.066,Y+ny*.066,Z-.01)
  ];
  stroke(g,marks,t=>.011+.003*sin(t*PI),b,IRON,5,false,true);
  for(const s of [-1,1]){
    const bolt=V(X+nx*.077*s,Y+ny*.077*s,Z-.002);
    const outline=Array.from({length:7},(_,i)=>offset(bolt,.034*sin(i*TAU/7),.033*cos(i*TAU/7),.011+.002*sin(i*2.11)));
    const head=offset(bolt,-.006,.004,.022);
    for(let j=0;j<outline.length;j++)
      g.tri(outline[j],outline[(j+1)%outline.length],head,blend(b,mul(oxide,.89),j%3*.16),IRON,.93,1.5);
  }
}

export function moonGate(g,x,y,z,radius) {
  if(![x,y,z,radius].every(Number.isFinite)||radius<.1)throw new RangeError('Invalid moon gate dimensions.');
  const scale=radius/2.54,r=rng(285179);
  g.with(frame(x,y,z,0,0,0,scale),()=>{
    const R=2.54,rIn=R*.887,rOut=R*1.048,D=.293,start=-.192,end=PI+.244;
    // Unequal spring points, wider lower wedge stones, deliberately snug radial joints.
    const stops=[start,.003,.186,.367,.542,.714,.899,1.091,1.279,1.45,1.667,1.825,2.01,2.187,2.361,2.55,2.735,2.902,3.084,3.231,end];
    const shell=(a,b)=>blend(quarry,slate,Math.abs(cos(a))*.58+b);
    const arc=(theta,rad,depth)=>{
      const s=sin(theta),c=cos(theta);
      return V(c*(rad+.029*sin(theta*3.3)+.020*sin(theta*8.8)),s*rad+.042*sin(theta*3.8)+.025*c*c,depth+.020*cos(theta*3.6));
    };
    // One radial arch core, recessed behind the surface seams so joints never show sky.
    for(let i=0;i<100;i++){
      const a=lerp(start,end,i/100),b=lerp(start,end,(i+1)/100),path=(ang,f,d)=>arc(ang,lerp(rIn+.014,rOut-.025,f),d);
      g.quad(path(a,0,D-.085),path(a,1,D-.085),path(b,1,D-.085),path(b,0,D-.085),joint,STONE,.78,FRONT,1.27);
      g.quad(path(a,0,-D+.08),path(b,0,-D+.08),path(b,1,-D+.08),path(a,1,-D+.08),joint,STONE,.83,null,1.27);
      g.quad(path(a,0,D-.085),path(b,0,D-.085),path(b,0,-D+.08),path(a,0,-D+.08),joint,STONE,.78,null,1.26);
      g.quad(path(a,1,-D+.08),path(b,1,-D+.08),path(b,1,D-.085),path(a,1,D-.085),joint,STONE,.83,null,1.26);
    }

    for(let i=0;i<stops.length-1;i++){
      const a=stops[i]+r(.0016,.0046),b=stops[i+1]-r(.0017,.0041),k=(a+b)*.5;
      const kShift=r(-.011,.017),edgeBias=r(-.025,.025);
      const keystone=i===9;
      const N=keystone?18:8;
      const dent=(t,f)=>{
        const g=sin(i*1.72+t*12.45);
        const spots=(1-easing(clamp(1.71*abs(t-.28),0,1)))*.013+max(0,1-abs(t-.71)*7.1)*.026;
        return (t<.09||t>.91?.008:.0)*abs(g)+f*f*(spots*(i%4===1?1.13:.35)+edgeBias);
      };
      const p=(t,f,face,edge=0)=>{
        const theta=lerp(a,b,t),chip=dent(t,f);
        const radial=lerp(rIn,rOut,f)+chip+keystone*.079*f**3;
        const bevel=max(0,1-10.58*min(t,1-t),1-9.2*min(f,1-f));
        const age=.007*sin(t*11+f*19+i*.93)+.0045*cos(t*26-f*31+i);
        const D0=D+kShift+(keystone?.037:0)-.045*bevel-.33*chip+age;
        return arc(theta,radial-.018*(f>.5?1:-1)*bevel,(D0-edge)*face);
      };
      const pigment=mul(shell(k,.02),r(.84,1.16));
      for(let j=0;j<N;j++){
        const u=j/N,v=(j+1)/N;
        for(let k=0;k<5;k++){
          const s=k/5,t=(k+1)/5;
          const shade=r(.928,1.071), edge=(s===0||t===1), c=mul(edge?blend(pigment,worn,.155):pigment,shade);
          for(const f of [1,-1]){
            let points=[p(u,s,f),p(u,t,f),p(v,t,f),p(v,s,f)];
            if(f<0)points.reverse();
            g.quad(...points,c,STONE,k===0?.88:.94,null,1.41);
          }
        }
        for(const c of [0,1]){
          const ring=c===0?mul(quarry,.83):mul(blend(pigment,lichen,.14),.87);
          let pts=[p(u,c,1),p(v,c,1),p(v,c,-1),p(u,c,-1)];
          if(c===1)pts.reverse();
          g.quad(...pts,ring,CLIFF,.91,null,1.19);
        }
      }
      for(const t of [0,1])for(let j=0;j<4;j++){
        const u=j/4,v=(j+1)/4;
        let pts=[p(t,u,1),p(t,v,1),p(t,v,-1),p(t,u,-1)];
        if(t===1)pts.reverse();
        g.quad(...pts,mul(joint,r(1.03,1.19)),STONE,.72,null,1.57);
      }
      // Runnels from the outer lip taper down true world gravity, not along the wedge angle.
      if(i%3!==2){
        const q=p(.26+.41*r(),.84,1),len=r(.091,.248),w=r(.009,.021),id=r();
        const strokeAt=(t,s)=>{
          const X=q.x+.019*id*sin(5*t)+w*s*(1-.81*t),Y=q.y-len*t;
          const theta=Math.atan2(Y,X),radial=sqrt(X*X+Y*Y),F=clamp((radial-rIn)/(rOut-rIn),.21,.82);
          const side=clamp((theta-k)/(b-a)+.5,.13,.89),Z=p(side,F,1).z+.005;
          return V(X,Y,Z);
        };
        if(i>2&&i<stops.length-4)for(let step=0;step<7;step++){
          const u=step/7,v=(step+1)/7;
          g.quad(strokeAt(u,-1),strokeAt(u,1),strokeAt(v,1),strokeAt(v,-1),blend(silt,pigment,.58+u*.31),STONE,.94,FRONT,1.24);
        }
      }
      if(keystone){
        const center=p(.515,.63,1);
        const mark=(t,s)=>{
          const angle=TAU*t*.75+PI*.25;
          return offset(center,s*sin(angle)*.091,.111*cos(angle),.011+.002*sin(t*15));
        };
        for(const s of [1,-1])stroke(g,curve(16,t=>mark(t,s)),t=>.006+.003*sin(t*PI),blend(bronze,oxide,.57),IRON,4);
        const bead=offset(center,0,-.052,.027);
        g.tri(offset(bead,-.016,.020,0),offset(bead,.020,.020,0),offset(bead,.001,-.015,0),mul(bronze,.87),IRON);
      }
      if([1,4,15,18].includes(i)){
        const p0=p(.11,.71,1),a0=Math.atan2(p0.y,p0.x);
        staple(g,p0.x,p0.y,p0.z,blend(bronze,oxide,.61+r(-.16,.13)),-sin(a0),cos(a0),.026);
      }
    }
    for(const [s,theta] of [[-1,end],[1,start]]){
      const seat=arc(theta,(rIn+rOut)*.5,0),center=seat.x+s*.011;
      footing(g,r,center,-2.61,R,seat.y+.042,s);
      // Two small iron pins cap the undercroft; patina streaks are quiet beside the gold lanterns.
      const nx=center-s*.099;
      const y0=-1.71+s*.023;
      for(let i=0;i<2;i++){
        const yy=y0+.16*i;
        const A=V(nx-s*.067,yy-.028,.307),B=V(nx+s*.057,yy-.022,.315);
        stroke(g,[A,offset(A,.027,.046,.022),offset(B,-.015,.054,.028),B],.008,oxide,IRON,4);
      }
    }
  });
}
