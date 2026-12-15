import test from 'node:test';
import assert from 'node:assert/strict';
import {DIRECTOR, CHARACTER_DIRECTOR, entrance, lobbyShot, trailer} from '../src/director.js';
import {V, perspective} from '../src/math.js';
import {Camera} from '../src/camera.js';

const ratios=[320/568,1,4/3,16/9,21/9];
const sample=(t,ratio,characterStudy=false)=>{
  const hero={characterStudy};entrance(hero,t);
  const view=trailer(t,ratio,null,hero);
  assert.ok(view.eye.y>.08 && view.eye.distanceTo(view.aim)>.1);
  assert.ok(view.fov>10&&view.fov<95);
  return {hero,...view};
};

test('rain court has three measured landscape shots, a still title hold and no character cues',()=>{
  assert.equal(DIRECTOR.duration,20.4);
  assert.deepEqual(DIRECTOR.steps,[]);
  assert.deepEqual(DIRECTOR.cues,[.47,10.85]);
  assert.equal(DIRECTOR.title(17),0);
  assert.equal(DIRECTOR.title(18.5),1);
  assert.equal(DIRECTOR.title(20.4),0);
  for(const ratio of ratios){
    const observed=new Set();let last;
    for(let i=0;i<DIRECTOR.duration*60;i++){
      const t=i/60,view=sample(t,ratio);
      observed.add(view.shot);
      assert.equal(view.hero.state,'idle');assert.equal(view.hero.cinematicTime,undefined);
      if(last?.shot===view.shot){
        const hold=t>=15.55;
        assert.ok(last.eye.distanceTo(view.eye)<(hold?1e-7:.04));
        assert.ok(last.aim.distanceTo(view.aim)<(hold?1e-7:.04));
      }
      last=view;
    }
    assert.deepEqual([...observed],['rain basin','moon gate','valley']);
    const end=sample(DIRECTOR.duration,ratio),next=lobbyShot(ratio);
    for(const p of ['eye','aim'])assert.ok(end[p].distanceTo(next[p])<1e-7);
  }
});
test('solo 1001 study covers the unarmoured profile, gesture, eyes and stance independently',()=>{
  assert.equal(CHARACTER_DIRECTOR.duration,12.4);
  assert.equal(CHARACTER_DIRECTOR.steps.length,5);
  const seen=new Set();
  for(let i=0;i<CHARACTER_DIRECTOR.duration*60;i++){
    const t=i/60,{hero,eye,aim,fov,shot}=sample(t,16/9,true);seen.add(shot);
    if(shot==='study walk')assert.ok(eye.x>0,'armour may not cover the opening profile');
    const vp=perspective(eye,aim,fov,16/9);
    for(const y of shot==='study walk'||shot==='study standing'?[0,1.85]:[1.65]){
      const projected=V(hero.x,y,hero.z).applyMatrix4(vp);
      assert.ok(Math.abs(projected.x)<.96 && Math.abs(projected.y)<.96,'cropped at '+t);
    }
    if(i>138)assert.ok(Math.hypot(hero.x,hero.z)<1e-6,'sliding in the title hold');
  }
  assert.deepEqual([...seen],['study walk','study gesture','study gaze','study standing']);
});
test('photo camera holds the requested frame and exits without changing the lobby target',()=>{
  const cam=new Camera(),state={mode:'lobby',hero:{},aspect:16/9,reduced:true};
  const initial=cam.sample(0,state);cam.freeze();
  assert.ok(cam.sample(1,{...state,mode:'photo'}).eye.distanceTo(initial.eye)<1e-6);
  cam.orbit(.31,.03);cam.dolly(-.32);
  const shot=cam.sample(0,{...state,mode:'photo'});
  assert.ok(shot.eye.distanceTo(initial.eye)>.1);
  assert.ok(cam.sample(.5,{...state,mode:'photo'}).eye.distanceTo(shot.eye)<1e-7);
  cam.photo=null;
  assert.ok(cam.sample(0,state).eye.distanceTo(initial.eye)<1e-6);
});
