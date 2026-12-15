import {V,M,loc,frame,sin,cos,PI,clamp,max,min,abs,lerp,mul} from './math.js';
import {Mesh,CLOTH,BROCADE,stroke,UP} from './mesh.js';
import {outfit,azure,deepBlue,crimson} from './wardrobe.js';
import {pose} from './pose.js';
import {dress,heroPalette} from './atelier.js';
import {sculptFace,poseFace} from './face.js';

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
function model(kind,id){
  const offset=id*32,g=new Mesh(kind+':'+id);
  outfit(g,kind,offset);brushSilk(g);
  if(kind==='hero'||kind==='ronin'){g.bone=offset+3;sculptFace(g,kind)}
  if(kind==='hero')dress(g,offset);
  return g.seal();
}
const profiles=[{length:1.14,width:.049,offset:0},{length:.926,width:.042,offset:.89}];
class Tail {
  constructor(profile){this.profile=profile;this.nodes=[]}
  simulate(anchor,axis,depth,scale,t,dt,fast,red){
    const n=22,p=this.profile,length=p.length*scale*(red?.72:1),step=length/n;
    const target=(u)=>{
      const offset=p.offset;
      const wave=sin(t*2.87-u*6.15+.86*offset),pull=cos(1.87*t-u*3.71+offset);
      const point=anchor.clone().addScaledVector(axis,u*length*(.91-.31*fast));
      point.addScaledVector(depth,length*u*(.26+fast*.59+pull*.21+offset*.129));
      point.y+=length*(.065*sin(PI*u)+u*(.106*wave-.355+fast*.32-.213*offset)+u*.037*sin(u*8.7-t*3.76));
      return point;
    };
    if(!this.nodes.length||this.nodes[0].p.distanceToSquared(anchor)>.46||dt<0){
      this.nodes=Array.from({length:n+1},(_,k)=>{const pt=target(k/n);return{p:pt,old:pt.clone()}});
    }
    const segments=this.nodes,count=max(1,Math.ceil(dt*90)),h=clamp(dt/count,0,1/60);
    for(let k=0;k<count;k++){
      segments[0].p.copy(anchor);
      for(let j=1;j<=n;j++){
        const {p,old}=segments[j],u=j/n,prev=p.clone();
        p.addScaledVector(p.clone().sub(old),Math.exp(-h*7.2));
        p.addScaledVector(target(u).sub(p),h*h*(96+90*(1-u)));
        old.copy(prev);
      }
      // Flexural resistance makes the silk bend instead of buckling into accordion folds.
      for(let rep=0;rep<3;rep++){
        for(let j=1;j<n;j++){
          const pt=segments[j].p,adj=segments[j-1].p.clone().lerp(segments[j+1].p,.5);
          pt.lerp(adj,.36);
        }
        for(let j=1;j<=n;j++){
          const a=segments[j-1].p,b=segments[j].p,delta=b.clone().sub(a);
          const d=max(.0001,delta.length());delta.multiplyScalar((d-step)/d);
          if(j>1)a.addScaledVector(delta,.4);
          b.addScaledVector(delta,j===1?-1:-.6);
        }
      }
    }
  }
  write(g,t,scale,c){
    const n=this.nodes.length-1,p=this.profile;
    const curve=this.nodes.map((q,i,points)=>{
      if(i===0||i===n)return q.p;
      return points[max(0,i-2)].p.clone().addScaledVector(points[i-1].p,4)
        .addScaledVector(q.p,6).addScaledVector(points[i+1].p,4).add(points[min(n,i+2)].p).multiplyScalar(.0625);
    });
    let previous=null;
    for(let j=0;j<=n;j++){
      const u=j/n,o=curve[j];
      const tang=curve[min(n,j+1)].clone().sub(curve[max(0,j-1)]).normalize();
      const across=V().crossVectors(tang,UP).normalize();
      const normal=V().crossVectors(across,tang).normalize();
      normal.applyAxisAngle(tang,.65*sin(u*5.3-t*1.64+p.offset)+.35*u);
      const w=p.width*scale*(1.0-.37*u-.36*u**5+.071*sin(u*11+t*2.72));
      const stations=[];
      for(let l=0;l<7;l++){
        const s=l/3-1;
        const v=o.clone().addScaledVector(normal,s*w).addScaledVector(across,.0052*sin(s*3.12+u*4.7));
        if(j===n)v.addScaledVector(tang,-.028*(l%2)-.012*s*s);
        stations.push(v);
      }
      if(previous)for(let l=0;l<6;l++){
        const tone=l===0||l===5?mul(c,1.37):mul(c,1.12+.126*sin(l*3.12+t));
        g.quad(previous[l],previous[l+1],stations[l+1],stations[l],tone,CLOTH,1,null,3.5);
      }
      previous=stations;
    }
  }
}
export class Fighters {
  constructor(){
    this.models=new Map();this.fibers=new Mesh('moving scarf silk',true);this.multiple=new WeakMap();
    this.get('hero',0);
  }
  get(kind,id){
    const key=kind+':'+id;
    if(!this.models.has(key))this.models.set(key,model(kind,id));
    return this.models.get(key);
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
          if((a.dissolve||0)<.41)tail.write(this.fibers,t,scale,red?crimson:azure);
        });
      }
      const palette=a.kind==='hero'?heroPalette(mats):mats;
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
