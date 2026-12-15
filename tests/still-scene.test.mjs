import {test} from 'node:test';
import assert from 'node:assert/strict';
import {StillScene,stopPanel} from '../src/still-scene.js';

function driver(){
  const dimensions={key:'1280x720:Balanced',reflections:true};
  return {
    b:{type:'WebGL 2'},reflection:{},lost:false,
    sizeKey:dimensions.key,mirrorEnabled:true,dimensions:()=>dimensions,
  };
}

test('only unchanged paused and end panels can reuse the GL presentation',()=>{
  const gate=new StillScene(),r=driver();
  assert.equal(gate.retained('pause',r),false);
  for(const mode of ['lobby','intro','preview','photo','battle','settings','pause','victory','defeat']){
    const frozen=['pause','victory','defeat'].includes(mode);
    assert.equal(stopPanel(mode),frozen);
    gate.remember(mode,r);
    assert.equal(gate.retained(mode,r),frozen);
    assert.equal(gate.retained('battle',r),false);
    gate.forget();
    assert.equal(gate.retained(mode,r),false);
  }
  gate.remember('pause',r);
  assert.equal(gate.retained('victory',r),false);
  gate.remember('lobby',r);
  assert.equal(gate.retained('pause',r),false);
});

test('fresh sizes, device recovery and reflection swaps demand a presentation',()=>{
  for(const change of [
    r=>r.dimensions().key='421x729:Balanced',
    r=>r.dimensions().key='1280x720:High',
    r=>r.dimensions().reflections=false,
    r=>r.reflection={},
    r=>r.lost=true,
    r=>r.b=null,
  ]){
    const r=driver(),gate=new StillScene();
    gate.remember('defeat',r);
    assert.ok(gate.retained('defeat',r));
    change(r);
    assert.equal(gate.retained('defeat',r),false);
  }
  const r=driver(),gate=new StillScene();
  r.mirrorEnabled=r.dimensions().reflections=false;
  gate.remember('defeat',r);
  assert.ok(gate.retained('defeat',r),'the 2×2 fallback is a real target');
  r.reflection={};
  assert.equal(gate.retained('defeat',r),false);
  gate.remember('defeat',r);
  assert.ok(gate.retained('defeat',r));
});

test('WebGPU and a lost context never put a stale image in the retention gate',()=>{
  const r=driver(),gate=new StillScene();
  gate.remember('pause',r);r.lost=true;
  gate.remember('pause',r);r.lost=false;
  assert.equal(gate.retained('pause',r),false);
  gate.remember('pause',r);
  r.b={type:'WebGPU'};r.reflection={};
  assert.equal(gate.retained('pause',r),false);
  gate.remember('pause',r);
  assert.equal(gate.retained('pause',r),false);
});
