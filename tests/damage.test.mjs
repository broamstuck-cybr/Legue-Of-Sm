import test from 'node:test';
import assert from 'node:assert/strict';
import {DamageReadout} from '../src/damage-readout.js';
import {Combat} from '../src/combat.js';
import {defaults,valid} from '../src/controls.js';
import {M} from '../src/math.js';

function fixture(){
  const createElement=()=>({style:{},children:[],append(n){this.children.push(n)},prepend(n){this.children.unshift(n)},setAttribute(){}});
  const ui=createElement();
  const saved=globalThis.document;
  globalThis.document={createElement};
  let view;
  try{view=new DamageReadout(ui)}finally{
    if(saved===undefined)delete globalThis.document;else globalThis.document=saved;
  }
  const slots=ui.children[0].children;
  const visible=()=>slots.filter(n=>!n.hidden);
  const event=(id,n,x=.31)=>({type:'hit',actorId:id,x,y:0,z:0,dir:1,amount:99,applied:n});
  return {view,slots,visible,event};
}
test('damage feedback uses resolved HP only and cannot grow beyond three elements',()=>{
  assert.equal(defaults.hitNumbers,false);assert.equal(valid('hitNumbers',true),true);
  const {view,slots,event}=fixture();
  assert.equal(slots.length,3);
  for(const type of ['skill','hurt','swing','death'])view.hit({...event(1,5),type},0);
  for(const amount of [0,-2,Infinity,NaN])view.hit(event(1,amount),0);
  assert.equal(view.slots.filter(n=>n.id>=0).length,0);
  for(const [s,amount] of [[0,37],[.33,17],[.62,20]])view.hit(event(1,amount),s);
  assert.equal(slots[0].textContent,'74');
  view.hit(event(2,6),.64);
  assert.equal(slots[1].textContent,'6');
  view.hit(event(1,4),1.09);
  assert.equal(slots[0].textContent,'4');
  for(let i=1;i<201;i++)view.hit(event(i,9),1.12+i*.01);
  assert.equal(slots.length,3);
  view.clear();assert.ok(slots.every(n=>n.hidden));
});

test('the active camera can suppress labels, clear them on retry, or lock their drift',()=>{
  const {view,visible,event}=fixture();
  const old=globalThis.window;
  globalThis.window={innerWidth:1000,innerHeight:600};
  try{
    const vp=M(),actors=[{id:0,x:-.3,y:-1,z:0},{id:1,x:.31,y:-1,z:0}];
    view.hit(event(1,17),.11);
    view.paint(vp,actors,.14,{reduced:true});
    assert.equal(visible().length,1);
    const held=visible()[0].style.transform;
    view.paint(vp,actors,.33,{reduced:true});
    assert.equal(visible()[0].style.transform,held);
    view.paint(vp,actors,.345,{cut:true});
    assert.equal(visible().length,0);
    view.paint(vp,actors,.88);
    assert.equal(visible().length,0);
    view.hit(event(1,12),1);view.paint(vp,actors,1.05);
    assert.equal(visible().length,1);
    view.clear();assert.equal(visible().length,0);
  }finally{
    if(old===undefined)delete globalThis.window;else globalThis.window=old;
  }
});
test('each readout credits actual enemy HP deducted, including the final overkill',()=>{
  const seen=new Map(),hits=[];
  const combat=new Combat(e=>{
    if(e.type==='wave'){
      seen.clear();
      for(const actor of combat.enemies)seen.set(actor.id,actor.hp);
    }
    if(e.type!=='hit')return;
    const foe=combat.enemies.find(a=>a.id===e.actorId),before=seen.get(foe.id);
    assert.equal(e.applied,before-foe.hp);
    assert.equal(e.applied,Math.min(before,e.amount));
    hits.push(e);seen.set(foe.id,foe.hp);
  });
  combat.start();
  for(let i=0;i<1750&&combat.status==='playing';i++){
    if(i%45===0)combat.action('qwer'[i/45%4]);
    combat.step(1/60,{attack:true});
  }
  assert.equal(combat.status,'won');
  assert.ok(hits.some(e=>e.applied<e.amount),'did not sample an overkill');
  assert.deepEqual(hits.slice(0,3).map(e=>e.applied),[37,17,20]);
});
