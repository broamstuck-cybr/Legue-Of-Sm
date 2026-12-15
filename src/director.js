// Entrance coverage for Hắc Môn. This is an absolute-time shot track, not a
// gameplay follow camera; repeat, skip and different frame rates sample it identically.
import {V, PI, clamp, lerp, sin, cos, smooth} from './math.js';
import {introTravel, INTRO_FOOTFALLS} from './pose.js';

export const FILM=12.4, YAW=-.125;
const CUTS=Object.freeze([2.7,6.5,9.15]);
const TITLE_IN=9.78, BAR_OUT=11.54;
const up=V(0,1,0);
const settle=(a,b,t)=>{
  const u=clamp((t-a)/(b-a));
  return u*u*u*(10+u*(-15+6*u));
};
export const DIRECTOR=Object.freeze({
  duration:FILM,cuts:CUTS,steps:INTRO_FOOTFALLS,titleIn:TITLE_IN,
  title:t=>settle(TITLE_IN,10.58,t)*(1-settle(11.94,FILM,t)),
  letterbox:t=>1-settle(BAR_OUT,FILM,t),
  // The footsteps motivate a cut out to the courtyard. Face/title cuts are direct.
  dip:t=>Math.max(1-settle(.03,.53,t),.13*(1-settle(0,.135,Math.abs(t-CUTS[0]))))
});

function gaze(t){
  const knot=settle(3.58,4.24,t)*(1-settle(5.44,6.35,t));
  const attention=settle(6.76,7.90,t)*(1-.42*settle(8.86,10.38,t));
  return {lookYaw:YAW-.075*knot-.185*attention+.018*settle(9.44,11.83,t),
    lookPitch:.084+.106*knot-.137*attention-.039*settle(9.02,11.40,t)};
}

export function entrance(hero,t){
  const stop=1.89,root=introTravel(t);
  hero.x=sin(YAW)*root;
  hero.y=0;
  hero.z=cos(YAW)*root;
  hero.facing=1;
  hero.state=t>0&&t<stop?'run':'idle';
  hero.phase=t<stop?(t*1.56)%1:(t-stop)*.47%1;
  hero.cinematicTime=t;
  Object.assign(hero,gaze(t));
}

const rail=(p,u)=>{
  const a=1-u;
  return V(...[0,1,2].map(i=>a*a*a*p[0][i]+3*a*a*u*p[1][i]+3*a*u*u*p[2][i]+u*u*u*p[3][i]));
};

// Compose by projected subject placement, not a fixed metre offset: x/y are
// fraction of half-screen from center, and do not change on wide displays.
function frame(eye,subject,fov,aspect,x,y,aperture,shot,focus=subject){
  const spread=Math.tan(fov*PI/360);
  const near=subject.clone().sub(eye).normalize();
  // Horizontal composition rotates around world Y, maintaining a level horizon.
  const view=near.applyAxisAngle(up,Math.atan2(x*spread*aspect,1));
  const right=V().crossVectors(view,up).normalize();
  view.applyAxisAngle(right,-Math.atan2(y*spread,1));
  const aim=eye.clone().addScaledVector(view,eye.distanceTo(subject));
  return {eye,aim,fov,focus:eye.distanceTo(focus),aperture,shot};
}
const move=(a,b,u,shot)=>({
  ...a,shot,
  eye:a.eye.clone().lerp(b.eye,u),aim:a.aim.clone().lerp(b.aim,u),
  fov:lerp(a.fov,b.fov,u),focus:lerp(a.focus,b.focus??b.eye.distanceTo(b.aim),u),
  aperture:lerp(a.aperture,b.aperture??0,u)
});

const LOW=[[-1.89,.254,1.06],[-1.81,.241,1.08],[-.92,.270,1.83],[-.69,.277,2.16]];
const COURT=[[-3.96,2.59,6.60],[-3.67,2.38,6.33],[-2.44,1.78,5.42],[-1.31,1.55,4.60]];
const EYES=[[-.75,1.67,1.98],[-.69,1.657,1.92],[-.35,1.622,1.75],[-.279,1.628,1.72]];

export function lobbyShot(aspect){
  const narrow=smooth(1.28,.63,aspect);
  const eye=V(.20,1.32+ .19*narrow,5.21+.51*narrow);
  return frame(eye,V(0,1.02+.18*narrow,0),34.9+5.5*narrow,aspect,.40*(1-narrow),-.02,0,'lobby');
}

export function trailer(t,aspect,end,hero){
  t=clamp(t,0,FILM);
  aspect=Number.isFinite(aspect)&&aspect>0?aspect:16/9;
  end=end??lobbyShot(aspect);
  const narrow=smooth(1.31,.62,aspect);
  let cam;
  if(t<CUTS[0]){
    const ramp=settle(.03,2.78,t);
    const h=hero??{};
    const z=Number.isFinite(h.z)?h.z:cos(YAW)*introTravel(t);
    const x=Number.isFinite(h.x)?h.x:sin(YAW)*introTravel(t);
    // Let the first foot enter the pool of reflected lantern light before tracking.
    const advance=settle(.26,1.90,t);
    const shoe=V(.41*x-.13,.15,z+.035+advance*.13);
    const mirror=V(shoe.x-.07,.035,z+.59+.09*advance);
    cam=frame(rail(LOW,ramp),mirror,34+6*narrow,aspect,.02+.10*advance,.035,.35,'reflection',shoe);
  }else if(t<CUTS[1]){
    const u=(t-CUTS[0])/(CUTS[1]-CUTS[0]),p=.22*u+.78*settle(2.70,5.55,t);
    const point=V(0,lerp(1.07,1.18,p),0);
    // Lowering the lens instead of zooming keeps the arch, trees and hero
    // moving at different rates. Keep the cuff gesture in frame on approach.
    cam=frame(rail(COURT,p),point,lerp(43,36.4,p)+7*narrow,aspect,
      lerp(-.055,.043,p)*(1-narrow),lerp(-.19,-.045,p),.12,'courtyard');
  }else if(t<CUTS[2]){
    // We're almost still just as the eyes meet the lens. No screen shake or
    // oscillating look-at; the life in this shot comes from actor, rain and cloth.
    const p=.94*settle(6.50,8.18,t)+.06*settle(8.05,9.15,t);
    const eye=rail(EYES,p),iris=V(-.009,1.626+.005*p,.103);
    const shoulder=V(.013,1.558+.002*p,.019);
    cam=frame(eye,shoulder,21.3+8*narrow,aspect,.062*(1-narrow),-.045,.72,'eyes',iris);
  }else{
    const u=settle(9.19,11.95,t);
    // Give the settled stance its own clean silhouette before typography fades in.
    // Leave a quiet left-hand field, or overhead space on a portrait display.
    const eye=V(lerp(-1.65,-.55,u),lerp(1.18,1.32,u)+.22*narrow,lerp(5.32,5.06,u)+.36*narrow);
    const anchor=V(0,1.045+.18*narrow,0);
    const plate=frame(eye,anchor,32.4+6.6*narrow,aspect,.39*(1-narrow),-.015-.035*narrow,.18,'title');
    cam=move(plate,end,settle(10.85,FILM,t),'title');
  }
  return {...cam,...gaze(t)};
}
