import {V,M,loc,frame,sin,cos,PI,clamp,max,min,abs,lerp,mul,smooth} from './math.js';
import {Mesh,STRIDE,CLOTH,BROCADE,stroke,UP} from './mesh.js';
import {outfit,azure,deepBlue,crimson} from './wardrobe.js';
import {pose} from './pose.js';
import {dress,heroPalette} from './atelier.js';
import {sculptFace,poseFace} from './face.js';
import {browTransfer} from './brow-transfer.js';

// 32-matrix slices, indexed by the simulation's stable actor slot, shared across both graphics backends.
const place=(mat,x,y,z)=>V(x,y,z).applyMatrix4(mat);
// Weld only smooth textile creases. Metal folds and graphic ink ridges remain hard.
function brushSilk(g){
  const groups=new Map(),v=g.v;
  for(let i=0;i<v.length;i+=16){
    if(v[i+7]!==CLOTH&&v[i+7]!==BROCADE)continue;
    const key=v[i+3]+':'+Math.round(v[i]*1e5)+':'+Math.round(v[i+1]*1e5)+':'+Math.round(v[i+2]*1e5);
    let group=groups.get(key);if(!group)groups.set(key,group=[]);
    group.push(i);
  }
  const original=new Float32Array(v);
  for(const group of groups.values()){
    if(group.length<2)continue;
    for(const j of group){
      let x=0,y=0,z=0;
      for(const k of group){
        const d=original[j+4]*original[k+4]+original[j+5]*original[k+5]+original[j+6]*original[k+6];
        if(d<.32)continue;
        x+=original[k+4];y+=original[k+5];z+=original[k+6];
      }
      const l=Math.hypot(x,y,z);
      if(l>0){v[j+4]=x/l;v[j+5]=y/l;v[j+6]=z/l}
    }
  }
}
export function model(kind,id){
  const offset=id*32,g=new Mesh(kind+':'+id);
  outfit(g,kind,offset);brushSilk(g);
  if(kind==='hero'||kind==='ronin'){g.bone=offset+3;sculptFace(g,kind,browTransfer)}
  if(kind==='hero')dress(g,offset);
  return g.seal();
}
const profiles=[{length:.881,width:.048,offset:0},{length:.724,width:.043,offset:.89}];
class Tail {
  constructor(profile){this.profile=profile;this.nodes=[]}
  simulate(anchor,axis,depth,scale,t,dt,fast,red){
    const n=27,p=this.profile,length=p.length*scale*(red?.91:1),step=length/n;
    const target=(u)=>{
      const offset=p.offset;
      const wave=sin(t*2.63-u*6.4+1.13*offset),pull=cos(1.81*t-u*4.18+offset);
      const wind=sin(u*PI*2.76-1.61*t+.71*offset),near=sin(PI*u);
      const point=anchor.clone().addScaledVector(axis,u*length*(.744-.342*fast-.092*offset+.051*wind));
      point.addScaledVector(depth,length*(u*(.39+fast*.417+pull*.109+.1*offset)+.072*near));
      point.y+=length*(.072*near+u*(.112*wave-.403+fast*.461-.258*offset)
        +.048*u*sin(u*10.1-t*3.17)-.042*sin(u*PI*2.04));
      return point;
    };
    const fresh=!this.nodes.length||this.nodes[0].p.distanceToSquared(anchor)>.46||dt<0;
    if(fresh){
      // Start at rest with every span already its authored length. Without
      // this projection the first constraint pass injects a false gust.
      const knots=Array.from({length:n+1},(_,k)=>target(k/n));
      let point=anchor.clone();
      this.nodes=knots.map((p,k)=>{
        if(k)point=point.clone().addScaledVector(p.clone().sub(knots[k-1]).normalize(),step);
        return {p:point,old:point.clone()};
      });
    }
    const segments=this.nodes,count=max(1,Math.ceil(dt*90)),h=clamp(dt/count,0,1/60);
    for(let k=0;k<count;k++){
      segments[0].p.copy(anchor);
      for(let j=1;j<=n;j++){
        const {p,old}=segments[j],u=j/n,prev=p.clone();
        p.addScaledVector(p.clone().sub(old),Math.exp(-h*7.2));
        p.addScaledVector(target(u).sub(p),h*h*(124+104*(1-u)));
        old.copy(prev);
      }
      // Flexural resistance makes the silk bend instead of buckling into accordion folds.
      for(let rep=0;rep<3;rep++){
        for(let j=1;j<n;j++){
          const pt=segments[j].p,adj=segments[j-1].p.clone().lerp(segments[j+1].p,.5);
          pt.lerp(adj,.24);
        }
        for(let j=1;j<=n;j++){
          const a=segments[j-1].p,b=segments[j].p,delta=b.clone().sub(a);
          const d=max(.0001,delta.length());delta.multiplyScalar((d-step)/d);
          if(j>1)a.addScaledVector(delta,.4);
          b.addScaledVector(delta,j===1?-1:-.6);
        }
      }
    }
    if(fresh)for(const node of segments)node.old.copy(node.p);
  }
  write(g,t,scale,c,id,twinCut=false){
    const n=this.nodes.length-1,p=this.profile,cols=12;
    const curve=this.nodes.map((q,i,points)=>{
      if(i===0||i===n)return q.p;
      return points[max(0,i-2)].p.clone().addScaledVector(points[i-1].p,4)
        .addScaledVector(q.p,6).addScaledVector(points[i+1].p,4).add(points[min(n,i+2)].p).multiplyScalar(.0625);
    });
    const grid=[],start=g.n,fray=[.079,.024,.038,.001,.054,.011,.024,.018,.046,.013,.031,.009,.059];
    let grain=UP.clone();
    for(let j=0;j<=n;j++){
      const u=j/n,o=curve[j];
      const along=curve[min(n,j+1)].clone().sub(curve[max(0,j-1)]).normalize();
      if(abs(along.dot(grain))>.996)grain=V(0,0,1);
      if(abs(along.dot(grain))>.996)grain=V(1,0,0);
      const normal=V().crossVectors(along,grain).normalize();
      grain=V().crossVectors(normal,along).normalize();
      const shift=.56*sin(u*8.7-t*1.62+p.offset)+.38*u+.35*p.offset;
      const selvedge=grain.clone().applyAxisAngle(along,shift);
      normal.applyAxisAngle(along,shift);
      const w=p.width*scale*(.784+.274*sin(PI*u)-.411*u**4+.071*sin(u*11+t*2.72));
      // Blue scarf: two bias-cut silk ribbons, not a shared cape. Take all
      // width from inside the previous band. The neck roots and both moving
      // centerlines are unchanged; only the loose cross-sections are cut.
      const loose=twinCut?smooth(.106,.487,u):0,tip=twinCut?smooth(.579,1,u):0,long=p.offset===0;
      const narrow=1-(long?.208:.319)*loose-(long?.115:.168)*tip;
      const bias=(1-narrow)*(long?.63:-.66);
      const fold=1-.126*loose-.072*tip;
      const stations=[];
      for(let l=0;l<=cols;l++){
        const k=l/cols,s=2*k-1,roll=sin(8.7*s+4.3*u+shift);
        const crease=.0053*sin(3.15*s+u*4.39)+.0021*roll+.0038*s*s*cos(u*9.7+shift);
        const across=twinCut?w*(s*narrow+bias):s*w;
        const depth=twinCut?scale*(crease*fold):scale*crease;
        const v=o.clone().addScaledVector(selvedge,across).addScaledVector(normal,depth);
        v.addScaledVector(along,-scale*u**7*fray[l]);
        stations.push(v);
      }
      grid.push(stations);
    }
    for(let j=0;j<=n;j++)for(let l=0;l<=cols;l++){
      const A=grid[j][min(cols,l+1)].clone().sub(grid[j][max(0,l-1)]);
      const B=grid[min(n,j+1)][l].clone().sub(grid[max(0,j-1)][l]);
      const norm=A.cross(B).normalize(),end=j/n;
      const light=l===0||l===cols?1.34:.823+.198*sin(l*2.71+end*3.12)+.094*end;
      const tone=mul(c,light);
      // Positions here are already simulated in world space. No skin matrix
      // should transform them again; tex.w links hit flashes to their owner.
      g.vertex(grid[j][l],norm,tone,30,l/cols*.27,end*1.56,.97,0,id);
      if(j<n&&l<cols){
        const a=start+j*(cols+1)+l,b=a+cols+1;
        g.i.push(a,a+1,b+1,b+1,b,a);
      }
    }
  }
}
// The fiends share a rigid mesh; only the 32-matrix palette slice differs.
// On compact starts retain one body until its siblings actually enter.
function repeatFiend(first,id){
  const m=new Mesh('fiend:'+id),vertices=first.data.vertices.slice();
  for(let i=3;i<vertices.length;i+=STRIDE)vertices[i]+=(id-1)*32;
  m.data={vertices,indices:first.data.indices};
  return m;
}
export class Fighters {
  constructor(compact=false){
    this.compact=compact;
    this.models=new Map();this.fibers=new Mesh('moving scarf silk',true);this.multiple=new WeakMap();
    this.get('hero',0);
  }
  get(kind,id){
    const key=kind+':'+id;
    if(!this.models.has(key)){
      const first=this.compact&&kind==='fiend'&&id>1&&this.models.get('fiend:1');
      this.models.set(key,first?repeatFiend(first,id):model(kind,id));
    }
    return this.models.get(key);
  }
  retain(name,vertices,indices){
    if(this.models.has(name))return; // the synchronous fallback won the race
    const m=new Mesh(name);m.data={vertices,indices};
    this.models.set(name,m);
  }
  update(actors,buffer,t,dt,lobby,baseYaw=-.19){
    const components=[];this.fibers.reset();
    for(const a of actors){
      if(!a||a.dissolve>=.999)continue;
      const id=a.id,offset=id*32,human=a.kind==='hero'||a.kind==='ronin',red=a.kind==='ronin',scale=a.scale||1;
      const mats=pose(a,t,dt,a.kind==='hero'?lobby:0,baseYaw);
      const body=mats[2],head=mats[3],weapon=mats[16];
      let m=this.multiple.get(a);
      if(!m){
        m={tails:profiles.map(p=>new Tail(p)),swing:0,velocity:0,lastX:a.x,lastZ:a.z,lastT:t};
        this.multiple.set(a,m);
      }
      if(human){
        const speed=dt>0?Math.hypot(a.x-m.lastX,a.z-m.lastZ)/dt:0;
        const fast=clamp(speed/5.2);
        if(dt>0){
          let goal=.079*sin(t*2.54)+.092*fast+.028*sin(t*5.34);
          if(a.state==='skill'||a.state==='attack')goal+=.251*sin(a.phase*PI*1.21);
          const h=min(dt,.044);
          m.velocity+=(goal-m.swing)*72*h;m.velocity*=Math.exp(-h*8.7);
          m.swing=clamp(m.swing+m.velocity*h,-.38,.41);
        }
        m.lastX=a.x;m.lastZ=a.z;m.lastT=t;
        mats[17]=head.clone().multiply(frame(red?0:-.021,red?.081:.147,red?-.066:-.087,
          -.084*cos(t*1.51)-m.swing*.4,.145*sin(1.65*t)+m.swing*.46,m.swing));
        const faces=poseFace(a,t,head);
        for(let j=0;j<4;j++)mats[20+j]=faces[j]||head;
        const forward=V(0,0,-1).transformDirection(body),side=V(1,0,0).transformDirection(body);
        const origin=place(body,red?.027:.067,.446,-.102);
        m.tails.forEach((tail,k)=>{
          const o=origin.clone();o.y-=.034*k;
          if(dt>0||!tail.nodes.length)tail.simulate(o,side,forward,scale,t,dt,fast,red);
          if((a.dissolve||0)<.41)tail.write(this.fibers,t,scale,red?crimson:azure,id,a.kind==='hero');
        });
      }
      const palette=a.kind==='hero'?heroPalette(mats,a,t,dt):mats;
      for(let j=1;j<palette.length;j++)if(palette[j])palette[j].toArray(buffer,(j+offset)*16);
      a.blade={root:place(weapon,0,.143,0),tip:place(weapon,.045,1.14,0)};
      a.feet=[12,15].map(j=>place(mats[j],0,-.104,.032));
      a.soles=[12,15].map(j=>[place(mats[j],0,-.104,-.062),place(mats[j],0,-.104,.168)]);
      components.push(this.get(a.kind,a.id));
    }
    if(this.fibers.i.length)components.push(this.fibers);
    return components;
  }
}
