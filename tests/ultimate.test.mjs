import test from 'node:test';
import assert from 'node:assert/strict';
import {Camera,focusPortrait} from '../src/camera.js';
import {artTiming,Combat} from '../src/combat.js';
import {V,perspective,axialDepth} from '../src/math.js';
import {pose} from '../src/pose.js';
import {poseFace} from '../src/face.js';
import {Effects} from '../src/effects.js';

test('earned R: both facings keep the eyes in the safe area, cut on the actual contact and restore tracking',()=>{
  const first=artTiming.r.at[0],duration=artTiming.r.duration;
  for(const aspect of [320/568,375/667,16/9,2.1])for(const facing of [-1,1])for(const gap of [.72,2.8]){
    const cam=new Camera(),ordinary=new Camera();
    const combat=new Combat(()=>{});combat.start();
    const hero=combat.hero,foe=combat.enemies[0];
    Object.assign(hero,{x:9*facing,facing,state:'skill',move:'r',duration});
    Object.assign(foe,{x:hero.x+gap*facing,scale:gap<1?1.38:1});
    let gaze=0,beats=0;
    for(let k=0;k<=138;k++){
      const dt=1/120,clock=k*dt;
      hero.elapsed=clock;hero.phase=clock/duration;
      const spec={mode:'battle',hero,actors:[hero,foe],aspect,clock,wave:3};
      const c=cam.sample(dt,spec);
      const head=pose(hero,clock,dt,0,0)[3];
      poseFace(hero,clock,head);focusPortrait(c,hero.eyes);
      const follow=ordinary.sample(dt,{...spec,reduced:true});
      assert.equal(follow.shot,undefined);
      if(k<first*120){
        gaze++;
        assert.equal(c.shot,'ultimate gaze');
        assert.ok(Math.abs(axialDepth(c.eye,c.aim,hero.eyes)-c.focus)<1e-7);
        const at=hero.eyes.clone().applyMatrix4(perspective(c.eye,c.aim,c.fov,aspect));
        assert.ok(Math.abs(at.x)<.8&&Math.abs(at.y)<.75&&at.z>0&&at.z<=1,
          JSON.stringify({aspect,facing,gap,k,at}));
        const held=cam.sample(.1,{...spec,mode:'pause'});
        assert.deepEqual(held,c);
      }else{
        assert.equal(c.shot,'ultimate sweep');
        if(artTiming.r.at.some(t=>Math.round(120*t)===k))beats++;
        if(k===138){
          assert.ok(follow.eye.distanceTo(c.eye)<1e-6);
          assert.ok(follow.aim.distanceTo(c.aim)<1e-6);
        }
      }
      assert.ok(c.eye.toArray().every(Number.isFinite)&&c.aim.toArray().every(Number.isFinite));
    }
    assert.equal(gaze,21);assert.equal(beats,5);
  }
});

test('earned R: fixed route authorizes two casts, ten strokes and identical gameplay with motion on or off',()=>{
  const run=reduced=>{
    const camera=new Camera(),effects=new Effects();
    let frame=0;
    const events=[],states=[];
    const game=new Combat(e=>{
      if(e.type==='ultimate'||(e.type==='swing'&&e.move==='r'))events.push([frame,e.type]);
      effects.emit(e);
    });
    game.start();
    const inserts=[];
    for(;frame<1750&&game.status==='playing';frame++){
      if(frame%45===0)game.action('qwer'[(frame/45)%4]);
      if(frame===0)game.action('attack');
      const t=game.time;game.step(1/60,{attack:true,x:0,z:0});
      const hero=game.hero,actors=[hero,...game.enemies];
      const cameraState=camera.sample(1/60,{mode:'battle',hero,actors,aspect:16/9,clock:frame/60,reduced,wave:game.wave});
      if(cameraState.shot==='ultimate gaze')inserts.push(frame);
      if(hero.move==='r'){
        effects.update(game.time-t,cameraState,actors,1);
        const g=effects.fx;
        assert.ok(g.n>0&&g.n<9000);
        assert.ok(g.i.every(i=>i>=0&&i<g.n));
      }
      states.push([game.time,game.rage,game.wave,game.combo,game.hitstop,hero.move,hero.hp,hero.x,hero.y,hero.z,
        ...game.enemies.map(e=>[e.hp,e.x,e.y,e.z])]);
    }
    assert.equal(game.status,'won');
    assert.deepEqual(events.filter(([,k])=>k==='ultimate').map(([f])=>f),[682,1215]);
    assert.equal(events.filter(([,k])=>k==='swing').length,10);
    if(reduced)assert.equal(inserts.length,0);
    else assert.ok(inserts.includes(690)&&inserts.includes(1222)&&!inserts.includes(693)&&!inserts.includes(1225));
    return states;
  };
  assert.deepEqual(run(false),run(true));
});

test('both earned facing choices keep the hand, eyes and damaged chest inside the portrait composition',()=>{
  for(const aspect of [320/568,375/667,16/9])for(const turn of [false,true]){
    const game=new Combat(()=>{});game.start();
    const cam=new Camera();
    const hero=game.hero;
    const ndcLimit=aspect<1?.85:.90;
    for(let f=0;f<=697;f++){
      if(f%45===0)game.action('qwer'[(f/45)%4]);
      if(f===0)game.action('attack');
      const t=game.time,dt=1/60;
      game.step(dt,{x:+(turn&&f===682),z:0,attack:true});
      const c=cam.sample(dt,{mode:'battle',hero,actors:[hero,...game.enemies],aspect,clock:f*dt,wave:game.wave});
      const bones=pose(hero,game.time,game.time-t,0,0);
      if(f<682)continue;
      assert.equal(hero.facing,turn?1:-1);
      const lens=perspective(c.eye,c.aim,c.fov,aspect);
      const check=(name,point)=>{
        const p=point.clone().applyMatrix4(lens);
        assert.ok(Math.abs(p.x)<ndcLimit&&Math.abs(p.y)<.82&&p.z>0&&p.z<1,
          JSON.stringify({name,f,aspect,turn,p}));
      };
      if(f<=692){
        poseFace(hero,game.time,bones[3]);
        check('eyes',hero.eyes);check('grip',V().setFromMatrixPosition(bones[16]));
        assert.ok(c.ink>.5&&c.ink<1);
      }else{
        const target=game.enemies[1];
        assert.equal(target.hp,14);
        check('struck foe',V(target.x,target.y+1.1,target.z));
        assert.ok(!c.ink);
      }
    }
  }
});
