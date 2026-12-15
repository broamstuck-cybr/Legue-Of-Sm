import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat } from '../src/combat.js';

const T=1/120;
function play(single=false) {
  const events=[];
  const c=new Combat(e=>events.push({...e, time:c.time}));
  c.start();
  const foe=c.enemies[0];
  if(single){
    c.enemies.length=1;
    foe.x=1.5; foe.z=0; foe.hp=foe.maxHp=500;
  }
  return { c, foe, events, of:type=>events.filter(e=>e.type===type) };
}
function advance(c,frames,input) {
  for(let n=0;n<frames;n++)c.step(T,input);
}
function until(c,predicate,input,limit=600){
  for(let n=0;n<limit;n++){
    if(predicate())return;
    c.step(T,input);
  }
  assert.fail('simulation failed to reach expected state within '+limit+' ticks');
}

test('no stale actions, cooldowns or simulation time outside a run',()=>{
  const c=new Combat();
  assert.equal(c.action('attack'),false);
  c.step(T,{attack:true});
  assert.equal(c.status,'idle');
  c.start();
  assert.equal(c.action('unknown'),false);
  c.step(0);
  assert.equal(c.time,0);
  c.action('q');
  advance(c,21);
  assert.ok(c.cooldowns.q>0);
  c.action('jump');c.reset();c.start();
  assert.deepEqual(c.cooldowns,{q:0,w:0,e:0});
  assert.equal(c.combo+c.rage+c.time+c.hitstop,0);
  c.step(T);
  assert.equal(c.hero.state,'idle');
});

test('held ground chain has separate one-hit windows, stagger, impulse and a heavy 3–6 frame stop',()=>{
  const {c,foe,of}=play(true);
  until(c,()=>of('hit').length===3,{attack:true});
  assert.deepEqual(of('hit').map(e=>e.move),['attack1','attack2','attack3']);
  assert.equal(of('hit')[2].actorId,foe.id);
  assert.equal(of('hit')[2].heavy,true);
  assert.ok(c.hitstop>=3/60 && c.hitstop<=6/60);
  assert.equal(foe.state,'stagger');
  assert.ok(foe.flash>0 && foe.vx>0);
  assert.equal(c.combo,3);
  assert.ok(c.rage>0);
  const paused=[c.time, c.hero.phase, foe.x, foe.flash];
  advance(c,Math.round(c.hitstop/T));
  assert.deepEqual([c.time,c.hero.phase,foe.x,foe.flash],paused);
  c.step(T);
  assert.ok(foe.x>paused[2]);
  assert.equal(of('hit').length,3);
});

test('input accepted during a frozen frame is executed at the chain cancel point',()=>{
  const {c,of}=play(true);
  c.action('attack');
  until(c,()=>c.hitstop>0);
  assert.equal(c.action('attack'),true);
  advance(c,51);
  assert.deepEqual(of('hit').map(e=>e.move),['attack1','attack2']);
  assert.equal(c.hero.move,'attack2');
  advance(c,150);
  assert.equal(of('hit').length,2);
});

test('jump has air control, cannot double jump, settles on floor and does not autoattack',()=>{
  const {c,of}=play();
  c.action('jump');
  advance(c,25,{x:-1});
  assert.ok(c.hero.x<0 && c.hero.y>1);
  c.action('jump');
  advance(c,52,{x:1,z:1});
  assert.ok(c.hero.vx>0 && c.hero.z>0);
  advance(c,30);
  assert.equal(c.hero.y,0);
  assert.equal(of('jump').length,1);
  assert.equal(of('land').length,1);
  assert.equal(of('swing').length,0);
});

test('W launches both actors, chains two airborne strikes and returns to ground',()=>{
  const {c,foe,of}=play(true);
  c.action('w');
  until(c,()=>c.hero.y>.42 && foe.y>.4,{attack:true});
  assert.ok(c.cooldowns.w>0);
  assert.equal(c.action('w'),false);
  until(c,()=>of('land').length>0,{attack:true});
  assert.deepEqual(of('hit').map(e=>e.move),['w','air1','air2']);
  assert.equal(c.hero.y,0);
  assert.ok(foe.y>=0);
});

test('Q slices through without repeated damage; E covers both sides in three pulses',()=>{
  const {c,foe,of}=play(true);
  c.action('q');advance(c,56);
  assert.ok(c.hero.x>foe.x);
  assert.equal(of('hit').length,1);
  assert.ok(c.cooldowns.q<c.maxCooldowns.q && c.cooldowns.q>0);
  assert.equal(c.action('q'),false);
  const spin=play();
  spin.c.enemies[0].x=-1;
  spin.c.enemies[1].x=1;
  spin.c.action('e');advance(spin.c,110);
  assert.equal(spin.of('hit').length,6);
  for(const dir of [-1,1])assert.equal(spin.of('hit').filter(e=>e.dir===dir).length,3);
});

test('ultimate requires full rage and spends it once, leaps and strikes in five beats',()=>{
  const {c,of}=play(true);
  c.rage=99;assert.equal(c.action('r'),false);
  c.rage=100;assert.equal(c.action('r'),true);
  c.step(T);
  assert.equal(c.rage,0);
  assert.equal(c.action('r'),false);
  advance(c,36);assert.ok(c.hero.y>.35);
  advance(c,165);
  assert.equal(of('ultimate').length,1);
  assert.equal(of('hit').filter(e=>e.move==='r').length,5);
  assert.equal(c.rage,0);
});

test('the wind-up precedes damage, locks its facing and can be sidestepped or dodged',()=>{
  const idle=play(true);
  until(idle.c,()=>idle.of('hurt').length>0);
  assert.ok(idle.of('hurt')[0].time-idle.of('windup')[0].time>.5);
  assert.equal(idle.of('hurt')[0].actorId,0);
  assert.equal(idle.c.hero.state,'stagger');
  assert.ok(idle.c.hero.hp<idle.c.hero.maxHp);
  const side=play(true);
  until(side.c,()=>side.foe.state==='windup');
  const facing=side.foe.facing;
  advance(side.c,65,{z:1});
  assert.equal(side.foe.facing,facing);
  advance(side.c,40);
  assert.equal(side.of('hurt').length,0);
  const evade=play(true);
  until(evade.c,()=>evade.foe.state==='windup' && evade.foe.phase>.84);
  evade.c.action('dodge');advance(evade.c,46,{x:1});
  assert.equal(evade.of('dodge').length,1);
  assert.equal(evade.of('hurt').length,0);
});

test('dead enemies dissolve, waves progress, victory fires once and replay clears state',()=>{
  const {c,of}=play();
  let sawDissolve=false;
  for(let i=0;i<120*55 && c.status==='playing';i++){
    if(i%90===0)c.action(['q','w','e','r'][i/90%4]);
    c.step(T,{attack:true});
    if(c.enemies.some(e=>e.state==='dead' && e.dissolve>0 && e.dissolve<1))sawDissolve=true;
  }
  assert.ok(sawDissolve);
  assert.equal(c.status,'won');
  assert.deepEqual(of('wave').map(e=>e.amount),[1,2,3]);
  assert.ok(c.enemies.some(a=>a.kind==='oni' && a.dissolve===1));
  assert.equal(of('death').length,7);
  const end=c.time;
  advance(c,50,{attack:true});
  assert.equal(c.time,end);
  assert.equal(of('won').length,1);
  c.start();
  assert.equal(c.wave,1);
  assert.equal(c.status,'playing');
  assert.equal(c.hero.hp,c.hero.maxHp);
});

test('unattended runs lose only once, without negative health or input after death',()=>{
  const {c,of}=play();
  advance(c,120*45);
  assert.equal(c.status,'lost');
  assert.equal(c.hero.hp,0);
  assert.equal(c.hero.state,'dead');
  assert.equal(of('lost').length,1);
  assert.equal(c.action('jump'),false);
});

test('fixed ticks reproduce the same results at 30, 60, 120 and 144 Hz',()=>{
  function run(hz){
    const {c,events}=play();
    const input=Object.freeze({attack:true,x:0,z:0});
    for(let i=0;i<hz*8;i++) c.step(1/hz,input);
    return [events,c.wave,c.hero,c.enemies,c.combo,c.rage,c.time];
  }
  const ref=run(120);
  for(const hz of [30,60,144])assert.deepEqual(run(hz),ref);
});

test('adversarial movement stays inside the court, phase/health/rage remain finite',()=>{
  const {c}=play();
  for(let i=0;i<2400;i++){
    if(i%41===0)c.action(['jump','attack','dodge','q','w','e','r'][i/41%7]);
    c.step(T,{x:i%840<420?1:-1,z:i%216<108?-1:1,attack:i%60<12});
    for(const actor of [c.hero,...c.enemies]){
      assert.ok(Math.abs(actor.x)<=14 && actor.y>=0 && Math.abs(actor.z)<=2.7);
      assert.ok(actor.phase>=0 && actor.phase<=1 && actor.hp>=0 && actor.hp<=actor.maxHp);
    }
    assert.ok(c.rage>=0 && c.rage<=100);
  }
});

test('the gatekeeper stops blind ground-attack spam; dodging his tell opens a skill-free route',()=>{
  const blind=play();
  advance(blind.c,120*55,{attack:true});
  assert.equal(blind.c.wave,3);
  assert.ok(blind.of('hit').some(e=>e.guarded));
  assert.equal(blind.c.status,'lost');
  const counter=play();
  for(let i=0;i<120*55 && counter.c.status==='playing';i++){
    if(i%6===0 && counter.c.enemies.some(a=>a.state==='windup' && a.phase>.64)){
      counter.c.action('dodge');
    }
    counter.c.step(T,{attack:true});
  }
  assert.equal(counter.c.status,'won');
  assert.equal(counter.of('skill').length,0);
  assert.equal(counter.of('ultimate').length,0);
  assert.ok(counter.of('dodge').length>0);
});

test('a tap during the finishing hitstop starts the next chain; left hits knock left',()=>{
  const {c,foe,of}=play(true);
  foe.x=-1.5;
  until(c,()=>of('hit').length===3,{attack:true});
  assert.equal(of('hit')[2].dir,-1);
  assert.ok(foe.vx<0 && c.hitstop>0);
  c.action('attack');
  advance(c,50);
  assert.equal(of('swing')[3].move,'attack1');
});
