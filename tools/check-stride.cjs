// Probe the decoded worn soles at the real lobby-to-battle blend and 60 Hz.
// The support rolls along the sole. Require the *same vertex* across a pair
// of frames, and a *continuous boot* through each phase of the straight cut.
const assert=require('node:assert/strict');

module.exports=function checkStride(points,{Combat,V,pose,heroPalette,smooth,YAW},sampleDuel){
  assert.ok(points.length>100,'missing authored boot soles');
  const dt=1/60,tmp=V();
  const holds=[[1,12,0],[13,26,1],[28,43,0],[44,58,1]];
  function replay(route,count){
    const c=new Combat();c.start();
    const h=c.hero,duel=route==='duel',left=route==='left';
    let t=28/60,entry=.8;
    while(entry>0){
      entry=Math.max(0,entry-dt);t+=dt;
      heroPalette(pose(h,t,dt,smooth(0,.8,entry),YAW),h,t,dt);
    }
    const last=points.map(()=>V());
    let moving=0,pinned=0,maxGap=0;
    for(let f=0;f<count&&c.status==='playing';f++){
      if(duel&&f%45===0)c.action('qwer'[f/45%4]);
      if(!f)c.action('attack');
      const {x,z}=h,start=c.time;
      c.step(dt,{x:left&&f<39?-1:0,attack:duel||f<37});
      const d=c.time-start;t+=d;
      const palette=heroPalette(pose(h,t,d,0,YAW),h,t,d);
      if(duel&&sampleDuel)sampleDuel(f,h,palette);
      const loaded=[false,false];
      let minY=Infinity;
      for(let j=0;j<points.length;j++){
        const {p,s,w,other,world}=points[j],q=last[j];
        world.copy(p).applyMatrix4(palette[s]);
        if(w)world.lerp(tmp.copy(p).applyMatrix4(palette[other]),w);
        minY=Math.min(minY,world.y);
        if(f&&world.y<=.005&&q.y<=.005&&Math.hypot(world.x-q.x,world.z-q.z)<.0001)
          loaded[s===12||s===18?0:1]=true;
        q.copy(world);
      }
      if(route==='straight')for(const [lo,hi,side] of holds)if(f>=lo&&f<=hi)
        assert.ok(loaded[side],'load changed feet too early at '+f);
      // A stagger also carries a move name, but belongs to the opponent.
      if(h.state!=='attack'||!/^attack[123]$/.test(h.move)||h.y>.003)continue;
      assert.ok(minY>.002&&minY<.005,'bad boot height: '+route+' '+f);
      maxGap=Math.max(maxGap,minY);
      // The initial reversal can release the idle footprint; no prior
      // battle frame exists to compare until f1.
      if(f&&d>0&&Math.hypot(h.x-x,h.z-z)>.002){
        moving++;if(loaded.some(Boolean))pinned++;
      }
    }
    assert.ok(moving>=(duel?500:25)&&pinned===moving,route+' landed '+pinned+'/'+moving);
    return {moving,pinned,maxGap};
  }
  return {vertices:points.length,straight:replay('straight',87),left:replay('left',87),duel:replay('duel',1600)};
};
