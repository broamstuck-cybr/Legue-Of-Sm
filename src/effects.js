import { V, PI, TAU, sin, cos, min, max, abs, clamp, smooth, rng } from './math.js';
import { Mesh, UP, ARC, GLOW, MIST, EMBER, CINDER, RIPPLE } from './mesh.js';

// Scene-linear radiance. Friendly VFX stay in the steel/cyan family; vermilion is a warning,
// not a cycling colour. These batches go through depth testing, the mirror and ACES, not HTML.
const ICE=[.055,1.38,2.08], HOT=[.89,2.86,3.04], TIDE=[.018,.48,.83];
const RED=[2.62,.136,.042], COAL=[.071,.047,.032], ASH=[.029,.03,.037];
const COALS=[3.24,.64,.097], WATER=[.33,.65,.76];
const SWEEP_LIMIT=16, MOTES=256, TRAIL_SAMPLES=18, TRAIL_LIFE=.123;
const boundary=.016; // high enough to clear the raised bronze inlay on the shrine
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);

// Keep the launcher's contact on the armor, not across both bodies.
// The light flag selects a localized material response, not damage class:
// W still has its heavy spark, sweep, hitstop, sound and camera pulse.
export function impactProfile(e,time){
  const cut=!e.heavy&&(e.move==='attack1'||e.move==='attack2'||e.move==='air1');
  const launcher=!!e.heavy&&e.move==='w';
  const light=e.type==='hit'&&!e.guarded&&(cut||launcher);
  return {time,strength:e.guarded?.38:1,light,launcher:light&&launcher};
}

// Keep bounded, reusing entries on the next event. A stopped clock never advances a pool.
class Pool {
  constructor(capacity){
    this.items=Array.from({length:capacity},()=>({life:0,born:0}));
    this.cursor=0;
  }
  take(now,life){
    const a=this.items[this.cursor];this.cursor=(this.cursor+1)%this.items.length;
    a.born=now;a.life=life;return a;
  }
  clear(){this.cursor=0;for(const a of this.items)a.life=0}
}

function segment(g,j){
  g.i.push(j-2,j-1,j,j,j-1,j+1);
}

// A common cross-section for all attacks. Each station is shared by the adjoining triangles.
// Its outward vector is transported along the authored path rather than a fixed screen axis.
function edge(g,p,n,width,opacity,color,steel,join){
  const j=g.n,m=steel?ARC:GLOW;
  const x=p.x,y=p.y,z=p.z,dx=n.x*width,dy=n.y*width,dz=n.z*width;
  p.set(x-dx,max(boundary,y-dy),z-dz);
  g.vertex(p,UP,color,m,.5,0,opacity);
  p.set(x+dx,max(boundary,y+dy),z+dz);
  g.vertex(p,UP,color,m,.5,1,opacity);
  p.set(x,y,z);
  if(join)segment(g,j);
}


// Each accent is an authored world-space cubic, mirrored about the facing.
// Near edges pass the target, not the whole player. Most of the energy sits
// *behind* the actor until the final hook sweeps back across the wet course.
// Coordinates are local metres, not screen-aligned streak endpoints.
const ink=[
  [[-3.74,2.31,.55],[-1.48,2.58,-1.35],[1.81,-.41,-.45],[3.88,.51,1.72]],
  [[-3.81,-.48,.41],[-.61,-.11,-.73],[1.28,2.67,-.33],[3.87,1.67,1.13]],
  [[-3.86,1.57,-.84],[-.45,2.09,-1.85],[4.99,1.39,-.45],[2.54,-.49,1.88]],
  [[-3.14,-.32,1.23],[-1.99,.58,-.73],[1.36,2.54,-1.12],[3.79,1.68,.85]],
  [[-3.4,2.84,.23],[-1.87,2.43,-1.35],[1.87,-.89,.43],[3.81,.54,1.06]]
];
function strokeR(p,n,a,s,offset){
  const [A,B,C,D]=ink[(a.serial-1)%ink.length];
  const q=1-s,k0=q*q*q,k1=3*q*q*s,k2=3*q*s*s,k3=s*s*s;
  const dx=q*q*(B[0]-A[0])+2*q*s*(C[0]-B[0])+s*s*(D[0]-C[0]);
  const dy=q*q*(B[1]-A[1])+2*q*s*(C[1]-B[1])+s*s*(D[1]-C[1]);
  n.set(-a.dir*dy,dx,.11).normalize();
  const lift=a.serial===2||a.serial===3||a.serial===4?max(.61,a.y):a.y;
  p.set(a.x+a.dir*(k0*A[0]+k1*B[0]+k2*C[0]+k3*D[0]),
    lift,a.z+k0*A[2]+k1*B[2]+k2*C[2]+k3*D[2]);
  p.y+=k0*A[1]+k1*B[1]+k2*C[1]+k3*D[1];
  p.addScaledVector(n,offset);
}

// Differentiate in simulation time; zero at a true reversal and cap against
// both neighbouring chords so a fast handover cannot overshoot or form loops.
function trailSlope(out,old,key,now,next){
  const a=old?.[key],b=now[key],c=next?.[key],time=now.time;
  if(!a)return out.copy(c).sub(b).multiplyScalar(1/(next.time-time));
  if(!c)return out.copy(b).sub(a).multiplyScalar(1/(time-old.time));
  out.copy(c).sub(a).multiplyScalar(1/(next.time-old.time));
  const l=b.distanceTo(a)/(time-old.time),r=b.distanceTo(c)/(next.time-time);
  const x=out.x,y=out.y,z=out.z;
  if(x*(b.x-a.x)+y*(b.y-a.y)+z*(b.z-a.z)<=0||x*(c.x-b.x)+y*(c.y-b.y)+z*(c.z-b.z)<=0)
    return out.set(0,0,0);
  return out.clampLength(0,1.65*min(l,r));
}

function trailPoint(out,a,b,key,u,step){
  const u2=u*u,u3=u2*u;
  return out.copy(a[key]).multiplyScalar(1+2*u3-3*u2)
    .addScaledVector(a[key+'Velocity'],step*(u3-2*u2+u))
    .addScaledVector(b[key],3*u2-2*u3)
    .addScaledVector(b[key+'Velocity'],step*(u3-u2));
}

export class Effects {
  constructor(){
    this.fx=new Mesh('Ink cut · blade and sparks',true);
    this.mist=new Mesh('Soot · airborne lacquer',true);
    this.reflected=this.fx;  // same immutable-for-frame mesh; one upload, two passes
    this.hit={x:0,y:0,z:0,energy:0};
    this.right=V();this.up=V();this.view=V();this.tmp=V();this.norm=V();this.trailRoot=V();
    this.sweeps=new Pool(SWEEP_LIMIT);this.bursts=new Pool(24);this.motes=new Pool(MOTES);
    this.blades=Array.from({length:8},()=>({count:0,index:0,
      samples:Array.from({length:TRAIL_SAMPLES},()=>({root:V(),tip:V(),rootVelocity:V(),tipVelocity:V(),time:0}))}));
    this.clear();
  }
  clear(){
    this.time=0;this.quality=1;this.rand=rng(0x15c0ffe);
    this.sweeps.clear();this.bursts.clear();this.motes.clear();
    for(const b of this.blades){b.count=0;b.index=0;b.lastMove='';b.cut=-1;b.serial=0}
    this.fx.reset();this.mist.reset();this.hit.energy=0;
  }
  emit(e){
    if(!finitePoint(e))return;
    const type=e.type,dir=e.dir<0?-1:1,now=this.time,r=this.rand;
    const id=e.actorId??0,move=e.move||'attack1',heavy=!!e.heavy;
    const blade=this.blades[id];
    if(type==='swing'){
      const a=this.sweeps.take(now,move==='e'?.265:move==='r'?.247:heavy?.296:.218);
      if(blade){
        if(now-blade.cut>.37||blade.lastMove!==move)blade.serial=0;
        blade.lastMove=move;blade.cut=now;blade.serial++;
      }
      Object.assign(a,{x:e.x,y:e.y,z:e.z,dir,heavy,id,move,serial:blade?.serial||1});
      return;
    }
    const impact=type==='hit'||type==='hurt',death=type==='death';
    const step=type==='jump'||type==='land'||type==='dodge';
    const prime=type==='skill'||type==='ultimate';
    if(!impact&&!step&&!death&&!prime)return;
    if(step&&e.y>.08)return; // an aerial evade does not kick up water
    const hurt=type==='hurt';
    if(impact||step){
      const s=this.bursts.take(now,impact?(heavy?.216:.152):.405);
      Object.assign(s,{x:e.x,y:e.y,z:e.z,dir,impact,hurt,heavy,type});
    }
    const count=Math.round((death?54:impact?(heavy?25:15):step?10:type==='ultimate'?20:8)*this.quality);
    for(let i=0;i<count;i++){
      const phi=r(0,TAU),angle=phi+(i%2?0:-.26);
      const t=this.motes.take(now,death?r(.49,1.17):impact?r(.105,.39):r(.155,.33));
      const speed=r(1.1,heavy?7.8:5.9);
      t.x=e.x;t.y=e.y;t.z=e.z;t.seed=phi;
      if(death){
        // Fine rotating soot leaves, shedding progressively across the dissolving silhouette.
        const h=r(.16,1.88);
        t.born+=r(0,.37);t.x+=r(-.25,.25);t.y+=h;t.z+=r(-.205,.205);
        t.kind=i%4===0?'coal':'ash';t.color=i%4===0?COALS:i%2?ASH:COAL;
        t.vx=r(-.84,.84)+dir*.49;t.vy=r(.29,1.86);t.vz=r(-.8,.8);
        t.size=r(.012,.045);t.gravity=-.28;
      }else if(impact){
        t.kind='spark';t.color=hurt?RED:(i%3?ICE:HOT);
        t.vx=dir*speed*(cos(angle)*.77+.54);t.vy=sin(angle)*speed*.95+.58;
        t.vz=r(-1.9,1.9);t.size=r(.008,.024);t.gravity=10.9;
      }else if(step){
        t.kind='water';t.color=WATER;t.y=boundary+.018;t.size=r(.006,.016);
        t.vx=cos(phi)*speed*.42-(type==='dodge'?dir*1.8:0);
        t.vy=r(.4,1.72);t.vz=sin(phi)*speed*.33;t.gravity=14;
      }else{
        t.kind='prime';t.color=ICE;t.size=r(.006,.016);
        t.x+=cos(phi)*.57;t.y+=r(.19,1.27);t.z+=sin(phi)*.57;
        t.vx=-cos(phi)*2;t.vz=-sin(phi)*2;t.vy=r(.42,2.6);t.gravity=0;
      }
    }
  }
  // A soft spot or a velocity streak, constructed in the camera's right/up frame.
  spot(x,y,z,w,h,c,a,m=GLOW,angle=0,g=this.fx){
    if(a<.003)return;
    const ca=cos(angle),sa=sin(angle),j=g.n,p=this.tmp;
    for(let k=0;k<4;k++){
      const u=k===1||k===2?1:0,v=k>=2?1:0;
      const rw=(u*2-1)*w,rh=(v*2-1)*h;
      p.set(x,y,z).addScaledVector(this.right,rw*ca-rh*sa).addScaledVector(this.up,rw*sa+rh*ca);
      g.vertex(p,UP,c,m,u,v,a);
    }
    g.i.push(j,j+1,j+2,j,j+2,j+3);
  }
  // The centre of each stroke advances rapidly, then the tail catches up. Its first exposure
  // is already readable if the combat clock freezes at the very instant of contact.
  sweep(a,t){
    const g=this.fx,p=this.tmp,n=this.norm,m=a.move,d=a.dir,enemy=a.id!==0;
    const spin=m==='e'||m==='attack3',burst=m==='r',dash=m==='q',launch=m==='w';
    const rise=launch||m==='attack2'||m==='air2';
    const power=burst||a.heavy, color=enemy?RED:ICE;
    const initial=burst?.72:dash?.40:.53;
    const front=initial+(1-initial)*smooth(0,.54,t),back=.93*smooth(.15,1,t);
    const alpha=(1-smooth(.36,1,t))*(enemy?.76:power?.9:.77);
    const segments=Math.round((spin?38:burst?34:24)*(.64+.36*this.quality));
    const trails=this.quality>.54&&!enemy?2:1;
    for(let strand=0;strand<trails;strand++){
      for(let j=0;j<=segments;j++){
        const u=j/segments,s=back+(front-back)*u;
        const taper=sin(PI*u)**.69,plume=.44+.56*u;
        const offset=strand?(.055+.09*taper):0;
        if(spin){
          const theta=(m==='e'?5.63:3.78)*(s-.5)+(a.serial-1)*1.82;
          const l=(m==='e'?2.55:enemy&&power?2.48:2.16)+offset;
          p.set(a.x+d*l*cos(theta),a.y+.87-.48*sin(theta)+.16*cos(theta*2),a.z+l*sin(theta)*.7);
          n.set(d*cos(theta),.64+.22*sin(theta),sin(theta)*.7).normalize();
        }else if(dash){
          p.set(a.x+d*(-.54+s*(2.17+2.9*front)),a.y+.615+s*.55+sin(PI*s)*.127+offset,a.z+.19+.26*sin(PI*s));
          n.set(-.14*d,1,.05);
        }else if(burst){
          strokeR(p,n,a,s,offset*(.43+.57*sin(PI*s)));
        }else{
          const angle=rise?(-1.39+2.64*s):(1.35-2.59*s);
          const height=launch?1.16:.91,width=(launch?2:enemy?1.7:1.9);
          p.set(a.x+d*(.145+(width+offset)*cos(angle)),a.y+(launch?1.23:1.026)+(height+offset)*sin(angle),
            a.z+.08+.61*sin(s*PI));
          n.set(d*cos(angle),sin(angle),.26).normalize();
        }
        const brush=burst?(a.serial===5?.168:.116):power?.195:dash?.111:.144;
        const width=(strand?.013:brush)*(1-t*.55)*taper*plume;
        edge(g,p,n,max(.0005,width),alpha*(strand?.51:1)*taper*plume,strand?HOT:color,!enemy&&!strand,j);
      }
    }
  }
  // The live blade drives a second, narrower trail. World-space samples stay fixed when
  // the actor moves, with a short lifetime independent of framerate. No queue churn.
  blade(a){
    const b=this.blades[a.id];if(!b)return;
    const alive=a.state!=='dead',tool=a.blade;
    if(!alive||!finitePoint(tool?.root)||!finitePoint(tool?.tip)){b.count=0;return}
    const tip=tool.tip,root=tool.root,hero=a.id===0;
    const attack=a.state==='attack'||a.state==='skill';
    const active=attack&&(this.time-b.cut<.151||a.phase>.12&&a.phase<.48);
    const glow=hero?ICE:RED;
    if(hero||active||a.state==='windup'){
      const pulse=.5+.5*sin(this.time*2.78);
      this.spot(tip.x,tip.y,tip.z,.091,.091,glow,active?.49:.056+.052*pulse);
      if(hero)this.spot(root.x,root.y,root.z,.122,.122,TIDE,.093+.065*pulse);
    }
    const at=i=>b.samples[(b.index-i+TRAIL_SAMPLES)%TRAIL_SAMPLES];
    while(b.count&&this.time-at(b.count-1).time>TRAIL_LIFE)b.count--;
    if(active){
      if(b.count&&at(0).tip.distanceToSquared(tip)>6.25)b.count=0;
      if(!b.count||this.time>at(0).time){
        b.index=(b.index+1)%TRAIL_SAMPLES;b.count=min(b.count+1,TRAIL_SAMPLES);
        const v=at(0);v.tip.copy(tip);v.root.copy(root);v.time=this.time;
      }
    }
    if(b.count<2)return;
    const p=this.tmp,n=this.norm;
    if(hero&&(a.move==='attack2'||b.lastMove==='attack2')){
      // Resample only attack2's blade history. Retain original time, sample
      // anchors, color and reflected geometry, without waiting for another pose.
      for(let j=b.count-1;j>=0;j--){
        const v=at(j),old=j+1<b.count?at(j+1):null,next=j?at(j-1):null;
        trailSlope(v.rootVelocity,old,'root',v,next);
        trailSlope(v.tipVelocity,old,'tip',v,next);
      }
      const steps=this.quality>.75?5:3,r=this.trailRoot;
      for(let j=b.count-1;j>=0;j--){
        const v=at(j),next=j?at(j-1):null;
        const span=next?next.time-v.time:0;
        for(let i=0;i<(next?steps:1);i++){
          const u=i/steps,life=clamp(1-(this.time-v.time-span*u)/TRAIL_LIFE);
          if(i){
            trailPoint(p,v,next,'tip',u,span);
            trailPoint(r,v,next,'root',u,span);
          }else{p.copy(v.tip);r.copy(v.root)}
          n.copy(p).sub(r);
          const thickness=.18*life;
          p.addScaledVector(n,-thickness);
          edge(this.fx,p,n,thickness,.61*life*life,glow,hero,i||j!==b.count-1);
        }
      }
      return;
    }
    for(let j=b.count-1;j>=0;j--){
      const v=at(j),life=clamp(1-(this.time-v.time)/TRAIL_LIFE);
      n.copy(v.tip).sub(v.root);
      const thickness=.18*life;
      p.copy(v.tip).addScaledVector(n,-thickness);
      edge(this.fx,p,n,thickness,.61*life*life,glow,hero,j!==b.count-1);
    }
  }
  tell(a){
    const p=this.tmp,n=this.norm,phase=clamp(a.phase),d=a.facing<0?-1:1;
    const s=a.scale||1,k=smooth(.62,1,phase),aura=.22+.58*phase;
    const y=max(boundary,a.y+.029);
    // Open front-facing fan; negative space at the rear conveys the attack direction.
    for(let j=0;j<=24;j++){
      const phi=(j/24-.5)*(1.68-.81*k),size=(1.87-.33*phase)*s;
      n.set(d*cos(phi),0,sin(phi));
      p.set(a.x+n.x*size,y,a.z+n.z*size);
      edge(this.fx,p,n,.023+.025*k,aura*sin(PI*j/24)**.5,RED,false,j);
    }
    const tip=a.blade?.tip;
    const x=tip?.x??a.x+d*.21,Y=tip?.y??a.y+1.49*s,z=tip?.z??a.z+.17;
    this.spot(x,Y,z,.155+k*.18,.155+k*.18,RED,.31+.54*k);
    if(k>0)this.spot(x,Y,z,.17+.28*k,.024,RED,k,GLOW,.05*d);
  }
  burst(a,t){
    if(a.impact){
      const strength=(a.heavy?1.28:1)*(1-t)**2,c=a.hurt?RED:HOT;
      // Offset the glint just beyond the struck surface, not behind the victim's torso.
      const x=a.x-this.view.x*.29,y=a.y-this.view.y*.29,z=a.z-this.view.z*.29;
      this.spot(x,y,z,.43,.43,c,.41*strength);
      this.spot(x,y,z,(.59+.24*t)*strength,.033,c,.93*strength,GLOW,a.dir*.34);
      this.spot(x,y,z,.27*strength,.021,c,.68*strength,GLOW,a.dir*2.02);
      if(!a.hurt&&strength>this.hit.energy)Object.assign(this.hit,{x:a.x,y:a.y,z:a.z,energy:strength});
    }else{
      const radius=(.14+.64*(1-(1-t)**2))*(a.type==='land'?1.15:.76);
      const x=a.x,z=a.z,y=boundary;
      this.fx.card(V(x-radius,y,z-radius),V(x+radius,y,z-radius),V(x+radius,y,z+radius),V(x-radius,y,z+radius),WATER,RIPPLE,.42*(1-t)**2);
    }
  }
  mote(a,age){
    const t=age/a.life,u=1-t;
    const x=a.x+a.vx*age,y=a.y+a.vy*age-.5*a.gravity*age*age,z=a.z+a.vz*age;
    if(y<boundary)return;
    const w=a.size;
    if(a.kind==='ash'||a.kind==='coal'){
      const px=x+.087*sin(a.seed+age*7.3),angle=age*8.5+a.seed;
      if(a.kind==='ash'){
        this.spot(px,y,z,w*(.21+.79*abs(cos(angle))),w*1.45,a.color,.83*u,EMBER,angle,this.mist);
        if(a.seed<.81)this.spot(px,y,z,.24,.32,ASH,.22*u,MIST,angle,this.mist);
      }else this.spot(px,y,z,w,w,COALS,.62*u,EMBER);
      return;
    }
    const vx=a.vx,vy=a.vy-a.gravity*age,vz=a.vz;
    const dx=vx*this.right.x+vy*this.right.y+vz*this.right.z;
    const dy=vx*this.up.x+vy*this.up.y+vz*this.up.z;
    const size=(a.kind==='spark'?.02:.011)*min(7,Math.hypot(dx,dy))*u;
    // The CINDER shader's v=0 is bright: it belongs at the head of the stroke.
    this.spot(x,y,z,w*(.45+.55*u),w+size,a.color,u**1.48,CINDER,Math.atan2(dx,-dy));
    if(a.kind==='spark'&&a.seed<2.5)this.spot(x,y,z,w*3.55,w*3.55,a.color,.31*u,GLOW);
  }
  update(dt,cam,actors,quality=1){
    this.time+=Number.isFinite(dt)?max(0,dt):0;
    this.quality=clamp(quality,.48,1);this.hit.energy=0;this.fx.reset();this.mist.reset();
    this.view.copy(cam.aim).sub(cam.eye).normalize();
    this.right.crossVectors(this.view,UP);
    if(this.right.lengthSq()<1e-8)this.right.set(1,0,0);else this.right.normalize();
    this.up.crossVectors(this.right,this.view).normalize();
    for(const actor of actors){
      if(!actor)continue;
      this.blade(actor);
      if(actor.id!==0&&actor.state==='windup')this.tell(actor);
    }
    for(const a of this.sweeps.items){const age=this.time-a.born;if(age>=0&&age<a.life)this.sweep(a,age/a.life)}
    for(const a of this.bursts.items){const age=this.time-a.born;if(age>=0&&age<a.life)this.burst(a,age/a.life)}
    for(const a of this.motes.items){const age=this.time-a.born;if(age>=0&&age<a.life)this.mote(a,age)}
  }
}
