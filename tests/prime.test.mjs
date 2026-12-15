import test from 'node:test';
import assert from 'node:assert/strict';
import {opponentSlots} from '../src/combat.js';
import {primeOpponents} from '../src/prime.js';

function deferred(){
  let resolve,reject;
  const promise=new Promise((ok,bad)=>{resolve=ok;reject=bad});
  return {promise,resolve,reject};
}

test('the preflight follows actual enemy palette slots and reuses repeat opponents',async()=>{
  const atlas=deferred(),calls=[],cache=new Set();
  const models={get(kind,id){
    calls.push([kind,id]);
    cache.add(kind+':'+id);
    if(calls.length===7)atlas.resolve('maps');
  }};
  const slots=[['fiend',1],['fiend',2],['ronin',1],['fiend',2],['fiend',3],['oni',1],['fiend',2]];
  assert.deepEqual(Array.from(opponentSlots()),slots);
  let tasks=0;
  const job=primeOpponents(atlas.promise,models,async()=>{assert.equal(tasks++,calls.length)});
  assert.equal(calls.length,0);
  assert.equal(await job,'maps');
  assert.deepEqual(calls,slots);
  assert.equal(cache.size,5);
});

test('a fast atlas wins even when a background tab suspends timers',async()=>{
  const task=deferred(),models=[];
  const job=primeOpponents(Promise.resolve('early'),{get:k=>models.push(k)},()=>task.promise);
  assert.equal(await job,'early');
  task.resolve();
  await Promise.resolve();
  assert.deepEqual(models,[]);
});

test('a completed worker cancels the next role, not the current synchronous build',async()=>{
  const atlas=deferred(),task=deferred(),calls=[];
  const job=primeOpponents(atlas.promise,{get(k,id){calls.push([k,id]);atlas.resolve(1)}},
    ()=>calls.length?task.promise:Promise.resolve());
  assert.equal(await job,1);
  task.resolve();
  await Promise.resolve();
  assert.deepEqual(calls,[['fiend',1]]);
});

test('worker and model failures are not silently downgraded to ready',async()=>{
  const task=deferred();
  const failed=primeOpponents(Promise.reject(Error('transfer failed')),{get(){throw Error('unexpected model')}},()=>task.promise);
  await assert.rejects(failed,/transfer failed/);
  task.resolve();
  const never=deferred();
  await assert.rejects(primeOpponents(never.promise,{get(){throw Error('bad geometry')}},async()=>{}),/bad geometry/);
});
