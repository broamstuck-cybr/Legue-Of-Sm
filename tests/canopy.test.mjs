import test from 'node:test';
import assert from 'node:assert/strict';
import {sunWindow,presets} from '../src/render.js';
import {V,M} from '../src/math.js';
import {Sanctuary} from '../src/world.js';
import {LEAF,STRIDE} from '../src/mesh.js';

const resolutions=[...new Set(Object.values(presets).map(q=>q.shadow))];
const gpuMatrix=m=>M().fromArray(Float32Array.from(m.elements));

// Slide the camera through real court limits at a non-integer rate. Test the
// coordinates seen by a static point, not just a rounded camera position.
test('fixed receivers move in whole light texels, even at an off-centre battle',()=>{
  for(const n of resolutions){
    const base=gpuMatrix(sunWindow(0,n));
    for(let i=-577;i<=577;i++){
      const x=i*14/577,m=gpuMatrix(sunWindow(x,n));
      const center=V(x,1,0).applyMatrix4(m);
      assert.ok(Math.max(Math.abs(center.x),Math.abs(center.y))*n/2<=.5003);
      for(const p of [V(.352,.42,-3.41),V(-2.91,.94,-2.098),V(x,.104,2.7)]){
        const a=p.clone().applyMatrix4(base),b=p.clone().applyMatrix4(m);
        assert.equal(a.z,b.z);
        for(const uv of ['x','y']){
          const delta=(b[uv]-a[uv])*n/2;
          assert.ok(Math.abs(delta-Math.round(delta))<.0003);
        }
      }
      for(const point of [V(x-4,.003,-2.7),V(x+4,1.8,2.7),V(x,4.1,.5)]){
        const p=point.applyMatrix4(m);
        assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<.9&&p.z>.1&&p.z<.9);
      }
    }
  }
});

test('the 0.08 mm lobby drift at the old -1.125 m boundary cannot re-phase nearby shadows',()=>{
  for(const n of resolutions){
    const before=sunWindow(-1.125048198433704,n);
    const after=sunWindow(-1.124967731234618,n);
    for(const idx of [12,13]){
      // Near an Ultra boundary the origin itself can shift by one pixel;
      // a stationary point must keep its phase within that pixel.
      const jump=(after.elements[idx]-before.elements[idx])*n/2;
      assert.ok(Math.abs(jump)<=1+1e-6&&Math.abs(jump-Math.round(jump))<1e-6);
    }
    assert.equal(after.elements[14],before.elements[14]);
  }
});

test('the actual shadow casters reserve both canopy layers for triangle-coherent cards',()=>{
  const w=new Sanctuary(),layers=new Set();
  for(const m of [w.grove,w.ruins,...w.garden]){
    const {vertices:v,indices:I}=m.data;
    const mask=i=>v[STRIDE*i+7]===LEAF&&v[STRIDE*i+15]>4.5?v[STRIDE*i+15]:0;
    for(let k=0;k<I.length;k+=3){
      const layer=mask(I[k]);
      assert.equal(mask(I[k+1]),layer);
      assert.equal(mask(I[k+2]),layer);
      if(!layer)continue;
      assert.equal(m,w.grove);layers.add(layer);
      for(let j=0;j<3;j++){
        const i=STRIDE*I[k+j];assert.ok([0,1].includes(v[i+12])&&[0,1].includes(v[i+13]));
      }
    }
  }
  assert.deepEqual(layers,new Set([5,6]));
});
