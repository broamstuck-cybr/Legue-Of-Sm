import test from 'node:test';
import assert from 'node:assert/strict';
import {Fighters,model} from '../src/character.js';
import {STRIDE} from '../src/mesh.js';
import {primeOpponents,queueReinforcements} from '../src/prime.js';

test('compact start retains one donor; other slots match direct construction',async()=>{
  const figures=new Fighters(true);
  let ready;
  const maps=new Promise(ok=>{ready=ok});
  const waiting=primeOpponents(maps,figures,()=>Promise.resolve());
  await new Promise(done=>setImmediate(done));
  assert.deepEqual([...figures.models.keys()],['hero:0','fiend:1']);
  ready(42);assert.equal(await waiting,42);
  const donor=figures.get('fiend',1);
  assert.ok(donor.data.vertices.byteLength+donor.data.indices.byteLength<2*1024**2,'compact donor exceeded 2 MiB');
  for(let id=2;id<=3;id++){
    const m=figures.get('fiend',id),stock=model('fiend',id);
    assert.equal(m.name,stock.name);
    assert.deepEqual(m.data,stock.data);
    assert.notEqual(m.data.vertices.buffer,donor.data.vertices.buffer);
    assert.equal(m.data.indices,donor.data.indices);
    assert.equal(figures.get('fiend',id),m);
  }
  assert.deepEqual(donor.data,model('fiend',1).data);
});

// The fake's lifetime is synchronous and local to this isolated test file.
function trial(t,setup=()=>{}){
  const initial=globalThis.Worker;
  let worker,stopped=0;
  t.after(()=>{if(initial)globalThis.Worker=initial;else delete globalThis.Worker});
  globalThis.Worker=class {
    constructor(url){assert.match(url,/^blob:/);worker=this;setup()}
    postMessage(slots){this.slots=slots}
    terminate(){stopped++}
  };
  const figures=Object.create(Fighters.prototype);
  figures.models=new Map();
  const stop=queueReinforcements(figures,'/* no remote requests */');
  t.after(()=>stop?.());
  return {worker,figures,stop,closes:()=>stopped};
}
test('optional reserve transfers once and cannot replace geometry already drawn',t=>{
  const {worker,figures,closes,stop}=trial(t);
  assert.deepEqual(worker.slots,[['ronin',1],['oni',1]]);
  const drawn=figures.get('ronin',1);
  worker.onmessage({data:{name:'ronin:1',...model('ronin',1).data}});
  assert.equal(figures.get('ronin',1),drawn);
  assert.equal(closes(),0);
  const boss=model('oni',1);
  worker.onmessage({data:{name:boss.name,...boss.data}});
  assert.equal(figures.get('oni',1).data.vertices,boss.data.vertices);
  assert.equal(figures.get('oni',1).data.indices,boss.data.indices);
  assert.equal(closes(),1);
  stop();assert.equal(closes(),1);
  assert.equal(queueReinforcements(figures,'unused'),undefined);
});
test('an unavailable reserve worker leaves ordinary synchronous geometry available',t=>{
  const {figures}=trial(t,()=>{throw Error('unavailable')});
  assert.equal(figures.models.size,0);
  assert.equal(figures.get('oni',1).name,'oni:1');
});
test('malformed or interrupted transfer retires once; late replies cannot add data',t=>{
  const {worker,figures,closes}=trial(t);
  worker.onmessage({data:{name:'ronin:1',vertices:new Float32Array(STRIDE-1),indices:new Uint32Array(3)}});
  worker.onmessageerror();
  worker.onmessage({data:{name:'oni:1',vertices:new Float32Array(STRIDE),indices:new Uint32Array(3)}});
  assert.equal(closes(),1);
  assert.deepEqual([...figures.models],[]);
});
test('worker errors are consumed only on the optional preparation path',t=>{
  const {worker,figures,closes}=trial(t);
  let prevented=false;
  worker.onerror({preventDefault(){prevented=true}});
  assert.equal(prevented,true);assert.equal(closes(),1);
  assert.equal(figures.models.size,0);
});
