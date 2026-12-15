import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat} from '../src/combat.js';
import {pose} from '../src/pose.js';
import {Effects} from '../src/effects.js';
import {ARC,STRIDE} from '../src/mesh.js';
import {V,perspective} from '../src/math.js';

// Measure the time-sampled strip alone, not its independent attack crescent.
// A fixed court view keeps camera shake out of screen-space curvature.
const lens=perspective(V(4.36,2.29,6.46),V(4.42,1.04,0),43,16/9);
function cuts(budget,hz=60){
  const fx=new Effects(),combat=new Combat(e=>fx.emit(e)),samples=[];
  combat.start();const a=combat.hero;
  fx.quality=budget;
  const origin=18+56/60;
  pose(a,origin,0,0,-.125);
  for(let i=0;i<hz;i++){
    if(i===0)combat.action('q');
    const old=combat.time;
    combat.step(1/hz,{attack:true});
    const dt=combat.time-old;
    const wrist=pose(a,origin+combat.time,dt,0,-.125)[16];
    a.blade={root:V(0,.143,0).applyMatrix4(wrist),tip:V(.045,1.14,0).applyMatrix4(wrist)};
    fx.time+=dt;fx.fx.reset();fx.blade(a);
    const {v}=fx.fx;
    const row=[];
    for(let j=0;j<v.length;j+=STRIDE){
      if(v[j+7]===ARC)row.push(v.slice(j,j+STRIDE));
    }
    assert.equal(row.length%2,0);
    assert.ok(row.length<=174&&row.every(x=>x.every(Number.isFinite)));
    let turn=0;
    const centers=[];
    for(let k=0;k<row.length;k+=2){
      const q=V().fromArray(row[k]).lerp(V().fromArray(row[k+1]),.5).applyMatrix4(lens);
      centers.push(q.set(q.x,q.y*9/16,0));
      if(!k)continue;
      assert.ok(row[k][11]+1e-7>=row[k-2][11],'non-monotone opacity');
      if(k>=4){
        const j=k/2,l=centers[j-1].clone().sub(centers[j-2]),r=q.clone().sub(centers[j-1]);
        if(Math.min(l.length(),r.length())>1e-6)turn=Math.max(turn,l.angleTo(r)*180/Math.PI);
      }
    }
    samples.push({turn,row,move:a.move,dt,tip:a.blade.tip});
  }
  return samples;
}

test('attack2: hitstop freezes every vertex and the second live hook clears the hard screen kink',()=>{
  const s=cuts(1);
  assert.equal(s[42].dt,0);assert.ok(s[41].row.length>2);
  assert.deepEqual(s[42].row,s[41].row);
  for(const f of [43,44,45]){
    const {row,move,turn,tip}=s[f];
    assert.equal(move,'attack2');
    assert.ok(row.length>=12&&turn<32,'hard bend: '+turn);
    assert.ok(V().fromArray(row.at(-1)).distanceTo(tip)<.00001,'uncoupled from live edge');
  }
});
test('attack2: bounded finite trail and consistent age ramp on fast and slow frames',()=>{
  for(const hz of [30,60,120,144])for(const quality of [.5,1]){
    const s=cuts(quality,hz);
    assert.ok(s.some(f=>f.move==='attack2'&&f.row.length>6));
  }
});
