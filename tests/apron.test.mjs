import test from 'node:test';
import assert from 'node:assert/strict';
import {Ray} from 'three';
import {V,perspective} from '../src/math.js';
import {Camera} from '../src/camera.js';
import {Mesh,STRIDE,FLOOR} from '../src/mesh.js';
import {courtApron} from '../src/world.js';

// The problem was a literal strip of sky below the arena, not the joystick.
// Test the real front-facing surface independently of both DOM and sky colour.
test('portrait rays entering below the paving hit the continuous retaining wall',()=>{
  const wall=new Mesh('apron check');
  courtApron(wall);
  const {vertices:v,indices:i}=wall.pack();
  const points=Array.from({length:v.length/STRIDE},(_,idx)=>{
    const j=idx*STRIDE;
    assert.ok(v[j+1]<-.01,'do not raise the foreground into the walk plane');
    assert.notEqual(v[j+7],FLOOR,'do not make a second reflecting plane');
    return V(...v.subarray(j,j+3));
  });
  const triangles=[];
  for(let j=0;j<i.length;j+=3){
    const tri=[points[i[j]],points[i[j+1]],points[i[j+2]]];
    assert.ok(V().crossVectors(tri[1].clone().sub(tri[0]),tri[2].clone().sub(tri[0])).lengthSq()>1e-14);
    triangles.push(tri);
  }
  let checked=0;
  for(const aspect of [375/667,320/568]){
    for(const x of [-13.9,0,13.9])for(const z of [0,2.69])for(const wave of [1,3]){
      const hero={x,y:0,z,vx:0,vy:0,scale:1,facing:x>0?-1:1,phase:0};
      const actors=[hero];
      for(const dx of [-4.1,4.1])if(Math.abs(x+dx)<=14)
        actors.push({...hero,x:x+dx,hp:10});
      const camera=new Camera();
      const spec={mode:'battle',hero,actors,aspect,wave,clock:0};
      // Settle regular follow, then sample the two widest points of a real R.
      camera.sample(3,spec);
      for(const phase of [0,.156,.57]){
        if(phase)Object.assign(hero,{move:'r',state:'skill',phase});
        const {eye,aim,fov}=camera.sample(1/60,spec);
        const clip=perspective(eye,aim,fov,aspect).invert();
        for(const y of [-.882,-.994])for(let k=-5;k<=5;k++){
          const d=V(k*.184,y,.5).applyMatrix4(clip).sub(eye).normalize();
          const atLip=eye.y+d.y*(4.48-eye.z)/d.z;
          if(atLip>-.14)continue;  // this ray meets the upper paving instead
          const ray=new Ray(eye,d),hit=V();
          assert.ok(triangles.some(([a,b,c])=>ray.intersectTriangle(a,b,c,true,hit)),
            JSON.stringify({aspect,x,z,wave,phase,y,k,atLip}));
          checked++;
        }
      }
    }
  }
  assert.ok(checked>500,'verify edge and wide-sweep views as well as the initial pose');
});
