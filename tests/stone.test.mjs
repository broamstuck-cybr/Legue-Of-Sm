import test from 'node:test';
import assert from 'node:assert/strict';
import {Sanctuary} from '../src/world.js';
import {STRIDE,FLOOR} from '../src/mesh.js';
import {canTraceStone,presets} from '../src/render.js';
import {defaults,valid} from '../src/controls.js';

let stage;
const world=()=>(stage??=new Sanctuary());

test('court: retain authored near order and every static reflection participant',()=>{
  const w=world();
  const near=[w.grove,w.ruins,w.grass,...w.garden];
  assert.equal(w.near.length,near.length);
  near.forEach((mesh,i)=>assert.equal(w.near[i],mesh));
  const mirror=[w.far,w.mid,...near];
  assert.equal(w.land.length,mirror.length);
  mirror.forEach((mesh,i)=>assert.equal(w.land[i],mesh));
  const staticMembers=[...w.near,w.floor,w.mid,w.far];
  assert.equal(new Set(staticMembers).size,mirror.length+1);
  assert.ok(staticMembers.every(m=>m.data.indices.length&&!m.dynamic));
  for (const m of [w.fog,w.rain,w.glow])assert.ok(!staticMembers.includes(m));
});

test('stone: paver caps keep outward normals and one continuous rain ramp per chipped slab',()=>{
  const {vertices:v,indices:i}=world().floor.data;
  const rings=new Map();
  let dais=0;
  for(let t=0;t<i.length;t+=3){
    const ids=[i[t],i[t+1],i[t+2]].map(k=>k*STRIDE);
    const [a,b,c]=ids;
    if(v[a+7]!==FLOOR)continue;
    if(v[a+15]===0){dais++;continue}
    for(const j of ids){
      assert.equal(v[j+15],1);
      assert.ok(v[j+5]>.98,'a corner rolled through the surface');
    }
    const key=v.slice(a,a+3).join(',');
    const item=rings.get(key)??{count:0,inset:v[a+14],distance:Infinity};
    assert.equal(v[a+14],item.inset,'one centre value must serve every adjacent face');
    assert.equal(v[b+14],0);assert.equal(v[c+14],0);
    const dx=v[c]-v[b],dz=v[c+2]-v[b+2];
    const d=Math.abs(dx*(v[a+2]-v[b+2])-dz*(v[a]-v[b]))/Math.hypot(dx,dz);
    item.distance=Math.min(item.distance,d);
    item.count++;rings.set(key,item);
  }
  assert.ok(rings.size>150&&dais>0);
  for(const ring of rings.values()){
    assert.equal(ring.count,8);
    assert.ok(ring.inset>.40&&ring.inset<.50);
    // The smallest beveled corners sit far from the origin. Allow for
    // float32 position quantisation when rebuilding their line equations.
    assert.ok(Math.abs(ring.inset-ring.distance)<.0002);
  }
});

test('stone: only fixed high tiers expose the ray-marched paver relief switch',()=>{
  assert.deepEqual(Object.keys(presets).filter(canTraceStone),['High','Cinema','Ultra']);
  assert.ok(defaults.relief&&valid('relief',false)&&valid('relief',true));
  assert.equal(valid('relief','false'),false);
});
