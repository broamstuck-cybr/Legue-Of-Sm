import test from 'node:test';
import assert from 'node:assert/strict';
import {pass} from '../src/gorge.js';
import {WATERFALL,STRIDE} from '../src/mesh.js';

test('river and waterfall share all eight brink profiles, even at the notch',()=>{
  // The pavilion callback is irrelevant; the four valleys have independent
  // random streams. Read packed floats, just as the GPU sees them.
  const {vertices:v,indices:q}=pass(()=>{})[1].data;
  const crest=new Set(),river=new Set();
  const sheetKind=i=>v[i*STRIDE+7];
  const key=i=>Array.from(v.subarray(i*STRIDE,i*STRIDE+3)).join('/');
  let mouths=0,spills=0,triangles=0;
  for(let i=0;i<v.length/STRIDE;i++){
    const j=i*STRIDE,k=sheetKind(i);
    if(k!==WATERFALL&&k!==29)continue;
    for(let c=0;c<STRIDE;c++)assert.ok(Number.isFinite(v[j+c]),'non-finite water vertex');
    if(k===WATERFALL&&v[j+13]===0){crest.add(key(i));if(v[j+12]===-1)spills++}
    if(k===29&&v[j+13]===1){river.add(key(i));if(v[j+12]===-1)mouths++}
  }
  for(let i=0;i<q.length;i+=3){
    const k=sheetKind(q[i]);if(k!==WATERFALL&&k!==29)continue;
    const a=q[i]*STRIDE,b=q[i+1]*STRIDE,c=q[i+2]*STRIDE;
    const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
    const u=v[c]-v[a],s=v[c+1]-v[a+1],t=v[c+2]-v[a+2];
    assert.ok(Math.hypot(y*t-z*s,z*u-x*t,x*s-y*u)>1e-9,'zero-area water triangle');
    triangles++;
  }
  assert.equal(mouths,8);assert.equal(spills,8);assert.ok(triangles>0);
  assert.deepEqual(crest,river);
});
