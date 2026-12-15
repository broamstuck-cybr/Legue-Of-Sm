// Differential worker proof only. Do not run this observer during FPS tests.
const {launch,file}=require('./browser.cjs');
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const control=process.argv[2],entry=process.argv[3]||'Legue-Of-Sm.html';
assert.ok(control,'Usage: node tools/check-reserve.cjs before.html [candidate.html]');
const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
const packageHash=hash(fs.readFileSync(entry)),controlHash=hash(fs.readFileSync(control));
(async()=>{
  const browser=await launch();
  try{
    const proof=[];
    let controlUploads,controlStart;
    for(const [quality,width,mode] of [['Smooth',640,'control'],['Smooth',1280,'ok'],['Auto',375,'ok'],['Balanced',1280,'none'],['Smooth',640,'block']]){
      const page=await browser.newPage({viewport:{width,height:width===375?667:360},deviceScaleFactor:1,offline:true});
      const errors=[],remote=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
      await page.addInitScript(block=>{
        const observed=window.reserveProof={created:0,stopped:0,posted:[],pending:[],revoked:[],urls:[]};
        const revoke=URL.revokeObjectURL;
        URL.revokeObjectURL=function(url){observed.revoked.push(url);return revoke.call(this,url)};
        async function digest(data){
          const h=await crypto.subtle.digest('SHA-256',data);
          return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('');
        }
        // Hash actual first uploads in the same browser: math-library
        // transcendental functions can differ by a few bits across JS VMs.
        observed.uploads=[];observed.start=[];
        const gl=WebGL2RenderingContext.prototype,upload=gl.bufferData;
        gl.bufferData=function(target,data,usage,...extra){
          if(usage===this.STATIC_DRAW&&ArrayBuffer.isView(data)){
            (observed.active?observed.uploads:observed.start).push(digest(data).then(sha=>({sha,bytes:data.byteLength})));
          }
          return upload.call(this,target,data,usage,...extra);
        };
        const original=Worker;
        window.Worker=class extends original{
          constructor(url,...args){
            const n=++observed.created;
            observed.urls.push(url);
            if(block&&n===2)throw Error('test-only reserve creation rejection');
            super(url,...args);
            this.addEventListener('message',({data})=>{
              if(data.name&&data.vertices&&data.indices){
                const {name,vertices,indices}=data;
                const bytes=vertices.byteLength+indices.byteLength;
                observed.pending.push(Promise.all([digest(vertices),digest(indices)]).then(([v,i])=>({name,v,i,bytes})));
              }
            });
          }
          postMessage(...args){observed.posted.push(args[0]);return super.postMessage(...args)}
          terminate(){observed.stopped++;return super.terminate()}
        };
      },mode==='block');
      await page.goto(file(mode==='control'?control:entry)+'?capture=1&quality='+quality);
      await page.waitForFunction(()=>window.Legue?.snapshot().ready);
      const initial=await page.evaluate(()=>{
        Legue.action('skip');Legue.step(1/60);
        return {mode:Legue.snapshot().mode,tier:Legue.snapshot().renderer.quality,count:reserveProof.created};
      });
      assert.deepEqual(initial,{mode:'lobby',tier:quality,count:1});
      await page.evaluate(()=>{reserveProof.active=true;Legue.action('battle');Legue.step(1/60)});
      if(mode==='ok')await page.waitForFunction(()=>reserveProof.stopped===2);
      const witness=await page.evaluate(async()=>{
        const p=reserveProof,first=Legue.snapshot().mode;
        for(let j=0;j<20&&Legue.snapshot().entry>0;j++)Legue.step(.1);
        Legue.action('hold',true);
        for(let j=0;j<200&&Legue.snapshot().combat.wave!==3;j++)Legue.step(.1);
        Legue.action('hold',false);Legue.step(.05);
        const wave=Legue.snapshot().combat.wave;
        Legue.action('pause');Legue.step(1/60);Legue.action('retry');Legue.step(1/60);
        return {first,wave,start:await Promise.all(p.start),uploads:await Promise.all(p.uploads),second:Legue.snapshot().mode,created:p.created,stopped:p.stopped,revoked:p.urls.every(u=>p.revoked.includes(u)),posted:p.posted,payload:await Promise.all(p.pending)};
      });
      assert.equal(witness.first,'battle');assert.equal(witness.second,'battle');
      assert.equal(witness.created,mode==='none'||mode==='control'?1:2);assert.equal(witness.stopped,mode==='ok'?2:1);
      assert.ok(witness.revoked);
      assert.deepEqual(witness.posted,mode==='ok'?[512,[['ronin',1],['oni',1]]]:[mode==='none'?1024:512]);
      assert.equal(witness.wave,3);
      if(mode==='control'){controlUploads=witness.uploads;controlStart=witness.start}
      assert.ok(witness.start.length>0);
      if(mode==='block')assert.deepEqual(witness.start,controlStart);
      assert.deepEqual(witness.uploads,controlUploads);
      assert.equal(witness.uploads.length,10);
      if(mode==='ok'){
        assert.deepEqual(witness.payload.map(v=>v.name),['ronin:1','oni:1']);
        for(const pair of witness.payload){
          for(const h of [pair.v,pair.i])assert.ok(controlUploads.some(q=>q.sha===h));
        }
      }else assert.deepEqual(witness.payload,[]);
      assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
      proof.push({quality,width,mode,...witness});
      await page.close();
    }
    assert.equal(hash(fs.readFileSync(entry)),packageHash);
    assert.equal(hash(fs.readFileSync(control)),controlHash);
    console.log(JSON.stringify({control:controlHash,package:packageHash,proof},null,2));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
