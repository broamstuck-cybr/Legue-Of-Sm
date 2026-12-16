import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,STRIDE,STONE,IRON} from '../src/mesh.js';
import {courtSill} from '../src/court-edge.js';
import {V} from '../src/math.js';

for(const s of [-1,1])test('The '+(s>0?'east':'west')+' sill closes, stays below the waist and clears its lantern',()=>{
  const g=new Mesh('retaining edge');
  courtSill(g,s);
  const {vertices,indices}=g.pack();
  const tag=i=>vertices[i*STRIDE+7];
  const point=i=>V(...vertices.subarray(i*STRIDE,i*STRIDE+3));
  assert.ok(vertices.every(Number.isFinite));
  assert.ok(indices.length/3<=2080);
  const seams=new Map(),lamp=s>0?8.17:-9.63;
  let pointsBelowGround=0;
  for(let j=0;j<indices.length;j+=3){
    const tri=[indices[j],indices[j+1],indices[j+2]];
    const [a,b,c]=tri.map(point);
    const area=b.clone().sub(a).cross(c.clone().sub(a)).length()*.5;
    assert.ok(area>1e-7);
    assert.ok(tri.every(i=>tag(i)===tag(tri[0])));
    assert.ok([IRON,STONE].includes(tag(tri[0])));
    const gap=[a.x-lamp,b.x-lamp,c.x-lamp];
    assert.ok(Math.min(...gap)>.25||Math.max(...gap)<-.25);
    for(const p of [a,b,c]){
      assert.ok(p.z<-4.14&&p.z>-4.61&&p.y<=.60);
      if(p.y<0)pointsBelowGround++;
    }
    const ids=[a,b,c].map(p=>p.toArray().join('/'));
    for(let i=0;i<3;i++){
      const u=ids[i],v=ids[(i+1)%3],edge=u<v?u+'|'+v:v+'|'+u;
      const record=seams.get(edge)||{count:0,winding:0};record.count++;
      record.winding+=u<v?1:-1;seams.set(edge,record);
    }
  }
  assert.ok(pointsBelowGround>0);
  for(const [edge,usage] of seams)assert.deepEqual(usage,{count:2,winding:0},edge);
});
