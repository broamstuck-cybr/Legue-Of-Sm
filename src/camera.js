import {V,sin,cos,PI,clamp,lerp,smooth,damp,min,max,abs,axialDepth} from './math.js';
import {FILM,YAW,entrance,trailer,lobbyShot} from './director.js';
import {artTiming} from './combat.js';
export {FILM,YAW,entrance};
const mix=(a,b,t)=>({
  eye:a.eye.clone().lerp(b.eye,t),aim:a.aim.clone().lerp(b.aim,t),fov:lerp(a.fov,b.fov,t),
  focus:lerp(a.focus??a.eye.distanceTo(a.aim),b.focus??b.eye.distanceTo(b.aim),t),
  aperture:lerp(a.aperture||0,b.aperture||0,t),
  courtShade:lerp(a.courtShade||0,b.courtShade||0,t)
});
// Run after posing. The target is the shared corneal plane rather than a
// moving highlight. Blinks, catchlights and an off-centre crop cannot pump it.
export function focusPortrait(cam,eyes){
  if(!eyes)return;
  if(cam.shot==='study gaze')cam.focus=axialDepth(cam.eye,cam.aim,eyes);
  else if(cam.portrait>0){
    cam.focus=lerp(cam.stageFocus,axialDepth(cam.eye,cam.aim,eyes),cam.portrait);
  }
}

// Vạn Ảnh is a camera cut at an existing combat beat, not a second
// character, a time warp, a paused input queue or an extra invulnerability.
// Keep the ordinary tracker running under the insert for a clean hand-back.
function frameUltimate(cam,hero,narrow,actors){
  const {duration,at}=artTiming.r;
  const t=hero.phase*duration, dir=hero.facing<0?-1:1;
  if(t<at[0]-1e-6){
    const u=smooth(0,at[0],t);
    // One anchored dolly into the eyeline. Leave negative space on the
    // opponent's side; preserve left/right even on the opposite facing.
    // A close guard's shoulder can otherwise cover the hero's eyes.
    let pressure=0;
    for(const other of actors){
      if(!other.hp||other===hero)continue;
      const gap=Math.hypot(other.x-hero.x,other.z-hero.z)/other.scale;
      pressure=max(pressure,smooth(1.32,.79,gap));
    }
    // A tall viewport gets a half-body shot, not a crop of the desktop one.
    // Include the hand even when a direction input turns the rig mid-cast.
    const radius=1.89-.16*u+1.57*narrow-(.38-.19*narrow)*pressure;
    const yaw=dir*(.59+.045*u-.33*pressure);
    const lead=dir*.15*(1-.64*pressure);
    const aim=V(hero.x+lerp(lead,dir*(.035+.096*u)-.096,narrow),
      hero.y+1.535-.094*u+.021*pressure-.19*narrow-.026*(1-u)*(1-narrow),hero.z);
    const eye=aim.clone().add(V(sin(yaw)*radius,-.126+.04*u,cos(yaw)*radius));
    return {eye,aim,fov:31+11*narrow,shot:'ultimate gaze',portrait:1,ink:.56+.36*u,
      focus:radius,stageFocus:radius,aperture:.51};
  }
  // A clear, lower horizon at impact. Return to normal tracking before
  // recovery, so the following buffered action never inherits a cut.
  const hold=1-smooth(at[3],duration,t);
  const s=smooth(at[0],at[2],t), focus=cam.aim.clone();
  // R is radial: the adversary can be behind the new facing. Compose
  // around the active span, not an imaginary target in front of the blade.
  let lo=hero.x,hi=hero.x;
  for(const other of actors){
    if(other===hero)continue;
    const dx=other.x-hero.x,dz=other.z-hero.z;
    const nearby=smooth(5.1,4.21,Math.hypot(dx,1.146*dz));
    const x=hero.x+nearby*dx*(1-smooth(.035,.51,other.dissolve||0));
    lo=min(lo,x);hi=max(hi,x);
  }
  const target=V(lerp(hero.x+dir*.44,(lo+hi)*.5,narrow),1.18+hero.y*.42,hero.z);
  focus.lerp(target,(.79+.175*narrow)*hold);
  const p=cam.eye.clone().sub(cam.aim),angle=dir*(.14-.23*s);
  const r=p.length()*(.87+.12*narrow+.08*s)+narrow*max(0,hi-lo-3.12)*1.16;
  const view=V(sin(angle),.056+.069*s,cos(angle)).normalize().multiplyScalar(r);
  cam.aim=focus;
  cam.eye=focus.clone().add(p.lerp(view,hold));
  cam.shot='ultimate sweep';
  return cam;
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
    this.photo={yaw:Math.atan2(d.x,d.z),pitch:Math.asin(d.y/d.length()),aim:aim.clone(),radius:d.length(),fov,courtShade:this.current.courtShade||0};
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
      return {...orbit(p.aim,p.radius,p.yaw,p.pitch,p.fov),courtShade:p.courtShade};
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
      if(!reduced&&hero.state==='skill'&&hero.move==='r')cam=frameUltimate(cam,hero,narrow,actors);
      if(!reduced&&cam.shot!=='ultimate gaze'&&this.shake>.001){
        const shift=V(.71*sin(clock*92.44),.54*sin(clock*71.3+1.1),.19*cos(clock*111.2)).multiplyScalar(this.shake);
        cam.aim.add(shift);cam.eye.add(shift);
      }
    }else{
      this.auto+=!reduced&&mode==='lobby'&&this.idle>0?dt:0;
      const preview=mode==='preview',zoom=this.zoom;
      const offset=narrow*.97,portrait=showcase?.51:1;
      const r=preview?min(6.52,zoom*lerp(6.32,5.32,narrow)):zoom*4.84*portrait*(1+.12*narrow);
      const center=smooth(3.97,1.12,r),angle=this.yaw+(preview?.21:.108)+(reduced?0:.45*sin(this.auto*.213));
      const tx=(preview?-.76:showcase?0:-.66)*(1-offset)*(1-center),h=lerp(preview?1:1.035,1.68,center);
      const aim=V(tx*cos(angle),h+(.11*narrow),-tx*sin(angle));
      cam=orbit(aim,r,angle,this.pitch+lerp(preview?.147:.039,.028,center),preview?39+14*narrow:33.4+6*narrow);
      if(!preview&&!showcase){
        const initial=lobbyShot(aspect);
        const pan=this.yaw+(reduced?0:.165*sin(this.auto*.143));
        const aim=initial.aim.clone().lerp(V(0,1.665,0),center);
        const yAxis=V(0,1,0);
        const eye=initial.eye.clone().sub(initial.aim).multiplyScalar(zoom);
        eye.applyAxisAngle(V(1,0,0),-this.pitch).add(aim).applyAxisAngle(yAxis,pan);
        eye.y=max(.125,eye.y);
        cam={eye,aim:aim.applyAxisAngle(yAxis,pan),fov:initial.fov,aperture:.18+.32*center};
        cam.focus=axialDepth(cam.eye,cam.aim,V(0,lerp(1.18,1.68,center),.045));
      }else{
        cam.aperture=preview?.095:.48;
        cam.focus=axialDepth(cam.eye,cam.aim,V(0,showcase?1.64:1.1,.061));
      }
      if(mode==='lobby'){
        // Ease the lobby lamps and near canopy with the existing camera blend.
        cam.courtShade=1;
        cam.portrait=showcase?1:center;
        cam.stageFocus=cam.focus;
      }
      if(mode==='intro'&&!reduced)cam=trailer(t,aspect,cam,hero);
    }
    this.shake*=Math.exp(-15*dt);this.punch*=Math.exp(-7*dt);
    if(this.transition){
      const tr=this.transition;tr.time+=dt;
      // Preserve the entire destination lens on the terminal frame. A modal
      // opened here holds this exact object until it closes.
      if(tr.time>=tr.seconds)this.transition=null;
      else cam=mix(tr.from,cam,smooth(0,tr.seconds,tr.time));
    }
    this.current=cam;return cam;
  }
}
