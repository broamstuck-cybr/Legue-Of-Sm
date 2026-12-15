import {V, rot, frame, axis, loc, child, PI, TAU, sin, cos, min, max, abs, sqrt, clamp, smooth, lerp, wrap, damp} from './math.js';

import {brushWeight,cowlPull} from './cowl.js';

// Visual clock only. Never write to actor physics or affect deterministic combat.
const memory = new WeakMap();
const down=V(0,-1,0), up=V(0,1,0);
const yawDelta=(v,to,rate,d)=>v+wrap(to-v)*(1-Math.exp(-rate*d));
const point=(m,x,y,z)=>V(x,y,z).applyMatrix4(m);

// Two-segment IK with a preferred bend plane. Mesh local axis is -Y.
function chain(out,i,top,target,pole,a,b){
  const dir=target.clone().sub(top);
  const d=clamp(dir.length(),abs(a-b)+.001,a+b-.0001);
  if(dir.lengthSq()<1e-8) dir.set(0,-1,0);
  dir.normalize();
  const end=top.clone().addScaledVector(dir,d);
  const along=(d*d+a*a-b*b)/(2*d);
  pole.addScaledVector(dir,-dir.dot(pole));
  if(pole.lengthSq()<1e-8)pole.set(0,0,1).addScaledVector(dir,-dir.z);
  const mid=top.clone().addScaledVector(dir,along).addScaledVector(pole.normalize(),sqrt(max(0,a*a-along*along)));
  out[i]=loc(top,axis(top,mid,down));
  const wrist=axis(mid,end,down);
  out[i+1]=loc(mid,wrist);
  out[i+2]=loc(end,wrist);
  return end;
}

// Choreography timed to the animation events defined by the combat state machine.
// Entries: duration fraction at impact, wind-up yaw, finish yaw, start/end elevation.
const phrases={
  attack1:[.075/.29,-1.45,1.28, .97,-.55],
  attack2:[.083/.31,1.21,-1.56,-.66,.72],
  attack3:[.15/.45,-1.97,1.84,.29,-.34],
  air1:[.075/.29,-1.37,1.40,.83,-.73],
  air2:[.117/.37,1.12,-1.38,1.49,-1.18],
  q:[.083/.39,-1.96,1.55,-.24,.27],
  w:[.133/.49,-.95,.51,-.83,1.46],
  e:[.108/.7,-1.66,1.61,.37,-.34],
  r:[.175/1.15,-1.5,1.55,1.03,-.67]
};
function phrase(a,p){
  const k=a.move, foe=a.kind!=='hero';
  const [beat,start,finish,high,low]=phrases[k]||phrases.attack1;
  const prep=a.state==='windup', burst=k==='r', spin=k==='e';
  let u=p, f=foe?.066/(a.duration||.44):beat;
  let power=smooth(0,f*.48,p)*(1-smooth(max(.57,f+.27),1,p)),reverse=false;
  if(prep){u=0;power=smooth(0,.53,p)}
  else if(foe)power=1-smooth(.43,1,p);
  else if(spin||burst){
    const duration=spin?.7:1.15, gap=spin?.192:.2;
    const n=clamp(Math.floor((p*duration-beat*duration+gap*.5)/gap),0,spin?2:4);
    u=(p*duration-(n===4?.958:beat*duration+n*gap))/gap+.5;
    f=.5; reverse=n%2===1;
    power=smooth(0,.066,p)*(1-smooth(.87,1,p));
  }
  let slice=smooth(f-(foe?.135:.16),f+.184,u);
  if(reverse)slice=1-slice;
  const az=lerp(start,finish,slice), pitch=lerp(high,low,slice);
  return {power,az,pitch,slice,reach:sin(slice*PI)};
}

// A short authored entrance, in metres/seconds, not a looped game run.
// Audio and the camera share these contact marks. The final contact is a quiet
// weight-setting step on the same stone.
const ENTRY_RAMP=.245, ENTRY_END=1.89, ENTRY_SPEED=1.43;
export const INTRO_FOOTFALLS=Object.freeze([.415,.915,1.385,1.872,2.282]);
export function introTravel(sec){
  const t=clamp(sec,0,ENTRY_END), remaining=ENTRY_END-t;
  if(t<ENTRY_RAMP)return ENTRY_SPEED*(t*t/(2*ENTRY_RAMP)-ENTRY_END+ENTRY_RAMP);
  if(remaining<ENTRY_RAMP)return -ENTRY_SPEED*remaining*remaining/(2*ENTRY_RAMP);
  return ENTRY_SPEED*(t-ENTRY_END+ENTRY_RAMP*.5);
}
const ease01=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
const windowed=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
const near=(t,at,radius)=>1-smooth(0,radius,abs(t-at));
// X values are authored in the local walking frame, not in a procedural run
// cycle. Transfer the pelvis towards the grounded boot *before* the free leg
// passes it. The ribcage follows 55 ms later. Rest blends back into lobby sway.
const LOAD_KEYS=[
  [-.185,-.024],[.184,.039],[.651,-.044],[1.138,.041],
  [1.628,-.041],[2.078,.035],[2.492,-.034]
];
function lateralLoad(t){
  for(let n=1;n<LOAD_KEYS.length;n++){
    const [end,next]=LOAD_KEYS[n];
    if(t<=end){
      const [start,previous]=LOAD_KEYS[n-1];
      return lerp(previous,next,ease01((t-start)/(end-start)));
    }
  }
  return LOAD_KEYS.at(-1)[1];
}
const reachableHeight=(a,b,band)=>{
  const d=abs(a-b);
  if(d>=band)return min(a,b);
  const x=d/band, xx=x*x;
  // C2 lower envelope: below each reach limit and smooth through the crossover.
  return (a+b-band*(.375+.75*xx-.125*xx*xx))*.5;
};

function entryBoot(t,d,side){
  const initial=introTravel(0)+(side<0?-.095:.126);
  // Release, contact, forward placement, stance width, lift, heel pitch, optional lead.
  // Early placements offset the travel root; at rest both ankles find final marks.
  const tracks=side<0
    ?[[.049,INTRO_FOOTFALLS[0], .328,.146,.074,.10],[.920,INTRO_FOOTFALLS[2],.337,.135,.089,.16,.085],
      [1.981,INTRO_FOOTFALLS[4],-.119,.161,.043,.0]]
    :[[.452,INTRO_FOOTFALLS[1],.342,.133,.090,.14],[1.405,INTRO_FOOTFALLS[3],.119,.161,.071,.150]];
  let pin=initial, spacing=.161, roll=0, swing=0;
  for(let i=0;i<tracks.length;i++){
    const [start,contact,target,width,lift,heel,lead=0]=tracks[i];
    // target is the world anchor of the sole. It never advances during stance.
    const arrive=contact<1.5?introTravel(contact)+target:target;
    const tip=heel>0 ? (start<.1 ? .123 : .205) : 0;
    if(t<start){
      const pushOff=.105;
      roll=tip*ease01((t-start+pushOff)/pushOff);
      break;
    }
    if(t<contact){
      const u=clamp((t-start)/(contact-start)), bow=sin(PI*u);
      const p=ease01(u+lead*u*(1-u));
      pin=lerp(pin,arrive,p);spacing=lerp(spacing,width,p)+.022*bow**2.35;
      roll=lerp(tip,-heel,p)+.033*sin(TAU*u)*bow*bow;
      swing=lift*bow**2.08;
      break;
    }
    pin=arrive;spacing=width;
    roll=-heel*(1-ease01((t-contact)/.106));
    if(t<contact+.106||i===tracks.length-1)break;
  }
  return groundedBoot(side*spacing,pin-d,swing,roll,side*.12);
}
function groundedBoot(x,z,swing,roll,yaw){
  // Rotate the foot around the sole point touching the floor, not the ankle.
  // A stable angle per foot keeps the wet-stone contact from swivelling.
  const c=cos(roll), sn=sin(roll), contactPivot=roll>0?.174:-.069;
  // The exact radius is required on stone. In mid-air blend the virtual
  // pivot through neutral so a change of pitch cannot kick the ankle.
  const inFlight=ease01((swing-.006)/.012);
  const airPivot=lerp(-.069,.174,ease01((roll+.051)/.102));
  const pivot=lerp(contactPivot,airPivot,inFlight);
  const correction=pivot*(1-c)+.104*sn;
  const ankle=.003+.104*c+pivot*sn+swing;
  return{x:x+sin(yaw)*correction,y:ankle,z:z+cos(yaw)*correction,pitch:roll,yaw};
}

function entrancePose(a,s,dt,lobby){
  const t=a.cinematicTime;
  if(a.kind!=='hero'||lobby<.98||!Number.isFinite(t)||(a.state!=='idle'&&a.state!=='run'))return null;
  const travel=introTravel(t);
  const boots=[entryBoot(t,travel,-1),entryBoot(t,travel,1)];
  const advancing=windowed(t,.028,.30,1.48,2.03);
  const compressed=INTRO_FOOTFALLS.reduce((n,k,i)=>n+(i<4?.023:.011)*near(t,k+.077,.145),0);
  const breath=sin((t-2.21)*1.57)+.13*sin(t*2.37+.4);
  const settle=windowed(t,1.495,1.80,2.01,2.53);
  const look=windowed(t,6.48,7.06,8.79,9.68);
  const present=windowed(t,3.53,3.92,5.31,6.32);
  const adjust=windowed(t,4.12,4.56,4.85,5.36);
  const sway=windowed(t,2.80,3.48,9.23,11.95);
  const elbowEase=windowed(t,3.71,4.19,5.61,6.48);
  const tail=1-smooth(11.17,12.3,t);
  const targetYaw=Number.isFinite(a.lookYaw)?clamp(wrap(a.lookYaw-s.yaw),-.76,.76):-.15+.28*look;
  const targetPitch=Number.isFinite(a.lookPitch)?clamp(a.lookPitch,-.21,.25):.074*settle-.064*look;
  s.filmYaw=s.filmYaw==null?targetYaw:yawDelta(s.filmYaw,targetYaw,10.3,dt);
  s.filmPitch=s.filmPitch==null?targetPitch:damp(s.filmPitch,targetPitch,9.1,dt);
  const drive=clamp((boots[1].z-boots[0].z)*1.3,-1,1)*advancing;
  const steps=1-ease01((t-2.28)/.31);
  const load=lateralLoad(t),follow=lateralLoad(t-.055);
  return {boots,advancing,drive,compressed,breath,settle,present,adjust,elbowEase,load,follow,steps,
    sway,tail,gaze:s.filmYaw,lookPitch:s.filmPitch};
}

// Presentation only. Nominal travel and duration match combat.js, then
// swing time and anticipated weight transfer (seconds). Recompute the goal
// from the live root until touchdown: dodges, walls and target separation
// can interrupt the curve. Never push the actor back towards the foot.
const advances={
  attack1:[.34,.29,.178,.208],
  attack2:[.41,.31,.185,.225],
  attack3:[.58,.45,.178,.216]
};
// Integral of a smoothstep ramp with a short cruise between lift and braking.
function traverse(u){
  const t=min(u,1-u),r=.265,v=t/r;
  const x=(t<r?r*v*v*v*(1-.5*v):t-.5*r)/(1-r);
  return u>.5?1-x:x;
}
function planStep(a,s,yaw,d,oldYaw){
  const spec=a.kind==='hero'&&a.state==='attack'&&a.y<=.003&&advances[a.move];
  s.released=!spec&&!!s.strikeFeet;
  if(!spec){s.strikeFeet=null;return null}
  const [metres,seconds,swing,after]=spec,t=clamp(a.phase||0)*seconds;
  let action=s.strikeFeet;
  if(!action||action.key!==a.move||t<action.t-.001){
    const [r,l]=s.feet;
    // Prefer the unloaded leg. On a half-turn step around the planted boot.
    const turn=wrap(yaw-oldYaw),pivot=abs(turn)>.7;
    let side=(r.x-l.x)*a.facing<=0?-1:1;
    const dr=abs(r.z-(a.z||0)),dl=abs(l.z-(a.z||0));
    if(pivot)side=turn<0?-1:1;
    else if(max(dr,dl)>.415)side=dr>dl?-1:1;
    if(abs(r.y-l.y)>.004)side=r.y>l.y?-1:1;
    const source=s.feet.map(({x,y,z,yaw,roll})=>({x,y,z,yaw,roll}));
    // Subtract the authored thrust velocity, leaving only the player's
    // initial steering. Residual motion is read from the actual root.
    const f=clamp((t-.035)/.15);
    const xDrive=clamp((a.vx||0)-a.facing*metres*6*f*(1-f)/.15,-1.5,1.5);
    const zDrive=clamp(a.vz||0,-1.48,1.48);
    const rush=min(1,Math.hypot(xDrive,zDrive)/1.5);
    action=s.strikeFeet={key:a.move,pivot,side,source,yaw,advance:metres,after,dir:a.facing,xDrive,zDrive,
      lead:max(0,min(d,1/60)-t),duration:pivot?.129:swing-.008*rush};
  }
  action.t=t;
  return action;
}

function strikeStep(foot,action,s,x,z,world){
  const side=foot.side,initial=action.source[side>0?1:0],t=action.t;
  const front=side===action.side;
  foot.step=0;foot.replant=null;
  if(front&&action.planted){
    foot.roll=-.105*(1-ease01((t-action.duration)/.052));return;
  }
  if(!front){
    if(action.recovered){foot.roll=-.056*(1-ease01((t-action.recovery-.124)/.028));return}
    if(!action.recovery&&t>=action.duration+.006&&(action.pivot||Math.hypot(foot.x-x,foot.z-z)>.335)){
      action.recovery=t;
      Object.assign(initial,{x:foot.x,y:foot.y,z:foot.z,yaw:foot.yaw,roll:foot.roll});
    }
    if(!action.recovery){
      if(action.pivot){
        // Turn around the inside contact on the exported heel, not the
        // ankle centre. This point is on the level patch of Travel's sole.
        const u=clamp(t/.088),a=initial.yaw+side*.12;
        const frontFoot=action.source[side>0?0:1];
        const gap=Math.hypot(frontFoot.x-initial.x,frontFoot.z-initial.z);
        const yaw=s.yaw+wrap(initial.yaw-s.yaw)*(1-smooth(.11,.215,gap));
        foot.yaw=yaw+wrap(action.yaw-yaw)*ease01(u);
        const b=foot.yaw+side*.12,px=-side*.0389553,pz=-.0117528;
        foot.x=initial.x+px*(cos(a)-cos(b))+pz*(sin(a)-sin(b));
        foot.z=initial.z-px*(sin(a)-sin(b))+pz*(cos(a)-cos(b));
        if(u<1){
          foot.roll=initial.roll*(1-ease01(t/.027));
          foot.y=initial.y*(1-ease01(t/.045));return;
        }
      }
      const rest=1-ease01(t/.075);
      foot.y=initial.y*rest;
      const push=.56*smooth(.18,.51,(x-foot.x)*action.dir);
      foot.roll=initial.roll*rest+push*(action.pivot?smooth(.095,.143,t):1);return;
    }
  }
  const k=clamp(front?t/action.duration:(t-action.recovery)/.124);
  const blend=traverse(k),height=sin(PI*k)**2;
  const advance=action.advance*(1-smooth(.035,.185,t+1/240));
  // The outside boot opens further under strafe so the near shin can
  // pass the other rather than scissoring at the next touchdown.
  const lateral=-action.zDrive*action.dir*side;
  const width=.155+(action.pivot&&front?.075:0)+abs(lateral)*(lateral>0?.137:front?.068:.026);
  let [tx,tz]=world(side*width,front?.17+advance:-.146);
  if(front){
    tx+=action.xDrive*max(0,action.after-t);
    tz+=action.zDrive*max(0,action.after-t);
    if(!action.pivot){
      const out=-action.dir*side,anchor=action.source[side<0?1:0].z;
      tz+=out*clamp(.143-(tz-anchor)*out,0,.116)*smooth(1.5,.88,abs(lateral));
    }
  }
  foot.x=lerp(initial.x,tx,blend);
  foot.z=lerp(initial.z,tz,blend);
  foot.y=(front?initial.y:0)*(1-blend)+(front?.089:.055)*height;
  foot.roll=lerp(initial.roll,front?-.105:-.056,blend)+height*sin(TAU*k)*(front?.185:.105);
  foot.yaw=initial.yaw+wrap(action.yaw-initial.yaw)*blend;
  if(action.pivot&&front){
    const elapsed=t+action.lead,arc=traverse(clamp(elapsed/.074));
    const hook=clamp(elapsed/.105),st=sin(PI*hook);
    foot.x=lerp(lerp(initial.x,x+action.dir*.39,arc),tx,blend);
    const span=initial.z-action.source[side<0?1:0].z;
    const across=clamp(span/.21,-1,1);
    foot.z=lerp(initial.z,tz,ease01(hook))+.145*across*st*st;
    foot.y+=.085*sin(PI*clamp(elapsed/.135))**2;
    const near=1-smooth(.035,.155,abs(span));
    foot.y+=near*.081*sin(PI*clamp(elapsed/.062))**2;
    foot.yaw=initial.yaw+wrap(action.yaw-initial.yaw)*smooth(0,.077,elapsed);
  }
  if(k>=1){
    if(front)action.planted=true;else action.recovered=true;
  }
}

// Limit the ankle in world space, then project onto the rotated hip’s
// reachable arc. A turn during a cancel otherwise jumps straight across
// both shins in two frames. Feed any correction back to the foot pin,
// so the next recovery starts at what was actually drawn.
function strikeReach(a,s,i,foot,hips,previous,dt){
  const pivot=point(hips,i?.095:-.095,0,0);
  const x=foot.x,z=foot.z,c=cos(s.yaw),b=sin(s.yaw);
  if(dt&&s.result){
    const m=s.result[i?15:12].elements;
    const dx=m[12]-(a.x||0),dz=m[14]-(a.z||0);
    const px=c*dx-b*dz,pz=b*dx+c*dz,dy=foot.y+(a.y||0)-m[13];
    // Keep a little horizontal freedom on take-off. Once released, allow
    // the ankle to keep up with the root of a full-speed dodge.
    const budget=(s.gather?13:11.12)*dt;
    const limit=sqrt(max((5.2*dt)**2,budget*budget-dy*dy));
    const gap=Math.hypot(x-px,z-pz);
    if(gap>limit*.88){
      const k=reachableHeight(gap,limit,.12*limit)/gap;
      foot.x=lerp(px,x,k);foot.z=lerp(pz,z,k);
    }
  }
  let horizontal=(foot.x-pivot.x)**2+(foot.z-pivot.z)**2;
  // Prefer a small slip under extreme steering to an overstretched shin
  // or the pelvis falling to knee height.
  if(horizontal>.225){
    const floor=s.strikeFeet?clamp(previous-5.58*dt,.744,.846):.69;
    const reach=sqrt(horizontal),limit=sqrt(.895**2-(floor+pivot.y-foot.y)**2);
    const k=reachableHeight(reach,limit,.064)/reach;
    foot.x=lerp(pivot.x,foot.x,k);foot.z=lerp(pivot.z,foot.z,k);
    horizontal*=k*k;
  }
  const dx=foot.x-x,dz=foot.z-z;
  s.feet[i].x+=c*dx+b*dz;
  s.feet[i].z+=c*dz-b*dx;
  return foot.y-pivot.y+sqrt(max(.01,.895**2-horizontal));
}

function locomotion(a,t,dt,lobby,baseYaw){
  const x=a.x||0,z=a.z||0,scale=a.scale||1;
  const battle=(a.facing<0?-1:1)*PI*.5;
  const yaw=battle+wrap(baseYaw-battle)*lobby;
  let s=memory.get(a);
  if(!s||t<s.t-.0001||Math.hypot(x-s.x,z-s.z)>1.4||s.scale!==scale){
    s={x,z,t,scale,yaw,gaze:yaw,feet:null,cycle:0,run:0,fast:0,land:0,air:0,lastY:a.y||0};
    memory.set(a,s);
  }
  const d=clamp(dt||0,0,.1);
  const dx=(x-s.x)/scale,dz=(z-s.z)/scale;
  const distance=Math.hypot(dx,dz), speed=d?min(7,distance/d):0;
  const moving=(a.state==='run'||a.state==='idle')&&distance>1e-6;
  const inAir=(a.y||0)>.003;
  if(s.lastY>.003&&!inAir)s.land=1;
  s.land=damp(s.land,0,14,d);
  s.air=damp(s.air,inAir?1:0,inAir?19:25,d);
  if(d) {
    s.run=damp(s.run,moving?smooth(.05,1.2,speed):0,moving?21:13,d);
    s.fast=damp(s.fast,moving?smooth(1.7,5.8,speed):0,16,d);
  }
  // Lead the body with the eyes; wrap so a direction change never takes the long way home.
  const attack=a.state==='skill'||a.state==='attack';
  const old=s.yaw;
  s.gaze=yawDelta(s.gaze,yaw,attack?56:29,d);
  s.yaw=yawDelta(old,yaw,attack?39:13,d);
  const ct=cos(s.yaw),st=sin(s.yaw);
  const local=(wx,wz)=>[(ct*(wx-x)-st*(wz-z))/scale,(st*(wx-x)+ct*(wz-z))/scale];
  const world=(lx,lz)=>[x+scale*(ct*lx+st*lz),z+scale*(-st*lx+ct*lz)];
  const stance=(side)=>world(side*lerp(.161,.119,s.run),side*lerp(.119,.016,s.run));
  if(!s.feet) s.feet=[-1,1].map(side=>{
    const [fx,fz]=stance(side);
    return {x:fx,z:fz,y:0,roll:0,side,yaw:s.yaw,step:0};
  });
  // Travel drives stride: a root held at the edge of the stage never runs in place.
  const going=moving&&speed>.065;
  const step=lerp(.31,.64,smooth(.1,1.95,speed))+.47*smooth(2.0,5.85,speed);
  if(going&&!s.going){
    // Pick the real trailing foot; a half-loaded stance shortens the first step.
    const [r,l]=s.feet;
    const firstRight=(r.x-l.x)*dx+(r.z-l.z)*dz<=0;
    s.cycle=firstRight?.664:.164;
    for(const f of s.feet){f.step=0;f.seed=true;f.replant=null}
  }
  if(going)s.cycle+=distance/(2*step);
  const turn=abs(wrap(s.yaw-old))>.002;
  if(!going&&s.going){
    const [r,l]=s.feet;
    s.firstRest=(r.y>l.y||(r.y===l.y&&Math.hypot(r.x-x,r.z-z)>Math.hypot(l.x-x,l.z-z)))?-1:1;
  }
  s.going=going;
  const special=!['run','idle'].includes(a.state)||inAir;
  const lunge=planStep(a,s,yaw,d,old);
  // A fast cancel needs a short moving hand-off. A full dodge continues
  // translating at speed until it brakes, unlike a normal combo exit.
  if(s.released&&a.state!=='idle')s.gather=a.state==='dodge'?.217:.057;
  else s.gather=lunge?0:max(0,(s.gather||0)-d);
  if(lunge){s.firstRest=-lunge.side;s.recover=true}
  else if(special||going||turn)s.recover=false;
  const boots=[];
  for(const foot of s.feet){
    const side=foot.side, phase=(s.cycle+(side===1?.5:0))%1;
    const [homeX,homeZ]=stance(side);
    const swingStart=.5-.16*max(s.fast,smooth(1.7,5.8,speed));
    const swing=clamp((phase-swingStart)/(1-swingStart));
    const lead=step*swingStart;
    const stepping=going&&swing>0;
    if(lunge){
      strikeStep(foot,lunge,s,x,z,world);
    }else if(special||turn){
      // A turn is a pivot, an evasive or airborne state is a silhouette change;
      // carry the last leg position over for a few frames instead of teleporting.
      const m=1-Math.exp(-d*(special?25:21));
      foot.x=lerp(foot.x+(x-s.x),homeX,m);foot.z=lerp(foot.z+(z-s.z),homeZ,m);
      foot.yaw=yawDelta(foot.yaw,s.yaw,24,d);foot.step=0;
      foot.y=lerp(foot.y,turn&&foot.side*wrap(s.yaw-old)>0?.046:0,m);
      foot.roll=lerp(foot.roll,0,m);foot.replant=null;
    }else if(stepping){
      if(!foot.step){
        foot.fromX=foot.x;foot.fromZ=foot.z;foot.initialY=foot.y;foot.step=1;
        foot.begin=foot.seed?min(swing,.57):0;
        foot.seed=false;
      }
      const arc=clamp((swing-foot.begin)/(1-foot.begin));
      const dxn=dx/distance,dzn=dz/distance;
      // At contact our target is stationary in world space.
      const ahead=lead+(1-swing)*(1-swingStart)*2*step;
      const k=smooth(0,1,arc);
      const hx=homeX+scale*dxn*ahead,hz=homeZ+scale*dzn*ahead;
      foot.x=lerp(foot.fromX,hx,k);foot.z=lerp(foot.fromZ,hz,k);
      foot.yaw=yawDelta(foot.yaw,s.yaw,25,d);
      foot.y=(.101+.194*s.fast)*sin(PI*arc)**1.22+foot.initialY*(1-k);
      foot.roll=(.21+.52*s.fast)*sin(TAU*arc)*sin(PI*arc);
    }else if(!going){
      // On release, first place the lifted leg, then make one small adjusting step
      // with the support leg. An idle held foot is never damped along the floor.
      if(!foot.replant){
        const [cx,cz]=world(side*.161,side*.119);
        const gap=Math.hypot(foot.x-cx,foot.z-cz)/scale;
        foot.replant={x:foot.x,z:foot.z,y:foot.y,roll:foot.roll,goalX:cx,goalZ:cz,
          lift:clamp(gap*.34,0,.084),time:side===s.firstRest||foot.y>.012?0:s.recover?-.19:-.155};
      }
      const r=foot.replant;r.time+=d;
      const k=clamp(r.time/.19), w=smooth(0,1,k);
      foot.x=lerp(r.x,r.goalX,w);foot.z=lerp(r.z,r.goalZ,w);
      foot.y=r.y*(1-w)+r.lift*sin(k*PI)**1.07;
      foot.roll=r.roll*(1-w);foot.step=0;foot.yaw=yawDelta(foot.yaw,s.yaw,22,d);
    }else{
      foot.step=0;foot.y=0;foot.roll=0;foot.seed=false;
    }
    let [lx,lz]=local(foot.x,foot.z);
    if(lunge){
      // A sideways retreat can leave the loading foot well outside the hip.
      // Let it slide at full reach instead of twisting the cuff on the next turn.
      const lateral=smooth(.18,.48,abs(foot.z-z));
      const gap=Math.hypot(lx,lz),limit=.76-.26*lateral;
      if(gap>limit-.037){
        const k=reachableHeight(gap,limit,.037)/gap;
        lx*=k;lz*=k;
        [foot.x,foot.z]=world(lx,lz);
      }
      // Only the airborne ankle follows some of the shin's turn.
      const swivel=wrap(foot.yaw-s.yaw)*(1-.58*smooth(.009,.054,foot.y));
      boots.push(groundedBoot(lx,lz,foot.y,foot.roll,swivel+side*.12));
      continue;
    }
    const reach=Math.hypot(lx-side*.095,lz);
    if(reach>.494){
      lx=side*.095+(lx-side*.095)*.494/reach;lz*=.494/reach;
      [foot.x,foot.z]=world(lx,lz);
      foot.y=max(foot.y,min(.095,(reach-.494)*1.18));
    }
    // Reach for the ground before the physics root lands; on the next grounded
    // frame the boot sole must already be touching the stone.
    const air=s.air*smooth(0,.36,(a.y||0)/scale);
    lx=lerp(lx,side*.16,air);
    lz=lerp(lz,side>0?.266:-.34,air);
    const lift=max(foot.y,abs(foot.roll)*(foot.roll>0?.186:.085));
    const y=.107+lift+air*(side>0?.22:.109);
    boots.push({x:lx,y,z:lz,pitch:foot.roll+air*(side>0?.12:.59),yaw:wrap(foot.yaw-s.yaw)+side*.12});
  }
  s.x=x;s.z=z;s.t=t;s.lastY=a.y||0;
  return {s,boots};
}

// Matrices are world transforms of local joint origins; +Z forward, Y vertical.
// Slot zero is provided for unbound accessories. The hero's right side is -X.
export function pose(a,t,dt,lobby=0,baseYaw=0){
  const cached=memory.get(a);
  if(dt===0&&cached?.result&&cached.t===t&&cached.x===(a.x||0)&&cached.z===(a.z||0)&&
     cached.lastY===(a.y||0)&&cached.state===a.state&&cached.action===a.move&&cached.progress===a.phase&&
     cached.lobby===lobby&&cached.baseYaw===baseYaw&&cached.filmTime===a.cinematicTime&&
     cached.lookYaw===a.lookYaw&&cached.lookPitch===a.lookPitch)return cached.result;
  const gait=locomotion(a,t,dt,lobby,baseYaw), s=gait.s;
  const film=entrancePose(a,s,clamp(dt||0,0,.1),lobby), boots=film?.boots||gait.boots;
  const out=Array(17), p=clamp(a.phase||0), hero=a.kind==='hero';
  const state=a.state, hit=state==='stagger'?sin(PI*(.18+p*.82))*(1-p):0;
  const fallen=state==='dead'?smooth(0,.57,p):0;
  const evade=state==='dodge'?sin(PI*p)**.52:0;
  const active=state==='windup'||state==='attack'||state==='skill';
  const strike=active?phrase(a,p):{power:0,az:0,pitch:0,reach:0};
  // Bridge the end of each cancellable move directly to the next one. A held
  // combo must not drop the hand into the idle stance for a frame between cuts.
  const cue=active?a.state+':'+a.move:'rest';
  if(cue!==s.cue){
    s.bridge=s.strike?.power>.016?s.strike:null;
    s.cue=cue;s.transition=0;
  }
  if(s.bridge){
    const blend=smooth(0,active?.055:.095,s.transition);
    for(const key of ['power','az','pitch','reach'])strike[key]=lerp(s.bridge[key],strike[key],blend);
    if(blend===1)s.bridge=null;
    s.transition+=clamp(dt||0,0,.1);
  }
  s.strike=strike;
  const {power,az,pitch,reach}=strike;
  const phase=s.cycle*TAU, walk=film?.advancing??s.run;
  const stride=film?.drive??clamp((boots[1].z-boots[0].z)*1.39,-1,1)*walk;
  // The title pose is a lived-in stance, not a pose held just for the cut.
  // Transfer load to the right foot, then let the chest and free hand arrive
  // on separate beats. Keep the same relaxed endpoints when the UI takes over.
  const settle=hero&&state==='idle'?smooth(.72,1,lobby):0;
  const transfer=film?settle*smooth(9.12,10.48,a.cinematicTime):settle;
  if(s.title==null||film)s.title=transfer;
  else s.title=damp(s.title,transfer,7.6,clamp(dt||0,0,.1));
  const title=s.title;
  const counter=film?settle*smooth(9.31,10.88,a.cinematicTime):title;
  const release=film?settle*smooth(9.52,11.05,a.cinematicTime):title;
  const breathe=title*(.004*sin(t*1.43)+.002*sin(t*2.2+.4));
  const tick=t+(a.id||0)*.79, idleBreath=sin(tick*1.75)+.17*sin(tick*3.5-.4);
  const breath=film?lerp(idleBreath,film.breath,film.tail):idleBreath;
  const lean=hero?0:a.kind==='ronin'?.07:a.kind==='oni'?.145:.205;
  const torsoLean=.025+lean+walk*(.082+.135*s.fast)+.55*evade+.245*power-.43*hit+.81*fallen+(film?.settle||0)*.08-counter*.051;
  const pitchX=.027+.043*breath+.068*walk;
  const swing=.135*stride;
  const yaw=.215-.1*walk+.037*sin(tick*.94)+swing+.43*az*power-.23*hit+
    (film?film.sway*.06-film.elbowEase*.21+film.gaze*film.tail*.19:0)+counter*.225;
  const turn=clamp(wrap(s.gaze-s.yaw),-.57,.57);
  const baseWeight=lerp(-.049+.016*sin(tick*.76),-.038*sin(phase),walk);
  const weight=(film?lerp(baseWeight,film.load,film.steps)+film.sway*.022:baseWeight)-title*.066+breathe;
  const hipBank=film?film.load*.89*film.steps:0;
  const shoulderBank=film?film.follow*.37*film.steps:0;
  const ribOffset=film?(film.follow-film.load)*.55*film.steps:0;
  let h=.965+.004*breath-.10*lean-walk*(.036+.035*s.fast+(film?0:.024*sin(phase*2)))-.063*power-.092*s.land-.183*evade-.061*hit-.346*fallen-(film?.compressed||0)+title*.005;
  const lunge=s.strikeFeet;
  const reachBand=film ? .095*(1-smooth(2.40,2.67,a.cinematicTime)) : lunge ? .05 : 0;
  const shift=lunge?smooth(.215,.57,-min(boots[0].z,boots[1].z)):0;
  const restZ=.016*title-.092*shift;
  let hipZ=restZ;
  let hipX=weight;
  if(lunge){
    const [r,l]=boots;
    const lateral=smooth(.46,.62,max(abs(r.x+.095),abs(l.x-.095)));
    hipX+=clamp((.177+.307*lateral)*(r.x+l.x),-.15,.15);
    const long=smooth(.54,.70,max(Math.hypot(r.x+.095,r.z),Math.hypot(l.x-.095,l.z)));
    hipZ+=clamp(.15*(r.z+l.z),-.092,.103)*long;
    hipX+=clamp(.09*(r.x+l.x),-.055,.055)*long;
  }
  if(s.gather&&s.result){
    const carry=Math.exp(-dt*19)*smooth(0,.049,s.gather),hip=s.result[1].elements,root=s.result[0].elements;
    const dx=hip[12]-root[12],dz=hip[14]-root[14],c=cos(s.yaw),b=sin(s.yaw);
    hipX=lerp(hipX,c*dx-b*dz,carry);
    hipZ=lerp(hipZ,c*dz+b*dx,carry);
  }
  const previous=lunge&&s.result?s.result[1].elements[13]:h;
  if(lunge)h=reachableHeight(h,previous+4.24*dt,.012);
  const hips=frame(hipX,0,hipZ,.028+evade*.22,-swing*.66+power*az*.21-title*.157,
    -.054+.045*stride-(film?.sway||0)*.036-title*.155+hipBank);
  for(let i=0;i<2;i++){
    const foot=boots[i],side=i?1:-1;
    const limit=lunge||s.gather?strikeReach(a,s,i,foot,hips,previous,dt):
      foot.y+sqrt(max(.01,.895**2-((foot.x-weight-side*.095)**2+foot.z**2)));
    h=reachableHeight(h,limit,reachBand);
    if(s.released&&!s.gather){
      // A hard cancel can meet a rotated hip before the old support
      // has gathered. Constrain only a genuinely overextended handoff.
      const joint=point(hips,side*.095,0,0);
      h=min(h,foot.y-joint.y+sqrt(max(.01,.9078**2-(foot.x-joint.x)**2-(foot.z-joint.z)**2)));
    }
  }
  // The carousel has three contact accents. One revolution separates each
  // pair of accents, returning to the regular facing before the cancel window.
  let spin=0;
  if(state==='skill'&&a.move==='e'){
    const sec=p*.70;
    const rev=(sec-.108)/.192;
    spin=TAU*rev*smooth(.015,.1,sec)*(1-smooth(.49,.59,sec))+2*TAU*smooth(.49,.59,sec);
  }
  out[0]=frame(a.x||0,a.y||0,a.z||0,0,s.yaw+spin,0,a.scale||1);
  hips.elements[13]=h;out[1]=hips;
  out[2]=frame(lerp(weight,hipX,.73)+.033*counter+ribOffset,h+.15,.019*counter-.063*shift+.68*(hipZ-restZ),torsoLean+.008*breath,yaw,
    .027+.057*stride+.11*hit+.14*fallen+(film?.elbowEase||0)*.077+counter*.041+shoulderBank);
  const head=point(out[2],0,.595+.006*breath,.021);
  const attention=.024*sin(.83*tick)+.009*sin(2.21*tick);
  const look=film?film.tail:0, aimPitch=film?film.lookPitch:0, aimYaw=film?film.gaze:0;
  const eyeLead=film?settle*smooth(9.03,9.48,a.cinematicTime):title;
  out[3]=loc(head,rot(lerp(pitchX*.34+.12*torsoLean+.022*cos(tick*.69),aimPitch,look)+.39*fallen,
                        lerp(turn+.093+attention-title*.132,aimYaw-eyeLead*.042,look)+.17*az*power,
                        -.061+.016*sin(tick*.89)-.053*hit+(film?.settle||0)*.051+title*.081));
  for(let i=0;i<2;i++){
    const side=i?1:-1,foot=boots[i],hip=point(out[1],side*.095,0,0),id=10+i*3;
    const leg=V(foot.x,foot.y,foot.z);
    chain(out,id,hip,leg,V(side*.2,0,1),.454,.454);
    out[id+2]=loc(leg,rot(foot.pitch,foot.yaw,0));
  }
  // Off hand counters shoulder motion rather than mirroring the dominant arm.
  const shoulder=hero?.178:.202;
  const right=point(out[2],-shoulder,.395,0), left=point(out[2],shoulder,.395,0);
  const elbow=V(hero?-.23:-.51,-.43,-1);
  const arc=V(sin(az)*cos(pitch),sin(pitch),cos(az)*cos(pitch));
  const reachPoint=right.clone().add(V(-.073+sin(az*.8)*.412,-.104+sin(pitch)*.353,.177+.33*reach));
  const lock=V((hero?-.267:-.331)+weight,h+.032+.055*walk+.055*stride+.005*breath,.118+.274*stride-.27*evade);
  if(film){
    // Lead with the hips, leave the weighted sword hand a beat behind, and
    // let the wrist recover later than the elbow at the end of the stop.
    lock.z-=film.settle*.093+film.elbowEase*.029;
    lock.x-=film.drive*.025;
    lock.y-=film.drive*.011;
  }
  lock.y-=.041*release;lock.x+=.026*release;lock.z-=.083*release;
  lock.lerp(reachPoint,power);
  lock.y+=.164*hit+.089*s.air; lock.z+=.107*hit;
  const hand=chain(out,4,right,lock,elbow,.315,.306);
  const drive=s.fast*walk;
  const free=V((hero?.233:.284)+weight+.031*walk+.091*hit,
               h+.061+.081*walk+.094*drive-(.055+.19*drive)*stride+.009*breath,
               .104+.039*walk-.268*stride);
  if(film){
    const knot=point(out[2],.142,.270+film.adjust*.051,.142+film.adjust*.022);
    free.lerp(knot,film.present*.93);
    free.x+=film.elbowEase*.044;
    free.y+=film.settle*.017;
    free.z-=film.drive*.034;
  }
  free.y+=.105*release;free.z+=.079*release;free.x-=.038*release;
  free.lerp(left.clone().add(V(.206-.096*sin(az),-.283,-.287-.117*reach)),power);
  free.z+=.176*hit+.09*s.air;free.x+=s.air*.155;
  const freePole=V((hero?.31:.66)-.31*drive+(film?.elbowEase||0)*.31-.21*release,
    -.61-.23*drive-(film?.elbowEase||0)*.51,-1);
  const brush=film?brushWeight(a.cinematicTime):0;
  if(brush>0){
    // Track one small frontal warp in the stole. The thumb is offset from
    // the wrist and rotates with our forearm as the shoulder falls.
    const pull=cowlPull(a.cinematicTime);
    const fold=point(out[2],.11772-.0018*pull,.36388-.00415*pull,.09792+.00033*pull);
    const goal=free.clone(),stage=[];
    for(let j=0;j<7;j++){
      chain(stage,7,left,goal,freePole.clone(),.315,.306);
      const tip=point(stage[9],-.029,-.037,.044);
      const offset=fold.clone().sub(tip);
      if(offset.lengthSq()<.00000004)break;
      goal.addScaledVector(offset,.64);
    }
    free.lerp(goal,brush);
  }
  chain(out,7,left,free,freePole,.315,.306);
  const rest=V(-.625+.115*release,-.843+.055*walk+.058*release,.198-.56*stride-.55*evade-.079*release).normalize();
  // Interpolate over the unit sphere; linear blends can pass through zero
  // as an overhead pose is released, producing a single-frame flip.
  const aim=rest.clone();
  if(power>.0001){
    const sweep=Math.acos(clamp(rest.dot(arc),-1,1));
    if(sweep>.00001){
      const normal=V().crossVectors(rest,arc);
      if(normal.lengthSq()<1e-9)normal.set(0,0,1);
      aim.applyAxisAngle(normal.normalize(),sweep*power).normalize();
    }
  }
  if(film)aim.applyAxisAngle(up,-.14*film.settle+.08*film.sway);
  const floorLimit=clamp((.097-hand.y)/1.14,-.99,.97);
  if(aim.y<floorLimit){
    const xz=sqrt(1-floorLimit*floorLimit)/max(.001,Math.hypot(aim.x,aim.z));
    aim.x*=xz;aim.z*=xz;aim.y=floorLimit;
  }
  out[16]=loc(hand,axis(V(),aim,up));
  for(let i=1;i<=16;i++)out[i]=child(out[0],out[i]);
  s.filmTime=a.cinematicTime;s.lookYaw=a.lookYaw;s.lookPitch=a.lookPitch;
  s.result=out;s.state=a.state;s.action=a.move;s.progress=a.phase;s.lobby=lobby;s.baseYaw=baseYaw;
  return out;
}
