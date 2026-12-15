import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, introTravel, INTRO_FOOTFALLS } from '../src/pose.js';
import { V } from '../src/math.js';
import { entrance, YAW } from '../src/director.js';
import { Combat } from '../src/combat.js';

const actor=()=>({kind:'hero',id:0,x:0,y:0,z:0,scale:1,facing:1,state:'idle',phase:0});
const origin=m=>V().setFromMatrixPosition(m);
const soles=[12,15];

function checkRig(m,scale){
  assert.equal(m.length,17);
  for(const bone of m){
    assert.ok(bone.elements.every(Number.isFinite));
    assert.ok(Math.abs(bone.determinant()-scale**3)<1e-7);
  }
  for(const i of [4,5,7,8,10,11,13,14]){
    const expected=i>=10?.454:i===4||i===7?.315:.306;
    assert.ok(Math.abs(origin(m[i]).distanceTo(origin(m[i+1]))-expected*scale)<1e-7);
  }
  for(const i of soles)for(const z of [-.07,.175]){
    assert.ok(V(0,-.104,z).applyMatrix4(m[i]).y>=0,'sole below stone');
  }
  assert.ok(origin(m[6]).distanceTo(origin(m[16]))<1e-7);
  assert.ok(V(.045,1.14,0).applyMatrix4(m[16]).y>0,'tip below stone');
}

test('lobby breath moves the silhouette, not the planted boots or actor',()=>{
  const a=Object.freeze(actor()), first=pose(a,0,0,1,-.19), later=pose(a,1,1/60,1,-.19);
  checkRig(first,1);
  assert.ok(origin(first[3]).distanceTo(origin(later[3]))>.003);
  for(const i of soles)assert.ok(origin(first[i]).distanceTo(origin(later[i]))<1e-8);
  assert.ok(origin(first[6]).x<origin(first[1]).x);
});

test('walk, sprint, brake and settle keep support feet fixed across refresh rates',()=>{
  for(const hz of [30,60,120])for(const speed of [1.5,3,5.85]){
    const a=actor();
    let last;
    const lifted=new Set();
    for(let i=0;i<4*hz;i++){
      const t=i/hz,v=speed*Math.min(1,Math.max(0,Math.min(t-.25,2.85-t)*5));
      a.x+=v/hz;
      a.state=v?'run':'idle';
      const bones=pose(a,t,1/hz);
      for(const j of soles){
        const p=origin(bones[j]);
        if(p.y>.18)lifted.add(j);
        if(last && p.y<.108 && origin(last[j]).y<.108){
          assert.ok(p.distanceTo(origin(last[j]))<.0011,'grounded foot sliding');
        }
        if(t>3.4)assert.ok(Math.abs(p.y-.107)<1e-7,'failed to settle');
      }
      last=bones;
    }
    assert.equal(lifted.size,2);
  }
});

test('gaze leads a pivot by two frames without a 180-degree body snap',()=>{
  for(const direction of [-1,1]){
    const a=actor();a.facing=direction;
    pose(a,0,1/60);
    a.facing*=-1;
    const crossing=[];
    for(let i=1;i<=12;i++){
      const m=pose(a,i/60,1/60);
      for(const k of [0,3]){
        if(V(0,0,1).transformDirection(m[k]).x*a.facing>0)crossing[k]??=i;
      }
    }
    assert.equal(crossing[0]-crossing[3],2);
  }
});

test('all hero phrases and enemy telegraphs preserve joint lengths and floor clearance',()=>{
  const a=actor();
  for(const [kind,scale,moves] of [
    ['hero',1,['attack1','attack2','attack3','air1','air2','q','w','e','r']],
    ['oni',1.38,['windup','attack','stagger','dead']],
    ['ronin',1.06,['windup','attack','stagger','dead']],
    ['fiend',1,['windup','attack','stagger','dead']]
  ]){
    let t=0;
    for(const move of moves){
      const state=kind!=='hero'?move:move.length===1?'skill':'attack';
      Object.assign(a,{kind,scale,state,move});
      for(let i=0;i<=60;i++){
        a.phase=i/60;
        checkRig(pose(a,t+=1/60,1/60),scale);
      }
    }
  }
});

test('actual combo cancels bridge the last pose; hitstop holds it exactly',()=>{
  const c=new Combat();
  c.start();
  c.enemies[0].x=1.5;c.enemies[0].hp=500;
  let last,previousMove,changed=0,held=0;
  for(let n=0;n<100;n++){
    const before=c.time;
    c.step(1/60,{attack:true});
    const current=pose(c.hero,c.time,c.time-before);
    if(c.time===before){
      assert.deepEqual(current,last);
      held++;
    }
    if(previousMove && previousMove!==c.hero.move && c.hero.move){
      assert.ok(origin(last[6]).distanceTo(origin(current[6]))<.1,'hand dropped at cancel');
      changed++;
    }
    previousMove=c.hero.move;
    last=current;
    if(changed===2)break;
  }
  assert.equal(changed,2);
  assert.ok(held>0);
});

test('counter-tilted shoulders relax at rest; free arm drives up at sprint',()=>{
  const a=actor();
  const rest=pose(a,0,0,1,0);
  assert.ok(origin(rest[1]).x<-.035);
  const side=V(1,0,0);
  assert.ok(side.clone().transformDirection(rest[1]).y<0);
  assert.ok(side.clone().transformDirection(rest[2]).y>0);
  const runner=actor();
  runner.state='run';
  let high=-Infinity,low=Infinity;
  for(let i=0;i<=90;i++){
    runner.x+=5.85/60;
    const bones=pose(runner,i/60,1/60);
    if(i>=30){
      const lift=origin(bones[9]).y-origin(bones[1]).y;
      high=Math.max(high,lift);
      low=Math.min(low,lift);
    }
  }
  assert.ok(high-low>.28,'rear elbow frozen through sprint');
});

test('an airborne pose reaches the floor before recovering its full height',()=>{
  const c=new Combat();c.start();
  const a=c.hero;
  const rest=pose(a,0,0);
  c.action('jump');
  let peak=0,land;
  for(let i=1;i<=60;i++){
    c.step(1/60);
    const m=pose(a,c.time,1/60);
    peak=Math.max(peak,a.y);
    if(peak>1 && a.y===0){
      land=m;
      break;
    }
  }
  assert.ok(land);
  for(const k of soles)assert.ok(Math.abs(origin(land[k]).y-.107)<.001);
  assert.ok(origin(land[1]).y<origin(rest[1]).y-.03);
  for(let i=1;i<=30;i++)pose(a,c.time+i/60,1/60);
  const settled=pose(a,c.time+.5,0);
  assert.ok(Math.abs(origin(settled[1]).y-origin(rest[1]).y)<.015);
});

test('entrance footsteps are pinned, land heel-first, and roll at the actual contact point',()=>{
  const yaw=-.125, hz=120, mark=INTRO_FOOTFALLS;
  const a=actor();
  const trace=[];
  for(let i=0;i<=3*hz;i++){
    const t=i/hz,d=introTravel(t);
    Object.assign(a,{x:Math.sin(yaw)*d,z:Math.cos(yaw)*d,cinematicTime:t,state:t<1.89?'run':'idle'});
    const m=pose(a,t,1/hz,1,yaw);
    checkRig(m,1);
    trace.push(m);
  }
  const frame=t=>trace[Math.round(t*hz)];
  for(let i=0;i<4;i++){
    const boot=i%2===0?12:15,t=mark[i];
    const heel=m=>V(0,-.104,-.069).applyMatrix4(m[boot]);
    const toe=m=>V(0,-.104,.174).applyMatrix4(m[boot]);
    assert.ok(heel(frame(t+.025)).y<.005,'heel failed to find stone');
    assert.ok(toe(frame(t+.025)).y-heel(frame(t+.025)).y>.015,'heel-first contact missing');
    assert.ok(heel(frame(t+.025)).distanceTo(heel(frame(t+.11)))<.0001,'heel slides while foot rolls flat');
    assert.ok(origin(frame(t+.12)[boot]).distanceTo(origin(frame(t+.20)[boot]))<.0001,'planted foot slides');
  }
  for(const i of soles){
    assert.ok(origin(frame(2.4)[i]).distanceTo(origin(frame(2.96)[i]))<1e-7);
  }
});

test('entrance shoulder anchors are tailored and the free hand reaches the scarf once',()=>{
  const a=actor();
  const frames=[];
  for(let i=0;i<=360;i++){
    const t=i/30,d=introTravel(t);
    Object.assign(a,{z:d,cinematicTime:t,lookYaw:t<6.6?-.22:.21,lookPitch:t<6.6?.15:-.045,state:t<1.89?'run':'idle'});
    frames.push(pose(a,t,1/30,1,0));
  }
  const at=t=>frames[Math.round(t*30)];
  assert.ok(Math.abs(origin(at(3)[4]).distanceTo(origin(at(3)[7]))-.356)<1e-7);
  assert.ok(origin(at(4.6)[9]).y-origin(at(3)[9]).y>.18,'left glove never reaches scarf');
  assert.ok(Math.abs(origin(at(6.7)[9]).y-origin(at(3)[9]).y)<.015,'left glove fails to lower');
  const direction=m=>V(0,0,1).transformDirection(m[3]);
  assert.ok(direction(at(6.58)).x<-.14&&direction(at(7.45)).x>.16);
  assert.ok(direction(at(6.67)).distanceTo(direction(at(6.63)))<.2,'head snaps in a single frame');
});

test('title transfers weight to one hip, with asymmetrical hands and no foot skating',()=>{
  const a=actor(), yaw=-.125, hz=60;
  let first,last,held;
  for(let i=0;i<=744;i++){
    const t=i/hz,d=introTravel(t);
    Object.assign(a,{x:Math.sin(yaw)*d,z:Math.cos(yaw)*d,cinematicTime:t,state:t<1.89?'run':'idle'});
    const m=pose(a,t,1/hz,1,yaw);
    if(i===566)first=m;
    if(i===639)held=m;
    if(t>=9.15&&last)for(const k of soles)assert.ok(origin(last[k]).distanceTo(origin(m[k]))<1e-7,'foot skate');
    last=m;
  }
  for(const m of [first,held,last])checkRig(m,1);
  assert.ok(origin(first[1]).x-origin(held[1]).x>.025,'hip never takes weight');
  assert.ok(origin(held[9]).y-origin(held[6]).y>.12,'both arms hang alike');
  const bend=(m,j)=>origin(m[j]).distanceTo(origin(m[j+2]));
  assert.ok(bend(last,10)>bend(last,13)+.02,'support knee is not straighter than the free knee');
  delete a.cinematicTime;
  const lobby=pose(a,12.4+1/hz,1/hz,1,yaw);
  for(const k of [1,2,3,6,9,12,15,16])assert.ok(origin(last[k]).distanceTo(origin(lobby[k]))<.003,'title to lobby pop');
});

test('cinematic trail-foot release stays continuous at four sample rates',()=>{
  assert.deepEqual(INTRO_FOOTFALLS,[.415,.915,1.385,1.872,2.282]);
  for(const hz of [30,60,120,240]){
    const actor={characterStudy:true,kind:'hero',id:0,x:0,y:0,z:0,scale:1,facing:1,state:'idle',phase:0,dissolve:0};
    const pos=[],bank=[];
    for(let i=0;i<=2.70*hz;i++){
      entrance(actor,i/hz);
      const rig=pose(actor,i/hz,i?1/hz:0,1,YAW);
      const point=k=>origin(rig[k]);
      pos.push([1,11,14].map(point));
      const root=rig[0].clone().invert();
      bank.push({x:point(1).applyMatrix4(root).x,
        shoe:V(0,0,1).transformDirection(rig[15])});
      const near=Math.min(...[12,15].flatMap(k=>[-.069,.174].map(z=>V(0,-.104,z).applyMatrix4(rig[k]).y)));
      assert.ok(near>.0029&&near<.0041,`both soles lifted or submerged at ${i/hz}s, ${hz}Hz: ${near}`);
    }
    // Right foot + left foot alternate; a final, shorter right-foot adjustment
    // must lean on the left support leg, not absorb it on the airborne side.
    for(const [time,side] of [[.184,1],[.651,-1],[1.138,1],[1.628,-1],[2.078,1]]){
      const load=side*bank[Math.round(time*hz)].x;
      assert.ok(load>.03&&load<.053,'centre of the hips misses the support side');
    }
    for(let i=1;i<pos.length-1;i++){
      const t=i/hz;
      const acc=k=>pos[i-1][k].clone().add(pos[i+1][k]).addScaledVector(pos[i][k],-2).length()*hz*hz;
      if(t>=.43&&t<1.645){
        assert.ok(acc(0)<=12,`sharp hip reversal at ${t}s, ${hz}Hz: ${acc(0)}`);
        assert.ok(acc(1)<=48,`knee resisted foot release at ${t}s, ${hz}Hz: ${acc(1)}`);
      }
      assert.ok(acc(2)<47,'opposite knee snaps');
      if(t>=1.89&&t<2.69){
        assert.ok(acc(1)<=20,`knee snapped during settling step at ${t}s, ${hz}Hz: ${acc(1)}`);
        assert.ok(bank[i].shoe.angleTo(bank[i-1].shoe)*hz<2.72,'support boot snaps flat');
      }
    }
  }
});
