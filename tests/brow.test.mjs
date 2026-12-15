import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,STRIDE} from '../src/mesh.js';
import {V} from '../src/math.js';
import {sculptFace} from '../src/face.js';
import {browTransfer} from '../src/brow-transfer.js';

// A prefix exercises appending the face after clothing and weapons.
function frame(kind,transfer=null){
  const g=new Mesh(kind);
  for(let i=0;i<13;i++)g.vertex(V(i,1,0),V(0,1,0),[1,1,1],3,0,0,.8);
  const prefix=g.n;
  g.bone=kind==='hero'?3:35;
  sculptFace(g,kind,transfer);
  return {prefix,...g.pack()};
}

test('1001 directional fringe transfer travels only in the upper skin visibility lane',()=>{
  const original=frame('hero'),painted=frame('hero',browTransfer);
  const v=painted.vertices;
  assert.deepEqual(original.indices,painted.indices);
  assert.equal(original.vertices.length,v.length);
  let last=-1,directional=0;
  for(const [j,code] of browTransfer){
    const i=(painted.prefix+j)*STRIDE;
    assert.ok(j>last,'duplicate or unordered point');last=j;
    assert.ok([3,22].includes(v[i+3]),'moving lash, iris or mouth');
    assert.equal(v[i+7],13);
    assert.ok(v[i+1]>=-.014001&&v[i+1]<=.068001&&v[i+2]>.043999,'unexpected receiver');
    assert.equal(v[i+11],code+1,'missing packed visibility');
    const taps=[code%32,Math.floor(code/32)%32,Math.floor(code/1024)];
    assert.ok(taps.every(n=>Number.isInteger(n)&&n>=0&&n<=24));
    if(Math.abs(taps[0]-taps[2])>3)directional++;
    // Everything except the decoded lane must be an exact copy.
    v[i+11]=original.vertices[i+11];
  }
  assert.deepEqual(original.vertices,v);
  assert.ok(directional>browTransfer.length*.1,'collapsed into non-directional AO');
});

test('Scarlet and her eyelids never inherit the 1001 transfer',()=>{
  assert.deepEqual(frame('ronin',browTransfer),frame('ronin'));
});

test('a stale brow table must not overwrite a different material or actor',()=>{
  assert.throws(()=>frame('hero',[[100000,1]]),/Stale 1001 brow/);
});
