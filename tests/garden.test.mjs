import test from 'node:test';
import assert from 'node:assert/strict';
import {garden} from '../src/garden.js';
import {Ray} from 'three';
import {Sanctuary} from '../src/world.js';
import {STRIDE,STONE,RIPPLE,EMBER} from '../src/mesh.js';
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

test('the rain bead detaches from the cut lip and lands on open water, not on debris',()=>{
  const court=new Sanctuary(),[bowl]=court.garden;
  const {vertices:v,indices:q}=bowl.data,source=bowl.drip;
  const vertex=(i)=>V().fromArray(v,i*STRIDE);
  assert.ok(source&&source.y>.456,'the rain drain must be above the inner pool');
  let touches=0;
  for(let i=0;i<v.length/STRIDE;i++)if(vertex(i).distanceTo(source)<1e-6)touches++;
  assert.ok(touches>=3,'the source must lie on the cut itself');
  const cam={eye:V(-4.11,.91,-1.57),aim:V(-3.28,.12,-3.02)};
  const sample=(t,kind)=>{
    court.update(t,cam,0);
    const cards=court.rain.v;
    for(let i=0;i<cards.length;i+=4*STRIDE){
      if(cards[i+7]!==kind)continue;
      const p=V().fromArray(cards,i).lerp(V().fromArray(cards,i+2*STRIDE),.5);
      if(Math.hypot(p.x-source.x,p.z-source.z)<.09)return p;
    }
  };
  let landing;
  for(const t of [.63,2.09,3.48,4.79]){
    const bead=sample(t+.00001,EMBER);
    assert.ok(bead&&bead.distanceTo(source)<.005);
    const falling=sample(t+.15,EMBER);
    assert.ok(falling&&bead.y-falling.y>.10);
    assert.ok(!sample(t+.29,RIPPLE),'ring started in mid-air');
    const ring=sample(t+.32,RIPPLE);
    assert.ok(ring&&ring.y<.01);
    if(landing)assert.ok(landing.distanceTo(ring)<1e-6);
    landing=ring;
    assert.equal(sample(t+.59,RIPPLE),undefined);
  }
  // Follow the actual airborne arc. A vertical ray from the final XZ
  // through the entire height would hit the overhanging lip instead.
  const nearby=[];
  for(let i=0;i<q.length;i+=3){
    const tri=[vertex(q[i]),vertex(q[i+1]),vertex(q[i+2])];
    if(['x','z'].some(k=>tri.every(p=>p[k]<source[k]-.1)||tri.every(p=>p[k]>source[k]+.1)))continue;
    nearby.push({tri,kind:v[q[i]*STRIDE+7]});
  }
  let from=sample(.63,EMBER);
  for(let j=1;j<=37;j++){
    const last=j===37;
    const to=last?landing.clone().setY(-.01):sample(.63+j/120,EMBER);
    assert.ok(to&&to.y<from.y,'fall must remain continuous');
    const ray=new Ray(from,to.clone().sub(from).normalize());
    let height=-Infinity,material;
    for(const {tri,kind} of nearby){
      const hit=ray.intersectTriangle(...tri,false,V());
      if(hit&&hit.y>=to.y&&hit.y>height){height=hit.y;material=kind}
    }
    if(last){
      assert.equal(material,28,'first contact must be the spillway, not a leaf or rock');
      assert.ok(landing.y>height&&landing.y-height<.002);
    }else assert.equal(material,undefined,'airborne drop crossed the stone');
    from=to;
  }
});
