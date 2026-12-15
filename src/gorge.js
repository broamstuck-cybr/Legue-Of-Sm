// The pass is built as a succession of opposing shelves, not a scatter of
// intersecting cones. Altitudes are metres above the sanctuary courtyard.
import {V,PI,TAU,sin,cos,rng,mul,abs,sqrt,max,min,lerp,clamp,smooth} from './math.js';
import {Mesh,CLIFF,WOOD,IRON,LIGHT,WATERFALL,LEAF,FAR,STONE,UP,FRONT,cap,stroke,curve,block,oval,loft} from './mesh.js';
import {bellSanctuary} from './valley.js';
const fern=[.070,.111,.063],storm=[.084,.126,.137],warm=[.212,.191,.150],
  dusk=[.115,.129,.135],schist=[.146,.167,.153],deep=[.041,.078,.083],cedar=[.127,.074,.042],iron=[.093,.079,.072];
const add=(p,x,y,z)=>V(p.x+x,p.y+y,p.z+z);
const paint=(a,b,t)=>a.map((v,k)=>lerp(v,b[k],t));

function skyline(g,depth,j,segments){
  // Periodic contour: each ridge has its own erosion frequency and sky window.
  // Sampled once here; no noise shimmer in the distant skyline when orbiting.
  const r=rng(81971+475*j),seed=r()*TAU,phase=r()*TAU;
  const wave=(a,f)=>sin(a*f+f*seed+phase);
  const n=(a,f)=>wave(a,f)*.6+wave(a,f*2+1)*.26+cos(a*f*5+phase)*.14;
  const planes=[-1.22,-.65,-.28,-.101,-.025,0],grid=[];
  for(let i=0;i<segments;i++){
    const theta=i/segments*TAU,a=theta-.67*sin(theta);
    const big=.43*n(a,5+j*2)+.21*n(a,11+j*3);
    const silhouette=smooth(.19,.95,.63+big-.161*abs(n(a,23)));
    const ridge=.39*abs(n(a,39))+.15*abs(n(a,87));
    const saddle=1-.69*max(0,cos(a+.093+j*.019))**39;
    const peak=depth*((.061+.189*silhouette+.012*n(a,69)+.032*ridge)*saddle)+[3.86,2.98,2.94][j];
    const notch=depth*(.001+.006*ridge)*r(-.52,1.23);
    const radius=depth*(1+.04*n(a,7)+.046*n(a,11));
    const row=[];
    for(let k=0;k<planes.length;k++){
      const h=planes[k],bend=sin(a*27+seed+h*3.74)*.035;
      const b=a+.012*h*sin(22*a+phase);
      const distance=radius+depth*(h*.165+min(1,-2*h)*bend)+notch;
      const alt=peak+(peak+14)*h+r(-.08,.082)*(h<-.1?2:1);
      row.push(V(distance*sin(b),alt,-distance*cos(b)));
    }
    grid.push(row);
  }
  // Reuse vertices across a smoothly eroded face. A little shading remains in
  // the upper strata; front-facing normals are biased by the ridge slope.
  for(let i=0;i<segments;i++){
    const prev=grid[(i+segments-1)%segments],row=grid[i],next=grid[(i+1)%segments];
    for(let k=0;k<planes.length;k++){
      const p=row[k],q=row[min(k+1,planes.length-1)].clone().sub(row[max(0,k-1)]);
      const tang=next[k].clone().sub(prev[k]),normal=V().crossVectors(tang,q).normalize();
      const col=paint([.064,.117,.129],[.173,.211,.188],.36+.27*n(i/segments*TAU,21)+.17*(j===2));
      g.vertex(p,normal,col,FAR,p.x*.031+p.z*.022,p.y*.034,.87+.13*k/(planes.length-1),j,0);
    }
  }
  const end=g.n,span=planes.length,base=end-span*segments;
  for(let i=0;i<segments;i++)for(let k=1;k<span;k++){
    const a=base+span*i+k,b=base+span*((i+1)%segments)+k;
    g.i.push(a-1,b-1,b,b,a,a-1);
  }
}

// Bedrock cross-sections stay connected across every step of a ledge. Separate
// load-bearing shoulders, fissures and bent striations break the vertical profile.
function outcrop(g,r,x,y,z,w,d,colour,options={}){
  const {stages=12,N=17,base=-13.8,shear=0,slide=0,capDepth=.059,rough=.076,edge=.23}=options;
  const seed=r(0,TAU),twist=r(-.43,.43),az=r(0,TAU),pool=[];
  const summit=z<-24&&d>=4.48&&y>7;
  const profile=Array.from({length:N},(_,k)=>{
    const a=az+(k+r(-.16,.13))*TAU/N;
    return {a,k,rad:1+rough*(.63*sin(3*a)+.58*sin(a*5+seed)+.98*r(-1,1)),cut:r(-1,1)};
  });
  for(let j=0;j<=stages;j++){
    const t=j/stages,age=1-t,
      brow=1-.12*smooth(.85,1,t)+.098*Math.floor(t*4)/4,
      wear=1+edge*age+.114*sin(t*PI*2.18+seed)*age+.073*Math.round(3*sin(t*PI*4+twist))*age*.5;
    const row=profile.map(({a,rad,cut,k})=>{
      const furrow=abs(sin(a*3+seed))**8;
      const u=a+twist*.54*age+.094*sin(t*7.3+a)*age;
      const fall=age*(.089*sin(t*9+a*4)+.07*cos(t*23+a*2));
      const v=rad*(wear*brow+fall-.23*furrow*(.27+age*.73)+r(-.047,.047));
      const crest=summit?d*smooth(.72,1,t)*(.043*sin(3*a+az)+.058*cos(6*a+seed)+.021*cut):0;
      const yy=y+crest-(y-base)*(age+.027*sin(a*2+seed)*min(age*5,1)+r(-.01,.01)*min(1,age*8))+cut*capDepth;
      return V(x+w*(sin(u)*v+shear*age),yy,z+d*(cos(u)*v+slide*age));
    });
    pool.push(row);
  }
  const start=g.n,aspect=TAU*(w+d)*.5;
  for(let j=0;j<=stages;j++)for(let i=0;i<=N;i++){
    const k=i%N,p=pool[j][k],a=pool[j][(k+1)%N].clone().sub(pool[j][(k+N-1)%N]);
    const b=pool[min(stages,j+1)][k].clone().sub(pool[max(0,j-1)][k]);
    const n=V().crossVectors(a,b).normalize();
    const high=j/stages;
    const tint=paint(colour,warm,smooth(.77,1,high)*.22);
    const chip=.78+.12*profile[k].cut+.1*cos(j+seed)+.068*sin(k*14.6+j*3.98);
    g.vertex(p,n,tint,CLIFF,i/N*aspect*.301,p.y*.336,chip,1,0);
  }
  for(let j=0;j<stages;j++)for(let i=0;i<N;i++){
    const a=start+(N+1)*j+i,b=a+N+1;
    g.i.push(a,a+1,b+1,b+1,b,a);
  }
  cap(g,pool.at(-1),paint(colour,fern,.27),CLIFF,true,.85,.55);
  return pool.at(-1);
}

function coppice(g,r,p,h,lean=1,fire=0,fine=false){
  // Windswept tiers. Even distant trees have a trunk, leaf sprays at different
  // angles and a sheltered dark plane rather than a screen-facing alpha card.
  const levels=fine?8:5;
  const bend=r(.146,.44)*lean,phase=r()*TAU,weight=r(.84,1.08);
  const spine=t=>add(p,h*(bend*t+.043*sin(t*7.5+phase)),h*t,h*.091*sin(4*t+phase));
  const bark=mul([.079,.053,.035],weight);
  stroke(g,curve(fine?10:5,spine),u=>h*(.036-.033*u),bark,WOOD,fine?6:4);
  const size=h*.357;
  for(let j=0;j<levels;j++){
    const t=.16+.72*j/(levels-1),a=j*2.4+phase,s=sin(a),c=cos(a),
      spread=h*(1-t*.64)*r(.322,.762),grow=s*spread+lean*spread*.142;
    const o=spine(t),high=r(.042,.206)*h;
    const tip=add(o,grow,high,spread*.57*c),mid=add(o,grow*.57,high*.27,spread*.44*c);
    stroke(g,[o,mid,tip],u=>h*(.0165-.014*u),bark,WOOD,4);
    for(let i=0;i<(fine?8:4);i++){
      const v=lerp(.42,1.04,r()),f=lerp(.47,.89,t);
      const center=add(o,grow*v,high*v+size*r(-.15,.19),spread*.6*c*v+size*r(-.59,.59));
      const A=V(size*r(.52,1.17),size*r(-.23,.27),size*r(-.51,.64)).multiplyScalar(1.34-.47*f);
      const B=V(size*r(-.13,.13),size*r(.26,.58),size*r(-.88,.81));
      const tint=fire?paint([.225,.046,.012],[.52,.163,.022],r()):paint([.016,.054,.046],[.072,.161,.083],r());
      const normal=V().crossVectors(A,B).normalize();if(normal.y<0)normal.negate();
      g.card(center.clone().sub(A).sub(B),center.clone().add(A).sub(B),center.clone().add(A).add(B),
       center.clone().sub(A).add(B),mul(tint,r(.79,1.09)),LEAF,.74+.23*v,0,fire?5:6,normal);
    }
  }
}

function headwall(g,r,rim,x,y,z,d){
  // Large ledges do not erode like paving chips: broad buttresses descend in
  // the local bedding direction and join the underlying wall below the cap.
  // Their split lengths and receding bases break the old repeated sawtooth.
  const n=rim.length;
  for(let i=0;i<n;i++){
    const a=rim[i],b=rim[(i+1)%n];
    if(a.z<z-d*.43||r()<.36)continue;
    const p=a.clone().lerp(b,r(.12,.79)),out=V(p.x-x,0,p.z-z).normalize();
    const tangent=V(-out.z,0,out.x);
    const root=p.clone().addScaledVector(out,d*r(-.057,.023));
    const drop=d*r(.43,1.39),span=d*r(.097,.252),h=r(-.133,.022)*d;
    const lean=r(-.25,.22);
    const foot=root.y+h-drop;
    const ledge=(o,k,m,fall,wide,tint)=>{
      const pt=root.clone().addScaledVector(tangent,o*span).addScaledVector(out,k*span);
      outcrop(g,r,pt.x,root.y+h+m*span,pt.z,span*wide,span*wide*.84,tint,
        {stages:6,N:9,base:foot-fall,shear:-.86*out.x+lean,slide:-.86*out.z+lean,
          rough:.207,edge:.052,capDepth:span*.182});
    };
    const shade=paint(schist,storm,r(.12,.88));
    ledge(0,0,0,0,1,shade);
    if(r()<.68)ledge(r(-.75,.75),.49,r(-1.05,-.26),-drop*.22,.56,paint(shade,warm,.16));
  }
}
// The east face is exposed above the bell, not a vertical cut. Long joints
// follow one inclined bedding plane, with individual wet seams and split toes
// flowing back into the parent cliff. The two ends are buried inside the ridge.
function rainFolds(g){
  const r=rng(971821);
  const across=V(.451,0,.892).normalize(),normal=V(-across.z,0,across.x);
  const origin=V(12.366,13.12,-28.18);
  const recipe=[[-3.82,1.03,-.66],[-3.31,.77,-.21],[-2.86,.74,.14],[-2.38,.92,.237],
    [-1.46,.469,.018],[-1.02,1.23,-.265],[-.64,.736,.274],[-.08,1.011,-.06],
    [.27,.55,.337],[.863,.737,.272],[1.34,1.14,-.021],[2.17,1.52,-.163],[2.61,.74,-.302],
    [3.08,1.073,-.746],[3.69,1.2,-.631],[4.07,1.47,-.93],[4.91,1.36,-1.32]];
  const levels=[-.04,0,.047,.168,.36,.392,.528,.76,.89,1];
  const jamb=(x,y,z)=>origin.clone().addScaledVector(across,x).addScaledVector(normal,z).add(V(0,y,0));
  const base=g.n,cols=recipe.length,rows=levels.length;
  const setback=[-1.137,-.041,.08,.019,-.16,.18,.158,.052,-.253,-1.64];
  const bed=[.122,.131,.127];
  // Two broken tongues of the same rain-slick stratum. The wash runs
  // through the short open joint; each lip dies back into the parent wall.
  const tongues=u=>[
    .83*smooth(-2.55,-1.51,u)*(1-smooth(.25,.91,u)),
    .96*smooth(.71,1.31,u)*(1-smooth(2.79,3.87,u))
  ];
  const grid=recipe.map(([u,d,h],k)=>{
    const mouth=(k===0||k===cols-1)?-2.58:0;
    const flow=.088*sin(2.11*u+2.4)-.157*cos(u*4.13+.522);
    const height=6.47+1.35*cos(u*.71+.284);
    return levels.map((a,j)=>{
      const slant=.195*sin(3.1*u+a*1.3)+.309*sin(a*3.1+u*.71);
      const x=u+a*slant+.63*a*a+r(-.055,.055);
      const y=h-height*(a+.026*sin(u*1.57+3.3*a)*a)+r(-.076,.033);
      const z=mouth+d+setback[j]+.39*cos(4.31*a+u*.61)+flow*(1-a)+r(-.125,.112);
      return jamb(x,y,z);
    });
  });
  const shape=recipe.map(([u],i)=>{
    const [short,long]=tongues(u),m=short+long;
    if(m<=0)return 0;
    const row=grid[i],shoulder=row[5].clone(),lip=row[6].clone(),throat=row[7].clone();
    // Recut three existing courses instead of adding dress geometry. Omit
    // the regrown moss from the front lip and recess the return under it.
    row[5].lerp(lip,.49*m).addScaledVector(normal,.13*short+.27*long);
    row[6].lerp(shoulder,.26*m)
      .addScaledVector(normal,(.45+.059*sin(u*4.66))*short+(.58+.077*cos(u*3.12))*long)
      .addScaledVector(across,.089*short-.118*long);
    row[6].y+=.061*short+.112*long;
    row[7].lerp(lip,.56*short+.62*long).addScaledVector(normal,-.36*short-.42*long);
    // Folded stone still drains into the original lower wall.
    row[7].y=max(throat.y,min(row[6].y-.125,row[7].y));
    return m;
  });
  for(let i=0;i<cols;i++)for(let k=0;k<rows;k++){
    const p=grid[i][k],X=grid[min(cols-1,i+1)][k].clone().sub(grid[max(0,i-1)][k]);
    const Y=grid[i][min(rows-1,k+1)].clone().sub(grid[i][max(0,k-1)]);
    const n=V().crossVectors(Y,X).normalize();
    const [u,projection]=recipe[i],wet=smooth(.42,1.22,projection),m=shape[i];
    if((k===6||k===7)&&m>0){
      const fold=V().crossVectors(p.clone().sub(grid[i][k-1]),X).normalize();
      n.lerp(fold,m*(k===6?.69:.47)).normalize();
    }
    const rinsed=k===5||k===6?.59:0,under=k===7?.65:k===8?.21:0;
    const rock=paint(paint(storm,bed,wet),paint(storm,dusk,.42),m*(rinsed+under));
    const tint=paint(rock,fern,.23*(k<3||k===5)*(1-m*rinsed));
    const shade=(.711+wet*.413)*[.83,1.09,1.04,.96,.67,.98,.95,.91,.83,.72][k]
      *(1+m*(.11*(k===5)-under*.65));
    g.vertex(p,n,tint,CLIFF,u*.316,p.y*.267,shade,1,0);
    if(k&&i){
      const m=base+i*rows+k;
      g.i.push(m-rows-1,m-rows,m,m,m-1,m-rows-1);
    }
  }
}
function brokenEdge(g,r,rim,x,y,z,d){
  if(z<-24&&d>=4.48&&y>7)return headwall(g,r,rim,x,y,z,d);
  // Flakes in the bedding plane, not evenly sized boulders: the lighter broken
  // fronts catch sun while the undercut returns a deep cold contact line.
  const count=rim.length,highEdge=d>1.82;
  for(let i=0;i<count;i++){
    const a=rim[i],b=rim[(i+1)%count],dx=b.x-a.x,dz=b.z-a.z;
    const F=V(a.x-x,0,a.z-z).normalize();
    const span=sqrt(dx*dx+dz*dz);
    if(a.z<z-.27*d&&z<0)continue;
    if(r()<.267)continue;
    const pieces=highEdge&&r()<.322?2:1;
    for(let k=0;k<pieces;k++){
      const t=(k+r(.19,.86))/pieces;
      const p=a.clone().lerp(b,t),h=d*r(.108,.353),length=span*r(.315,.822)/pieces;
      const s=V(dx,0,dz).normalize(),shape=(u,v,q)=>p.clone().addScaledVector(s,length*u).addScaledVector(F,d*q).add(V(0,h*v,0));
      const ext=r(.031,.095),lift=r(.056,.299);
      const H=shape(-1,.03,-.18),I=shape(1,.04,-.18);
      const A=shape(-1,lift*.6,ext*.37),B=shape(.684,lift,ext);
      const C=shape(1,lift*.72,.004),D=shape(-.82,-.44,ext*1.11),E=shape(.47,-.69,ext*.79);
      const G=shape(.19,-.89,-.059);
      const mossTop=paint(schist,fern,r(.12,.72)),bed=paint(dusk,warm,r(.16,.61));
      g.quad(H,A,B,I,mossTop,CLIFF,.97);g.tri(I,B,C,bed,CLIFF,.75);
      g.tri(H,A,D,bed,CLIFF,.67);g.quad(A,D,E,B,bed,CLIFF,.79);
      g.tri(C,B,E,bed,CLIFF,.97);g.tri(D,G,E,deep,CLIFF,.55);g.tri(E,G,C,dusk,CLIFF,.75);
      if(r()<.71){
        const root=shape(-.19,lift*.68,ext*.88);
        for(let j=0;j<4;j++){
          const c=add(root,r(-.18,.18),r(-.14,.02),r(-.093,.093)),v=h*r(.25,.57),w=length*r(.54,1.038);
          g.card(add(c,-w,-v,.02),add(c,w,-v,.08),add(c,w*.72,v,.03),add(c,-w*.72,v,-.03),
            mul(fern,r(.38,.97)),LEAF,.84,0,6,UP);
        }
      }
    }
  }
}
function orchard(g,r,x,y,z,w,d,colour,trees=5,h=1.8,option={}){
  const rim=outcrop(g,r,x,y,z,w,d,colour,option);
  if(z<0)brokenEdge(g,rng(Math.floor(x*10835+z*4081)),rim,x,y,z,d);
  for(let i=0;i<trees;i++){
    const p=rim[Math.floor((i+.46)*rim.length/trees)];
    const root=V(lerp(x,p.x,.788),min(y,p.y)-.106,lerp(z,p.z,.801));
    coppice(g,r,root,h*r(.55,1.17),i%3===1?-1:1,i%6===4,!!option.fine);
  }
}


function cataract(g,r,x,y,z,w,height,reversed=1){
  // Bed, river source, two real brink edges and a spray terrace. Angles are
  // biased towards the valley rather than the camera, so profiles survive orbit.
  const drop=height*.33,level=y-drop,bank=rng(Math.floor(x*1645));
  // One shared crest profile for both meshes. A pool ends at the exact
  // coordinates of row zero of the curtain, including its asymmetric notch.
  // Tangent directions point downstream; vertical speed grows after the sill.
  const water=[.109,.228,.243];
  function flow(X,Y,Z,width,depth,h,run,id,catching=false){
    const span=catching?30:26,rows=catching?13:17;
    const crest=s=>{
      const notch=Math.exp(-((s+.29*reversed)**2)*41);
      const bend=.084*cos(5.83*s+id)+.046*sin(11.2*s-id)+.033*cos(17.61*s);
      return V(X+s*width*.493,Y+bend*.134-.113*notch,Z+bend-.271*notch+.094*reversed*s);
    };
    const grid=(rows,emit)=>{
      const base=g.n;
      for(let i=0;i<=span;i++){
        const c=2*i/span-1,rim=crest(c);
        for(let j=0;j<=rows;j++)emit(c,j/rows,rim);
      }
      for(let i=0;i<span;i++)for(let j=0;j<rows;j++){
        const a=base+i*(rows+1)+j,b=a+rows+1;
        g.i.push(a,b,b+1,a,b+1,a+1);
      }
    };
    grid(11,(s,t,rim)=>{
      const u=1-t,rise=smooth(0,.22,u);
      const bend=.062*sin(u*5.42)*reversed;
      const X0=X+width*(s*(.522+.078*sin(u*PI))+bend);
      const Z0=Z-depth*u+.041*cos(11*s);
      const impact=catching?.053*Math.exp(-55*(t-.48)**2):0;
      const Y0=Y+.039*u+impact+.008*cos(11*s+7*t)+.086*catching*rise*smooth(.62,1,abs(s));
      const p=V(X0,Y0,Z0).lerp(rim,1-rise);
      // Linear forward travel at the rim so the final row is not a step.
      p.z=lerp(rim.z-depth*u,Z0,rise);
      g.vertex(p,UP,[.039,.106,.113],29,s,t,.94,catching?1:0,depth);
    });
    grid(rows,(c,t,rim)=>{
      const notch=Math.exp(-((c+.29*reversed)**2)*34),f=t*t;
      const ripple=.034*sin(11.91*c+id)+.019*sin(23*c+id-.7*t);
      const twist=.018*sin(t*5.11+c*3.04+id);
      const speed=1+.07*cos(5*c+id)+.066*cos(13.1*c-id);
      const gain=.023*sin(c*4+id)*t-.037*t+.103*f;
      const dx=width*t*(.051*reversed+twist+ripple*.36)+width*c*gain;
      const dz=t*run*(speed-.18*notch)+ripple*f;
      const p=add(rim,dx,-h*f,dz);
      const normal=V(.172*sin(16*c+id),run*speed,2*h*t).normalize();
      g.vertex(p,normal,water,WATERFALL,c,f,.993-.079*notch,id,h);
    });
    // The water bears on a dark fractured rock return, not a detached green
    // screen. The back skirt also closes the underside at a low court angle.
    for(let i=0;i<span;i++){
      const l=crest(2*i/span-1),b=crest(2*(i+1)/span-1);
      const bank=p=>add(p,0,-.7-.183*cos(5*p.x),-.26+.11*cos(4*p.x));
      g.quad(l,bank(l),bank(b),b,deep,CLIFF,.56);
    }
  }
  flow(x,y+.034,z+.267,w*.805,3.74,drop+.166,1.234,.93);
  flow(x+.044*w*reversed,level+.083,z+2.58,w*.924,2.61,height-drop+.17,1.562,1.37,true);
  const cliff=(x0,y0,z0,w0,d0,col,option={})=>outcrop(g,r,x+x0*w,y0,z+z0,w0*w,d0,col,option);
  cliff(0,y-.078,-1.926,.936,2.02,storm,{rough:.042,stages:13,N:19,edge:.06,slide:-.43});
  cliff(.084*reversed,level-.118,.71,.843,1.81,dusk,{rough:.062,stages:12,N:16,edge:.074,slide:-.43});
  for(let k=0;k<13;k++){
    const t=k/12,side=k%2===0?-1:1,dx=side*(.504+.043*cos(14*t))*w;
    const radius=w*r(.065,.145);
    const top=k<5;
    const Y=top?y:level;
    outcrop(g,r,x+dx+(top?0:.084*reversed*w),Y+r(.034,.33),z+(top?-1.76+1.78*k/4:.68+1.886*(k-5)/8),
      radius,r(.31,.562),dusk,{base:Y-.748,stages:3,N:7,rough:.173});
  }
  for(let side of [-1,1]){
    const w0=r(.22,.338);
    cliff(side*.63,y+r(.032,.35),-.23,w0,.69,schist,{stages:8,N:11,shear:-.384*side});
    cliff(side*.55,level+r(.07,.386),1.04,w0,1.013,storm,{stages:10,N:11,shear:.21*side});
    coppice(g,r,V(x+side*.675*w,y-.094,z-.32),r(1.32,2.18),side,side===-reversed);
    const knot=V(x+.58*side*w,level-.04,z+1.39);
    coppice(g,r,knot,r(.67,1.29),side,0);
    for(let j=0;j<4;j++){
      let X=x+side*(.484+r(-.092,.215))*w,Z=z+.199+r(-.4,.46);
      const h=y-drop*r(.052,.82),size=r(.156,.396)*w;
      outcrop(g,r,X,h,Z,size,.54,paint(storm,fern,r(.07,.24)),{stages:5,N:8,base:level-.59,rough:.128,edge:.13});
    }
  }
  // The pool lip is not a flat rectangular weir. Two channels fit between a
  // stubborn rib and chipped overhanging ledges; water breaks over them.
  for(const [pocket,lift,rad,forward] of [[-.54,.112,.218,2.10],[-.428,.056,.114,2.49],
        [-.352,.081,.131,2.517],[-.283,.027,.093,2.568],[.443,.155,.157,2.46],[.637,.136,.218,2.16]]){
    const X=x+w*pocket*reversed;
    outcrop(g,bank,X,level+lift,z+forward,w*rad,.42,storm,{base:level-1.74,stages:6,N:9,rough:.124,capDepth:.022,slide:-2.27,shear:-.19*reversed});
  }
  // Water-worn knobs interrupt the two sills in different places. Retain
  // generous negative space around the feeder instead of carpeting it in moss.
  const teeth=[[-.414,-.022,.127,.182,.21],[-.112,-.056,.068,.123,.032],[.395,.026,.147,.134,.118]];
  for(const [u,offset,rad,lift,reach] of teeth){
    outcrop(g,bank,x+u*w*reversed,y+offset,z+reach,w*rad,.301,dusk,
      {base:y-1.29-lift,N:9,stages:6,capDepth:.031,rough:.126,slide:-2.17,edge:.031});
  }
  for(let side of [-1,1]){
    // The upper stream disappears into a shallow, uneven cut rather than a
    // square hole in the grass. Small slates protrude only at the margins.
    for(let j=0;j<4;j++){
      const p=V(x+w*side*(.392+bank(-.04,.072)),y+bank(.021,.268),z-.266-j*.79);
      const radius=bank(.205,.394);
      outcrop(g,bank,p.x,p.y,p.z,radius,bank(.427,.667),paint(storm,schist,bank()),
        {base:p.y-.891,N:8,stages:3,capDepth:.046,rough:.194,slide:-.45,shear:side*.3});
    }
    const root=V(x+w*.508*side,level-.08,z+2.165);
    for(let j=0;j<6;j++){
      const p=add(root,bank(-.263,.263),bank(-.032,.122),bank(-.36,.47));
      outcrop(g,bank,p.x,p.y,p.z,bank(.081,.219),bank(.153,.315),paint(storm,schist,bank()),
        {base:p.y-.358,N:7,stages:2,capDepth:.042,rough:.19});
    }
  }
}

function walk(g,r,a,b,curveDepth,width,lanterns){
  const road=t=>a.clone().lerp(b,t).add(V(0,-curveDepth*sin(PI*t),.23*sin(PI*t)));
  const span=a.distanceTo(b),count=Math.ceil(span/.35),n=Math.ceil(span/1.87);
  const position=(t,side,h=0)=>add(road(t),0,h,side*width);
  for(let s of [-1,1]){
    for(let h of [-.025,.334,.87]){
      const pts=curve(36,t=>position(t,s,h==.334?h-.073*abs(sin(t*n*PI)):h));
      stroke(g,pts,h<0?.082:h>.5?.043:.013,h<0?cedar:iron,h<0?WOOD:IRON,h<0?5:4);
    }
    for(let i=0;i<=n;i++){
      const t=i/n,A=position(t,s),B=add(A,0,r(.931,1.032),0);
      stroke(g,[add(A,0,-.114,0),B],.036,cedar,WOOD,5);
      if(i<n){
        const P=position((i+1)/n,s,.87);
        stroke(g,[add(A,0,.093,0),P],.011,iron,IRON,4);
      }
      if(s===1&&lanterns.includes(i)){
        block(g,[.86,.339,.068],LIGHT,B.x,B.y+.133,B.z,.139,.235,.139,.16,.012);
        block(g,iron,IRON,B.x,B.y+.268,B.z,.228,.057,.218,.13,.012);
      }
    }
  }
  for(let i=0;i<count;i++){
    const p=i/count,t=(i+1-.054)/count,w=1+r(.026,.095),v=r(.026,.049);
    const P=position(p,-w,v),Q=position(p,w,v),A=position(t,-w,v),B=position(t,w,v);
    const tint=mul(cedar,r(.57,1.15));
    g.quad(P,Q,B,A,tint,WOOD,.81,UP,.8);
    g.quad(add(Q,0,-.069,0),add(B,0,-.069,0),B,Q,mul(tint,.66),WOOD,.73);
  }
}
function lookout(g,r,pagoda){
  // Only the distant roof is tiered. The nearer building belongs to the bell
  // keeper; clear air and a saddle crossing separate these two silhouettes.
  const x=-4.94,y=3.08,z=-37.1,w=2.69;
  orchard(g,r,x,y-.74,z,4.14,4.28,dusk,6,1.77,{stages:12,N:22});
  outcrop(g,r,x,y-.153,z,3.1,2.97,schist,{stages:7,N:13,base:y-2.27});
  block(g,schist,STONE,x,y-.153,z,w*1.92,.38,w*1.89,.218,.094);
  pagoda(g,r,x,y,z,w,4);
  for(let side of [-1,1]){
    const tree=V(x+side*2.72,y-.63,z-.52);
    coppice(g,r,tree,2.62,side,side===-1);
  }
  orchard(g,r,-8.72,3.43,-32.4,2.18,2.34,schist,3,1.744);
  for(let i=0;i<18;i++){
    const t=i/18;
    block(g,storm,STONE,x-1.87-t*1.42,y+.012+.481*t,z+2.27+2.91*t,1.21,.265,.356,.09,.017);
  }
}
export function pass(pagoda){
  const back=new Mesh('cloud sea • three eroded horizons'),mid=new Mesh('descent to the cataracts');
  skyline(back,106,0,651);skyline(back,71,1,493);skyline(back,48,2,427);
  const r=rng(2412671);
  for(const [x,y,z,w,d,h,k] of [
    [-26,14.42,-29,9.8,7,3.02,8],[-17.2,9.06,-28.2,5.6,6,2.4,8],
    [-14.1,7.7,-25.1,4.6,4.1,2.9,6],[-7.9,1.42,-30.2,3.7,3.61,1.7,4],
    [-2.52,1.02,-32,2.59,2.64,1.63,4],[2.2,.34,-37,3.61,3.25,1.59,3],
    [5.58,4.51,-33.42,4.3,4.28,2.24,6],[12.8,8.77,-29.75,6.86,6,2.42,7],
    [18.4,13.28,-30.76,6.64,5.98,3.18,8],[25.5,8.65,-24.35,8.48,7.71,4,5],
    [-26.6,6.8,12.21,5.8,4.53,2.5,6],[20.2,6.82,10,6.69,5.4,2.29,4],
    [1.5,3.41,23.04,8,6.6,2.24,5],[-14.3,8.3,18.93,5.88,7.08,2.9,6],[9.72,6.5,18.3,4.2,4.25,3.3,4]
  ])orchard(mid,r,x,y,z,w,d,mul(schist,r(.62,.94)),k,h,{shear:r(-.24,.22),slide:r(-.28,.26),capDepth:.21});
  rainFolds(mid);
  lookout(mid,r,pagoda);
  for(const [x,y,z,w,h,way] of [[-10.42,5.61,-22.19,2.91,16,-1],[8.67,6.76,-21.73,3.17,16,1],[20,3.85,-13.4,2.7,14,-1],[-4.2,2,21.4,2.43,9,1]]){
    cataract(mid,rng(874713+Math.floor(x*11)),x,y,z,w,h,way);
  }
  // A long approach to either brink. Paths bear on actual rock at each end.
  orchard(mid,r,-11.91,5.78,-25.4,2.96,2.3,dusk,5,1.4);
  orchard(mid,r,8.89,6.582,-25.18,2.82,2.52,dusk,5,1.9);
  orchard(mid,r,-8.8,3.09,-25.09,1.52,1.68,storm,2,.941);
  orchard(mid,r,6.15,4.31,-24.29,1.56,1.74,storm,3,1.141);
  walk(mid,r,V(-8.82,3.12,-25.21),V(6.28,4.34,-24.35),.936,.492,[1,4,7]);
  orchard(mid,r,18.21,4.35,-15.14,3.49,3.1,dusk,3,1.91);
  walk(mid,r,V(9.41,5.68,-24.19),V(18.34,4.4,-15.4),1.12,.543,[3]);
  walk(mid,r,V(-16.1,6.91,18.2),V(6.9,5.4,18.47),1.38,.52,[1,6]);
  bellSanctuary(mid,2.56,2.35,-16.8,1.10);
  // Side bluffs overhang the cloud bank at unequal depths. A single backlit
  // maple at left gives the camera a strong near silhouette during its rise.
  orchard(mid,r,-8.23,4.78,-17.78,2.03,2.41,storm,3,2.03,{stages:17,N:23,rough:.165,shear:-.36,fine:true});
  coppice(mid,r,V(-7.73,4.64,-16.28),2.71,1,1,true);
  orchard(mid,r,11.36,4.25,-17.81,1.59,2,dusk,4,2.32,{stages:15,N:21,rough:.163,slide:-.22});
  orchard(mid,r,-4.26,-.19,-20.43,1.68,1.54,storm,3,.97,{rough:.142});
  orchard(mid,r,6.79,1.66,-27.76,1.27,1.56,dusk,3,.86,{rough:.142});
  pagoda(mid,r,-14.3,8.24,18.93,2.16,3);
  pagoda(mid,r,2.31,3.42,22.55,2.69,4);
  return [back.seal(),mid.seal()];
}
