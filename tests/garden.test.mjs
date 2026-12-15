import test from 'node:test';
import assert from 'node:assert/strict';
import {garden} from '../src/garden.js';
import {STRIDE,STONE} from '../src/mesh.js';
import {V} from '../src/math.js';

test('the basin crown keeps its water ring and turns highlights across the worn lip',()=>{
  const [{data:{vertices:v,indices:q}}]=garden();
  const point=i=>V(v[i],v[i+1],v[i+2]);
  let rounded=0;
  const water=new Set(),rings=new Set();
  for(let i=0;i<q.length;i+=3){
    const a=q[i]*STRIDE,b=q[i+1]*STRIDE,c=q[i+2]*STRIDE;
    const p=point(a),kind=v[a+7];
    if(Math.abs(p.x+3.46)>.9||Math.abs(p.z+3.70)>.84||p.y<.4)continue;
    if(kind===28){
      for(const j of [a,b,c]){
        const w=point(j);
        assert.ok(Math.abs(w.y-.456)<1e-6,'spill plane must remain level');
        water.add(w.toArray().join('/'));
      }
    }
    if(kind!==STONE||p.y<.45)continue;
    const n=point(a+4),m=point(b+4),l=point(c+4);
    if(n.distanceTo(m)+m.distanceTo(l)<1e-5)continue;
    const normal=point(b).sub(p).cross(point(c).sub(p));
    assert.ok(normal.length()>1e-8,'collapsed worn band');
    normal.normalize();
    for(const [j,shade] of [[a,n],[b,m],[c,l]]){
      assert.ok(Math.abs(shade.length()-1)<1e-5&&shade.dot(normal)>0,'inverted or empty vertex normal');
      if(v[j+1]>.575)rings.add(point(j).toArray().join('/'));
    }
    rounded++;
  }
  assert.ok(water.size>=32);
  assert.ok(rounded>=180,'broad upper faces reverted to isolated flat strips');
  assert.ok(rings.size>10,'lost the high worn shoulder');
});
