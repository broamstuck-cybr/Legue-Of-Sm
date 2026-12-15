import test from 'node:test';
import assert from 'node:assert/strict';
import {Sanctuary} from '../src/world.js';
import {IRON,LIGHT,STONE,STRIDE} from '../src/mesh.js';

test('only the two solid roof backs block the warm court lamps',()=>{
  const w=new Sanctuary();
  const lamps=w.lights.filter(({p})=>p.z===-2.1);
  assert.equal(lamps.length,2);
  const sums=lamps.map(()=>({slate:0,cap:0,opening:0}));
  for(const m of [w.floor,...w.land]){
    const v=m.data.vertices;
    for(let i=0;i<v.length;i+=STRIDE){
      const x=v[i],y=v[i+1],z=v[i+2],kind=v[i+7],mask=v[i+15];
      if(kind!==STONE&&kind!==IRON&&kind!==LIGHT)continue;
      const j=lamps.findIndex(({p})=>Math.abs(x-p.x)<.253&&Math.abs(z-p.z)<.253);
      if(kind===LIGHT&&j>=0&&m===w.ruins){
        assert.equal(mask,0,'keep the paper opening uncovered');
        sums[j].opening++;
      }
      if(kind===LIGHT||mask>=0)continue;
      assert.equal(m,w.ruins);
      assert.ok(j>=0&&y>=.773&&y<=.976,'mask spilled outside a court lamp top');
      const p=lamps[j].p;
      const dot=(p.x-x)*v[i+4]+(p.y-y)*v[i+5]+(p.z-z)*v[i+6];
      const min=kind===IRON?-.90:-.87;
      assert.ok(mask>=min-.00001&&mask<0);
      if(dot<=0)assert.ok(Math.abs(mask-min)<.00001,'opaque back catches direct light');
      sums[j][kind===IRON?'cap':'slate']++;
    }
  }
  for(const s of sums)assert.ok(s.cap>0&&s.slate>0&&s.opening>0);
});
