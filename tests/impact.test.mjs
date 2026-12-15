import test from 'node:test';
import assert from 'node:assert/strict';
import {impactProfile} from '../src/effects.js';
import {Combat} from '../src/combat.js';

test('only unguarded, light melee hits use the focused material response',()=>{
  const at=.32;
  for(const move of ['attack1','attack2','air1','attack3','air2','q','w','e','r']){
    const event=Object.freeze({type:'hit',move,amount:17,actorId:2,heavy:false,guarded:false});
    const local=['attack1','attack2','air1'].includes(move);
    assert.deepEqual(impactProfile(event,at),{light:local,time:at,strength:1});
    assert.deepEqual(impactProfile({...event,heavy:true},at),{light:false,time:at,strength:1});
    assert.deepEqual(impactProfile({...event,guarded:true},at),{light:false,time:at,strength:.38});
    assert.deepEqual(impactProfile({...event,type:'hurt'},at),{light:false,time:at,strength:1});
  }
});

test('the contact style follows actual landed events and never retints the earned ultimate',()=>{
  const strikes=[];
  const b=new Combat(e=>{if(e.type==='hit')strikes.push({e,style:impactProfile(e,b.time)})});
  b.start();
  for(let i=0;i<1750&&b.status==='playing';i++){
    if(i%45===0)b.action('qwer'[i/45%4]);
    b.step(1/60,{attack:true});
  }
  assert.equal(b.status,'won');
  assert.equal(b.hero.hp,106);
  assert.ok(strikes.some(({e,style})=>e.move==='attack2'&&style.light));
  assert.ok(strikes.some(({e})=>e.move==='r'&&!e.heavy));
  assert.ok(strikes.filter(({e})=>e.move==='r'||e.guarded).every(({style})=>!style.light));
});
