import {V,sin,cos,PI,clamp,lerp,smooth,damp,min,max,abs} from './math.js';
export const FILM=12.4, YAW=-.125;
const mix=(a,b,t)=>({eye:a.eye.clone().lerp(b.eye,t),aim:a.aim.clone().lerp(b.aim,t),fov:lerp(a.fov,b.fov,t)});
function shot(x,y,z,tx,ty,tz,fov){return{eye:V(x,y,z),aim:V(tx,ty,tz),fov}}
const ease=t=>lerp(t,smooth(0,1,t),.55);

// One continuous stride and weight shift, timed to the reflection shot before the establishing cut.
export function entrance(hero,t){
  const ramp=.245,stop=1.89;
  const displacement=u=>u<ramp?u*u/(2*ramp):u<stop-ramp?u-ramp/2:stop-ramp-(stop-u)**2/(2*ramp);
  const at=clamp(t,0,stop),d=1.43*(displacement(at)-stop+ramp);
  hero.x=sin(YAW)*d;hero.z=cos(YAW)*d;
  hero.state=t>0&&t<stop?'run':'idle';
  hero.phase=t<stop?(t*1.56)%1:(t-stop)*.47%1;
}

function trailer(t,aspect,end){
  const narrow=smooth(1.24,.55,aspect);
  if(t<2.7){
    const u=ease(t/2.7),z=lerp(-1.6,.37,u);
    return mix(shot(-2.16,.39,2.05,.02,.08,z,33+12*narrow),
      shot(-.79,.356,2.13,-.21,.196,z,36+10*narrow),u);
  }
  if(t<6.5){
    const u=ease((t-2.7)/3.8);
    return mix(shot(-4.4,3.29,7.23,.6,1.95,-1.3,47+7*narrow),
      shot(-1.41,1.68,5.25,.34,1.39,-.46,41+6*narrow),u);
  }
  if(t<9.15){
    const u=ease((t-6.5)/2.65);
    return mix(shot(.81,1.42,1.28,.015,1.575,0,31+9*narrow),
      shot(.16,1.718,1.159,-.042,1.706,0,30+12*narrow),u);
  }
  const u=(t-9.15)/(FILM-9.15);
  return mix(shot(-1.68,1.16,5.05,-.78*(1-narrow),1.044,0,34+14*narrow),end,1-(1-u)**2);
}
export class Camera {
  constructor(){this.reset()}
  reset(){
    this.yaw=this.pitch=0;this.zoom=1;this.shake=0;this.punch=0;
    this.trackX=this.trackZ=this.trackY=0;this.heading=0;this.pan=V();this.auto=0;
    this.transition=null;this.photo=null;this.idle=0;
  }
  begin(seconds){
    this.transition=this.current&&seconds?{from:this.current,time:0,seconds}:null;
    this.yaw=this.pitch=0;this.zoom=1;this.pan.set(0,0,0);this.photo=null;this.idle=0;
  }
  freeze(){
    const {eye,aim,fov}=this.current,d=eye.clone().sub(aim);
    this.photo={yaw:Math.atan2(d.x,d.z),pitch:Math.asin(d.y/d.length()),aim:aim.clone(),radius:d.length(),fov};
  }
  orbit(dx,dy,pan=false){
    this.idle=-5;
    if(this.photo){
      const p=this.photo;
      if(pan){
        p.aim.x=clamp(p.aim.x-dx*cos(p.yaw)*p.radius*.24,-17,17);
        p.aim.z=clamp(p.aim.z+dx*sin(p.yaw)*p.radius*.24,-6,6);
        p.aim.y=clamp(p.aim.y+dy*p.radius*.27,.14,7);
      }else{
        p.yaw-=dx;p.pitch=clamp(p.pitch+dy,-.92,1.19);
      }
    }else{this.yaw-=dx;this.pitch=clamp(this.pitch+dy,-.31,.69)}
  }
  dolly(d){
    if(this.photo)this.photo.radius=clamp(this.photo.radius*Math.exp(d),.72,14.5);
    else this.zoom=clamp(this.zoom*Math.exp(d),.235,1.68);
  }
  impact(e){
    this.shake=max(this.shake,e.heavy?.079:.028);
    this.punch=max(this.punch,e.heavy?.074:.016);
  }
  sample(dt,{mode,showcase,reduced,t,aspect,hero,actors,wave,clock}){
    const narrow=smooth(1.26,.62,aspect);
    const orbit=(aim,r,angle,pitch,fov)=>{
      const eye=aim.clone().add(V(r*sin(angle)*cos(pitch),r*sin(pitch),r*cos(pitch)*cos(angle)));
      eye.y=max(.116,eye.y);return{eye,aim,fov};
    };
    if(mode==='photo'&&this.photo){
      const p=this.photo;
      return orbit(p.aim,p.radius,p.yaw,p.pitch,p.fov);
    }
    if(!['intro','lobby','preview','battle'].includes(mode)&&this.current)return this.current;
    this.idle+=dt;
    let cam;
    if(mode==='battle'){
      const x=hero.x,z=hero.z,v=clamp(hero.vx,-5,5);
      const lead=.36*hero.facing+v*.095;
      this.trackX=damp(this.trackX,clamp(x+lead,-13.67,13.67),7.8,dt);
      this.trackZ=damp(this.trackZ,z*.56,5.7,dt);
      let apex=hero.y+2.14;
      for(const a of actors){
        if(a.dissolve>.45||abs(a.x-x)>4.53)continue;
        apex=max(apex,a.y+2.15*a.scale+max(0,a.vy*.055));
      }
      const rise=max(0,apex-2.93);
      const targetY=max(hero.y*.51,rise*.65);
      this.trackY=damp(this.trackY,targetY,targetY>this.trackY?13:6.6,dt);
      this.heading=damp(this.heading,clamp(-x*.008+v*.008,-.115,.115),3.7,dt);
      const aim=V(this.trackX,1.04+this.trackY,this.trackZ);
      const distance=(6.65+narrow*3.22+(wave===3?.57:0)+this.trackY*.83+max(0,z-this.trackZ)*.76)*(1-(reduced?0:this.punch));
      cam=orbit(aim,distance,this.heading,.191,43+narrow*9);
      if(!reduced&&this.shake>.001){
        const shift=V(.71*sin(clock*92.44),.54*sin(clock*71.3+1.1),.19*cos(clock*111.2)).multiplyScalar(this.shake);
        cam.aim.add(shift);cam.eye.add(shift);
      }
    }else{
      this.auto+=!reduced&&mode==='lobby'&&this.idle>0?dt:0;
      const preview=mode==='preview',zoom=this.zoom;
      const offset=narrow*.97,portrait=showcase?.51:1,r=zoom*(preview?6.68:4.67*portrait)*(1+.29*narrow);
      const center=smooth(3.97,1.12,r),angle=this.yaw+(preview?.21:.108)+(reduced?0:.45*sin(this.auto*.213));
      const tx=(preview?-.76:showcase?0:-.66)*(1-offset)*(1-center),h=lerp(preview?1:1.035,1.68,center);
      const aim=V(tx*cos(angle),h+(.11*narrow),-tx*sin(angle));
      cam=orbit(aim,r,angle,this.pitch+lerp(preview?.147:.039,.028,center),preview?39:33.4+6*narrow);
      if(mode==='intro'&&!reduced)cam=trailer(t,aspect,cam);
    }
    this.shake*=Math.exp(-15*dt);this.punch*=Math.exp(-7*dt);
    if(this.transition){
      const tr=this.transition;tr.time+=dt;
      cam=mix(tr.from,cam,smooth(0,tr.seconds,tr.time));
      if(tr.time>=tr.seconds)this.transition=null;
    }
    this.current=cam;return cam;
  }
}
