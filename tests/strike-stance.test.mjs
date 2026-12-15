import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat } from '../src/combat.js';
import { pose } from '../src/pose.js';
import { V, rng } from '../src/math.js';

const ordinary=h=>h.state==='attack'&&/^attack[123]$/.test(h.move)&&h.y<=.003;
const ankle=(m,id)=>V().setFromMatrixPosition(m[id]);

// Distinct landmarks sampled on the authored heel, toe and inner edge.
// On a roll the contact moves through the sole, not across the ground.
function supports(m,old){
  return [12,15].filter(id=>{
    const side=id===12?-1:1;
    return [[.0017,-.069],[-.0026,.174],[-.0389553,-.0117528]].some(([x,z])=>{
      const a=V(side*x,-.104,z),b=a.clone();
      a.applyMatrix4(m[id]);b.applyMatrix4(old[id]);
      return a.y<=.005&&b.y<=.005&&Math.hypot(a.x-b.x,a.z-b.z)<.0001;
    });
  });
}

test('the three advancing cuts pass weight between boots, then settle',()=>{
  for(const hz of [30,60,120]){
    const c=new Combat();c.start();
    const h=c.hero,loads=new Map();
    let old=pose(h,0,0),moving=0,travel=0,heel=0,toe=0;
    for(let f=0;f<1.6*hz;f++){
      const t=c.time,x=h.x;
      c.step(1/hz,{attack:f/hz<.61});
      const m=pose(h,c.time,c.time-t),dx=Math.abs(h.x-x);
      if(!ordinary(h)&&f/hz>1.36){
        for(const i of [12,15])assert.ok(ankle(m,i).distanceTo(ankle(old,i))<.0001,'idle creep');
      }
      if(ordinary(h)&&dx>.002){
        const load=supports(m,old);
        assert.ok(load.length,'both shoes sliding at '+hz+' Hz, f'+f);
        const prev=loads.get(h.move);
        loads.set(h.move,prev?prev.filter(id=>load.includes(id)):load);
        assert.ok(loads.get(h.move).length,'no continuous support foot through the drive');
        for(const i of load){
          heel=Math.max(heel,V(0,-.104,-.069).applyMatrix4(m[i]).y);
          toe=Math.max(toe,V(0,-.104,.174).applyMatrix4(m[i]).y);
        }
        moving++;
      }
      travel+=dx;old=m;
    }
    assert.ok(moving>=15&&travel>1.30&&travel<1.35);
    assert.equal(loads.size,3);
    const [a,b,d]=[...loads.values()].map(v=>v[0]);
    assert.equal(a,d);assert.notEqual(a,b);
    assert.ok(heel>.035&&toe<.022,'loading should press off the toe');
  }
});

test('normal earned combo, contacts and fixed-clock hitstop survive the new stance',()=>{
  const c=new Combat();c.start();
  const h=c.hero;
  let old=pose(h,0,0),moving=0,frozen=0;
  for(let f=0;f<1600&&c.status==='playing';f++){
    if(f%45===0)c.action('qwer'[f/45%4]);
    const x=h.x,z=h.z,t=c.time;
    c.step(1/60,{attack:true});
    const before=JSON.stringify(h),m=pose(h,c.time,c.time-t);
    assert.equal(JSON.stringify(h),before,'posing moved a gameplay field');
    if(c.time===t){assert.strictEqual(m,old);frozen++}
    if(ordinary(h)&&Math.hypot(x-h.x,z-h.z)>.002){
      assert.ok(supports(m,old).length,'lost the support patch at f'+f);moving++;
    }
    old=m;
  }
  assert.equal(c.status,'won');assert.equal(h.hp,106);
  assert.ok(moving>=500&&frozen>10);
});

test('redirected steps respect travel and leg length, including diagonal releases',()=>{
  // Reproduce two quick opposite pivots and a dodge cancel with legal axes.
  // Do not require a rigid pin if a moving player steers past leg reach.
  for(const hz of [30,60,120])for(const seed of [8,13,20,45]){
    const random=rng(0x87312234+seed),c=new Combat();c.start();
    let m=pose(c.hero,0,0),change=0,x=0,z=0,attack=false;
    for(let tick=0;tick<8*hz;tick++){
      if(tick/hz>=change){
        const dir=Math.floor(random(0,8))*Math.PI/4,speed=random()<.25?0:1;
        x=Math.cos(dir)*speed;z=Math.sin(dir)*speed;attack=random()<.86;
        change=tick/hz+random(.04,.32);
        if(random()<.16)c.action(['w','q','dodge','e','jump','attack'][Math.floor(random(0,6))]);
      }
      const h=c.hero,t=c.time,loaded=ordinary(h),old=m;
      c.step(1/hz,{x,z,attack});
      m=pose(h,c.time,c.time-t);
      if(!loaded&&!ordinary(h))continue;
      for(const i of [12,15]){
        const foot=ankle(m,i);
        assert.ok(Math.abs(foot.distanceTo(ankle(m,i-1))-.454)<1e-6,'stretched shin');
        if(loaded&&ordinary(h))assert.ok(foot.distanceTo(ankle(old,i))<12.4/hz,'pivot snap at '+[hz,seed,tick]);
        if(loaded&&h.state==='dodge')assert.ok(foot.distanceTo(ankle(old,i))<14.5/hz,'dodge handoff');
      }
    }
  }
});
