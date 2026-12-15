import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../src/render.js';
import {GPUBackend} from '../src/gpu.js';
import {GLBackend} from '../src/gl.js';
import {perspective,V,sunlight} from '../src/math.js';
import {binding,valid} from '../src/controls.js';

function fixture(){
  const canvas=()=>({width:0,height:0,addEventListener(){}});
  globalThis.document={createElement:canvas};
  globalThis.devicePixelRatio=1.75;
  const host={clientWidth:1920,clientHeight:1080,replaceChildren(c){this.current=c}};
  const r=new Renderer(host,{}, {quality:'Auto',reflections:true});
  const backend=(type='WebGL 2')=>({
    type,canvas:canvas(),targets:[],disposed:false,
    target(w,h){const rt={w,h};this.targets.push(rt);return rt},
    releaseTargets(batch=this.targets){for(const t of batch)t.released=true;batch.length=0},
    dispose(){this.disposed=true;this.releaseTargets()},
    device:{pushErrorScope(){},popErrorScope(){return Promise.resolve(null)}}
  });
  const b=r.b=backend();r.resize();host.current=b.canvas;
  return {r,b,host,backend};
}
const swap=async(make,body)=>{
  const restore=GPUBackend.create;GPUBackend.create=make;
  try{await body()}finally{GPUBackend.create=restore}
};
test('physical near and far map to one and zero for camera and shadow views',()=>{
  const view=perspective(V(0,0,0),V(0,0,-1),44,16/9);
  const depths=[.055,.1,.5,1,4,25,100,260].map(d=>V(0,0,-d).applyMatrix4(view).z);
  assert.ok(Math.abs(depths[0]-1)<1e-10&&Math.abs(depths.at(-1))<1e-10);
  assert.ok(depths.slice(1).every((x,i)=>x<depths[i]));
  const light=sunlight(V(0,0,0),V(0,0,1),16);
  assert.ok(Math.abs(V(0,0,54).applyMatrix4(light).z-1)<1e-9);
  assert.ok(Math.abs(V(0,0,-58).applyMatrix4(light).z)<1e-9);
});
test('Auto still lowers the internal resolution on high DPI capped surfaces',()=>{
  const {r}=fixture();
  assert.equal(r.w,1500);
  for(let i=1;i<=5;i++)r.adapt(31,i*5);
  r.resize();
  assert.equal(r.w,990);assert.deepEqual(r.pixel.output,[2304,1296]);
});
test('stale Ultra rejection never displaces a later Smooth request',async()=>{
  const {r,b}=fixture();
  let reject;
  await swap(()=>new Promise((_,f)=>{reject=f}),async()=>{
    const pending=r.select('Ultra');await r.select('Smooth');reject(new Error('Adapter unavailable'));
    assert.equal(await pending,false);assert.equal(r.prefs.quality,'Smooth');
    assert.equal(r.b,b);assert.equal(b.disposed,false);
  });
});
test('superseded adapter success is disposed, never presented',async()=>{
  const {r,b,backend,host}=fixture(),late=backend('WebGPU');
  let done;
  await swap(()=>new Promise(resolve=>{done=resolve}),async()=>{
    const pending=r.select('Ultra');await r.select('High');done(late);await pending;
    assert.equal(r.b,b);assert.equal(host.current,b.canvas);
    assert.equal(r.prefs.quality,'High');assert.equal(late.disposed,true);
  });
});
test('a failed in-place allocation keeps all current targets and preferences',async()=>{
  const {r,b}=fixture(),old=b.targets.slice(),size=r.pixel;
  const target=b.target;
  b.target=function(...args){if(this.targets.length===7)throw Error('out of texture memory');return target.apply(this,args)};
  await assert.rejects(()=>r.select('High'),/texture memory/);
  assert.equal(r.prefs.quality,'Auto');assert.equal(r.pixel,size);
  assert.deepEqual(b.targets,old);assert.ok(old.every(t=>!t.released));
  b.target=target;await r.select('Balanced');assert.equal(b.targets.length,5);
  assert.ok(old.every(t=>t.released));
});
test('an async WebGPU allocation error falls back to a complete GL frame',async()=>{
  const {r,b,backend,host}=fixture(),fail=backend('WebGPU');
  fail.device.popErrorScope=async()=>Error('asset allocation rejected');
  await swap(async()=>fail,async()=>{
    await r.select('Ultra');assert.equal(fail.disposed,true);
    assert.equal(r.b,b);assert.equal(b.disposed,false);assert.equal(host.current,b.canvas);
    assert.notEqual(r.prefs.quality,'Ultra');assert.equal(r.b.targets.length,5);
    assert.equal(r.capability,false);
  });
});
test('the two control layouts cannot also trigger a strike or launcher by moving',()=>{
  assert.equal(binding('KeyJ',true),'attack');assert.equal(binding('KeyA',true),'attack');
  assert.equal(binding('KeyW',true),'w');assert.equal(binding('KeyF',false),'w');
  assert.equal(binding('KeyA',false),undefined);assert.equal(binding('KeyW',false),undefined);
  assert.equal(valid('quality','Ultra'),true);assert.equal(valid('__proto__',true),false);
  assert.equal(valid('quality','constructor'),false);assert.equal(valid('audio','true'),false);
  assert.equal(valid('exposure',NaN),false);assert.equal(valid('exposure',1.8),false);
});

test('a first layout notification must not discard an already sized frame',async()=>{
  const {r,b,host}=fixture(),first=[...b.targets];
  const oldObserver=globalThis.ResizeObserver,oldSecure=globalThis.isSecureContext;
  const deliveries=[];
  globalThis.ResizeObserver=class{constructor(cb){deliveries.push(cb)}observe(){}};
  globalThis.isSecureContext=false;
  try{
    await r.init();
    for(const fire of deliveries)fire([{target:host}]);
    r.resize();r.resize();
    for(let i=0;i<first.length;i++){
      assert.equal(b.targets[i],first[i]);assert.ok(!first[i].released);
    }
    const oldWidth=r.w;
    host.clientWidth=641;host.clientHeight=353;
    r.resize();
    assert.notEqual(r.w,oldWidth);
    assert.deepEqual(r.pixel.output,[1122,618]);
    assert.equal(r.aspect,641/353);
    const newColor=r.beauty;
    assert.notEqual(newColor,first[2]);
    assert.ok(first[2].released);
    r.resize();assert.equal(r.beauty,newColor);
  }finally{
    if(oldObserver===undefined)delete globalThis.ResizeObserver;else globalThis.ResizeObserver=oldObserver;
    if(oldSecure===undefined)delete globalThis.isSecureContext;else globalThis.isSecureContext=oldSecure;
  }
});

test('same dimensions do not prevent fresh target allocation on device loss',async()=>{
  const {r,backend,host}=fixture(),a=backend('WebGPU'),b=backend('WebGPU');
  const next=[a,b];
  await swap(async canvas=>Object.assign(next.shift(),{canvas}),async()=>{
    await r.select('Ultra');
    const previousSize=r.sizeKey;
    const old=r.beauty;
    r.lost=true;
    await r.select('Ultra');
    assert.equal(r.sizeKey,previousSize);
    assert.equal(r.b,b);assert.equal(host.current,b.canvas);
    assert.equal(r.lost,false);assert.equal(a.disposed,true);
    assert.equal(b.targets.length,5);assert.notEqual(r.beauty,old);
    const live=r.beauty;
    r.resize();assert.equal(r.beauty,live);
  });
});

async function ultra(){
  const {r,backend,host}=fixture(),b=backend('WebGPU');
  await swap(async canvas=>Object.assign(b,{canvas}),()=>r.select('Ultra'));
  return {r,b,host,backend};
}
function assertOnlyMirrorChanged(r,b,old){
  assert.equal(b.targets.length,5);
  assert.deepEqual(b.targets,[r.shadow,r.reflection,r.beauty,r.scatter,r.soft]);
  for(const [i,t] of old.entries()){
    if(i===1){assert.equal(t.released,true);assert.notEqual(r.reflection,t)}
    else{assert.equal(t,b.targets[i]);assert.ok(!t.released)}
  }
}
test('GL and GPU reflection toggles replace only the mirror color and depth',async()=>{
  for(const {r,b} of [fixture(),await ultra()]){
    const initial=[...b.targets],before=r.stats().pixels;
    assert.equal(await r.setReflections(false),true);r.resize();
    assertOnlyMirrorChanged(r,b,initial);
    assert.equal(r.prefs.reflections,false);
    assert.deepEqual(r.pixel.reflection,[2,2]);
    assert.ok(before.reflection[0]>2);
    const off=b.targets.slice();
    await r.setReflections(false);r.resize();
    assert.equal(r.reflection,off[1]);
    assert.equal(await r.setReflections(true),true);r.resize();
    assertOnlyMirrorChanged(r,b,off);
    assert.deepEqual(r.pixel,before);
  }
});

test('incomplete GL mirror is released without retiring the presented targets',async()=>{
  const {r,b}=fixture(),live=b.targets.slice(),pixel=r.pixel;
  const target=b.target;let failed;
  b.target=function(...args){failed=target.apply(this,args);throw Error('incomplete frame')};
  await assert.rejects(r.setReflections(false),/incomplete frame/);
  assert.equal(failed.released,true);
  assert.equal(r.prefs.reflections,true);
  r.resize();
  assert.equal(r.pixel,pixel);assert.deepEqual(b.targets,live);
  assert.ok(live.every(x=>!x.released));
  b.target=target;await r.setReflections(false);
  assertOnlyMirrorChanged(r,b,live);
});

test('WebGPU validates the detached mirror before committing a switch',async()=>{
  const {r,b}=await ultra(),live=b.targets.slice(),pixel=r.pixel;
  const target=b.target,events=[];let failed,finish;
  b.target=function(...args){failed=target.apply(this,args);return failed};
  b.device.pushErrorScope=name=>events.push(name);
  b.device.popErrorScope=()=>events.length===2?(events.push('validate'),Promise.resolve(null)):
    (events.push('allocate'),new Promise(resolve=>{finish=resolve}));
  const pending=r.setReflections(false);
  assert.deepEqual(events,['out-of-memory','validation','validate','allocate']);
  r.resize();
  assert.equal(r.prefs.reflections,true);assert.deepEqual(b.targets,live);
  assert.equal(r.pixel,pixel);
  finish(Error('reserve failed'));
  await assert.rejects(pending,/reserve failed/);
  assert.equal(failed.released,true);assert.deepEqual(b.targets,live);
  assert.ok(live.every(x=>!x.released));
  assert.equal(r.prefs.reflections,true);assert.equal(r.pixel,pixel);
  b.device.popErrorScope=async()=>null;
  await r.setReflections(false);assertOnlyMirrorChanged(r,b,live);
});

test('a newer reflection request wins even if the prior scope rejects late',async()=>{
  const {r,b}=await ultra(),live=b.targets.slice();
  let finish;const gate=new Promise(resolve=>{finish=resolve});
  b.device.popErrorScope=()=>gate;
  const pending=r.setReflections(false);
  assert.equal(await r.setReflections(true),true);
  finish(Error('late rejected scope'));
  assert.equal(await pending,false);r.resize();
  assert.ok(live.every(x=>!x.released));assert.deepEqual(b.targets,live);
  assert.equal(r.prefs.reflections,true);
});

test('a real resize during GPU validation retires the stale staged mirror before retry',async()=>{
  const {r,b,host}=await ultra(),target=b.target,created=[];
  let finish;const gate=new Promise(resolve=>{finish=resolve});
  b.device.popErrorScope=()=>gate;
  b.target=function(...args){const t=target.apply(this,args);created.push(t);return t};
  const pending=r.setReflections(false);
  host.clientWidth=410;host.clientHeight=690;r.resize();
  const resized=b.targets.slice();
  assert.equal(created.length,6);assert.ok(!created[0].released);
  assert.equal(r.prefs.reflections,true);
  finish(null);
  assert.equal(await pending,true);
  assert.equal(created[0].released,true);assert.equal(created.length,7);
  assertOnlyMirrorChanged(r,b,resized);r.resize();assert.equal(r.reflection,created[6]);
  assert.deepEqual(r.pixel.reflection,[2,2]);assert.equal(r.aspect,410/690);
});

test('a retired GPU can never install its staged mirror on a replacement backend',async()=>{
  const {r,b,backend}=await ultra(),fresh=backend('WebGPU');
  let finish;const gate=new Promise(resolve=>{finish=resolve});
  b.device.popErrorScope=()=>gate;
  const pending=r.setReflections(false);
  r.lost=true;
  await swap(async canvas=>Object.assign(fresh,{canvas}),()=>r.select('Ultra'));
  const live=fresh.targets.slice();
  finish(null);
  assert.equal(await pending,true);
  assert.equal(r.b,fresh);assert.ok(b.disposed);
  assertOnlyMirrorChanged(r,fresh,live);
  assert.equal(r.prefs.reflections,false);assert.deepEqual(r.pixel.reflection,[2,2]);
});

test('native allocation paths release partial color resources on a failed depth',async()=>{
  const {r,b}=fixture(),glColor={},frame={},dropped=[],old=b.targets.slice();
  b.target=GLBackend.prototype.target;b.releaseTargets=GLBackend.prototype.releaseTargets;
  b.g={createFramebuffer:()=>frame,deleteFramebuffer:o=>dropped.push(o),deleteTexture:o=>dropped.push(o)};
  b.texture=(_w,_h,depth)=>{if(depth)throw Error('depth');return glColor};
  await assert.rejects(r.setReflections(false),/depth/);
  assert.deepEqual(dropped,[glColor,frame]);assert.deepEqual(b.targets,old);
  const gpu=await ultra(),active=gpu.b.targets.slice(),usage=globalThis.GPUTextureUsage;
  globalThis.GPUTextureUsage={TEXTURE_BINDING:1,RENDER_ATTACHMENT:2};
  try{
    gpu.b.target=GPUBackend.prototype.target;
    gpu.b.releaseTargets=GPUBackend.prototype.releaseTargets;
    const gpuColor={destroy:()=>dropped.push(gpuColor)};
    gpu.b.device.createTexture=({format})=>{if(format==='depth32float')throw Error('GPU depth');return gpuColor};
    await assert.rejects(gpu.r.setReflections(false),/GPU depth/);
    assert.equal(dropped[2],gpuColor);assert.equal(dropped.length,3);
    assert.deepEqual(gpu.b.targets,active);
    assert.ok(gpu.r.prefs.reflections);
  }finally{
    if(usage===undefined)delete globalThis.GPUTextureUsage;else globalThis.GPUTextureUsage=usage;
  }
});

test('an obsolete wide allocation error does not veto the latest narrow ON request',async()=>{
  const {r,b,host}=await ultra();
  await r.setReflections(false);
  const created=[],target=b.target;
  b.target=function(...args){const t=target.apply(this,args);created.push(t);return t};
  let finish;
  const gate=new Promise(resolve=>{finish=resolve});
  b.device.popErrorScope=()=>gate;
  const pending=r.setReflections(true);
  globalThis.devicePixelRatio=1;
  host.clientWidth=375;host.clientHeight=667;r.resize();
  const resized=b.targets.slice();
  assert.equal(r.prefs.reflections,false);
  assert.deepEqual(r.pixel.reflection,[2,2]);
  b.device.popErrorScope=async()=>null;
  finish(Error('wide target rejected'));
  assert.equal(await pending,true);
  assert.equal(r.prefs.reflections,true);
  assertOnlyMirrorChanged(r,b,resized);
  assert.deepEqual(r.pixel.reflection,[435,774]);
  assert.equal(created[0].released,true);
  assert.equal(r.reflection,created.at(-1));
  assert.ok(r.reflection.w<created[0].w);
});

test('light cuts and W on separate actors share the mirror without contaminating a guard or the next frame',()=>{
  const {r,b}=fixture(),frames=[];
  b.maps=[];b.begin=b.end=()=>{};
  b.pass=(target,u)=>frames.push({target,mask:u[83],first:u[152],second:u[156]});
  const cam={eye:V(0,1,4),aim:V(0,1,0),fov:46};
  const draws={casters:[],echo:[],world:[],mist:[],fx:[],reflectedFx:[]};
  const actors=[{id:1,lit:.38,lightHit:false},{id:2,lit:1,lightHit:true},{id:7,lit:0,lightHit:true,launchHit:true}];
  r.draw(cam,draws,actors,12,null,{battle:1});
  for(const target of [r.reflection,r.beauty]){
    const frame=frames.find(v=>v.target===target);
    // Even when the armor pulse has faded, only slot 7 rejects the tail of W's point light.
    assert.equal(frame.mask,(1<<15)|(1<<7)|(1<<2));
    assert.equal(frame.first,Math.fround(.38));
    assert.equal(frame.second,1);
  }
  assert.equal(frames.find(v=>v.target===r.soft).mask,0);
  frames.length=0;
  r.draw(cam,draws,[actors[0]],12.2,null,{battle:1});
  assert.equal(frames.find(v=>v.target===r.beauty).mask,0);
});

test('the gate aperture profile follows both real and mirrored views and clears on the next cut',()=>{
  const {r,b}=fixture(),frames=[];
  b.maps=[];b.begin=b.end=()=>{};
  b.pass=(target,u)=>{if(target===r.beauty||target===r.reflection)frames.push(u[71])};
  const cam={eye:V(0,1,4),aim:V(0,1,0),fov:46};
  const draws={casters:[],echo:[],world:[],mist:[],fx:[],reflectedFx:[]};
  for(const [shot,courtShade,battle] of [['rain basin',0,0],['moon gate',0,0],['valley',0,0],
    ['lobby',1,0],['battle',.5,1],['battle',0,1]]){
    r.draw({...cam,shot,courtShade},draws,[],12,null,{battle});
  }
  assert.deepEqual(frames,[0,0,2,2,0,0,-1,-1,-.5,-.5,1,1]);
});
