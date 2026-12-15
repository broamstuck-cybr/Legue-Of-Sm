import {V, rot, frame, axis, loc, child, PI, TAU, sin, cos, min, max, abs, sqrt, clamp, smooth, lerp, wrap, damp} from './math.js';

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
  const boots=[];
  for(const foot of s.feet){
    const side=foot.side, phase=(s.cycle+(side===1?.5:0))%1;
    const [homeX,homeZ]=stance(side);
    const swingStart=.5-.16*max(s.fast,smooth(1.7,5.8,speed));
    const swing=clamp((phase-swingStart)/(1-swingStart));
    const lead=step*swingStart;
    const stepping=going&&swing>0;
    if(special||turn){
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
          lift:clamp(gap*.34,0,.084),time:side===s.firstRest||foot.y>.012?0:-.155};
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
     cached.lobby===lobby&&cached.baseYaw===baseYaw)return cached.result;
  const {s,boots}=locomotion(a,t,dt,lobby,baseYaw);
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
  const phase=s.cycle*TAU, walk=s.run;
  const stride=clamp((boots[1].z-boots[0].z)*1.39,-1,1)*walk;
  const tick=t+(a.id||0)*.79, breath=sin(tick*1.75)+.17*sin(tick*3.5-.4);
  const lean=hero?0:a.kind==='ronin'?.07:a.kind==='oni'?.145:.205;
  const torsoLean=.025+lean+walk*(.082+.135*s.fast)+.55*evade+.245*power-.43*hit+.81*fallen;
  const pitchX=.027+.043*breath+.068*walk;
  const swing=.135*stride;
  const yaw=.215-.1*walk+.037*sin(tick*.94)+swing+.43*az*power-.23*hit;
  const turn=clamp(wrap(s.gaze-s.yaw),-.57,.57);
  const weight=lerp(-.049+.016*sin(tick*.76),-.038*sin(phase),walk);
  let h=.965+.004*breath-.10*lean-walk*(.036+.035*s.fast+.024*sin(phase*2))-.063*power-.092*s.land-.183*evade-.061*hit-.346*fallen;
  for(let i=0;i<2;i++){
    const foot=boots[i],side=i?1:-1;
    const horizontal=(foot.x-weight-side*.095)**2+foot.z**2;
    h=min(h,foot.y+sqrt(max(.01,.895**2-horizontal)));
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
  out[1]=frame(weight,h,0,.028+evade*.22,-swing*.66+power*az*.21,-.054+.045*stride);
  out[2]=frame(weight, h+.15,0,torsoLean+.008*breath,yaw,.027+.057*stride+.11*hit+.14*fallen);
  const head=point(out[2],0,.595+.006*breath,.021);
  const attention=.024*sin(.83*tick)+.009*sin(2.21*tick);
  out[3]=loc(head,rot(pitchX*.34+.12*torsoLean+.022*cos(tick*.69)+.39*fallen,
                        turn+.093+attention+.17*az*power,-.061+.016*sin(tick*.89)-.053*hit));
  for(let i=0;i<2;i++){
    const side=i?1:-1,foot=boots[i],hip=point(out[1],side*.095,0,0),id=10+i*3;
    const leg=V(foot.x,foot.y,foot.z);
    chain(out,id,hip,leg,V(side*.2,0,1),.454,.454);
    out[id+2]=loc(leg,rot(foot.pitch,foot.yaw,0));
  }
  // Off hand counters shoulder motion rather than mirroring the dominant arm.
  const right=point(out[2],-.202,.395,0), left=point(out[2],.202,.395,0);
  const elbow=V(-.51,-.43,-1);
  const arc=V(sin(az)*cos(pitch),sin(pitch),cos(az)*cos(pitch));
  const reachPoint=right.clone().add(V(-.073+sin(az*.8)*.412,-.104+sin(pitch)*.353,.177+.33*reach));
  const lock=V(-.331+weight,h+.032+.055*walk+.055*stride+.005*breath,.118+.274*stride-.27*evade);
  lock.lerp(reachPoint,power);
  lock.y+=.164*hit+.089*s.air; lock.z+=.107*hit;
  const hand=chain(out,4,right,lock,elbow,.315,.306);
  const drive=s.fast*walk;
  const free=V(.284+weight+.031*walk+.091*hit,
               h+.061+.081*walk+.094*drive-(.055+.19*drive)*stride+.009*breath,
               .104+.039*walk-.268*stride);
  free.lerp(left.clone().add(V(.206-.096*sin(az),-.283,-.287-.117*reach)),power);
  free.z+=.176*hit+.09*s.air;free.x+=s.air*.155;
  chain(out,7,left,free,V(.66-.43*drive,-.61-.23*drive,-1),.315,.306);
  const rest=V(-.625,-.843+.055*walk,.198-.56*stride-.55*evade).normalize();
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
  const floorLimit=clamp((.097-hand.y)/1.14,-.99,.97);
  if(aim.y<floorLimit){
    const xz=sqrt(1-floorLimit*floorLimit)/max(.001,Math.hypot(aim.x,aim.z));
    aim.x*=xz;aim.z*=xz;aim.y=floorLimit;
  }
  out[16]=loc(hand,axis(V(),aim,up));
  for(let i=1;i<=16;i++)out[i]=child(out[0],out[i]);
  s.result=out;s.state=a.state;s.action=a.move;s.progress=a.phase;s.lobby=lobby;s.baseYaw=baseYaw;
  return out;
}
