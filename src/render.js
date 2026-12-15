import {cowlPull} from './cowl.js';
import {M,V,PI,sin,cos,clamp,lerp,perspective,sunlight,round,min,max} from './math.js';
import {GLBackend} from './gl.js';
import {GPUBackend,adapter} from './gpu.js';
import {UNIFORM_FLOATS,BONE_COUNT} from './shaders.js';

export const presets={
  Auto:     {scale:0.95,limit:1500,shadow:1536,mirror:.48,steps:10,bloom:4,budget:.75},
  Smooth:   {scale:0.76,limit:1190,shadow:1024,mirror:.32,steps:6,bloom:5,budget:.48},
  Balanced: {scale:0.9,limit:1536,shadow:1536,mirror:.45,steps:10,bloom:4,budget:.72},
  High:     {scale:1,limit:1920,shadow:2048,mirror:.58,steps:14,bloom:4,budget:.86},
  Cinema:   {scale:1.18,limit:2400,shadow:3072,mirror:.72,steps:20,bloom:3,budget:1},
  Ultra:    {scale:1.35,limit:2880,shadow:4096,mirror:.86,steps:24,bloom:3,budget:1}
};
export function canTraceStone(tier){return tier==='High'||tier==='Cinema'||tier==='Ultra'}
export function makeMaps(N=1024){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([MATERIAL_WORKER],{type:'text/javascript'}));
    const w=new Worker(url);
    const stop=()=>{w.terminate();URL.revokeObjectURL(url)};
    w.onmessage=({data})=>{stop();if(data.error)reject(Error(data.error));else resolve(data)};
    w.onmessageerror=()=>{stop();reject(Error('Material transfer failed'))};
    w.onerror=e=>{stop();reject(Error(e.message||'Material worker failed'))};
    w.postMessage(N);
  });
}
export const sunDir=V(-.446,.545,-.709).normalize();
// Translate the cast window by whole shadow texels in LIGHT space. Rounding
// the camera to quarter metres resampled every stationary surface whenever
// the drifting lens crossed a boundary. The fixed vertical origin and depth
// plane already enclose the whole court, including the off-centre battles.
export function sunWindow(aimX,resolution){
  const vp=sunlight(V(0,1,0),sunDir,14.5),m=vp.elements;
  const half=resolution*.5;
  m[12]-=round(aimX*m[0]*half)/half;
  m[13]-=round(aimX*m[1]*half)/half;
  return vp;
}
// Pop both scopes before awaiting: ordinary draws must not accidentally be
// charged to a pending user setting. GL validates each framebuffer synchronously.
async function checkedGPU(device,allocate){
  device.pushErrorScope('out-of-memory');
  device.pushErrorScope('validation');
  let result,errors;
  try{result=allocate()}
  finally{errors=await Promise.all([device.popErrorScope(),device.popErrorScope()])}
  const failure=errors.find(Boolean);
  if(failure)throw failure;
  return result;
}
function mirrorTarget(b,w,h,q,enabled){
  const side=n=>enabled?max(2,round(n*q.mirror)):2;
  return b.target(side(w),side(h),true,true);
}
export class Renderer {
  constructor(host,maps,prefs){
    this.host=host;this.maps=maps;this.prefs=prefs;this.pose=new Float32Array(BONE_COUNT*16);
    for(let j=0;j<BONE_COUNT;j++)M().toArray(this.pose,j*16);
    this.u=new Float32Array(UNIFORM_FLOATS);this.autoScale=1;this.seq=0;this.mirrorSeq=0;this.capability=false;
    this.onStatus=()=>{};this.lastSwitch=0;
  }
  async init(){
    this.capability=!!(await adapter());
    await this.select(this.prefs.quality);
    // A newly attached canvas already has an installed target set. draw()
    // checks the host, DPR, quality and reflection dimensions every frame;
    // an observer's first notification must not invalidate an identical key.
  }
  async select(q){
    if(!Object.hasOwn(presets,q))q='Auto';
    const request=++this.seq,gpu=q==='Ultra',prior=this.b;
    if(prior&&(prior.type==='WebGPU')===gpu&&!this.lost){
      // In-place GL switches still build a full replacement before changing active preferences.
      if(q!==this.prefs.quality)this.resize(q,1);
      this.prefs.quality=q;this.autoScale=1;this.onStatus();return true;
    }
    const canvas=document.createElement('canvas');canvas.ariaLabel='Legue Of Sm';
    let b,targets;
    try{
      b=gpu?await GPUBackend.create(canvas,this.maps):new GLBackend(canvas,this.maps);
      if(request!==this.seq){b.dispose();return false}
      const dimensions=this.dimensions(q,1);
      const make=()=>this.prepare(b,dimensions);
      targets=gpu?await checkedGPU(b.device,make):make();
      if(request!==this.seq){b.dispose();return false}
    }catch(e){
      b?.dispose();
      if(request!==this.seq)return false;
      if(gpu){
        this.capability=false;
        const fallback=(navigator.deviceMemory||8)<4||this.lost?'Balanced':'Cinema';
        this.onStatus('WebGPU không khả dụng. Chuyển sang '+fallback+' · WebGL 2.');
        console.warn('WebGPU:',e.message);return this.select(fallback);
      }
      throw e;
    }
    this.install(b,targets);this.b=b;this.lost=false;this.prefs.quality=q;this.autoScale=1;
    this.host.replaceChildren(canvas);prior?.dispose();
    b.onError=msg=>{
      if(this.lost||b!==this.b)return;
      this.lost=true;this.capability=false;
      queueMicrotask(()=>{
        if(b!==this.b||!this.lost)return;
        this.onStatus('WebGPU: '+msg.slice(0,112));
        this.select('Balanced').catch(e=>this.onStatus(e.message));
      });
    };
    canvas.addEventListener('webglcontextlost',e=>{if(b===this.b){e.preventDefault();this.lost=true;this.onStatus('Đang khôi phục WebGL…')}});
    canvas.addEventListener('webglcontextrestored',()=>{if(b===this.b)this.select(this.prefs.quality).catch(e=>this.onStatus(e.message))});
    this.onStatus();return true;
  }
  dimensions(quality=this.prefs.quality,autoScale=this.autoScale){
    const q=presets[quality],host=this.host;
    const W=max(1,host.clientWidth),H=max(1,host.clientHeight),dpr=min(1.75,devicePixelRatio||1);
    const scale=min(q.scale*dpr,q.limit/max(W,H))*(quality==='Auto'?autoScale:1);
    const w=max(2,round(W*scale/2)*2),h=max(2,round(H*scale/2)*2);
    const outputScale=min(dpr,2304/max(W,H));
    const output=[max(2,round(W*outputScale)),max(2,round(H*outputScale))];
    const key=[W,H,w,h,...output,quality].join(':');
    return {w,h,aspect:W/H,output,q,key,reflections:this.prefs.reflections};
  }
  prepare(b,{w,h,aspect,output,q,key,reflections}){
    const count=b.targets.length;
    try{
      const shadow=b.target(q.shadow,q.shadow,false,true);
      const reflection=mirrorTarget(b,w,h,q,reflections);
      const beauty=b.target(w,h,true,true);
      const scatter=b.target(max(2,round(w/q.bloom)),max(2,round(h/q.bloom)),true,false);
      const soft=b.target(scatter.w,scatter.h,true,false);
      const pixel={w,h,output,shadow:q.shadow,reflection:[reflection.w,reflection.h]};
      return {shadow,reflection,beauty,scatter,soft,pixel,aspect,w,h,sizeKey:key,mirrorEnabled:reflections};
    }catch(e){
      b.releaseTargets(b.targets.splice(count));throw e;
    }
  }
  install(b,group){
    const [width,height]=group.pixel.output;
    if(b.canvas.width!==width)b.canvas.width=width;
    if(b.canvas.height!==height)b.canvas.height=height;
    Object.assign(this,group);
  }
  resize(quality=this.prefs.quality,scale=this.autoScale){
    const d=this.dimensions(quality,scale);
    if(this.sizeKey===d.key&&this.mirrorEnabled===d.reflections)return;
    const b=this.b,n=b.targets.length;
    const group=this.prepare(b,d);
    this.install(b,group);b.releaseTargets(b.targets.splice(0,n));
  }
  async setReflections(enabled){
    const request=++this.mirrorSeq;
    if(enabled===this.prefs.reflections)return true;
    // A resize or a newly installed device may win while WebGPU validates.
    // Retry once against that live group, never transplant an old device view.
    for(let attempt=0;attempt<2;attempt++){
      const b=this.b,old=this.reflection;
      if(!b||this.lost)return false;
      let staged;
      const allocate=()=>{
        const n=b.targets.length;
        try{return mirrorTarget(b,this.w,this.h,presets[this.prefs.quality],enabled)}
        finally{staged=b.targets.splice(n)}
      };
      try{
        const next=b.type==='WebGPU'?await checkedGPU(b.device,allocate):allocate();
        if(request!==this.mirrorSeq||this.lost)return false;
        if(b!==this.b||old!==this.reflection)continue;
        const i=b.targets.indexOf(old);
        if(i<0)throw Error('Reflection is not in the active target set');
        b.targets[i]=next;
        this.reflection=next;
        this.pixel={...this.pixel,reflection:[next.w,next.h]};
        this.prefs.reflections=this.mirrorEnabled=enabled;
        staged.length=0;
        b.releaseTargets([old]);
        return true;
      }catch(error){
        if(request!==this.mirrorSeq||this.lost)return false;
        // A delayed failure at a retired extent is no verdict on the new
        // target. A failure against the active group still reaches Settings.
        if(b===this.b&&old===this.reflection)throw error;
      }finally{
        if(staged?.length)b.releaseTargets(staged);
      }
    }
    return false;
  }
  adapt(fps,now){
    // Change only after sustained pressure. A shader compilation or a hidden tab is not a benchmark.
    if(this.prefs.quality!=='Auto'||now-this.lastSwitch<4)return;
    const next=clamp(this.autoScale+(fps<47?-.09:fps>58?.04:0),.66,1);
    if(Math.abs(this.autoScale-next)>.015){this.autoScale=next;this.lastSwitch=now}
  }
  draw(cam,draws,actors,time,hit,environment){
    if(this.lost||!this.b)return;
    this.resize();
    const u=this.u,b=this.b,p=this.prefs,q=presets[p.quality],eye=cam.eye,dir=cam.aim.clone().sub(eye).normalize();
    const light=sunWindow(cam.aim.x,q.shadow);
    const vp=perspective(eye,cam.aim,cam.fov,this.aspect);
    this.vp=vp;
    u.fill(0);
    light.toArray(u,32);
    u.set([sunDir.x,sunDir.y,sunDir.z,p.reducedMotion?0:cam.ink||0],52);
    u.set([+p.reflections,+p.shafts,+p.rim,p.exposure],60);
    u.set([+p.vignette,p.bloom?.21:0,q.shadow,0],64);
    // View lighting: [-1,0) lobby blend, [0,1] regular battle track, 2 west
    // aperture under its eave. Recomputed on every view; same in the mirror.
    const lighting=cam.shot==='moon gate'?2:cam.courtShade>0?-cam.courtShade:environment.battle;
    u.set([dir.x,dir.y,dir.z,lighting],68);
    u.set([q.budget,cam.focus||0,q.steps,p.reducedMotion?0:cam.aperture||0],72);
    // Before the blur passes, .z controls stone relief, and .w holds two
    // eight-bit material masks. Reset together with all frame fields.
    u[82]=+(canTraceStone(p.quality)&&p.relief!==false);
    if(hit)u.set([hit.x,hit.y,hit.z,hit.energy],76);
    for(const a of actors){
      if(!a||a.id<0||a.id>=8)continue;
      const i=a.id;
      u.set([a.lit??a.flash??0,a.dissolve||0,a.eyeLine?.x||0,a.eyeLine?.y||0],148+i*4);
      if(a.lightHit)u[83]|=1<<i;
      if(a.launchHit)u[83]|=1<<(i+8);
      if(i===0&&a.kind==='hero'){u[80]=cowlPull(a.cinematicTime);u[81]=a.cheek||0}
      for(let k=0;k<2;k++){
        const foot=a.feet?.[k];if(!foot)continue;
        const [heel,toe]=a.soles?.[k]||[foot,foot];
        u.set([heel.x,heel.z,heel.y,clamp(1-min(heel.y,toe.y)*1.6)*(1-(a.dissolve||0))],84+(i*2+k)*4);
        u.set([toe.x,toe.z,toe.y,a.scale||1],180+(i*2+k)*4);
      }
    }
    const setView=(mat,e,w,h,reflect)=>{
      mat.toArray(u,0);mat.clone().invert().toArray(u,16);
      u.set([e.x,e.y,e.z,time],48);u.set([w,h,1/w,1/h],56);u[67]=reflect?1:0;
    };
    b.begin(this.pose);
    setView(light,eye,q.shadow,q.shadow,false);
    b.pass(this.shadow,u,[b.maps[0]],[['shadow',draws.casters]]);
    if(p.reflections){
      const mirror=vp.clone().multiply(M().makeScale(1,-1,1));
      setView(mirror,V(eye.x,-eye.y,eye.z),this.reflection.w,this.reflection.h,true);
      b.pass(this.reflection,u,[...b.maps,this.shadow.d,this.soft.c],[['sky'],['surface',draws.echo],['particle',draws.reflectedFx]]);
    }
    setView(vp,eye,this.w,this.h,false);
    b.pass(this.beauty,u,[...b.maps,this.shadow.d,this.reflection.c],[['sky'],['surface',draws.world],['mist',draws.mist],['particle',draws.fx]]);
    const reads=[this.beauty.c,this.soft.c,this.shadow.d,this.beauty.d];
    b.pass(this.scatter,u,reads,[['scatter']]);
    const r2=[this.beauty.c,this.scatter.c,this.shadow.d,this.beauty.d];
    u[82]=q.bloom;u[83]=0;b.pass(this.soft,u,r2,[['blur']]);
    u[82]=0;u[83]=q.bloom;b.pass(this.scatter,u,reads,[['blur']]);
    b.pass(null,u,r2,[['tone']]);b.end();
  }
  stats(){
    return{...this.b?.health,pixels:this.pixel,draws:this.b?.draws,frames:this.b?.frame,quality:this.prefs.quality,webgpuAvailable:this.capability};
  }
}
