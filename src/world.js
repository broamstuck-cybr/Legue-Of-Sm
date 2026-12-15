import {garden} from './garden.js';
import {V,M,PI,TAU,cos,sin,rng,abs,max,min,lerp,clamp,smooth,sqrt,mul,axis,frame,loc} from './math.js';
import {Mesh,UP,FRONT,STONE,CLIFF,IRON,CLOTH,FLOOR,LEAF,LIGHT,WOOD,WATERFALL,FAR,BANNER,
 GLOW,MIST,EMBER,CINDER,DROP,RIPPLE,loft,cap,edges,oct,oval,stroke,circle,block,curve,billboard,plate} from './mesh.js';

const shale=[.147,.172,.174], granite=[.244,.252,.237], slate=[.065,.082,.084], jade=[.081,.124,.121],
 azurite=[.031,.077,.084], lacquer=[.139,.043,.027],bronze=[.372,.225,.091], brass=[.486,.333,.153],
 rust=[.146,.085,.05],wood=[.088,.051,.033],ink=[.025,.032,.032],moss=[.085,.144,.059],
 silk=[.407,.035,.015],amber=[4.2,1.52,.29],ash=[.15,.18,.17];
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
function deck(r){
  const g=new Mesh('rain-polished basalt court');
  // Staggered courses with broken corners and recesses. The undercroft remains visible in cracks.
  block(g,ink,STONE,0,-.352,0,36,.54,9.05,.042,.04);
  for(let j=-4;j<=4;j++){
    let z=j*1.004,x=-17.3+r(-.44,.35);
    while(x<17){
      let w=r(1.15,2.15),X=x+w*.5;
      let tile=oct(X,-.021+r(-.002,.002),z,w*.5-.014,.487,r(.027,.147));
      for(let p of tile){p.x+=r(-.014,.014);p.z+=r(-.015,.015)}
      const ring=tile.map(p=>V(lerp(X,p.x,.977),-.011+r(-.001,.001),lerp(z,p.z,.968)));
      const shade=r(.68,1.04),c=mul(shale,shade);
      edges(g,tile.map(p=>V(p.x,-.107,p.z)),tile,ink,STONE,.84);
      edges(g,tile,ring,mul(c,1.5),STONE,1);cap(g,ring,c,FLOOR,true,1,.35);
      x+=w;
    }
  }
  for(const z of [-3.55,3.55])for(let j=-9;j<9;j++){
    const len=1.96;
    for(const s of [-1,1])g.quad(V(j*2,-.006,z+.021*s),V(j*2+len,-.006,z+.021*s),V(j*2+len,-.006,z+.065*s),V(j*2,-.006,z+.065*s),bronze,IRON,.7,UP);
  }
  dais(g,r);
  return g.seal();
}
function lantern(g,r,o,s=1,lights){
  const cx=o.x,y=o.y,z=o.z;
  const slab=(h,rx,top,c,m)=>loft(g,[oct(cx,y+s*h,z,s*rx,s*rx,.34),oct(cx,y+s*top,z,s*rx*.92,s*rx*.92,.34)],c,m);
  slab(0,.37,.14,shale,STONE);slab(.14,.26,.23,granite,STONE);
  loft(g,[[.23,.212],[.31,.157],[.66,.122],[.74,.27],[.81,.302]].map(([h,w])=>oct(cx,y+s*h,z,s*w,s*w,.35)),shale,STONE);
  slab(.81,.223,1.18,amber,LIGHT);
  for(let a=0;a<4;a++){
    const angle=(a+.5)*PI/2;
    block(g,rust,IRON,cx+.25*s*sin(angle),y+.985*s,z+.25*s*cos(angle),.057*s,.38*s,.057*s);
  }
  loft(g,[[1.173,.333],[1.222,.38],[1.254,.315],[1.402,.107]].map(([h,w])=>oct(cx,y+s*h,z,s*w,s*w,.23)),slate,STONE);
  slab(1.394,.103,1.478,bronze,IRON);
  lights.push({p:V(cx,y+s*.972,z),size:s});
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
function bronzeHalo(g,r,x,y,z,radius){
  // Suspended votive wheel with gaps, wedge-shaped bronze scales and scored double edges.
  const P=(t,a,d)=>V(x+cos(t)*a,y+sin(t)*a,z+d);
  for(let i=0;i<72;i++){
    if([4,5,15,29,31,32,45,46,56].includes(i))continue;
    const a=TAU*i/72+.003,b=a+TAU/72-.006,c=mul(bronze,r(.49,1.07));
    for(const [outer,inner,d,col] of [[1.0,.902,.016,c],[1.016,.987,.034,brass],[.914,.887,.038,rust]]){
      const A=outer*radius,B=inner*radius;
      g.quad(P(a,A,d),P(b,A,d),P(b,B,d),P(a,B,d),col,IRON);
      g.quad(P(a,A,d),P(b,A,d),P(b,A,-.11),P(a,A,-.11),mul(col,.61),IRON);
      g.quad(P(a,B,d),P(b,B,d),P(b,B,-.11),P(a,B,-.11),mul(col,.55),IRON);
    }
    if(i%3===0){
      const m=(a+b)*.5;
      g.quad(P(m,radius*.96,.043),P(m+.028,radius*1.023,.043),P(m,radius*(i%9?.069+1:1.178),.044),P(m-.028,radius*1.023,.043),brass,IRON);
    }
  }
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
function waterfall(g,r,x,y,z,width,length){
  for(let i=0;i<19;i++){
    let root=x+r(-.56,.56)*width,w=r(.011,.112)*width,bias=r(-.034,.09),speed=r(.84,1.31),q=r(-.12,.18);
    for(let j=0;j<7;j++){
      const pos=(t,k)=>V(root+length*t*bias*.087+w*(.7+t*.7)*k,y-length*t,z+q+.76*(1-Math.exp(-t*9))+t*.5);
      const base=g.n;
      for(const [t,k] of [[j/7,-1],[j/7,1],[(j+1)/7,1],[(j+1)/7,-1]]){
        g.vertex(pos(t,k),FRONT,[.58,.83,.87],WATERFALL,root*.6+k*.017,t*3*speed,r(.82,1.03));
      }
      g.i.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
}
function hills(r){
  const back=new Mesh('karst / far ridges'),mid=new Mesh('flooded corridor');
  for(let layer=0;layer<3;layer++){
    const count=layer===0?58:layer===1?42:33;
    for(let k=0;k<count;k++){
      let a=k*TAU/count+r(-.04,.04),d=[96,61,39][layer]*r(.9,1.14);
      let h=r(8,31)*(1.0-.16*layer),w=r(4.1,14)*(1.0-.21*layer);
      if(Math.abs(sin(a))<.28&&cos(a)>0)h*=.48;
      crag(back,r,d*sin(a),-11,-d*cos(a),w,h+11,w*r(.61,1.08),FAR,mul([.093,.167,.179],r(.6,1.11)));
    }
  }
  for(let [x,y,z,w,h] of [[-17,-12,-24,6.8,25],[-11,-14,-26,5,22],[-5,-15,-33,3.8,21],[4,-14,-30,4.6,20],[11,-11,-27,5.1,23],[18,-10,-29,6,19],[-22,-13,12,5,21],[20,-12,10,7,20],[2,-13,27,5,20],[-11,-13,19,7,25],[7,-12,17,6,18]]){
    for(let i=0;i<4;i++)crag(mid,r,x+r(-w*.41,w*.41),y,z+r(-2.25,2.25),w*r(.42,.84),h*r(.70,1.06),w*.54,CLIFF,mul(shale,r(.61,.97)),9);
  }
  for(const [x,y,z,w,h] of [[-12,6.27,-22.2,2.7,17],[8.67,6.76,-21.73,1.84,16],[20,3.85,-14,2.1,14],[0,2.2,12,3,9]]){
    waterfall(mid,r,x,y,z,w,h);
    crag(mid,r,x,-14,z-1.26,w*1.28,y+14,w*.68,CLIFF,ash,11);
    block(mid,shale,STONE,x,y-.24,z-.72,w*1.44,.52,1.41);
  }
  for(const [x,y,z,w,k] of [[-15.6,8,-22.8,2.74,3],[9.3,7.2,-24.2,2.89,4],[17.4,4.21,-17.4,2.36,3],[-2,4.42,-33,2.96,5],[-14.5,7.6,20.4,2.29,4],[2.32,3.5,16.9,2.83,3],[24,3.24,-2,3.1,4]]){
    crag(mid,r,x,-12,z,w*1.59,12+y+.44,w*1.78,CLIFF,slate);
    block(mid,shale,STONE,x,y-.46,z,w*1.8,1.1,w*1.83,.23,.18);
    pagoda(mid,r,x,y,z,w,k);
  }
  for(const [a,b,y,z] of [[-15.2,9.4,4.24,-25.4],[10.3,19.2,2.6,-19.7],[-19,7.3,2.14,18.2]]){
    const f=t=>V(lerp(a,b,t),y-1.12*sin(t*PI),z+2.86*t);
    for(let side of [-1,1]){
      stroke(mid,curve(21,t=>at(f(t),0,0,.61*side)),.117,wood,WOOD,5);
      stroke(mid,curve(21,t=>at(f(t),0,.93,.61*side)),.036,rust,IRON,4);
    }
    for(let j=0;j<=54;j++){
      const p=f(j/54);
      mid.quad(at(p,-.184,.037,-.67),at(p,.184,.037,-.67),at(p,.184,.037,.67),at(p,-.184,.037,.67),wood,WOOD);
      if(j%3===0)for(let s of [-1,1])stroke(mid,[at(p,0,0,.61*s),at(p,0,1,.61*s)],.039,wood,WOOD,4);
    }
  }
  return[back.seal(),mid.seal()];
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
  bronzeHalo(g,r,.30,2.16,-7.17,2.54);
  for(const [x,y,z,w] of [[-10.5,1.02,-9.87,.72],[13.56,.65,-10.53,.75],[-2.1,-.18,11.7,1.34]]){
    g.with(frame(0,y,0),()=>gate(g,r,x,z,w,false));
    block(g,shale,STONE,x,y-1.39,z,9.14*w,2.8,2.34);
  }
  for(let s of [-1,1]){
    const hanger=V(.30+s*2.21,3.32,-7.107);
    circle(g,hanger,.142,.032,brass,IRON,FRONT,15,.85);
    chain(g,V(s*3.44,4.07,-6.63),hanger,.14,.085,.019,bronze);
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
    const w=r(.023,.081),a=r(0,TAU),Y=x*x+z*z<4.68?.009:-.005;
    const p=V(x,Y,z),dir=V(sin(a)*w,.003,cos(a)*w),side=V(-dir.z*.53,.007,dir.x*.53);
    const c=r()>.32?[.41,.087,.028]:[.238,.098,.031];
    g.tri(p.clone().sub(dir),p.clone().add(side),p.clone().add(dir),c,CLOTH,1,.44,true);
    g.tri(p.clone().sub(dir),p.clone().sub(side),p.clone().add(dir),mul(c,.69),CLOTH,1,.44,true);
  }
  return g.seal();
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
      g.tri(at(p,.014,0,0),at(p,-.014,0,0),mir,c,LEAF,.77);
      g.tri(at(mir,.01,0,.01),tip,at(mir,-.013,-.073,0),c,LEAF,1);
    }
  }
  return g.seal();
}
export class Sanctuary {
  constructor(){
    const r=rng(743987);this.lights=[];
    this.floor=deck(r);this.ruins=ruins(r,this.lights);
    this.grove=trees(r);this.grass=thickets(r);
    [this.far,this.mid]=hills(r);
    this.glow=new Mesh('lantern halos and atmospheric dust',true);
    this.fog=new Mesh('valley fog, wind and leaves',true);
    this.rain=new Mesh('drifting rain and wet ripples',true);
    this.seeds=Array.from({length:490},()=>[r(),r(),r(),r(),r(),r()]);
    this.garden=garden();this.land=[this.far,this.mid,this.grove,this.ruins,this.grass,...this.garden];
  }
  update(t,cam,budget){
    const f=this.fog,e=this.glow,rain=this.rain;f.reset();e.reset();rain.reset();
    const dir=cam.aim.clone().sub(cam.eye).normalize(),right=V().crossVectors(dir,UP).normalize(),up=V().crossVectors(right,dir).normalize();
    const rightN=right.clone().multiplyScalar(.0028);
    for(const {p,size} of this.lights){
      const radius=size*(.55+.021*sin(12.38*t+p.x)),P=p.clone().addScaledVector(dir,-.19*size);
      billboard(e,P,right.clone().multiplyScalar(radius*1.58),up.clone().multiplyScalar(radius*1.5),[.97,.34,.069],GLOW,.31);
      billboard(e,P,right.clone().multiplyScalar(radius*.56),up.clone().multiplyScalar(radius*.54),[1,.42,.048],GLOW,.57);
    }
    for(let k=0;k<17;k++){
      const [a,b,c,d]=this.seeds[k],x=(a-.5)*41+sin(t*.07+d*TAU)*1.3,y=c*6-1,z=-7.8-b*12;
      billboard(f,V(x,y,z),right.clone().multiplyScalar(6.1+4.19*d),V(0,1.08+b*.87,0),[.39,.525,.58],MIST,.175,b,d);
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
        const p=V(x,6.56*h+.024,z),delta=.041+d*.05;
        const B=right.clone().multiplyScalar(cos(wave)*delta),A=up.clone().multiplyScalar(.44*delta);
        const tone=mul([.48,.086,.017],.71+d);
        f.tri(p.clone().sub(B),p.clone().add(A),p.clone().add(B),tone,LEAF,.88);
        f.tri(p.clone().sub(B),p.clone().sub(A),p.clone().add(B),tone,LEAF,.88);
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
