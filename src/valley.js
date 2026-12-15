// The bell keeper’s outpost. Authored as a single static landmark: rock carries
// the walk, the sill carries the posts, and the shadowed bell sits in an open bay.
import {V,TAU,PI,cos,sin,abs,max,min,lerp,rng,mul,frame} from './math.js';
import {STONE,CLIFF,WOOD,IRON,LEAF,LIGHT,UP,cap,curve,edges,stroke,oval,loft} from './mesh.js';

const stone=[.124,.166,.174],rift=[.076,.107,.123],ash=[.196,.224,.212];
const canopy=[.042,.103,.110], glaze=[.113,.184,.186], soot=[.051,.058,.056];
const timber=[.130,.077,.052], rubbed=[.238,.153,.085], oxblood=[.193,.067,.045];
const copper=[.260,.171,.088], tarnish=[.117,.169,.131], moss=[.090,.129,.074];
const add=(p,x,y,z)=>V(p.x+x,p.y+y,p.z+z);
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const point=(a,b,t)=>a.clone().lerp(b,t);

function escarpment(g,r){
  // Sheltered route sits just inside an overhanging drip edge. The fractured nose
  // drops into mist, not a cylindrical pedestal or a rectangular floating island.
  const contour=[
    [-2.44,1.03],[-1.64,1.91],[-.41,1.94],[.31,1.62],[1.43,1.46],
    [2.42,.89],[2.53,-.58],[1.83,-1.37],[.79,-1.88],[-.62,-1.97],
    [-1.89,-1.73],[-2.66,-.64],[-2.73,.29]
  ];
  const strata=[
    [-12.3,.32,-.18,-.37],[-8.0,.57,-.54,.09],[-5.22,.51,-.36,.16],
    [-3.38,.66,-.37,.12],[-2.18,.65,-.18,-.06],[-1.11,.83,.09,-.06],
    [-.76,.87,-.07,.12],[-.58,.98,.02,.11],[-.11,1.04,.05,.07],[.025,.93,0,0]
  ];
  const rows=strata.map(([h,k,x,z],j)=>contour.map(([u,v],i)=>{
    // Planes lean with the rock bedding; a few fissures change depth midway.
    const dip=sin(i*1.73)*max(.013,-h*.044)+r(-.063,.072)*min(5,-h+.27);
    return V(u*k+x+.09*sin(j*1.26+i*.51),h+dip,v*k+z+.104*cos(i*1.67+j*1.12));
  }));
  for(let j=0;j<rows.length-1;j++){
    const a=rows[j],b=rows[j+1];
    for(let i=0;i<a.length;i++){
      const k=(i+1)%a.length;
      const rough=mix(stone,rift,.22+.41*abs(sin(i*1.8)));
      const c=mul(j===6?mix(rough,ash,.16):rough,r(.81,1.11));
      g.tri(a[i],a[k],b[k],c,CLIFF,.92,.49);
      g.tri(a[i],b[k],b[i],mul(c,r(.94,1.055)),CLIFF,.94,.54);
    }
  }
  cap(g,rows.at(-1),mix(stone,moss,.24),STONE,true,.95,.81);
  // Rough seam running diagonally down a bedding slab, with taper so it falls
  // away before it can stripe the entire face at the valley shot's distance.
  const lower=rows[6],upper=rows[7];
  for(const k of [0,2,5]){
    const j=(k+1)%contour.length;
    const A=point(lower[k],upper[k],.40),B=point(lower[j],upper[j],.58);
    const C=point(lower[j],upper[j],.92),D=point(lower[k],upper[k],.79);
    for(const p of [A,B,C,D]){p.z+=.015;p.x+=.017;}
    g.quad(A,B,C,D,mul(ash,.76),CLIFF,.84);
  }
}

function sill(g,r,x,y,z,len,d,yaw=0){
  g.with(frame(x,y,z,0,yaw),()=>{
    const pts=[[-.49,-.43],[-.53,.30],[-.39,.52],[.37,.50],[.51,.34],[.52,-.33],[.37,-.53],[-.35,-.54]];
    const top=pts.map(([u,v],i)=>V(u*len+.023*sin(i*3.3),r(.017,.067),v*d+r(-.018,.024)));
    const base=top.map(p=>V(p.x*.972,-.117,p.z*.941));
    edges(g,base,top,mul(stone,r(.78,.94)),CLIFF,.89,1.14);
    cap(g,top,mul(ash,r(.71,.91)),STONE,true,.96,1.18);
  });
}

function upright(g,r,x,z,low,high,rad,lean=0){
  const ring=(u,k)=>oval(x+lean*u,lerp(low,high,u),z+.024*sin(u*PI),rad*k,rad*(.89-.04*u)*k,8,.17,
    (p,a,i)=>{p.x+=.009*sin(i*1.85+u);p.z+=.008*cos(i*1.9+u);});
  const A=ring(0,1.22);
  loft(g,[A,ring(.09,1.18),ring(.21,1.01),ring(.72,.921),ring(.91,.96),ring(1,1.02)],timber,WOOD,true,.92,.93);
  const near=(u)=>V(x+lean*u+.05*cos(7*u),lerp(low,high,u),z+rad*.83);
  // Vertical scraped grain catching the end of the light, not an emissive stripe.
  stroke(g,curve(6,u=>near(.12+.64*u)),t=>.016-.011*t,mul(rubbed,r(.63,.99)),WOOD,4);
  if(x<0)for(const [a,b] of [[.13,.155],[.78,.805]]){
    loft(g,[ring(a,1.115),ring(b,1.115)],mix(copper,tarnish,.74),IRON,false,.78,.9);
  }
}

function rail(g,a,b,width,c=timber,kind=WOOD){
  stroke(g,[a,b],width,c,kind,6,false,true);
}

function bell(g,r,x,y,z){
  const lip=.417,N=18;
  const wall=[[0,lip],[.062,.422],[.123,.399],[.216,.329],[.37,.279],[.635,.309],[.812,.263],[.971,.221],[1.05,.131],[1.08,.090]];
  const P=(a,h,w)=>V(x+sin(a)*(w+sin(a*3.0)*.008),y+h+.017*cos(a+.47)*(1-h),z+cos(a)*(w+.007*cos(a*5))*.91);
  for(let j=0;j<wall.length-1;j++){
    const [h,w]=wall[j],[t,radius]=wall[j+1];
    for(let i=0;i<N;i++){
      const a=i*TAU/N,b=(i+1)*TAU/N,age=.35+.49*abs(cos(i*1.33+j*.23));
      const c=mul(mix(copper,tarnish,age),r(.88,1.11)*(j===0?1.24:1));
      g.quad(P(a,h,w),P(b,h,w),P(b,t,radius),P(a,t,radius),c,IRON,.9,null,1.28);
    }
  }
  for(let i=0;i<N;i++){
    const a=i*TAU/N,b=(i+1)*TAU/N;
    g.quad(P(a,0,lip),P(a,.013,.363),P(b,.013,.363),P(b,0,lip),mul(copper,.76),IRON,.84);
    const shell=[[.013,.363],[.108,.336],[.33,.220],[.61,.192]];
    for(let j=0;j<shell.length-1;j++){
      const [h,w]=shell[j],[t,d]=shell[j+1];
      g.quad(P(a,h,w),P(a,t,d),P(b,t,d),P(b,h,w),mul(soot,.82),IRON,.83);
    }
  }
  for(const [h,w,c,q] of [[.097,.408,copper,.019],[.348,.291,tarnish,.015],[.453,.294,copper,.011],[.795,.274,tarnish,.018]]){
    const rim=Array.from({length:20},(_,i)=>P(i*TAU/20,h,w));
    stroke(g,rim,q,mul(c,1.14),IRON,4,true);
  }
  // A few riveted echoed circles hold up at the long shot; tiny script would not.
  for(let i=0;i<8;i++){
    const a=(i+.38)*TAU/8,p=P(a,.532,.306),b=P(a+.25,.553,.33);
    rail(g,p,b,.026,mix(tarnish,copper,.38),IRON);
  }
  stroke(g,[V(x,y+.50,z),V(x+.022,y-.052,z+.025),V(x+.037,y-.134,z+.026)],t=>.027+.029*t*t,soot,IRON,6,false,true);
  stroke(g,curve(11,t=>V(x+.148*cos(PI*t),y+1.06+.212*sin(PI*t),z+.041*sin(TAU*t))),.056,mix(copper,tarnish,.47),IRON,5,false,true);
  rail(g,V(x,y+1.24,z+.003),V(x-.014,y+1.43,z-.016),.039,soot,IRON);
}


function hipRoof(g,r,ox,y,oz,w,d,h,turn=0){
  g.with(frame(ox,y,oz,0,turn),()=>{
    const main=w>1,segments=main?14:9,flank=main?6:4;
    const tiers=main?[0,.147,.306,.489,.68,.826,1]:[0,.224,.477,.745,1];
    // A long weighted ridge, drooping wet pans, raised windward corners.
    // Side hips are curved surfaces too, sharing identical endpoints.
    const front=(u,t,s)=>{
      const half=w*(1-.43*t-.045*sin(PI*t)),edge=abs(u)**4;
      const tip=(.19+.054*s*u)*edge*(1-t)**2-.054*(1-u*u)*(1-t);
      const X=u*half+(1-t)*.087*s+.028*t*sin(3*u);
      const Y=h*(t*.15+t*t*.86+tip+.033*u);
      const Z=s*d*(1-t)*(1+.044*edge-.049*sin(PI*t))+.026*u*t;
      return V(X,Y,Z);
    };
    const hip=(u,t,s)=>{
      const A=front(s,t,-1),B=front(s,t,1);
      const p=point(A,B,(u+1)/2);
      p.x+=s*.16*w*(1-u*u)*(1-t);
      p.y-=.071*h*(1-u*u)*(1-t);
      return p;
    };
    for(const s of [-1,1]){
      for(let i=0;i<segments;i++){
        const u=i/segments*2-1,v=(i+1)/segments*2-1,core=(i%5!==4?.06:.14)+r(-.058,.052);
        for(let j=0;j<tiers.length-1;j++){
          const lo=tiers[j],hi=tiers[j+1],P=front(u,lo,s),Q=front(v,lo,s),R=front(v,hi,s),S=front(u,hi,s);
          const c=mix(canopy,glaze,core+.12*lo+.08*r());
          if(s>0)g.quad(P,Q,R,S,c,IRON,1,null,1.39);else g.quad(Q,P,S,R,c,IRON,1,null,1.39);
          // Selected offset ceramic lap edges; no blanket raised stripes.
          if((4*i+j)%5===0&&hi<.999){
            const A=front(u,hi-.025,s),B=front(v,hi-.025,s),C=front(v,hi-.002,s),D=front(u,hi-.002,s);
            for(const p of [A,B,C,D])p.y+=.009;
            g.quad(A,B,C,D,mul(c,.76),IRON,.94,UP,1.54);
          }
        }
        const A=front(u,0,s),B=front(v,0,s),C=add(B,0,-.071,0),D=add(A,0,-.067,0);
        g.quad(A,B,C,D,mix(soot,canopy,.51),WOOD,.91);
        // Revealed rafter tails are real depth, and a few are missing on the south side.
        if(i!==4&&i!==11&&i%2===0){
          rail(g,add(A,.025,-.087,-s*.19),add(A,.034,-.064,s*.038),.039,soot);
        }
        if(i%2===1)stroke(g,curve(main?7:4,t=>add(front(u,t*.99,s),0,.006,0)),t=>.021-.010*t,mul(canopy,.94),IRON,4);
      }
      for(let j=0;j<flank;j++)for(let k=0;k<tiers.length-1;k++){
        const u=j/flank*2-1,v=(j+1)/flank*2-1,a=tiers[k],b=tiers[k+1];
        const A=hip(u,a,s),B=hip(v,a,s),C=hip(v,b,s),D=hip(u,b,s);
        const c=mul(canopy,r(.85,1.17));
        if(b===1){
          if(s>0)g.tri(B,A,D,c,IRON,.94,1.37);else g.tri(A,B,D,c,IRON,.94,1.37);
        }else if(s>0)g.quad(B,A,D,C,c,IRON,1,null,1.39);
        else g.quad(A,B,C,D,c,IRON,1,null,1.39);
        if(k===0)g.quad(A,B,add(B,0,-.074,0),add(A,0,-.074,0),soot,WOOD,.91);
      }
      const inside=V(s*w*.51,h*.99,0),end=V(s*(w*.71),h*(1.05+(s<0?.07:0)),.03*s);
      stroke(g,[inside,V(s*w*.61,h*.999,.0),end,V(end.x+s*.095,end.y+.101,end.z)],t=>.046-.031*t,mul(canopy,.98),IRON,6,false,true);
      stroke(g,curve(7,t=>add(front(s,t,s),0,.026+.017*t,0)),t=>.044-.019*t,mul(glaze,.62),IRON,5);
    }
    const ridge=curve(17,t=>add(front(t*2-1,1,1),0,.039,0));
    stroke(g,ridge,t=>.054+.018*sin(t*PI),mul(canopy,.83),IRON,6,false,true);
    // Dark underside unifies the sweep at side views; the deformed eaves remain readable.
    const lip=[...curve(12,t=>front(t*2-1,0,1)),...curve(7,t=>hip(1-2*t,0,1)).slice(1,-1),
      ...curve(12,t=>front(1-2*t,0,-1)),...curve(7,t=>hip(-1+2*t,0,-1)).slice(1,-1)].map(p=>add(p,0,-.068,0));
    cap(g,lip,mul(soot,.8),WOOD,false,.87,1.0);
  });
}

function wing(g,r){
  // One later watchman’s addition under a separate squat roof. All front panels
  // are inset; the lights sit behind mullions instead of white glowing cubes.
  for(const u of [1.01,2.03]){
    upright(g,r,u,-.77,.19,1.91,.083,r(-.017,.023));
    upright(g,r,u,.42,.21,1.88,.079,r(-.033,.021));
  }
  const spread=[1.01,1.23,1.35,1.63,1.88,2.01];
  for(let i=0;i<spread.length-1;i++){
    const x=spread[i],q=spread[i+1],green=i%2===0?mul(timber,.87):timber;
    g.quad(V(x,.235,.409),V(q,.235,.409),V(q,.87,.411),V(x,.87,.411),green,WOOD);
    g.quad(V(x,1.57,.401),V(q,1.57,.401),V(q,1.82,.399),V(x,1.82,.399),green,WOOD);
    const px=(x+q)*.5;
    g.quad(V(x+.019,.94,.357),V(q-.012,.94,.357),V(q-.012,1.489,.358),V(x+.019,1.489,.358),
      i===1||i===2?[.55,.261,.088]:[.19,.114,.057],LIGHT,.87);
    rail(g,V(px,.924,.443),V(px+.004,1.504,.441),.024,mul(timber,.6));
  }
  rail(g,V(1.0,.884,.46),V(2.078,.886,.459),.039,oxblood);
  rail(g,V(1.0,1.537,.456),V(2.062,1.542,.451),.047,mul(timber,.71));
  g.quad(V(2.05,.241,.418),V(2.04,.241,-.762),V(2.023,1.732,-.747),V(2.023,1.733,.405),mul(timber,.75),WOOD);
  hipRoof(g,r,1.552,1.798,-.188,.741,.854,.492,.045);
}

function bellChimes(g,r){
  // Two weathered straw tabs actually hang under the dry eave; visible as one warm accent.
  for(const [x,d,h] of [[-.746,.872,.53],[.847,.872,.39]]){
    const top=V(x,3.461,d),bottom=add(top,.036,-h,-.032);
    rail(g,top,bottom,.012,copper,IRON);
    const k=.068+r(-.011,.013),bellTop=bottom.clone().add(V(.004,.011,0)),rim=add(bottom,0,-.097,.007);
    loft(g,[oval(rim.x,rim.y,rim.z,k,k*.79,9,.23),oval(bellTop.x,bellTop.y,bellTop.z,k*.54,k*.44,9,.23)],
      mix(copper,tarnish,.56),IRON,true,1,.95);
    const A=add(rim,-.048,-.032,.01),B=add(rim,.041,-.039,.02),C=add(rim,.066,-.248,.046),D=add(rim,-.015,-.239,.005);
    g.quad(A,B,C,D,[.278,.141,.079],WOOD,.95);
  }
}

/** Bespoke distant bell station. y is the ledge datum, w is the tower base half-width. The front opens approximately toward +Z. */
export function bellSanctuary(g,x,y,z,w=1.10){
  if(![x,y,z,w].every(Number.isFinite)||w<=0)throw new RangeError('Invalid valley bell transform.');
  const scale=w/1.10,yaw=-.38;
  const r=rng(197053917);
  g.with(frame(x,y,z,0,yaw,0,scale),()=>{
    escarpment(g,r);
    // Rubbed paving follows the edge of the rock, all below the usable floor grade.
    for(const [x,d,w,l] of [[-.81,.43,1.26,1.19],[.43,.43,1.15,1.20],[-.74,-.71,1.39,.98],[.44,-.72,1.24,1.07],[1.522,-.198,1.01,1.09],[1.56,.53,.79,.52]]){
      sill(g,r,x,.041,d,w,l,r(-.026,.03));
    }
    for(let i=0;i<4;i++){
      sill(g,r,-.46-i*.062,.042-i*.072,1.042+i*.151,1.54-i*.083,.251,-.045);
    }
    for(const [x,z,h] of [[-1.025,.63,3.48],[.932,.59,3.45],[-.98,-.638,3.49],[.947,-.573,3.46]]){
      sill(g,r,x,.165,z,.441,.461,.07*sin(x*2.49));upright(g,r,x,z,.213,h,.125,r(-.022,.039));
    }
    for(const d of [.637,-.600]){
      rail(g,V(-1.22,3.217,d),V(1.166,3.218,d-.029),.132,mul(timber,.78));
      rail(g,V(-1.102,2.993,d+.016),V(1.09,2.992,d-.013),.076,oxblood);
      for(const s of [-1,1]){
        rail(g,V(s*.971,2.52,d),V(s*.621,3.191,d+.024),.057,timber);
        rail(g,V(s*.914,2.83,d),V(s*.603,3.244,d),.041,mul(rubbed,.83));
      }
    }
    for(const s of [-1,1]){
      rail(g,V(s,3.238,-.848),V(s*.968,3.246,.832),.108,mul(timber,.78));
      rail(g,V(s*.943,.94,-.613),V(s*.96,.94,.611),.047,mul(timber,.84));
      rail(g,V(s*.954,1.16,-.648),V(s*.978,1.16,.61),.040,oxblood);
      for(let k=0;k<3;k++)rail(g,V(s*.953,.461,-.438+.376*k),V(s*.96,1.18,-.444+.376*k),.026,mul(timber,r(.71,1)));
    }
    rail(g,V(-.61,3.059,.086),V(.64,3.075,.097),.091,mul(timber,.78));
    bell(g,r,-.066,1.613,.118);
    hipRoof(g,r,0,3.458,-.026,1.679,1.168,1.207,.012);
    bellChimes(g,r);
    wing(g,r);
    // Broken catch fence and weathered direction marker tucked off the entry.
    // Their larger rhythm helps show the height of the cliff in the ultrawide.
    for(const [X,Z,H] of [[-1.89,.78,.670],[-1.63,1.33,.642],[1.849,.87,.662],[1.61,1.29,.582]]){
      const tip=V(X-.028,H,Z+.019);
      stroke(g,[V(X,0,Z),V(X+.008,H*.76,Z-.015),tip],t=>.042-.011*t,mul(timber,.76),WOOD,6,false,true);
    }
    rail(g,V(-1.9,.53,.77),V(-1.64,.51,1.33),.028,timber);
    rail(g,V(1.829,.509,.86),V(1.616,.438,1.29),.027,mul(rubbed,.70));
  });
}
