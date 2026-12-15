// A real-time workload, not a fixed-step capture. Test on an otherwise idle
// GPU. The game itself records RAF deltas. No tracing or pixel readback here.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {launch,file}=require('./browser.cjs');
const tier=process.env.QUALITY||'Auto',entry=process.argv[2]||'Legue-Of-Sm.html';
const viewport={width:+process.env.WIDTH||1280,height:+process.env.HEIGHT||720};
function profile(samples,mode){
  const batch=samples.filter(f=>f[2]===mode);
  if(!batch.length)throw Error('Scene not reached: '+mode);
  const d=batch.map(t=>t[1]).sort((a,b)=>a-b);
  const sum=d.reduce((s,n)=>s+n,0);
  const quantile=u=>d[Math.max(0,Math.ceil(d.length*u)-1)];
  const scale={};for(const [,,,w,h] of batch)scale[w+'×'+h]=(scale[w+'×'+h]||0)+1;
  const round=n=>+n.toFixed(2);
  return {frames:d.length,seconds:round(sum/1000),fps:round(1000*d.length/sum),
    medianMs:round(quantile(.5)),p95Ms:round(quantile(.95)),p99Ms:round(quantile(.99)),
    percentOver16_7:round(100*d.filter(ms=>ms>16.7).length/d.length),
    hitchesAtLeast50:d.filter(ms=>ms>=50).length,stallsOver100:d.filter(ms=>ms>100).length,internalFrames:scale};
}
(async()=>{
  const hash=()=>crypto.createHash('sha256').update(fs.readFileSync(entry)).digest('hex');
  const package=hash();
  const browser=await launch();
  try{
    const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'no-preference',offline:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(quality=>{
      window.wasHidden=false;
      document.addEventListener('visibilitychange',()=>{if(document.hidden)window.wasHidden=true});
      // A disposable context; no user files or existing preferences touched.
      localStorage.setItem('LegueOfSm.settings.v1',JSON.stringify({quality}));
    },tier);
    await page.goto(file(entry)+'?diagnostics=1');
    await page.waitForFunction(()=>window.Legue?.timings);
    const status=await page.evaluate(()=>Legue.snapshot());
    assert.equal(status.renderer.quality,tier,'unsupported requested tier, do not label fallback as a benchmark');
    await page.keyboard.press('Escape');
    const until=ms=>page.evaluate(ms=>new Promise(resolve=>{
      const begin=performance.now();
      function check(now){if(now-begin>=ms)resolve();else requestAnimationFrame(check)}
      requestAnimationFrame(check);
    }),ms);
    // Sample at boundaries, never read GPU timers or canvas inside an interval.
    // Chromium heap counters can be coarsened; they are neither RSS nor VRAM.
    const boundaries={};
    const mark=async name=>{
      const sample=await page.evaluate(()=>{
        const {mode,renderer:{draws,pixels}}=Legue.snapshot();
        const m=performance.memory;
        return {index:Legue.timings().length,mode,draws,pixels,
          javascriptHeap:m?{usedBytes:m.usedJSHeapSize,totalBytes:m.totalJSHeapSize}:null};
      });
      boundaries[name]=sample;return sample.index;
    };
    await until(7000);
    const lobbyA=await mark('lobbyStart');await until(12000);const lobbyB=await mark('lobbyEnd');
    await page.locator('#lobby [data-act="battle"]').click();
    await until(1200);await page.keyboard.down('j');await until(4800);
    await page.keyboard.up('j');await page.keyboard.press('Escape');
    await page.locator('#stop [data-act="retry"]').click();
    await until(900);await page.keyboard.down('j');
    const battleA=await mark('battleStart');
    // The guard can beat a player who only holds attack. Repeat a normal
    // attempt as needed and retain battle frames only; do not edit combat.
    let starts=1,battleMS=0;
    while(battleMS<30000){
      await until(Math.min(2500,30000-battleMS));
      const observed=await page.evaluate(offset=>({
        ms:Legue.timings().slice(offset).reduce((n,a)=>n+(a[2]==='battle'?a[1]:0),0),
        mode:Legue.snapshot().mode
      }),battleA);
      battleMS=observed.ms;
      if(observed.mode!=='battle'&&battleMS<30000){
        assert.ok(['victory','defeat'].includes(observed.mode)&&starts<4,'benchmark interrupted: '+observed.mode);
        await page.keyboard.up('j');await page.locator('#stop [data-act="retry"]').click();
        await page.keyboard.down('j');starts++;
      }
    }
    await mark('battleEnd');
    const result=await page.evaluate(()=>({frames:Legue.timings(),state:Legue.snapshot(),wasHidden:window.wasHidden}));
    await page.keyboard.up('j');
    assert.equal(result.wasHidden,false,'visibility changed');
    assert.deepEqual(errors,[]);assert.deepEqual(result.state.renderer.errors,[]);
    assert.equal(package,hash(),'rebuild during benchmark');
    const report={package,browser:browser.version(),viewport,tier,backend:status.renderer.backend,
      renderer:status.renderer.renderer,target:status.renderer.linearTarget,wasHidden:result.wasHidden,boundaries,
      lobby:profile(result.frames.slice(lobbyA,lobbyB),'lobby'),battle:profile(result.frames.slice(battleA),'battle'),starts};
    // Keep the input workload and the timed loop unchanged. This is the RAF
    // interval crossing back to live battle, not click latency, display lag,
    // or a rate for the static result menu behind the retry control.
    const rows=result.frames.slice(battleA);
    report.retryEdges=[];
    for(let i=1;i<rows.length;i++){
      const previous=rows[i-1][2];
      if((previous==='defeat'||previous==='victory')&&rows[i][2]==='battle'){
        let start=i-1;
        while(start>0&&rows[start-1][2]===previous)start--;
        const ms=[];
        for(let j=i;j<rows.length&&j<i+6&&rows[j][2]==='battle';j++)ms.push(+rows[j][1].toFixed(2));
        report.retryEdges.push({from:previous,activeIntervalsMs:ms,
          afterMs:+(rows[i][0]-rows[0][0]).toFixed(2),
          panelCallbacks:i-start});
      }
    }
    // Record what steady-state windows omit. Use existing samples only,
    // anchored to Warm-up Battle and the J-held replay respectively.
    // No in-game markers; encounter windows are approximate, not event IDs.
    const warm=result.frames.slice(lobbyB,battleA);
    const start=warm.findIndex(t=>t[2]==='battle');
    const first=[];
    for(let i=start;i>=0&&i<warm.length&&warm[i][2]==='battle';i++)first.push(warm[i]);
    const interval=(data,lo,hi)=>{
      let worst=null,count=0,stallsOver50=0;
      for(const [t,dt,scene] of data){
        const offset=t-data[0][0];
        if(scene!=='battle'||offset<lo||offset>=hi)continue;
        ++count;
        if(dt>50)++stallsOver50;
        if(!worst||dt>worst.dt)worst={dt,offset};
      }
      return {windowMs:[lo,hi],count,stallsOver50,
        maximumMs:worst?+worst.dt.toFixed(2):null,
        atMs:worst?+worst.offset.toFixed(2):null};
    };
    report.encounters={
      firstRecordedRafMs:+result.frames[0][0].toFixed(2),
      warmBattleMs:first.length?+(first.at(-1)[0]-first[0][0]).toFixed(2):null,
      opening:interval(first,0,1200),reinforcements:interval(first,4700,6500),
      boss:interval(rows,9800,10600)
    };
    console.log(JSON.stringify(report,null,2));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
