import test from 'node:test';
import assert from 'node:assert/strict';
import {Ray} from 'three';
import {Sanctuary} from '../src/world.js';
import {LEAF,STRIDE,UP} from '../src/mesh.js';
import {V} from '../src/math.js';

test('the ledge sedges grow out of real substrate and their collars stay still',()=>{
  const world=new Sanctuary(),{vertices:v,indices:q}=world.grass.data;
  const leaves=i=>v[i*STRIDE+7]===LEAF&&v[i*STRIDE+14]<0;
  const first=q.findIndex(leaves);
  assert.ok(first>=0,'missing restrained roots');
  const ids=[...new Set(q.subarray(first))];
  const collars=ids.filter(i=>v[i*STRIDE+14]===-1);
  const roots=collars.filter(i=>v[i*STRIDE+12]===.5&&v[i*STRIDE+13]===0);
  assert.ok(roots.length>0);
  const substrate=[];
  for(const {data:{vertices,indices}} of [world.grass,world.floor]){
    for(let k=0;k<indices.length;k+=3){
      if(vertices[indices[k]*STRIDE+7]===LEAF)continue;
      const tri=Array.from(indices.subarray(k,k+3),i=>V().fromArray(vertices,i*STRIDE));
      if(tri.every(p=>p.z> -3.3)||tri.every(p=>p.z< -4.5))continue;
      substrate.push(tri);
    }
  }
  const hit=V();
  for(const i of roots){
    const base=V().fromArray(v,i*STRIDE),ray=new Ray(base,UP);
    assert.ok(base.y<0&&substrate.some(tri=>ray.intersectTriangle(...tri,false,hit)&&hit.y<.07),
      'underground root has no cover');
  }
  const point=(i,t)=>{
    const p=V().fromArray(v,i*STRIDE);
    const swing=Math.sin(p.x*1.21+p.z*1.63+t*1.55)*(1+v[i*STRIDE+14]);
    return p.addScaledVector(V(.048,.016,.022),swing);
  };
  for(const i of ids){
    assert.ok(leaves(i)&&v[i*STRIDE+14]>=-1);
    assert.equal(v[i*STRIDE+3],0);
    assert.equal(v[i*STRIDE+15],0);
  }
  // Include a full sway and both extremes of drift. Check each of
  // the three vertex normals, not just the average near the taper.
  const xyz=[],normals=[],ab=V(),ac=V();
  for(const i of ids)normals[i]=V().fromArray(v,i*STRIDE+4);
  for(let k=0;k<=32;k++){
    for(const i of ids){
      const p=xyz[i]=point(i,k/7);
      assert.ok(p.z< -3.28);
      if(v[i*STRIDE+14]===-1)assert.ok(p.equals(V().fromArray(v,i*STRIDE)));
    }
    for(let j=first;j<q.length;j+=3){
      const a=q[j],b=q[j+1],c=q[j+2];
      const n=ab.subVectors(xyz[b],xyz[a]).cross(ac.subVectors(xyz[c],xyz[a]));
      assert.ok(n.lengthSq()>1e-12&&n.dot(normals[a])>0&&n.dot(normals[b])>0&&n.dot(normals[c])>0,
        'collapsed or inside-out leaf');
    }
  }
});
