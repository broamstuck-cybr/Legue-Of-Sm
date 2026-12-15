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
