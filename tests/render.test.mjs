import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../src/render.js';
import {GPUBackend} from '../src/gpu.js';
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
