import {Matrix3} from 'three';
import {V,M,rot,axis,loc,PI,TAU,sin,cos,sqrt,abs,max,lerp,clamp,mul} from './math.js';

// Render classes stay numeric on the wire (four vec4 vertex attributes).
export const STONE=0,CLIFF=1,IRON=2,CLOTH=3,FLOOR=4,ARMOR=5,LEAF=6,LIGHT=7,WOOD=8,WATERFALL=9,FAR=10,CHARCOAL=11,BANNER=12,BROCADE=15;
export const GLOW=20,ARC=21,MIST=22,EMBER=23,CINDER=24,DROP=25,SHADE=26,RIPPLE=27;
export const STRIDE=16;
export class Mesh {
  constructor(name,dynamic=false){
    this.name=name;this.dynamic=dynamic;this.v=[];this.i=[];this.bone=0;
    this.transform=null;this.shade=1;
  }
  get n(){return this.v.length/STRIDE}
  reset(){this.v.length=this.i.length=0}
  vertex(p,n,c,m,u=0,v=0,ao=1,x=0,y=0){
    if(this.transform){p=p.clone().applyMatrix4(this.transform);n=n.clone().applyNormalMatrix(this.normalMatrix)}
    this.v.push(p.x,p.y,p.z,this.bone,n.x,n.y,n.z,m,c[0],c[1],c[2],ao*this.shade,u,v,x,y);
  }
  tri(a,b,c,col,m=0,ao=1,uvScale=.48,up=false){
    const j=this.n,normal=V().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize();
    if(up&&normal.y<0)normal.negate();
    for(let p of [a,b,c]){
      const uv=project(normal,p,uvScale);
      this.vertex(p,normal,col,m,uv[0],uv[1],ao);
    }
    this.i.push(j,j+1,j+2);
  }
  quad(a,b,c,d,col,m=0,ao=1,normal=null,uvScale=.5,x=0,y=0){
    const j=this.n;
    normal=normal||V().crossVectors(b.clone().sub(a),d.clone().sub(a)).normalize();
    for(let p of [a,b,c,d]){
      const [u,v]=project(normal,p,uvScale);
      this.vertex(p,normal,col,m,u,v,ao,x,y);
    }
    this.i.push(j,j+1,j+2,j,j+2,j+3);
  }
  card(a,b,c,d,col,m,alpha=1,x=0,y=0,normal=UP){
    const j=this.n;
    this.vertex(a,normal,col,m,0,0,alpha,x,y);
    this.vertex(b,normal,col,m,1,0,alpha,x,y);
    this.vertex(c,normal,col,m,1,1,alpha,x,y);
    this.vertex(d,normal,col,m,0,1,alpha,x,y);
    this.i.push(j,j+1,j+2,j,j+2,j+3);
  }
  pack(){return{vertices:new Float32Array(this.v),indices:new Uint32Array(this.i)}}
  seal(){
    this.data=this.pack();this.v.length=this.i.length=0;
    return this;
  }
  with(matrix,fn){
    const old=this.transform, prior=this.normalMatrix;
    this.transform=old?old.clone().multiply(matrix):matrix;
    this.normalMatrix=new Matrix3().getNormalMatrix(this.transform);
    try{fn(this)}finally{this.transform=old;this.normalMatrix=prior}
  }
}
export const UP=V(0,1,0),FRONT=V(0,0,1),RIGHT=V(1,0,0);
export function project(n,p,s){
  if(abs(n.y)>.68)return[p.x*s,p.z*s];
  return [(abs(n.x)>abs(n.z)?p.z:p.x)*s,p.y*s];
}
export function edges(g,ringA,ringB,c,m,shade=1,uv=.5,closed=true){
  let size=ringA.length;
  for(let i=0;i<size-(closed?0:1);i++){
    const j=(i+1)%size;
    g.quad(ringA[i],ringA[j],ringB[j],ringB[i],c,m,shade,null,uv);
  }
}
export function cap(g,pts,c,m=0,up=true,shade=1,uv=.5){
  let o=V();for(let p of pts)o.add(p);o.divideScalar(pts.length);
  for(let i=0;i<pts.length;i++){
    let a=pts[i],b=pts[(i+1)%pts.length];
    if(!up)[a,b]=[b,a];g.tri(o,a,b,c,m,shade,uv);
  }
}
// Closed clockwise-in-plan contours, stitched vertically. A profile may vary the rim point by point.
export function loft(g,rings,c,m=0,both=true,uv=.6,ao=1){
  for(let j=1;j<rings.length;j++)edges(g,rings[j-1],rings[j],c,m,ao,uv);
  if(both){cap(g,rings[0],c,m,false,ao*.82,uv);cap(g,rings[rings.length-1],c,m,true,ao,uv)}
}
export function oval(x,y,z,rx,rz,count=12,angle=0,shape=null){
  const out=[];
  for(let j=0;j<count;j++){let a=j/count*TAU+angle;
    const p=V(x+rx*sin(a),y,z+rz*cos(a));
    if(shape)shape(p,a,j);out.push(p);
  }return out;
}
export function oct(x,y,z,rx,rz,d=.19) {
  const u=rx*(1-d),v=rz*(1-d);
  return [[-u,rz],[u,rz],[rx,v],[rx,-v],[u,-rz],[-u,-rz],[-rx,-v],[-rx,v]].map(([a,b])=>V(x+a,y,z+b));
}
export function block(g,c,m,x,y,z,sx,sy,sz,cut=.15,bevel=.04){
  const rx=sx/2,rz=sz/2,b=Math.min(bevel,rx*.35,rz*.35,sy*.2);
  const p=(h,k=0)=>oct(x,y+h,z,rx-k,rz-k,cut);
  loft(g,b>0?[p(-sy/2,b),p(-sy/2+b),p(sy/2-b),p(sy/2,b)]:[p(-sy/2),p(sy/2)],c,m);
}
export function stroke(g,points,width,col,m=0,sides=5,closed=false,capEnds=false){
  const n=points.length,rings=[];let perp=V();
  for(let j=0;j<n;j++){
    const a=points[closed?(j+n-1)%n:max(j-1,0)],b=points[closed?(j+1)%n:Math.min(j+1,n-1)],f=b.clone().sub(a).normalize();
    if(!j)perp.crossVectors(f,abs(f.y)<.95?UP:RIGHT).normalize();
    const across=V().crossVectors(f,perp).normalize();
    perp.crossVectors(across,f).normalize();
    const r=typeof width==='function'?width(j/(n-1),j):width;
    const ring=[];for(let k=0;k<sides;k++){
      const a=k/sides*TAU;ring.push(points[j].clone().addScaledVector(perp,cos(a)*r).addScaledVector(across,sin(a)*r));
    }rings.push(ring);
  }
  if(closed)rings.push(rings[0]);
  for(let i=1;i<rings.length;i++)edges(g,rings[i-1],rings[i],col,m,1,1);
  if(!closed&&capEnds){
    cap(g,rings[0],col,m,false);cap(g,rings[n-1],col,m,true);
  }
}
export function curve(count,fn){return Array.from({length:count+1},(_,j)=>fn(j/count,j))}
export function circle(g,center,r,width,col,m,normal=UP,n=48,ratio=1){
  const q=axis(V(),normal);
  stroke(g,Array.from({length:n},(_,j)=>V(r*sin(j*TAU/n),0,r*ratio*cos(j*TAU/n)).applyQuaternion(q).add(center)),width,col,m,5,true);
}
// Sculpted embossed polygon in an arbitrary plane. A central ridge catches light on each bevel.
export function plate(g,outline,center,col,m=ARMOR,back=null,thickness=.014){
  const pts=outline.map(p=>p.isVector3?p:V(...p)),ctr=center.isVector3?center:V(...center);
  let n=V().crossVectors(pts[1].clone().sub(pts[0]),pts[2].clone().sub(pts[0])).normalize();
  const avg=pts.reduce((s,p)=>s.add(p),V()).divideScalar(pts.length);
  if(n.dot(ctr.clone().sub(avg))<0){n.negate();pts.reverse()}
  for(let i=0;i<pts.length;i++){
    let a=pts[i],b=pts[(i+1)%pts.length];
    if(V().crossVectors(a.clone().sub(ctr),b.clone().sub(ctr)).dot(n)<0)[a,b]=[b,a];
    g.tri(ctr,a,b,col,m,1,1.65);
  }
  if(thickness>0){
    const inner=pts.map(p=>p.clone().addScaledVector(n,-thickness));
    edges(g,inner,pts,back||mul(col,.66),m,1,1.4);
    for(let i=1;i<inner.length-1;i++)g.tri(inner[0],inner[i+1],inner[i],back||mul(col,.62),m,1,1.65);
  }
}
export function billboard(g,pos,right,up,col,m,opacity=1,x=0,y=0){
  const A=pos.clone().sub(right),B=pos.clone().add(right);
  g.card(A.clone().sub(up),B.clone().sub(up),B.add(up),A.add(up),col,m,opacity,x,y);
}
