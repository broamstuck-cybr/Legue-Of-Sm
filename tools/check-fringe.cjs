// Verify that the rigid forelocks leave room for the moving iris. This is
// a line-of-sight test of hair only, not a test that prevents eyelid closure.
const assert=require('node:assert/strict');
module.exports=function checkFringe(model,api){
  const {V,Ray,pose,heroPalette,eyeLine,cornealCentre,entrance,characterTrailer,YAW}=api;
  const actor={id:0,kind:'hero',characterStudy:true,scale:1,dissolve:0};
  const {v,i}=model,indices=[];
  for(let n=0;n<i.length;n+=3){
    const tri=i.slice(n,n+3);
    if(tri.every(j=>v[j*16+3]===3&&v[j*16+7]===19&&v[j*16+15]===0))indices.push(tri);
  }
  assert.ok(indices.length>500,'missing authored hair');
  const triangles=[],ray=new Ray(),point=V();
  let tests=0,frames=0,failed=0;
  for(let f=0;f<549;f++){
    const t=f/60;
    entrance(actor,t);
    const bones=pose(actor,t,1/60,1,YAW);
    if(f<390)continue;
    const head=bones[3],toHead=head.clone().invert();
    const cam=characterTrailer(t,16/9,null,actor);
    assert.equal(cam.shot,'study gaze');
    if(!triangles.length){
      const transform=toHead.clone().multiply(heroPalette(bones,actor,t,0)[3]);
      for(const tri of indices){
        const p=tri.map(j=>V().fromArray(v,j*16).applyMatrix4(transform));
        if(p.some(v=>v.z>.055))triangles.push(p);
      }
      assert.ok(triangles.length>100);
    }
    const look=eyeLine(actor,t,head),center=cornealCentre(head).applyMatrix4(toHead);
    for(const side of [-1,1]){
      // Same millimetre-space centre as the pigment in the corneal shader.
      const cx=.001*(36.1*side+.72-.31*side+look.x),cy=.001*(1.16+look.y);
      for(const [dx,dy] of [[0,0],[.005,0],[-.005,0],[0,.003],[0,-.003]]){
        const origin=V(cx+dx,cy+dy,center.z);
        ray.set(origin,cam.eye.clone().applyMatrix4(toHead).sub(origin).normalize());
        if(triangles.some(([a,b,c])=>ray.intersectTriangle(a,b,c,false,point))){
          if(!failed)console.error('First fringe crossing at',f,{side,dx,dy});
          failed++;
        }
        tests++;
      }
    }
    frames++;
  }
  assert.equal(frames,159);assert.equal(failed,0,'hair crosses the centre of a gaze');
  return {triangles:triangles.length,frames,tests,failed};
};
