import test from 'node:test';
import assert from 'node:assert/strict';
import {Camera} from '../src/camera.js';
import {Combat} from '../src/combat.js';
import {Sanctuary} from '../src/world.js';
import {LIGHT,GLOW,STRIDE} from '../src/mesh.js';

test('paper coordinates follow just the eight lanterns and keep the roof occlusion lane free',()=>{
  const w=new Sanctuary();
  assert.equal(w.lights.length,8);
  const count=w.lights.map(()=>({sides:0,returns:0}));
  for(const mesh of [w.floor,...w.land]){
    const v=mesh.data.vertices;
    for(let i=0;i<v.length;i+=STRIDE){
      if(v[i+7]!==LIGHT)continue;
      if(mesh!==w.ruins){assert.equal(v[i+14],0);continue}
      assert.equal(v[i+15],0);
      const id=w.lights.findIndex(({p,size})=>Math.hypot(v[i]-p.x,v[i+2]-p.z)<.3*size);
      assert.ok(id>=0);
      assert.ok(Math.abs(v[i+12])<1.01&&Math.abs(v[i+13])<1.12);
      const paper=v[i+14];
      assert.ok(paper>0&&paper<=1);
      if(Math.abs(v[i+5])<.1)count[id][paper>.5?'sides':'returns']++;
    }
  }
  for(const n of count)assert.deepEqual(n,{sides:16,returns:16});
});

test('lobby light holds behind overlays and leaves with the exact lens blend, not battle inputs',()=>{
  const w=new Sanctuary(),combat=new Combat(()=>{});combat.start();
  for(const aspect of [16/9,375/667]){
    const camera=new Camera();
    const sample=(mode,dt=0,opts={})=>camera.sample(dt,{mode,aspect,hero:combat.hero,
      actors:[combat.hero],wave:1,t:0,clock:0,...opts});
    const strength=frame=>frame.courtShade||0;
    assert.equal(strength(sample('intro')),0);
    const start=sample('lobby');
    assert.equal(strength(start),1);
    const halo=courtShade=>{
      w.update(1.25,{...start,courtShade},1);
      const v=w.glow.v;
      return v.filter((_,i)=>i%STRIDE===11&&v[i-4]===GLOW);
    };
    const open=halo(0),low=halo(1);
    assert.equal(open.length,8*4*2);
    for(let j=0;j<open.length;j++)assert.ok(low[j]>0&&low[j]<open[j]);
    for(const mode of ['settings','controls']){
      assert.equal(strength(sample(mode)),1);
    }
    camera.freeze();
    assert.equal(strength(sample('photo')),1);
    camera.begin(.8);
    let prior=1;
    for(let i=1;i<=48;i++){
      const value=strength(sample('battle',1/60));
      assert.ok(value>=0&&value<prior&&prior-value<.033);
      prior=value;
    }
    assert.equal(prior,0);
    camera.freeze();
    assert.equal(strength(sample('photo')),0);
    assert.equal(strength(sample('preview')),0);
    camera.begin(0);
    assert.equal(strength(sample('lobby',0,{reduced:true})),1);
    camera.begin(0);
    assert.equal(strength(sample('battle',0,{reduced:true})),0);
  }
});

test('gate dolly only cuts the west lamp flare without moving its billboards or touching another chart',()=>{
  const w=new Sanctuary(),index=w.lights.findIndex(({p})=>p.x===-2.92&&p.z===-2.1);
  assert.ok(index>=0);
  // Only this wick's material chart fits the shader's west aperture.
  let matched=0;
  const v=w.ruins.data.vertices;
  for(let i=0;i<v.length;i+=STRIDE){
    if(v[i+7]!==LIGHT||v[i+14]<=0)continue;
    const near=Math.abs(v[i]+2.92)<.16&&Math.abs(v[i+2]+2.10)<.16;
    const wick=w.lights[index].p;
    assert.equal(near,Math.hypot(v[i]-wick.x,v[i+2]-wick.z)<.3*w.lights[index].size);
    if(near&&Math.abs(v[i+5])<.1)matched++;
  }
  assert.equal(matched,32);
  const camera=new Camera();
  const battle=new Combat(()=>{});
  battle.start();
  for(const aspect of [16/9,375/667]){
    const sample=t=>camera.sample(1/60,{mode:'intro',aspect,hero:battle.hero,actors:[battle.hero],wave:1,t,clock:t});
    let prev;
    for(let frame=310;frame<=436;frame++){
      const t=frame/60,cam=sample(t);
      assert.equal(cam.shot,'moon gate');
      const glow=shot=>{
        w.update(t,{...cam,shot},1);
        return w.glow.v.slice();
      };
      const open=glow('rain basin'),screened=glow(cam.shot);
      assert.equal(open.length,screened.length);
      let changed=0,ratio;
      for(let i=0;i<open.length;i++){
        if(open[i]===screened[i])continue;
        assert.equal(i%STRIDE,11);
        assert.equal(open[i-4],GLOW);
        assert.equal(Math.floor(i/(STRIDE*8)),index);
        ratio=screened[i]/open[i];
        assert.ok(ratio>.2&&ratio<.35);
        changed++;
      }
      assert.equal(changed,8);
      if(prev!==undefined)assert.ok(Math.abs(prev-ratio)<.01);
      prev=ratio;
    }
  }
});
