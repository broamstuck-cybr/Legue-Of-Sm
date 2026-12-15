import test from 'node:test';
import assert from 'node:assert/strict';
import {impactProfile} from '../src/effects.js';
import {Combat} from '../src/combat.js';

test('only unguarded light cuts and the heavy upward launcher get the focused contact return',()=>{
  const at=.32;
  for(const move of ['attack1','attack2','air1','attack3','air2','q','w','e','r']){
    const event=Object.freeze({type:'hit',move,amount:17,actorId:2,heavy:false,guarded:false});
    const local=['attack1','attack2','air1'].includes(move);
    assert.deepEqual(impactProfile(event,at),{light:local,launcher:false,time:at,strength:1});
    assert.deepEqual(impactProfile({...event,heavy:true},at),{light:move==='w',launcher:move==='w',time:at,strength:1});
    assert.deepEqual(impactProfile({...event,type:'hurt',heavy:true},at),{light:false,launcher:false,time:at,strength:1});
    assert.deepEqual(impactProfile({...event,guarded:true,heavy:true},at),{light:false,launcher:false,time:at,strength:.38});
    assert.deepEqual(impactProfile({...event,guarded:true},at),{light:false,launcher:false,time:at,strength:.38});
    assert.deepEqual(impactProfile({...event,type:'hurt'},at),{light:false,launcher:false,time:at,strength:1});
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
  const launch=strikes.filter(({e})=>e.move==='w'&&!e.guarded);
  assert.ok(launch.length>0);
  for(const {e,style} of launch){
    assert.ok(e.heavy&&style.light&&style.launcher);
    assert.equal(style.strength,1,'keep the heavy spark');
  }
  assert.ok(strikes.some(({e})=>e.move==='r'&&!e.heavy));
  assert.ok(strikes.filter(({e})=>e.move==='r'||e.guarded).every(({style})=>!style.light));
});

test('the first launcher keys off one W hit on a living target, not repeated hitstop frames',()=>{
  const launches=[];
  const b=new Combat(e=>{
    if(e.type==='hit'&&impactProfile(e,b.time).launcher)launches.push(e);
  });
  b.start();
  const hold=[];
  for(let frame=0;frame<=66;frame++){
    if(frame===0)b.action('q');
    if(frame===51)b.action('w');
    b.step(1/60,{attack:false});
    if(frame===58)assert.equal(b.enemies[0].hp,55);
    if(frame>=59&&frame<=62){
      assert.ok(b.hitstop>0);
      hold.push(b.time);
    }
  }
  assert.equal(launches.length,1);
  const [hit]=launches;
  assert.equal(hit.move,'w');
  assert.equal(hit.applied,32);
  assert.equal(hit.actorId,b.enemies[0].id);
  assert.equal(new Set(hold).size,1);
  assert.equal(b.hitstop,0);
  assert.equal(b.enemies[0].hp,23);
  assert.ok(b.enemies[0].y>.5);
});
