import {pass} from './gorge.js';
import {moonGate} from './moongate.js';
import {garden} from './garden.js';
import {V,M,PI,TAU,cos,sin,rng,abs,max,min,lerp,clamp,smooth,sqrt,mul,axis,frame,loc} from './math.js';
import {Mesh,STRIDE,UP,FRONT,STONE,CLIFF,IRON,CLOTH,FLOOR,LEAF,LIGHT,WOOD,WATERFALL,FAR,BANNER,
 GLOW,MIST,EMBER,CINDER,DROP,RIPPLE,loft,cap,edges,oct,oval,stroke,circle,block,curve,billboard,plate} from './mesh.js';

const shale=[.147,.172,.174], granite=[.244,.252,.237], slate=[.065,.082,.084], jade=[.081,.124,.121],
 azurite=[.031,.077,.084], lacquer=[.139,.043,.027],bronze=[.372,.225,.091], brass=[.486,.333,.153],
 rust=[.146,.085,.05],wood=[.088,.051,.033],ink=[.025,.032,.032],moss=[.085,.144,.059],
 silk=[.407,.035,.015],amber=[2.72,.855,.139],ash=[.15,.18,.17];
const sigilColors=[bronze,brass,[.175,.116,.061]];
const rads=(x)=>x*PI/180;
const at=(p,dx,dy,dz)=>V(p.x+dx,p.y+dy,p.z+dz);
function mosaic(g,c,m,x,z,r0,r1,a0,a1,y,div=1){
  for(let j=0;j<div;j++){
    const a=lerp(a0,a1,j/div),b=lerp(a0,a1,(j+1)/div);
    const p=(r,t)=>V(x+r*sin(t),y,z+r*cos(t));
    g.quad(p(r0,a),p(r1,a),p(r1,b),p(r0,b),c,m,1,UP,.58);
  }
}
function dais(g,r){
  // A ring of rain-polished, fitted wedges. The face stays coplanar for real reflected light.
  for(const [inner,outer,n] of [[.018,.82,8],[.835,1.51,15],[1.523,1.94,22],[1.952,2.14,27]]){
    for(let j=0;j<n;j++){
      const a=(j+.009)*TAU/n+outer*.48,b=(j+.991)*TAU/n+outer*.48;
      const col=mul(inner>1.9?slate:shale,r(.76,1.08));
      mosaic(g,col,FLOOR,0,0,inner,outer,a,b,.0032,5);
      for(const [ra,rc] of [[inner,inner-.012],[outer,outer+.007]]){
        for(let k=0;k<5;k++){
          let t=lerp(a,b,k/5),end=lerp(a,b,(k+1)/5);
          const p=(rr,h,aa)=>V(sin(aa)*rr,h,cos(aa)*rr);
          g.quad(p(ra,.003,t),p(ra,.003,end),p(rc,-.031,end),p(rc,-.031,t),slate,STONE,.86);
        }
      }
    }
  }
  for(const [radius,width,c] of [[.796,.014,rust],[.841,.008,brass],[1.447,.012,bronze],[1.481,.009,brass],[1.59,.008,bronze],[1.89,.025,rust],[1.923,.006,brass],[2.075,.008,bronze]])
    mosaic(g,c,IRON,0,0,radius,radius+width,0,TAU,.005,128);
  for(let k=0;k<72;k++){
    const a=k*TAU/72;
    mosaic(g,k%3===0?brass:bronze,IRON,0,0,k%3===0?1.738:1.814,1.873,a-.006,a+.006,.0058);
    if(k%3===0){
      const p=(rr,ang)=>V(rr*sin(ang),.006,rr*cos(ang));
      g.quad(p(1.62,a),p(1.703,a-.024),p(1.79,a),p(1.703,a+.024),bronze,IRON,1,UP);
    }
  }
  for(let k=0;k<8;k++){
    const a=k*TAU/8;
    const p=(rr,da)=>V(rr*sin(a+da),.006,rr*cos(a+da));
    g.quad(p(.845,0),p(1.2,-.057),p(1.41,0),p(1.2,.054),k%2===0?brass:rust,IRON,1,UP);
    for(const s of [-1,1])g.quad(p(.87,s*.105),p(1.24,s*.238),p(1.37,s*.232),p(1.06,s*.145),rust,IRON,1,UP);
  }
}
// Stepped wet retaining apron: old paving sits on keyed basalt over an eroded
// footing. This is below both the walk plane and the planar reflection cut.
export function courtApron(g){
  const shape=[[-.055,4.433],[-.122,4.580],[-.246,4.639],[-.302,4.728],
    [-.463,4.803],[-.532,4.950],[-.709,5.034],[-.916,5.209],[-1.250,5.421],[-1.573,5.494],
    // A close radial cast near the front edge can see several metres below
    // the pavers. Carry the strata down into a splayed bedrock foundation.
    [-2.151,5.671],[-3.392,5.88],[-5.139,6.253],[-7.615,6.533]];
  const shades=[.97,1.04,.88,1.10,.84,1.04,.86,.81,.86,.72,.79,.64,.53];
  const tone=[.127,.155,.154];
  const bend=(x,q)=>{
    const [y,z]=shape[q],ridge=.043*sin(x*1.39+q*.19)+.022*sin(x*3.83+q*.54);
    const h=q===0?0:.036*sin(x*2.64+q*.42)+.030*sin(x*.91-q*.53);
    const foot=.055*max(0,q-7)*smooth(9,18,abs(x));
    return V(x*(1+foot),y+h,z+ridge*(q===0?.34:1));
  };
  // All courses share these irregular stations: no light cracks between
  // independently fractured courses. Face color joints are then staggered.
  const stations=[-18.3],layout=rng(327161);
  while(stations.at(-1)<18.3)stations.push(min(18.3,stations.at(-1)+layout(.40,.71)));
  for(let q=0;q<shape.length-1;q++){
    const noise=rng(288921+q*1687),kind=q>6?CLIFF:STONE;
    for(let k=1;k<stations.length;k++){
      const x=stations[k-1],next=stations[k];
      const a=bend(x,q),b=bend(next,q),c=bend(next,q+1),d=bend(x,q+1);
      const col=mul(tone,shades[q]*noise(.84,1.13));
      if((k+q*2)%5>1){
        g.quad(a,d,c,b,col,kind,.93,null,1.42);
        continue;
      }
      const f=min(.060,.026/(next-x)),ap=a.clone().lerp(b,f),dp=d.clone().lerp(c,f);
      g.quad(a,d,dp,ap,mul(col,.69),kind,.86,null,1.42);
      g.quad(ap,dp,c,b,col,kind,.93,null,1.42);
    }
  }
}
// Preserve exactly the same stone geometry/UVs; FLOOR aux.xy stores the
// continuous inward ramp to the nearest clipped edge at the centre (metres)
// and an authored-cap flag. One centre value prevents fan seams between faces.
function rainCap(g,ring,color){
  const center=V();for(const p of ring)center.add(p);center.divideScalar(ring.length);
  let inset=Infinity;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],p=b.x-a.x,q=b.z-a.z;
    inset=min(inset,abs(p*(center.z-a.z)-q*(center.x-a.x))/Math.hypot(p,q));
  }
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],from=g.n;
    g.tri(center,a,b,color,FLOOR,1,.35);
    for(let j=0;j<3;j++){
      g.v[(from+j)*STRIDE+14]=j===0?inset:0;
      g.v[(from+j)*STRIDE+15]=1;
    }
  }
}
function deck(r){
  const g=new Mesh('rain-polished basalt court');
  // Staggered courses with broken corners and recesses. The undercroft remains visible in cracks.
  block(g,ink,STONE,0,-.352,0,36,.54,9.05,.042,.04);
  for(let j=-4;j<=4;j++){
    let z=j*1.004,x=-17.3+r(-.44,.35);
    while(x<17){
      let w=r(1.15,2.15),X=x+w*.5;
      const y=-.021+r(-.002,.002),bevel=r(.027,.147);
      const tile=oct(X,y,z,w*.5-.014,.487,bevel);
      // Very small chipped corners can reverse if their independent jitter is
      // larger than the cut. Preserve RNG cadence; bound it only on those cuts.
      const jitter=min(1,bevel*.487/.034);
      for(const p of tile){p.x+=r(-.014,.014)*jitter;p.z+=r(-.015,.015)*jitter}
      const ring=tile.map(p=>V(lerp(X,p.x,.977),.0018+r(-.00043,.00043),lerp(z,p.z,.968)));
      const shade=r(.58,1.32),c=mul((j%3?shale:[.175,.178,.151]),shade);
      edges(g,tile.map(p=>V(p.x,-.107,p.z)),tile,ink,STONE,.84);
      edges(g,tile,ring,mul(c,1.5),STONE,1);rainCap(g,ring,c);
      x+=w;
    }
  }
  for(const z of [3.55])for(let j=-9;j<9;j++){
    const len=1.96;
    for(const s of [-1,1])g.quad(V(j*2,.004,z+.021*s),V(j*2+len,.004,z+.021*s),V(j*2+len,.004,z+.065*s),V(j*2,.004,z+.065*s),bronze,IRON,.7,UP);
  }
  dais(g,r);courtApron(g);
  return g.seal();
}
function lantern(g,r,o,s=1,lights){
  const cx=o.x,y=o.y,z=o.z;
  const slab=(h,rx,top,c,m)=>loft(g,[oct(cx,y+s*h,z,s*rx,s*rx,.34),oct(cx,y+s*top,z,s*rx*.92,s*rx*.92,.34)],c,m);
  slab(0,.37,.14,shale,STONE);slab(.14,.26,.23,granite,STONE);
  loft(g,[[.23,.212],[.31,.157],[.66,.122],[.74,.27],[.81,.302]].map(([h,w])=>oct(cx,y+s*h,z,s*w,s*w,.35)),shale,STONE);
  const paperStart=g.n;
  slab(.81,.223,1.18,amber,LIGHT);
  // The eight lanterns share one chart. Local width follows each pane,
  // not a screen position, and the oblique returns transmit less light.
  for(let k=paperStart*STRIDE;k<g.v.length;k+=STRIDE){
    const dx=g.v[k]-cx,dz=g.v[k+2]-z,nx=g.v[k+4],nz=g.v[k+6];
    g.v[k+12]=(dx*nz-dz*nx)/(.147*s);
    g.v[k+13]=(g.v[k+1]-y-.978*s)/(.181*s);
    g.v[k+14]=abs(g.v[k+5])>.95?.16:1-1.68*abs(nx*nz);
  }
  for(let a=0;a<4;a++){
    const angle=(a+.5)*PI/2;
    block(g,rust,IRON,cx+.25*s*sin(angle),y+.985*s,z+.25*s*cos(angle),.057*s,.38*s,.057*s);
  }
  const shadeStart=g.n;
  loft(g,[[1.173,.333],[1.222,.38],[1.254,.315],[1.402,.107]].map(([h,w])=>oct(cx,y+s*h,z,s*w,s*w,.23)),slate,STONE);
  slab(1.394,.103,1.478,bronze,IRON);
  const wick=V(cx,y+s*.972,z);
  if(abs(cx)===2.92&&z===-2.1){
    // The two court lamps have a local surface-light proxy. Bake the opaque
    // roof's backsides into spare tex.w; keep the warm aperture and underside.
    for(let k=shadeStart*STRIDE;k<g.v.length;k+=STRIDE){
      const toWick=wick.clone().sub(V(g.v[k],g.v[k+1],g.v[k+2])).normalize();
      const facing=V(g.v[k+4],g.v[k+5],g.v[k+6]).dot(toWick);
      const transmission=g.v[k+7]===IRON?.10:.13;
      g.v[k+15]=-(1-transmission)*(1-smooth(.015,.46,facing));
    }
  }
  lights.push({p:wick,size:s});
}
function stonePillar(g,r,x,y,z,w,height,broken=false){
  const p=(level,width,twist=0)=>{
    const a=oct(x,y+level,z,width*w,width*w,.23);
    return a.map((v,i)=>V(v.x+r(-.019,.019)*w,v.y+twist*sin(3*i+.31)+r(-.009,.009)*w,v.z+r(-.018,.018)*w));
  };
  loft(g,[p(0,1.32),p(.16*w,1.35),p(.27*w,1.22),p(.47*w,1.17),p(.67*w,.95)],shale,STONE);
  loft(g,[p(.65*w,.93),p(.88*w,.81),p(height*.56,.76),p(height,.71,broken?.39*w:0)],mul(shale,r(.83,1.22)),STONE);
  for(const h of [w*.8,height*.72,height*.77]){
    loft(g,[p(h,.847),p(h+.09*w,.842)],rust,IRON);
  }
  if(!broken){
    loft(g,[p(height-.1*w,.82),p(height+.15*w,1.06),p(height+.34*w,1.19),p(height+.42*w,1.19)],granite,STONE);
    loft(g,[p(height+.42*w,1.01),p(height+.87*w,.57)],shale,STONE);
  }
}
function chain(g,a,b,sag,linkSize,thick,col=rust){
  const count=Math.max(4,Math.round(a.distanceTo(b)/(1.57*linkSize)));
  const pt=t=>a.clone().lerp(b,t).add(V(0,-sin(PI*t)*sag,0));
  for(let i=0;i<=count;i++){
    const t=i/count,p=pt(t),right=pt(t+.006).sub(pt(t-.006)).normalize(),up=V().crossVectors(right,FRONT).normalize();
    if(up.lengthSq()<.4)up.copy(UP);
    up.applyAxisAngle(right,i%2?PI*.53:.09);
    let link=[];
    for(let j=0;j<10;j++)link.push(p.clone().addScaledVector(right,cos(j*TAU/10)*linkSize).addScaledVector(up,sin(j*TAU/10)*.591*linkSize));
    stroke(g,link,thick,col,IRON,4,true);
  }
}
function tattered(g,r,x,y,z,w,h,tone=silk){
  const left=x-w*.5,columns=11,steps=12;
  const tears=Array.from({length:columns+1},()=>r(.01,.18));
  const vert=(i,j)=>{
    let u=i/columns,v=j/steps;
    const wave=sin((u+.014)*TAU*2.26+v*.25);
    let p=V(left+u*w+v*v*w*.18,y-v*h*(1.0-tears[i]*v**5),z+.049*wave+v*sin(v*6+x)*.10);
    return [p,u,v];
  };
  for(let j=0;j<steps;j++)for(let i=0;i<columns;i++){
    if(j>7&&r()<.07)continue;
    const base=g.n;
    for(const [l,k] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]){
      const [p,u,v]=vert(l,k);g.vertex(p,V(.22*cos(14*u),.04,1).normalize(),i===1||i===9?bronze:tone,BANNER,u,v,.71+.26*cos(u*12.25),v,0);
    }
    g.i.push(base,base+1,base+2,base,base+2,base+3);
  }
}
function roof(g,r,x,y,z,w,d,h,close=false){
  const geom=(a,b,c,e,col,kind=IRON)=>g.quad(a,b,c,e,col,kind,1);
  const skirt=(s,t,part,face)=>{
    const taper=1-.53*t,edge=Math.pow(Math.abs(s),3.6);
    const yy=y+h*(t*t*.83+t*.17+.217*edge*(1-t)+.05*s*s);
    const xx=s*w*taper,zz=d*(1.0-t*.86)*part;
    return face?V(x+xx,yy,z+zz):V(x+w*taper*part,yy,z+s*d*(1.0-t*.86));
  };
  const length=close?18:8,n=close?6:3;
  for(const s of [-1,1])for(const face of [0,1]){
    const A=t=>skirt(t,0,s,face);
    for(let i=0;i<length;i++){
      const u=i/length*2-1,v=(i+1)/length*2-1;
      let tint=mul(azurite,r(.81,1.23));
      for(let j=0;j<n;j++)geom(skirt(u,j/n,s,face),skirt(v,j/n,s,face),skirt(v,(j+1)/n,s,face),skirt(u,(j+1)/n,s,face),tint);
      geom(A(u),A(v),at(A(v),0,-h*.076,0),at(A(u),0,-h*.076,0),bronze);
      if(close&&face&&i%2===0)stroke(g,curve(n,t=>skirt(u,t,s,face)),.017,slate,IRON,4);
    }
  }
  block(g,slate,IRON,x,y+h,z,w*1.15,h*.1,d*.18,.03);
  if(close)for(const a of [-1,1])for(const b of [-1,1]){
    stroke(g,[V(x+a*w*.78,y+.13*h,z+b*d),V(x+a*w,y+.23*h,z+b*d),V(x+a*w*1.09,y+.47*h,z+b*d*1.06)],t=>.055*(1.0-.72*t),bronze,IRON,5);
  }
}
function pagoda(g,r,x,y,z,w,levels){
  let Y=y;
  for(let k=0;k<levels;k++){
    const span=w*(1-k/(levels+1)*.48),h=span*.53;
    block(g,wood,WOOD,x,Y+h*.5,z,span*1.21,h,span*1.06,.035,.02);
    block(g,lacquer,WOOD,x,Y+.102*h,z,span*1.52,.134*h,span*1.42,.05,.02);
    for(const side of [-1,1])for(let j=-2;j<=2;j++){
      const t=span*j*.203;
      const light=r()>.49?[.58,.293,.07]:ink;
      g.quad(V(x+t-.05*span,Y+.29*h,z+side*.54*span),V(x+t+.05*span,Y+.29*h,z+side*.54*span),
             V(x+t+.05*span,Y+.72*h,z+side*.54*span),V(x+t-.05*span,Y+.72*h,z+side*.54*span),light,LIGHT);
    }
    roof(g,r,x,Y+h,z,span,span*.89,span*.398);
    Y+=span*.78;
  }
  stroke(g,[V(x,Y-.17*w,z),V(x,Y+.59*w,z)],t=>.065*w*(1-.89*t),bronze,IRON,6);
}
function gate(g,r,x,z,scale,broken=true){
  // Shattered vermilion lintel: shoulders curve up at both ends and expose the bronze joinery.
  g.with(frame(x,0,z,0,0,0,scale),()=>{
    for(const s of [-1,1]){
      let pos=3.23*s;
      stonePillar(g,r,pos,-.26,0,.59,1.12,false);
      const p=(h,d)=>oval(pos-s*.044*h,h,0,d,d,12);
      loft(g,[p(.82,.38),p(1.32,.358),p(3.7,.307),p(5.02,.266)],lacquer,WOOD);
      for(const h of [1.17,1.42,3.38,3.64,4.52,4.74])loft(g,[p(h,.367),p(h+.079,.367)],mul(rust,1.65),IRON);
      for(const i of [-1,1])stroke(g,[V(pos+.24*i,3.1,.026),V(pos+1.18*i,4.51,.026)],.098,wood,WOOD,6);
      block(g,wood,WOOD,pos,4.74,0,1.38,.118,.95);
      tattered(g,r,pos+s*.55,4.49,.13,.53,s<0?2.57:3.46);
    }
    block(g,lacquer,WOOD,0,3.72,0,8.56,.185,.221);
    const spline=(t,delta,z)=>V(t*4.74,4.77+.43*abs(t)**3+delta,z);
    for(let i=-18;i<18;i++){
      let a=i/18,b=(i+1)/18;
      if(broken&&i===12)continue;
      for(const [base,top,depth,c,m] of [[0,.24,.29,lacquer,WOOD],[.24,.285,.34,bronze,IRON],[.285,.475,.43,slate,IRON]]){
        for(const s of [-1,1])g.quad(spline(a,base,s*depth),spline(b,base,s*depth),spline(b,top,s*depth),spline(a,top,s*depth),c,m);
        g.quad(spline(a,top,depth),spline(b,top,depth),spline(b,top,-depth),spline(a,top,-depth),c,m);
        g.quad(spline(a,base,-depth),spline(b,base,-depth),spline(b,base,depth),spline(a,base,depth),mul(c,.65),m);
      }
    }
    block(g,bronze,IRON,0,4.21,.082,.754,1.266,.23);
    block(g,jade,IRON,0,4.21,.22,.636,1.153,.102);
    for(const ofs of [-.26,0,.26]){
      const a=V(0,4.21+ofs,.29);g.quad(at(a,0,-.119,0),at(a,.091,0,0),at(a,0,.119,0),at(a,-.091,0,0),brass,IRON);
    }
    const rope=curve(36,t=>V((t-.5)*6.04,3.63-.63*sin(PI*t),.13));
    stroke(g,rope,.034,bronze,IRON,6);
    for(let j=1;j<12;j++){
      let p=rope[j*3],w=.041;
      for(let k=0;k<3;k++){
        const q=p.clone().add(V(k%2?.065:-.046,-.09,0));g.quad(at(p,-w,0,0),at(p,w,0,0),at(q,w,0,0),at(q,-w,0,0),[.53,.49,.38],CLOTH);p=q;
      }
    }
  });
}
function crag(g,r,x,y,z,w,height,d,kind=CLIFF,tint=shale,n=9){
  // Anisotropic talus: independent striations, shoulders and top break, no repeated rock asset.
  const tilt=r(-.28,.28)*w,phase=r(0,TAU),p=V(0,0,0);
  let profile=Array.from({length:n},(_,j)=>[j/n*TAU+phase+r(-.082,.082),r(.69,1.23),r(-.11,.026)]);
  let rings=[];
  const stages=kind===FAR?[[0,1.07],[.64,.71],[.89,.64],[1,.32]]:[[0,1.07],[.29,.98],[.47,.86],[.50,.92],[.74,.77],[.93,.62],[1,.36]];
  for(const [h,k] of stages){
    const ring=profile.map(([a,radius,dip],j)=>{
      const rad=k*radius*r(.936,1.088);
      return V(x+sin(a)*w*rad+tilt*h,y+height*(h+dip*h**2+.007*sin(j*2.1)),z+cos(a)*d*rad);
    });
    if(rings.length){
      const below=rings.at(-1);
      for(let j=0;j<n;j++){
        const next=(j+1)%n,shade=r(.68,1.22);
        g.tri(below[j],below[next],ring[next],mul(tint,shade),kind,.68+.32*h,.198);
        g.tri(below[j],ring[next],ring[j],mul(tint,shade*r(.91,1.09)),kind,.68+.32*h,.198);
      }
    }
    rings.push(ring);
  }
  cap(g,rings.at(-1),kind===FAR?tint:mul(moss,.92),kind,true);
}
function grove(g,r,p,height,dir,autumn,detail=1){
  // A windswept black pine or fire maple, arranged in horizontal fans against the fog.
  const bark=mul(wood,r(.42,.82)),h=height;
  const knot=(t)=>at(p,dir*h*(t*.19+.073*sin(t*8.4)),h*t,h*.074*sin(5.14*t));
  stroke(g,curve(25,knot),t=>h*(.06-.055*t),bark,WOOD,9);
  for(let root=0;root<5;root++){
    const a=root*TAU/5;
    stroke(g,[knot(.14),at(p,cos(a)*.081*h,.046*h,sin(a)*.071*h),at(p,cos(a)*.182*h,.014*h,sin(a)*.183*h)],t=>h*(.032-.029*t),bark,WOOD,5);
  }
  const levels=roundN(7*detail);
  for(let j=0;j<levels;j++){
    const t=.32+.635*j/levels,s=j%3===1?-dir:dir,d=h*(1.17-t)*r(.39,.95),start=knot(t);
    const mid=at(start,s*d*.43,d*r(-.05,.12),r(-.15,.15)*d);
    const end=at(start,s*d,r(-.04,.31)*d,r(-.37,.42)*d);
    const elbow=mid.clone().lerp(end,.49).add(V(0,.073*d,.058*d));
    const shoot=u=>{
      const a=start.clone().lerp(mid,u),b=mid.clone().lerp(elbow,u),c=elbow.clone().lerp(end,u);
      return a.lerp(b,u).lerp(b.lerp(c,u),u).add(V(0,.027*d*sin(u*PI*2.47),.018*d*sin(u*PI*4)));
    };
    stroke(g,curve(11,shoot),u=>h*(.021-.018*u),bark,WOOD,7);
    for(let v=0;v<4;v++){
      const b=shoot(.36+v*.201),e=at(b,s*r(.04,.24)*h*(1-t+.2),r(.031,.13)*h,(v%2===0?-1:1)*r(.019,.19)*h);
      const bend=at(b,(e.x-b.x)*.62,-.021*d,(e.z-b.z)*.62);
      stroke(g,curve(5,u=>b.clone().lerp(bend,u).lerp(bend.clone().lerp(e,u),u)),u=>h*(.008-.0075*u),bark,WOOD,5);
      const ww=r(.108,.23)*h*(1.19-t*.47),dz=ww*.63;
      for(let f=0;f<roundN((autumn?8:7)*detail);f++){
        const a=r(0,TAU),rad=sqrt(r()),length=ww*r(.33,.63);
        let o=at(e,sin(a)*ww*rad,((1-rad)*.14+r(-.11,.12))*h*.45,cos(a)*dz*rad);
        let tone=autumn?[r(.225,.682),r(.037,.14),r(.006,.022)]:[r(.019,.051),r(.052,.151),r(.044,.087)];
        let B=V(cos(a)*length,r(-.32,.32)*length,sin(a)*length),A=V(-sin(a)*length*.67,r(.13,.83)*length,cos(a)*length*.67);
        let normal=V().crossVectors(B,A).normalize();if(normal.y<0)normal.negate();
        g.card(o.clone().sub(B).sub(A),o.clone().add(B).sub(A),o.clone().add(B).add(A),o.clone().sub(B).add(A),tone,LEAF,1,0,autumn?5:6,normal);
      }
    }
  }
}
const roundN=(n)=>Math.max(1,Math.round(n));
function trees(r){
  const g=new Mesh('maples and pine silhouettes');
  for(const [x,y,z,h,dir,red,budget] of [[-5.88,-.12,-4.34,6.74,1,1,1.32],[5.6,-.16,-5.03,6.85,-1,0,1.06],[12.32,-.34,-5.11,5.07,-1,1,.99],[-12.76,-.21,-4.51,6.1,1,0,.88],[16.38,-.33,2.14,4.61,-1,0,.72],[-16.54,-.23,2.21,4.42,1,1,.8],[4,-1,15.35,6.85,-1,1,1],[9.5,-.3,15.25,6.12,1,0,.61],[-7,-1.1,15.9,7,1,0,.78]]){
    grove(g,r,V(x,y,z),h,dir,red,budget);
  }
  return g.seal();
}
function ruins(r,lights){
  const g=new Mesh('broken sanctuary');
  // Stone lip and chipped rear curb, low enough for clean action-camera silhouettes.
  for(let i=-9;i<9;i++){
    let x=1.95*i+.81;let h=r(.12,.32);
    block(g,shale,STONE,x,h*.5-.075,-4.28,1.88,h,.53,.19);
    if(i%3===0)block(g,jade,STONE,x,.192,-4.27,.58,.327,.665);
  }
  for(const x of [-14.42,-9.63,-4.56,4.61,8.17,13.76]){
    lantern(g,r,V(x,.0,-3.69),r(.67,.94),lights);
  }
  for(const x of [-2.92,2.92])lantern(g,r,V(x,0,-2.1),.66,lights);
  for(const x of [-12.3,-6.7,6.35,11.64]){
    block(g,slate,STONE,x,-.32,-5.18,3.1,.72,2.3);
    stonePillar(g,r,x,.02,-4.56,.504,r(2.35,4.44),true);
  }
  for(const x of [-16.2,16.2]){
    for(let z of [-2,2]){
      stonePillar(g,r,x,-.13,z,.55,r(3.94,6.88),true);
      block(g,shale,STONE,x,-1.7,z,3.51,3.9,2.87);
    }
  }
  block(g,slate,STONE,0,-2.42,-6.6,11.34,4.4,4.1);
  for(let i=0;i<12;i++)block(g,shale,STONE,0,-.22-.227*i,-7.78-.48*i,6.12,.28,.56);
  gate(g,r,0,-6.77,1.11,true);
  moonGate(g,.30,2.16,-7.17,2.54);
  for(const [x,y,z,w] of [[-10.5,1.02,-9.87,.72],[13.56,.65,-10.53,.75],[-2.1,-.18,11.7,1.34]]){
    g.with(frame(0,y,0),()=>gate(g,r,x,z,w,false));
    block(g,shale,STONE,x,y-1.39,z,9.14*w,2.8,2.34);
  }
  for(let s of [-1,1]){
    chain(g,V(s*3.48,3.74,-6.56),V(s*6.41,2.14,-4.54),.99,.114,.024);
    chain(g,V(s*6.31,2.14,-4.51),V(s*11.8,2.37,-4.68),1.406,.141,.026);
    chain(g,V(s*3.81,4.83,-6.41),V(s*5.1,2.5,-6.43),.25,.086,.016);
  }
  for(let j=0;j<64;j++){
    const x=r(-16,16),z=r(-6.1,-4.3);
    if(abs(x)<2.86)continue;
    crag(g,r,x,-1.17,z,r(.31,1.42),r(1.1,2.35),r(.26,.91),CLIFF,mul(shale,r(.46,1)),7);
  }
  for(let j=0;j<109;j++){
    const x=r(-16.6,16.6),z=r()>.49?r(-4.37,-3.81):r(3.86,4.37),h=r(.062,.32);
    const points=oval(x,-.038,z,h,h*.77,5,r(.01,.52));
    loft(g,[points,points.map(p=>V(lerp(p.x,x,.43),r(.01,h*.77),lerp(p.z,z,.51)))],mul(shale,r(.51,1.1)),STONE);
  }
  for(let j=0;j<239;j++){
    const x=r(-16,16),z=r(-4.2,3.7);if(abs(z)<1.85&&r()>.22)continue;
    const w=r(.023,.081),a=r(0,TAU),Y=x*x+z*z<4.68?.009:.005;
    const p=V(x,Y,z),dir=V(sin(a)*w,.003,cos(a)*w),side=V(-dir.z*.53,.007,dir.x*.53);
    const c=r()>.32?[.41,.087,.028]:[.238,.098,.031];
    g.tri(p.clone().sub(dir),p.clone().add(side),p.clone().add(dir),c,CLOTH,1,.44,true);
    g.tri(p.clone().sub(dir),p.clone().sub(side),p.clone().add(dir),mul(c,.69),CLOTH,1,.44,true);
  }
  return g.seal();
}
// Broken joints in the sheltered court. Taller sedges behind the bowl,
// short fans below the stone cheek; leave gaps for the channel and drop.
// x, z, longest blade, lateral reach, prevailing lean, number of shoots.
const ledgeFans=[
  [-4.194,-3.762,.306,.211,-.37,9],[-4.128,-3.584,.131,.111,.33,5],
  [-2.703,-3.886,.286,.192,.25,9],[-2.492,-3.933,.328,.197,-.39,8],
  [-2.366,-3.867,.122,.098,.36,5],[-1.859,-3.824,.166,.084,.28,5],
  [-1.311,-3.835,.167,.142,-.37,6],[-1.076,-3.897,.333,.207,-.05,9],
  [-.727,-3.883,.145,.126,.47,5],
  [-.168,-3.874,.268,.176,.39,6],[.432,-3.953,.355,.232,-.42,8],
  [.622,-3.906,.206,.154,-.32,6],[1.291,-3.858,.173,.152,.37,4],
  [1.823,-4.068,.331,.221,.18,9],[2.127,-3.947,.158,.157,-.62,5],
  [2.47,-3.716,.228,.132,.64,6]
];
// Thin, torn islands of moss follow the wet joints and the foot of the
// raised step. The underside overlaps the deck instead of floating above it.
function cracks(g){
  const r=rng(7801),count=8;
  for(const [x,z,w,d,h,tilt] of [
    [-4.199,-3.686,.116,.241,.037,.29],
    [-2.659,-3.92,.224,.138,.045,-.16],[-2.387,-3.92,.168,.119,.031,-.06],
    [-1.855,-3.823,.058,.214,.022,.03],
    [-1.171,-3.91,.354,.135,.047,-.09],[-.767,-3.913,.178,.08,.028,-.07],
    [-.167,-3.873,.079,.208,.023,-.03],
    [.576,-3.948,.396,.168,.036,.24],[1.294,-3.865,.104,.171,.026,.05],
    [1.934,-4.015,.379,.18,.038,.28],[2.476,-3.728,.084,.154,.028,.07]
  ]){
    const j=g.n;
    for(let i=0;i<count;i++){
      const a=TAU*(i+r(-.29,.29))/count;
      const u=cos(a),v=sin(a),extent=r(.71,1.27);
      const dx=(u*w-tilt*v*d)*extent,dz=(v*d+tilt*u*w)*extent;
      for(const level of [0,1]){
        const f=level?r(.32,.59):1;
        const p=V(x+dx*f,level?h*r(.42,.71):-.013,z+dz*f);
        const n=V(u*(level ? .12:.39),1,v*(level ? .29:.46)).normalize();
        const c=level?mul([.108,.153,.066],r(.65,1.35)):[.055,.050,.031];
        g.vertex(p,n,c,CLIFF,p.x*1.47,p.z*1.47,level ? .84:.50);
      }
    }
    const top=g.n;
    g.vertex(V(x,.78*h,z),UP,[.064,.079,.032],CLIFF,x*1.47,z*1.47,.73);
    for(let i=0;i<count;i++){
      const a=j+i*2,b=j+(i+1)%count*2;
      g.i.push(a,a+1,b,b,a+1,b+1,a+1,top,b+1);
    }
  }
}
// A continuous keeled leaf. The outside shoots turn back toward the
// ground; the inner ones are younger and stand taller. The wind weight
// goes to zero underground so the root does not skate in either pass.
function sedge(g,r,root,height,reach,side,old){
  const tired=abs(side),h=height*r(.76,1.10)*(1-.30*tired);
  const width=r(.0067,.0138)*(old ? .77 : 1),turn=r(-.76,.69);
  const slope=r(-.87,.87),drift=r(-.26,.26),bend=.11+.54*tired+(old ? .18 : 0);
  const green=old?[.229,.175,.073]:[.087,.159,.070];
  const dye=mul(green,r(.68,1.47)),gust=r(.34,.64)*min(1,h/.225);
  const along=t=>at(root,
    reach*(.18*t+.82*t*t)+drift*h*t*(1-t),
    h*(t+bend*t*t*(1.19-1.32*t)),
    h*(slope*.38*t*t+.17*drift*t));
  const start=g.n;
  const stations=[[0,.57],[.31,1],[.62,.91],[.86,.55],[1,0]];
  let previous,across=V(cos(turn),0,sin(turn));
  for(const [t,w] of stations){
    const mid=along(t),dir=along(t+.01).sub(along(t-.01)).normalize();
    // Transport the cross section over the curve. Always using a
    // horizontal side vector would flip a leaf at its drooping tip.
    if(previous){
      const f=-across.dot(dir)/(1+dir.dot(previous));
      across.addScaledVector(previous.add(dir),f).applyAxisAngle(dir,side*.141);
    }
    const n=V().crossVectors(across,dir).normalize();
    across.crossVectors(dir,n).normalize();
    previous=dir;
    const free=max(t-.31,0)/.69,stiff=gust*free*free*(1.36-.36*free)-1;
    const tone=[dye[0]*(.74+.96*t*t),dye[1]*(.77+.39*t),dye[2]*(1.1-.41*t)];
    const light=.34+.78*smooth(.13,.73,t);
    if(w===0){
      g.vertex(mid,n,tone,LEAF,.5,1,light,stiff);
      continue;
    }
    for(const k of [-1,0,1]){
      const crease=k===0 ? .32 : 0;
      const pos=mid.clone().addScaledVector(across,k*width*w).addScaledVector(n,crease*width*w);
      const normal=n.clone().addScaledVector(across,k*.31).normalize();
      g.vertex(pos,normal,tone,LEAF,k*.5+.5,t,light*(k===0?1.13:k===1 ? .83 : .95),stiff);
    }
  }
  const end=g.n-1;
  for(let q=start;q<end-3;q+=3){
    for(let i=q;i<q+2;i++)g.i.push(i,i+1,i+4,i,i+4,i+3);
  }
  g.i.push(end-3,end-2,end,end-2,end-1,end);
}
function bankSedge(g){
  cracks(g);
  const r=rng(947063);
  for(const [x,z,h,reach,lean,count] of ledgeFans){
    const withered=Math.floor(r(0,count+3));
    for(let i=0;i<count;i++){
      const side=(i+r(.07,.93))*2/count-1;
      const root=V(x+side*reach*.22+r(-.011,.011),-.021,z+r(-.028,.028));
      sedge(g,r,root,h,reach*(side+lean),side,i===withered);
    }
  }
}
function thickets(r){
  const g=new Mesh('fountain grass & moss');
  for(let j=0;j<259;j++){
    const x=r(-17,17),z=r()<.74?r(-4.57,-3.64):r(4.01,4.39),len=r(.062,.412),w=r(.18,.42);
    if(abs(z)<3.7&&abs(x)<2.27)continue;
    for(let i=0;i<12;i++){
      const p=V(x+r(-w,w),-.018,z+r(-.148,.14)),a=r(-.623,.623),h=r(.51,1.21)*len;
      const mir=V(p.x+h*a*.38,h*.68,p.z-.033),tip=at(p,h*a,h,r(-.136,.136));
      const c=mul(r()>.15?moss:[.32,.237,.115],r(.67,1.32));
      // Consume the original seeded sample before replacing just these
      // paver joints. No change to a later brush or the far bank.
      if(p.z< -3.50&&(
        (p.x> -4.58&&p.x< -3.79&&p.z> -4.37)||
        (p.x> -2.84&&p.x<3.45)
      ))continue;
      g.tri(at(p,.014,0,0),at(p,-.014,0,0),mir,c,LEAF,.77);
      g.tri(at(mir,.01,0,.01),tip,at(mir,-.013,-.073,0),c,LEAF,1);
    }
  }
  bankSedge(g);
  return g.seal();
}
// Fall in world space rather than rotating a pair of screen-space diamonds.
// A silver-maple outline has five long lobes, a shallow cup and an off-centre
// rib. One fan per leaf in the existing atmospheric draw, no extra textures.
const lobes=[
  [0,-.39],[-.27,-.52],[-.25,-.36],[-.58,-.41],[-.46,-.21],[-.79,-.12],
  [-.36,.06],[-.44,.24],[-.51,.61],[-.24,.34],[-.18,.54],[0,1],
  [.146,.56],[.27,.32],[.53,.61],[.41,.26],[.39,.057],[.76,-.16],
  [.48,-.194],[.56,-.428],[.26,-.352],[.29,-.51]
];
function mapleLeaf(g,p,size,yaw,roll,nut,shade,opacity){
  const cy=cos(yaw),sy=sin(yaw),ct=cos(roll),st=sin(roll),cn=cos(nut),sn=sin(nut);
  const b=V(cy*ct,st,sy*ct),a=V(-sy*cn-cy*st*sn,ct*sn,cy*cn-sy*st*sn);
  const normal=V().crossVectors(a,b).normalize();
  const tint=paintLeaf(shade),old=g.n;
  const point=(s,t,h)=>p.clone().addScaledVector(a,s*size).addScaledVector(b,t*size).addScaledVector(normal,h*size);
  const add=(s,t,h,light)=>g.vertex(point(s,t,h),normal,mul(tint,light),LEAF,s,t,opacity);
  add(0,-.14,-.095,.65);
  for(const [s,t] of lobes)add(s,t,.32*s*s+.13*t*t+.044*s*t,.74+.33*t+.21*s);
  for(let k=0;k<lobes.length;k++)g.i.push(old,old+k+1,old+(k+1)%lobes.length+1);
  const q=g.n;add(-.031,-.352,.006,.57);add(.018,-.35,.006,.73);add(.073,-.747,.081,.45);
  g.i.push(q,q+1,q+2);
}
function paintLeaf(d){
  return [.231+.161*d,.032+.086*d,.012+.011*d];
}
// Light crosswind bends the shed bead toward the open gutter, away
// from a wet maple leaf. The ring lands clear of the stone cheeks.
function lipBead(rain,start,right,t){
  const period=4.16,cycle=t%period;
  // Absolute time gives the same falling bead after a pause or a camera cut.
  let release=3.48-period,next=.63;
  if(cycle>=3.48){release=3.48;next=period+.63}
  else if(cycle>=2.09){release=2.09;next=3.48}
  else if(cycle>=.63){release=.63;next=2.09}
  const since=cycle-release;
  const low=.006,high=start.y-.004;
  const duration=sqrt((high-low)/4.905),drop=[.48,.607,.631];
  const p=V(start.x,high,start.z);
  if(since<duration){
    p.y-=4.905*since*since;
    const pull=(since/duration)**1.56;
    p.x-=.026*pull;p.z-=.051*pull;
    const half=.005+.034*since;
    billboard(rain,p,right.clone().multiplyScalar(.0045),V(0,half,0),drop,EMBER,.55);
  }else if(since<duration+.26){
    const u=(since-duration)/.26;
    p.y=low;p.x-=.026;p.z-=.051;
    const w=.008+.042*u;
    billboard(rain,p,V(w,0,0),V(0,0,w),[.45,.57,.566],RIPPLE,.42*(1-u));
    if(u<.56){
      p.y+=.016*sin(u*PI/.56);
      billboard(rain,p,right.clone().multiplyScalar(.003),V(0,.004,0),drop,EMBER,.42);
    }
  }else{
    const u=smooth(.75,0,next-cycle);
    if(u<.02)return;
    p.y+=.004*(1-u);
    billboard(rain,p,right.clone().multiplyScalar(.0045*u),V(0,.008*u,0),drop,EMBER,.55);
  }
}

export class Sanctuary {
  constructor(){
    // Isolate streams: a revised arch must not move the tree blocking a camera or
    // quietly change the distant skyline while reviewing an architectural A/B.
    const r=rng(332114177);this.lights=[];
    this.floor=deck(rng(743987));this.ruins=ruins(rng(3482631092),this.lights);
    this.grove=trees(rng(3784370984));this.grass=thickets(rng(1361197717));
    [this.far,this.mid]=pass(pagoda);
    this.glow=new Mesh('lantern halos and atmospheric dust',true);
    this.fog=new Mesh('valley fog, wind and leaves',true);
    this.rain=new Mesh('drifting rain and wet ripples',true);
    this.seeds=Array.from({length:490},()=>[r(),r(),r(),r(),r(),r()]);
    this.garden=garden();
    // Retain authored coplanar order within the near court and the original
    // reflected pass. Only the main opaque pass submits the two distant
    // banks last; no bounding boxes, cuts, camera assumptions or hidden LOD.
    this.near=[this.grove,this.ruins,this.grass,...this.garden];
    this.land=[this.far,this.mid,...this.near];
  }
  update(t,cam,budget){
    const f=this.fog,e=this.glow,rain=this.rain;f.reset();e.reset();rain.reset();
    const dir=cam.aim.clone().sub(cam.eye).normalize(),right=V().crossVectors(dir,UP).normalize(),up=V().crossVectors(right,dir).normalize();
    const rightN=right.clone().multiplyScalar(.0028);
    const halo=1-0.68*(cam.courtShade||0);
    for(const {p,size} of this.lights){
      const radius=size*(.55+.021*sin(12.38*t+p.x)),P=p.clone().addScaledVector(dir,-.19*size);
      // Looking down past the west cap, the wick is screened by its wide
      // stone overhang. Only the upward spill falls off, not its pulse or size.
      const west=cam.shot==='moon gate'&&p.x===-2.92&&p.z===-2.1;
      const elevation=west?(cam.eye.y-p.y)/cam.eye.distanceTo(p):0;
      const spill=west?halo*(1-.78*smooth(.03,.38,elevation)):halo;
      billboard(e,P,right.clone().multiplyScalar(radius*1.58),up.clone().multiplyScalar(radius*1.5),[.97,.34,.069],GLOW,.31*spill);
      billboard(e,P,right.clone().multiplyScalar(radius*.56),up.clone().multiplyScalar(radius*.54),[1,.42,.048],GLOW,.57*spill);
    }
    for(let k=0;k<34;k++){
      const [a,b,c,d]=this.seeds[k],x=(a-.5)*41+sin(t*.07+d*TAU)*1.3,y=c*6-4.6,z=-12.2-b*23;
      billboard(f,V(x,y,z),right.clone().multiplyScalar(6.1+4.19*d),V(0,1.18+b*1.37,0),[.37,.459,.443],MIST,.096,b,d);
    }
    // Every spray pocket sits at the impact ledge of an actual fall.
    for(const [x,y,z] of [[8.79,1.59,-20.34],[-10.51,.41,-20.77],[20.16,-.69,-12.14]]){
      for(let i=0;i<8;i++){
        const [a,b,c,d]=this.seeds[61+i],u=(d+t*.284)%1,ease=sin(u*PI);
        const at=V(x+2.09*(a-.5)*(1.18+u),y+.03+.89*u,z+.06+u*.33);
        billboard(f,at,right.clone().multiplyScalar(.59+c*.996+u*.55),V(0,.39+b*.66,0),[.45,.59,.57],MIST,.356*ease,c,b);
      }
    }
    if(cam.eye.distanceToSquared(V(-3.46,.456,-3.7))<42){
      lipBead(rain,this.garden[0].drip,right,t);
      for(let i=0;i<14;i++){
        const [a,b,c,d,s]=this.seeds[201+i],u=(s+t*(.81+b*.423))%1;
        const px=-3.46+(.033+.257*a)*sin(d*TAU),pz=-3.70+(.032+.17*a)*cos(d*TAU);
        let w=.009+u*.19;
        if(u<.153){
          const h=2.1*(.153-u)/.153;
          billboard(rain,V(px+.235*h,.46+h,pz),rightN,V(-.014,.058,.005),[.49,.594,.57],DROP,.77);
        }else{
          w=.013+(u-.153)*.175;
          billboard(rain,V(px,.458,pz),V(w,0,0),V(0,0,w),[.458,.589,.589],RIPPLE,.204*(1-u));
          if(u<.281)billboard(rain,V(px,.46+.032*sin((u-.153)*24.5),pz),right.clone().multiplyScalar(.006),V(0,.008,0),[.69,.58,.41],EMBER,.73);
        }
      }
    }
    for(let k=0;k<Math.floor(490*budget);k++){
      const [a,b,c,d,phase,dust]=this.seeds[k];
      if(k<95*budget){
        const x=(a-.5)*26+sin(phase*TAU+t*.17)*.86,y=((b+t*(.031+d*.04))%1)*6-.2,z=(c-.5)*9;
        const radius=.005+.012*dust,amplitude=.28+.51*(.5+.5*sin(3*t+phase*54));
        billboard(e,V(x,y,z),right.clone().multiplyScalar(radius),up.clone().multiplyScalar(radius*1.14),[2.51,1.189,.348],EMBER,amplitude);
      }else if(k<132*budget){
        const h=(1.0-(phase+t*(.079+.068*b))%1),x=(a-.5)*26-(h-.5)*3.3+sin(t*2.31+phase*41)*.21;
        const wave=t*(2+d*4)+phase*TAU,z=(c-.5)*9.2-.86+cos(wave)*.25;
        const p=V(x,6.56*h+.024,z),dist=p.distanceToSquared(cam.eye);
        const alpha=.93*smooth(.18,1.79,dist)*smooth(0,.024,h)*smooth(1,.972,h);
        if(alpha>.005)mapleLeaf(f,p,.047+d*.049,phase*TAU+wave*.47,.56*sin(wave*.63),wave*.98,d,alpha);
      }else if(k<175*budget){
        const u=(phase+t*(.7+d*.42))%1,w=.012+.1*u;
        billboard(rain,V((a-.5)*28,.014,(c-.5)*7.5),V(w,0,0),V(0,0,w),[.62,.78,.81],RIPPLE,.38*(1-u));
      }else{
        const h=1-((b+t*(.86+d*.34))%1),p=V((a-.5)*34-h*.97,7*h,(c-.5)*12-.6);
        billboard(rain,p,rightN,V(-.024,.158+d*.073,.014),[.45,.63,.69],DROP,.19+phase*.19);
      }
    }
  }
}
