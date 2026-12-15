import {test} from 'node:test';
import assert from 'node:assert/strict';
import {periodic,scanlines,weaveChart,down} from '../src/atlas-kernels.js';

test('horizontal caches preserve the original double blend at wraps and scratch repeats',()=>{
  const fields=[[4,721],[8,1539],[16,43],[32,17],[64,117],[128,231],[256,331],[32,161]];
  for(const size of [2,128,512,1024,2048]){
    for(const [n,seed] of fields){
      const sample=scanlines(size,n,seed);
      for(const row of [-1,0,1,3,(size>>1)-1,size>>1,size-1,size,size+1,16*size-1]){
        const y=row/size;
        for(let i=0;i<size;i++){
          const actual=sample(i,y),expected=periodic(i/size,y,n,seed);
          if(actual!==expected)assert.fail('changed field '+seed+' at '+i+','+row+'/'+size);
        }
      }
    }
  }
});

test('the layered diamond pattern retains the same weave and seam on each repeat',()=>{
  const {brocade,crossing}=weaveChart(1024);
  // Chart values from the original continuous motif, not the optimized table.
  for(const [x,y,value] of [
    [0,0,.2626197152218],[128,128,.3193417243775],[244,95,.2698428742818],
    [412,753,.1115295263341],[930,357,.024],[1023,1023,.2628950319117]
  ])assert.ok(Math.abs(brocade(x,y)-value)<1e-11);
  const small=weaveChart(512);
  for(let j=0;j<512;j+=13)for(let i=0;i<512;i++){
    assert.equal(small.brocade(i,j),brocade(2*i,2*j));
    assert.equal(small.crossing[i],crossing[2*i]);
    assert.equal(crossing[2*i],Math.sin(6.2831853*128*(i/512)));
    assert.ok(Math.abs(brocade(i,j)-brocade(i+256,j+256))<1e-12);
  }
});

function scalar(a,size,layers){
  const side=size/2,b=new Uint8Array(side*side*layers*4);
  for(let y=0;y<side*layers;y++)for(let x=0;x<side;x++){
    const k=(y*side+x)*4,j=(2*y*size+2*x)*4,q=j+size*4;
    for(let c=0;c<4;c++)b[k+c]=(a[j+c]+a[j+4+c]+a[q+c]+a[q+4+c]+2)>>2;
  }
  return b;
}
test('packed mip lanes never carry into one another or a neighbouring slice',()=>{
  const layers=7;
  let pixels=new Uint8Array(128*128*layers*4);
  let seed=531;
  for(let i=0;i<pixels.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels.set([255,seed>>>24,0,(seed>>>8)&255],i);
  }
  for(let side=128;side>1;side>>=1){
    const expected=scalar(pixels,side,layers);
    pixels=down(pixels,side,layers);
    assert.deepEqual(pixels,expected);
  }
  assert.equal(pixels.length,4*layers);
});

test('packed mip rounding matches all possible four-texel channel sums',()=>{
  const sums=1021,rgba=new Uint8Array(4*4*sums);
  for(let s=0;s<sums;s++)for(let k=0;k<4;k++){
    const v=Math.max(0,Math.min(255,s-255*k));
    rgba.set([v,255-v,255,v],16*s+4*k);
  }
  assert.deepEqual(down(rgba,2,sums),scalar(rgba,2,sums));
});
