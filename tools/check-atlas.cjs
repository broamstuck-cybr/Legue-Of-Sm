// Optional differential gate for two local packages. Observe the *actual*
// worker-to-renderer payload, never a preview JPG, GPU readback or FPS run.
// Run both sides on one browser: canvas rasterization can differ across hosts.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {launch,file}=require('./browser.cjs');
const hash=data=>createHash('sha256').update(data).digest('hex');
const entries=process.argv.slice(2);
if(entries.length!==2)throw Error('Pass the baseline and candidate local HTML files.');
const sources=entries.map(entry=>hash(fs.readFileSync(entry)));

async function collect(browser,entry,quality,limited){
  const page=await browser.newPage({offline:true,viewport:{width:720,height:405},deviceScaleFactor:1});
  try{
    const errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
    await page.addInitScript(limited=>{
      const Native=window.Worker;
      if(limited){
        // A local-file worker cannot import another blob:null URL. Prefix its
        // actual script Blob instead. Plain profiles keep the bytes untouched.
        const create=URL.createObjectURL.bind(URL);
        URL.createObjectURL=blob=>{
          if(blob.type!=='text/javascript')return create(blob);
          window.limitedWorker=true;
          return create(new Blob([
            'self.OffscreenCanvas=undefined; self.DecompressionStream=undefined;',
            'if(typeof OffscreenCanvas!=="undefined"||typeof DecompressionStream!=="undefined")throw Error("Missing fallback simulation");\n',
            blob
          ],{type:blob.type}));
        };
      }
      window.Worker=class extends Native{
        constructor(url,options){
          super(url,options);
          this.addEventListener('message',({data})=>{
            if(!Array.isArray(data?.chain))return;
            window.atlasWitness=(async()=>{
              const entries=[];
              for(const {size,A,D} of data.chain){
                for(const [kind,values] of [['albedo',A],['detail',D]]){
                  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',values));
                  const sha256=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
                  entries.push({size,kind,bytes:values.byteLength,sha256});
                }
              }
              return {resolution:data.N,layers:data.layers,entries};
            })();
          });
        }
      };
    },limited);
    await page.goto(file(entry)+'?capture=1&quality='+quality);
    await page.waitForFunction(()=>window.Legue?.snapshot&&window.atlasWitness!==undefined,undefined,{timeout:60000});
    const {payload,renderer}=await page.evaluate(async()=>({
      payload:await window.atlasWitness,renderer:window.Legue.snapshot().renderer
    }));
    assert.equal(await page.evaluate(()=>Boolean(window.limitedWorker)),limited);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    assert.deepEqual(renderer.errors,[]);
    assert.equal(renderer.quality,quality);
    assert.equal(payload.layers,7);
    const side=quality==='Smooth'?512:1024;
    assert.equal(payload.resolution,side);
    assert.equal(payload.entries.length,2*(1+Math.log2(side)));
    for(const [i,e] of payload.entries.entries()){
      assert.equal(e.size,side>>(i>>1));
      assert.equal(e.bytes,7*e.size*e.size*4);
      assert.equal(e.kind,i%2?'detail':'albedo');
    }
    return payload;
  }finally{await page.close()}
}

(async()=>{
  const browser=await launch();
  try{
    const matches=[];
    for(const limited of [false,true])for(const tier of ['Balanced','Smooth']){
      const control=await collect(browser,entries[0],tier,limited);
      const candidate=await collect(browser,entries[1],tier,limited);
      assert.deepEqual(candidate,control,'Changed atlas: '+tier+(limited?' without canvas/decompression':''));
      matches.push({tier,limited,bytes:candidate.entries.reduce((n,e)=>n+e.bytes,0),
        manifestSHA256:hash(JSON.stringify(candidate.entries)),...candidate});
    }
    assert.deepEqual(entries.map(entry=>hash(fs.readFileSync(entry))),sources);
    console.log(JSON.stringify({sources,browser:browser.version(),matches},null,2));
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
